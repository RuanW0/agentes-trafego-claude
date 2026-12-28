// Funções comuns dos scripts do plugin agencia.
// Só módulos nativos do Node (docs/spec-plugin.md, 7.5). Nada aqui escreve na Meta.

import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// ---------- leitura de YAML simples ----------
// Cobre o que a pasta fabrica/ usa: mapas por indentação, listas com "- ",
// listas e mapas em linha ([a, b], {a: 1}), texto entre aspas, números,
// booleanos e null. Não cobre âncoras, blocos "|" e ">" nem chaves complexas.

function tirarComentario (linha) {
  let saida = ''
  let aspas = null
  for (let i = 0; i < linha.length; i++) {
    const c = linha[i]
    if (aspas) {
      saida += c
      if (c === aspas) aspas = null
      continue
    }
    if (c === '"' || c === "'") { aspas = c; saida += c; continue }
    if (c === '#' && (i === 0 || /\s/.test(linha[i - 1]))) break
    saida += c
  }
  return saida.replace(/\s+$/, '')
}

function dividirNoTopo (texto) {
  const partes = []
  let atual = ''
  let nivel = 0
  let aspas = null
  for (const c of texto) {
    if (aspas) { atual += c; if (c === aspas) aspas = null; continue }
    if (c === '"' || c === "'") { aspas = c; atual += c; continue }
    if (c === '[' || c === '{') nivel++
    if (c === ']' || c === '}') nivel--
    if (c === ',' && nivel === 0) { partes.push(atual); atual = ''; continue }
    atual += c
  }
  if (atual.trim() !== '') partes.push(atual)
  return partes
}

function escalar (bruto) {
  const v = String(bruto).trim()
  if (v === '' || v === '~' || v === 'null') return null
  if (v === 'true') return true
  if (v === 'false') return false
  if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v)
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) return v.slice(1, -1)
  if (v.startsWith('[') && v.endsWith(']')) {
    const dentro = v.slice(1, -1).trim()
    return dentro === '' ? [] : dividirNoTopo(dentro).map(escalar)
  }
  if (v.startsWith('{') && v.endsWith('}')) {
    const o = {}
    for (const p of dividirNoTopo(v.slice(1, -1))) {
      const i = p.indexOf(':')
      if (i > 0) o[p.slice(0, i).trim()] = escalar(p.slice(i + 1))
    }
    return o
  }
  return v
}

const CHAVE = /^([A-Za-z_][\w-]*)\s*:(\s|$)/

export function lerYaml (texto) {
  const linhas = texto.split(/\r?\n/)
    .map(tirarComentario)
    .filter(l => l.trim() !== '' && l.trim() !== '---')
    .map(l => ({ ind: l.match(/^ */)[0].length, txt: l.trim() }))
  let i = 0
  const ehItem = l => l.txt === '-' || l.txt.startsWith('- ')

  function bloco () {
    if (i >= linhas.length) return null
    return ehItem(linhas[i]) ? lista(linhas[i].ind) : mapa(linhas[i].ind)
  }
  function mapa (ind) {
    const o = {}
    while (i < linhas.length && linhas[i].ind === ind && !ehItem(linhas[i])) {
      const m = linhas[i].txt.match(CHAVE)
      if (!m) throw new Error(`linha ${i + 1}: esperava "chave: valor" e achei "${linhas[i].txt}"`)
      const chave = m[1]
      const resto = linhas[i].txt.slice(linhas[i].txt.indexOf(':') + 1).trim()
      i++
      if (resto === '') {
        const prox = linhas[i]
        if (prox && (prox.ind > ind || (prox.ind === ind && ehItem(prox)))) o[chave] = bloco()
        else o[chave] = null
      } else {
        o[chave] = escalar(resto)
      }
    }
    return o
  }
  function lista (ind) {
    const a = []
    while (i < linhas.length && linhas[i].ind === ind && ehItem(linhas[i])) {
      const resto = linhas[i].txt.slice(1).trim()
      if (resto === '') { i++; a.push(bloco()); continue }
      if (CHAVE.test(resto)) {
        linhas[i] = { ind: ind + 2, txt: resto }
        a.push(mapa(ind + 2))
      } else {
        a.push(escalar(resto))
        i++
      }
    }
    return a
  }
  const r = bloco()
  return r === null ? {} : r
}

// ---------- arquivos ----------

export function existe (p) {
  try { return existsSync(p) } catch { return false }
}

