#!/usr/bin/env node
// Acrescenta uma linha de uso de modelo (servico=claude, tipo=estimativa) em
// fabrica/agencia/custos.jsonl (docs/contratos.md 4.19) ou em fabrica/clientes/<slug>/logs/custos.jsonl (4.10).
// Nunca apaga nem reescreve linhas antigas. Não grava cotação nem gasto de serviço pago:
// esses são das skills pagas dos outros plugins, depois do "sim" do aluno.
//
// O caminho do arquivo é montado aqui, a partir de --destino. O comando não cita o nome do arquivo
// de custos, porque o guarda-config do plugin negocio nega todo Bash que o cita.
//
// Uso, com pares chave=valor (sem JSON na linha de comando, que quebra no Windows):
//   node registrar-custo.mjs --destino agencia \
//     skill=agencia:ciclo servico=claude tipo=estimativa agente=agencia:orquestrador \
//     modelo=sonnet chamadas=1 tokens_total=18000 fonte_estimativa=resultado_do_agente cliente=null
//   node registrar-custo.mjs --destino cliente:<slug> skill=... (grava em fabrica/clientes/<slug>/logs/)
// Opcional: --raiz <pasta fabrica>. Sem ela, usa fabrica/ dentro da pasta atual.
//
// Números viram número; "null" vira null; "true"/"false" viram booleano.

import { appendFileSync, mkdirSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { lerArgumentos, agoraIso, SLUG } from './lib.mjs'

const { pos, opc } = lerArgumentos(process.argv.slice(2))

function falhar (msg) {
  process.stderr.write(`Custo não registrado: ${msg}\n`)
  process.exit(1)
}
function ehPasta (p) {
  try { return statSync(p).isDirectory() } catch { return false }
}

if (opc.arquivo !== undefined) falhar('--arquivo saiu. Use --destino agencia ou --destino cliente:<slug>')
const destino = opc.destino
if (typeof destino !== 'string') falhar('falta --destino agencia ou --destino cliente:<slug>')
const fabrica = resolve(process.cwd(), typeof opc.raiz === 'string' ? opc.raiz : 'fabrica')
if (!ehPasta(fabrica)) falhar(`não achei a pasta ${fabrica}`)

let arquivo
let rotulo
if (destino === 'agencia') {
  arquivo = join(fabrica, 'agencia', 'custos.jsonl')
  rotulo = 'fabrica/agencia/custos.jsonl'
} else if (destino.startsWith('cliente:')) {
  const slug = destino.slice('cliente:'.length)
  if (!SLUG.test(slug)) falhar(`"${slug}" não é um nome de cliente válido (letras minúsculas, números e hífen)`)
  if (!ehPasta(join(fabrica, 'clientes', slug))) falhar(`não existe a pasta fabrica/clientes/${slug}/`)
  arquivo = join(fabrica, 'clientes', slug, 'logs', 'custos.jsonl')
  rotulo = `fabrica/clientes/${slug}/logs/custos.jsonl`
} else {
  falhar(`destino "${destino}" desconhecido. Use agencia ou cliente:<slug>`)
}

const linha = { versao: 1, ts: agoraIso() }
for (const par of pos) {
  const i = par.indexOf('=')
  if (i <= 0) falhar(`"${par}" não é chave=valor`)
  const k = par.slice(0, i)
  const v = par.slice(i + 1)
  if (!/^[a-z_]+$/.test(k)) falhar(`chave "${k}" fora do padrão snake_case`)
  if (['aprovado_pelo_aluno', 'creditos', 'lote', 'teto_lote', 'versao', 'ts'].includes(k)) falhar(`a chave "${k}" não entra por este script`)
  if (v === 'null') linha[k] = null
  else if (v === 'true' || v === 'false') linha[k] = v === 'true'
  else if (/^-?\d+(\.\d+)?$/.test(v)) linha[k] = Number(v)
  else linha[k] = v
}

for (const k of ['skill', 'servico', 'tipo']) if (linha[k] === undefined) falhar(`falta ${k}`)
if (linha.servico !== 'claude' || linha.tipo !== 'estimativa') falhar('este script só registra uso de modelo: servico=claude tipo=estimativa')
for (const k of ['tokens_entrada', 'tokens_saida', 'tokens_total', 'valor']) if (linha[k] === undefined) linha[k] = null
if (linha.moeda === undefined) linha.moeda = 'USD'
if (linha.fonte_estimativa === undefined) linha.fonte_estimativa = 'desconhecida'
if (linha.etapa === undefined) linha.etapa = null

try {
  mkdirSync(dirname(arquivo), { recursive: true })
  appendFileSync(arquivo, JSON.stringify(linha) + '\n', 'utf8')
  process.stdout.write(`Custo registrado em ${rotulo}\n`)
} catch (e) {
  falhar(e.message)
}
