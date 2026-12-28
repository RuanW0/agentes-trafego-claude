// Funções comuns dos scripts do plugin trafego-meta.
// Só módulos nativos do Node (docs/spec-plugin.md, 7.5). Sem dependência de npm.
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

// JSON canônico (docs/contratos.md, 4.4.1): chaves em ordem alfabética, sem espaço.
export function canonico (v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canonico).join(',') + ']'
  const chaves = Object.keys(v).filter(k => v[k] !== undefined).sort()
  return '{' + chaves.map(k => JSON.stringify(k) + ':' + canonico(v[k])).join(',') + '}'
}

export function sha256 (dados) {
  return createHash('sha256').update(dados).digest('hex')
}

// Hash do plano: sem as chaves "hash" e "gerado_em" da raiz.
export function hashPlano (plano) {
  const copia = { ...plano }
  delete copia.hash
  delete copia.gerado_em
  return sha256(Buffer.from(canonico(copia), 'utf8'))
}

export function lerJson (caminho) {
  return JSON.parse(readFileSync(caminho, 'utf8'))
}

// Raiz do cliente (docs/contratos.md, 2.2): fabrica/ ou fabrica/clientes/<slug>/.
// Devolve { raiz, slug } ou lança erro com mensagem em PT-BR.
export function raizCliente (projeto) {
  const fabrica = join(projeto, 'fabrica')
  if (!existsSync(fabrica)) throw new Error('Não achei a pasta fabrica/ neste projeto.')
  const clientes = join(fabrica, 'clientes')
  if (!existsSync(clientes)) return { raiz: fabrica, slug: null }
  let ativo
  try { ativo = lerJson(join(fabrica, 'config', 'cliente-ativo.json')) } catch {
    throw new Error('Achei fabrica/clientes/, mas não achei fabrica/config/cliente-ativo.json. Digite /agencia:multi-cliente para escolher o cliente.')
  }
  if (ativo.versao !== 1 || !/^[a-z0-9-]+$/.test(String(ativo.slug || ''))) {
    throw new Error('fabrica/config/cliente-ativo.json não tem um slug válido.')
  }
  return { raiz: join(clientes, ativo.slug), slug: ativo.slug }
}

// Data e hora ISO 8601 com o fuso da máquina: 2026-11-03T09:15:00-03:00
export function agoraIso (d = new Date()) {
  const p = n => String(Math.abs(n)).padStart(2, '0')
  const off = -d.getTimezoneOffset()
  const sinal = off >= 0 ? '+' : '-'
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}${sinal}${p(Math.trunc(off / 60))}:${p(off % 60)}`
}

// CSV RFC 4180, separador vírgula. Ignora linhas que começam com "#".
export function lerCsv (texto) {
  const linhas = []
  let campo = ''
  let linha = []
  let aspas = false
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i]
    if (aspas) {
      if (c === '"' && texto[i + 1] === '"') { campo += '"'; i++ } else if (c === '"') aspas = false
      else campo += c
    } else if (c === '"') aspas = true
    else if (c === ',') { linha.push(campo); campo = '' } else if (c === '\n' || c === '\r') {
      if (c === '\r' && texto[i + 1] === '\n') i++
      linha.push(campo); campo = ''
      if (!(linha.length === 1 && linha[0] === '')) linhas.push(linha)
      linha = []
    } else campo += c
  }
  if (campo !== '' || linha.length) { linha.push(campo); linhas.push(linha) }
  const uteis = linhas.filter(l => !String(l[0]).startsWith('#'))
  if (!uteis.length) return { cabecalho: [], registros: [] }
  const cabecalho = uteis[0].map(s => s.replace(/^﻿/, '').trim())
  const registros = uteis.slice(1).map(l => Object.fromEntries(cabecalho.map((h, j) => [h, l[j] ?? ''])))
  return { cabecalho, registros }
}

export function campoCsv (v) {
  const s = v === null || v === undefined ? '' : String(v)
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s
}

export function escreverCsv (cabecalho, registros) {
  const linhas = [cabecalho.map(campoCsv).join(',')]
  for (const r of registros) linhas.push(cabecalho.map(h => campoCsv(r[h])).join(','))
  return linhas.join('\n') + '\n'
}

export const REGEX_NOME = /^(TREINO|AI)-[0-9]{4}-[0-9]{2}-[0-9]{2}(_[a-z0-9-]+)+_v[0-9]+[a-z]?$/
export const REGEX_MIDIA = /^c[0-9]{2}-(9x16|4x5|1x1)-[0-9]+\.(mp4|mov|jpg|png)$/

// Tools de leitura do Meta Ads MCP (lista oficial de 2026-11-03 em scripts/tools-meta.json).
// O guarda deixa passar calado só o que casa aqui; toda outra tool com __ads_ é tratada como escrita.
export const LEITURA_META = [
  /__ads_(get|insights)_/,
  /__ads_library_search$/,
  /__ads_catalog_(get|list)_/,
  /__ads_catalog_event_source_get/,
  /__ads_pixel_(event|parameter)_read$/
]

// Número de CSV no formato do kit (1465.07) ou do Gerenciador em PT-BR ("1.465,07", "R$ 1.465,07", "12.000").
export function numeroBr (v) {
  let s = String(v ?? '').trim().replace(/^R\$\s*/, '')
  if (!s) return 0
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s) || /^-?\d+,\d+$/.test(s)) s = s.replace(/\./g, '').replace(',', '.')
  else s = s.replace(/,/g, '')
  const n = Number(s)
  if (Number.isNaN(n)) throw new Error(`Número que não entendi: ${v}`)
  return n
}
