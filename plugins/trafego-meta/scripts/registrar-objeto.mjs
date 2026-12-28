// Acrescenta uma linha em logs/objetos.jsonl (docs/contratos.md, 4.9 e 8.3) depois de criar um objeto
// ou de registrar o id de uma mídia. Só aplicar-campanha usa.
// Uso: node registrar-objeto.mjs <raiz> --plano-hash <h> --ref <ref> --tipo <campaign|adset|creative|ad|midia>
//        --nome <nome> --id <id> [--status-lido PAUSED] [--origem mcp|aluno_no_gerenciador]
//      node registrar-objeto.mjs <raiz> --listar <plano-hash>     imprime os refs já criados desse plano
//      node registrar-objeto.mjs <raiz> --listar-nomes            imprime os nomes já usados, com o plano_hash (planejar-campanha)
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { agoraIso } from './comum.mjs'

const [raiz, ...a] = process.argv.slice(2)
const opt = n => { const i = a.indexOf('--' + n); return i > -1 ? a[i + 1] : null }
const caminho = join(raiz || '', 'logs', 'objetos.jsonl')
if (!raiz) { console.error('Uso: ver o topo do arquivo.'); process.exit(2) }

if (a.includes('--listar-nomes')) {
  const linhas = existsSync(caminho) ? readFileSync(caminho, 'utf8').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l) } catch { return null } }).filter(Boolean) : []
  const nomes = linhas.filter(l => l.tipo !== 'midia').map(l => ({ nome: l.nome, plano_hash: l.plano_hash }))
  console.log(JSON.stringify({ ok: true, nomes }, null, 2))
  process.exit(0)
}
if (opt('listar')) {
  const linhas = existsSync(caminho) ? readFileSync(caminho, 'utf8').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l) } catch { return null } }).filter(Boolean) : []
  const deste = linhas.filter(l => l.plano_hash === opt('listar'))
  const midias = linhas.filter(l => l.tipo === 'midia')
  console.log(JSON.stringify({ ok: true, criados: deste.filter(l => l.tipo !== 'midia').map(l => ({ ref: l.ref, id: l.id, status_lido: l.status_lido })), midias: midias.map(l => ({ arquivo: l.ref, id: l.id })) }, null, 2))
  process.exit(0)
}
const tipos = ['campaign', 'adset', 'creative', 'ad', 'midia']
if (!opt('plano-hash') || !opt('ref') || !tipos.includes(opt('tipo')) || !opt('nome') || !opt('id')) {
  console.error('Faltam --plano-hash, --ref, --tipo, --nome ou --id.'); process.exit(2)
}
const linha = { versao: 1, ts: agoraIso(), plano_hash: opt('plano-hash'), ref: opt('ref'), tipo: opt('tipo'), nome: opt('nome'), id: String(opt('id')), status_lido: opt('status-lido') }
if (opt('origem')) linha.origem = opt('origem')
mkdirSync(join(raiz, 'logs'), { recursive: true })
appendFileSync(caminho, JSON.stringify(linha) + '\n')
console.log(JSON.stringify({ ok: true, linha }))