export function ehPasta (p) {
  try { return statSync(p).isDirectory() } catch { return false }
}

export function lerTexto (p) {
  try { return readFileSync(p, 'utf8') } catch { return null }
}

export function lerJson (p) {
  const t = lerTexto(p)
  if (t === null) return { ok: false, erro: 'arquivo não existe' }
  try { return { ok: true, valor: JSON.parse(t) } } catch (e) { return { ok: false, erro: `não abre como JSON: ${e.message}` } }
}

export function lerYamlArquivo (p) {
  const t = lerTexto(p)
  if (t === null) return { ok: false, erro: 'arquivo não existe' }
  try { return { ok: true, valor: lerYaml(t) } } catch (e) { return { ok: false, erro: `não abre como YAML: ${e.message}` } }
}

export function lerJsonl (p) {
  const t = lerTexto(p)
  if (t === null) return { linhas: [], invalidas: 0 }
  const linhas = []
  let invalidas = 0
  for (const l of t.split(/\r?\n/)) {
    if (l.trim() === '') continue
    try { linhas.push(JSON.parse(l)) } catch { invalidas++ }
  }
  return { linhas, invalidas }
}

// ---------- hash ----------

export function sha256 (dados) {
  return createHash('sha256').update(dados).digest('hex')
}

// JSON canônico da regra 4.4.1 de docs/contratos.md: chaves em ordem alfabética,
// sem espaço, sem quebra de linha.
export function canonico (v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canonico).join(',') + ']'
  return '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canonico(v[k])).join(',') + '}'
}

export function hashDoPlano (plano) {
  const copia = { ...plano }
  delete copia.hash
  delete copia.gerado_em
  return sha256(Buffer.from(canonico(copia), 'utf8'))
}

// ---------- datas ----------

function doisDigitos (n) { return String(n).padStart(2, '0') }

export function hojeLocal () {
  const d = new Date()
  return `${d.getFullYear()}-${doisDigitos(d.getMonth() + 1)}-${doisDigitos(d.getDate())}`
}

export function agoraIso () {
  const d = new Date()
  const off = -d.getTimezoneOffset()
  const sinal = off >= 0 ? '+' : '-'
  const h = doisDigitos(Math.floor(Math.abs(off) / 60))
  const m = doisDigitos(Math.abs(off) % 60)
  return `${d.getFullYear()}-${doisDigitos(d.getMonth() + 1)}-${doisDigitos(d.getDate())}T${doisDigitos(d.getHours())}:${doisDigitos(d.getMinutes())}:${doisDigitos(d.getSeconds())}${sinal}${h}:${m}`
}

export function diasEntre (a, b) {
  const da = Date.parse(String(a).slice(0, 10) + 'T00:00:00Z')
  const db = Date.parse(String(b).slice(0, 10) + 'T00:00:00Z')
  if (Number.isNaN(da) || Number.isNaN(db)) return null
  return Math.round((db - da) / 86400000)
}

// ---------- argumentos ----------

export function lerArgumentos (argv) {
  const pos = []
  const opc = {}
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a.startsWith('--')) {
      const nome = a.slice(2)
      const prox = argv[i + 1]
      if (prox === undefined || prox.startsWith('--')) opc[nome] = true
      else { opc[nome] = prox; i++ }
    } else {
      pos.push(a)
    }
  }
  return { pos, opc }
}

export const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/

// ---------- scripts do trafego-meta ----------
// Acha um script do plugin trafego-meta: ao lado do agencia (repositório, plugins/trafego-meta/)
// ou no cache de plugins instalados (<marketplace>/trafego-meta/<versão>/), pegando a versão de nome maior.
// Devolve o caminho absoluto ou null. Usado para a regra ter um dono só (o trafego-meta).
const PLUGIN_AGENCIA = resolve(dirname(fileURLToPath(import.meta.url)), '..')

export function acharScriptTrafegoMeta (relativo) {
  const vizinho = join(PLUGIN_AGENCIA, '..', 'trafego-meta', relativo)
  if (existsSync(vizinho)) return vizinho
  const cache = join(PLUGIN_AGENCIA, '..', '..', 'trafego-meta')
  if (!ehPasta(cache)) return null
  let versoes
  try { versoes = readdirSync(cache) } catch { return null }
  versoes = versoes
    .filter(v => existsSync(join(cache, v, relativo)))
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
  return versoes.length ? join(cache, versoes.at(-1), relativo) : null
}
