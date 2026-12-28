// Resolve a raiz do cliente: fabrica/ ou fabrica/clientes/<slug>/ (docs/contratos.md 2.2).
import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

export function resolverRaiz(base = process.cwd()) {
  const fabrica = resolve(base, 'fabrica')
  if (!existsSync(fabrica)) return { ok: false, motivo: 'sem_fabrica', mensagem: 'Não achei a pasta fabrica/. Rode /negocio:comecar primeiro.' }
  const clientes = join(fabrica, 'clientes')
  if (!existsSync(clientes)) return { ok: true, raiz: fabrica, cliente: null }
  const arq = join(fabrica, 'config', 'cliente-ativo.json')
  let slug
  try {
    const j = JSON.parse(readFileSync(arq, 'utf8'))
    if (j.versao !== 1) throw new Error('versao')
    slug = j.slug
  } catch {
    return { ok: false, motivo: 'sem_cliente_ativo', mensagem: 'Há vários clientes e não sei qual está ativo. Rode /agencia:multi-cliente.' }
  }
  if (!/^[a-z0-9-]+$/.test(String(slug || ''))) return { ok: false, motivo: 'slug_invalido', mensagem: 'O cliente ativo tem um nome inválido. Rode /agencia:multi-cliente.' }
  const raiz = join(clientes, slug)
  if (!existsSync(raiz)) return { ok: false, motivo: 'cliente_sem_pasta', mensagem: `A pasta do cliente ${slug} não existe. Rode /agencia:multi-cliente.` }
  return { ok: true, raiz, cliente: slug }
}

export function argumentos(argv = process.argv.slice(2)) {
  const a = { _: [] }
  for (let i = 0; i < argv.length; i++) {
    const t = argv[i]
    if (t.startsWith('--')) {
      const k = t.slice(2)
      const prox = argv[i + 1]
      if (prox === undefined || prox.startsWith('--')) a[k] = true
      else { a[k] = prox; i++ }
    } else a._.push(t)
  }
  return a
}

export function agoraIso() {
  const d = new Date()
  const off = -d.getTimezoneOffset()
  const sinal = off >= 0 ? '+' : '-'
  const p = n => String(Math.floor(Math.abs(n))).padStart(2, '0')
  const local = new Date(d.getTime() + off * 60000).toISOString().slice(0, 19)
  return `${local}${sinal}${p(off / 60)}:${p(off % 60)}`
}
