// Hash das peças pagas do Higgsfield (docs/contratos.md 4.10.1).
// A cotação grava o sha256 de cada peça; o guarda calcula o mesmo sha256 na chamada de geração
// e só deixa passar peça que está no lote aprovado. Só módulos nativos.
import { createHash } from 'node:crypto'

// JSON canônico: chaves de todo objeto em ordem alfabética, sem espaço.
export function canonico(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v ?? null)
  if (Array.isArray(v)) return '[' + v.map(canonico).join(',') + ']'
  return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + canonico(v[k])).join(',') + '}'
}

export const sha256 = s => createHash('sha256').update(s, 'utf8').digest('hex')

// "mcp__higgsfield__generate_video_batch" -> "generate_video". A versão _batch e a unitária
// geram a mesma peça, então têm o mesmo tipo.
export function tipoPeca(tool) {
  const nome = String(tool || '').split('__').pop()
  return nome.replace(/_batch$/, '')
}

// params pode vir como texto JSON (o schema aceita string).
export function lerParams(p) {
  if (typeof p === 'string') { try { return JSON.parse(p) } catch { return null } }
  return p && typeof p === 'object' && !Array.isArray(p) ? p : null
}

// Peça = tipo + params sem get_cost e com count explícito (padrão 1).
// Para tools sem "params" (ads_studio_generate), a peça é a entrada inteira sem
// context e sem expected_credits.
export function hashPeca(tipo, params) {
  const p = { ...params }
  delete p.get_cost
  if (/^generate_/.test(tipo)) p.count = p.count ?? 1
  delete p.context
  delete p.expected_credits
  return sha256(canonico({ tipo, params: p }))
}

// Lista as peças de uma chamada de tool. Devolve null quando a entrada não dá para ler.
export function pecasDaChamada(tool, entrada) {
  const tipo = tipoPeca(tool)
  if (!entrada || typeof entrada !== 'object') return null
  if (/_batch$/.test(String(tool))) {
    if (!Array.isArray(entrada.requests) || !entrada.requests.length) return null
    const out = []
    for (const r of entrada.requests) {
      const p = lerParams(r && r.params)
      if (!p) return null
      out.push({ tipo, hash: hashPeca(tipo, { ...p, count: 1 }) })
    }
    return out
  }
  if ('params' in entrada) {
    const p = lerParams(entrada.params)
    return p ? [{ tipo, hash: hashPeca(tipo, p) }] : null
  }
  return [{ tipo, hash: hashPeca(tipo, entrada) }]
}

export function hashLote(lote, pecas) {
  return sha256(canonico({ lote, pecas: pecas.map(p => ({ hash: p.hash, creditos: p.creditos })) }))
}
