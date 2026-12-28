#!/usr/bin/env node
// Hook do AskUserQuestion (hooks/hooks.json). Só a resposta do aluno aprova um lote pago.
//   pre:  PreToolUse. Nega a pergunta de lote que já chega com "answers" preenchido
//         (resposta que não veio do aluno).
//   post: PostToolUse. Lê a resposta do aluno à pergunta "Gerar o lote <lote> (<hash8>) de <n>
//         peças por <total> créditos?". Com "Sim, gerar este lote", acrescenta em logs/custos.jsonl
//         a cópia aprovada da cotação pendente (aprovado_por: "aluno:AskUserQuestion").
//         Com outra resposta, acrescenta a cópia recusada. Sem resposta legível, não grava nada
//         e o guarda de créditos continua negando (falha fechada).
// Pergunta que não é de lote: sai 0 sem imprimir nada.
import { readFileSync, appendFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { resolverRaiz, agoraIso } from './lib/raiz.mjs'
import { lerCustos, cotacaoPendente, APROVADOR } from './lib/creditos.mjs'

const modo = process.argv[2]
const SIM = 'Sim, gerar este lote'
const PERGUNTA = /Gerar o lote (\d{4}-\d{2}-\d{2}-\d+) \(([0-9a-f]{8})\) de (\d+) peças? por (\d+) créditos\?/

const fim = (obj) => { if (obj) process.stdout.write(JSON.stringify(obj)); process.exit(0) }
let e
try { e = JSON.parse(readFileSync(0, 'utf8')) } catch { e = null }
if (!e || typeof e !== 'object') {
  if (modo === 'pre') fim({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: 'Não consegui ler a pergunta. Tente de novo.' } })
  fim()
}
const entrada = e.tool_input && typeof e.tool_input === 'object' ? e.tool_input : {}
const perguntas = Array.isArray(entrada.questions) ? entrada.questions : []
const dele = perguntas.find(q => q && typeof q.question === 'string' && PERGUNTA.test(q.question))
if (!dele) fim()

if (modo === 'pre') {
  if (entrada.answers && Object.keys(entrada.answers).length) fim({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: 'A pergunta de aprovação do lote chegou com a resposta já preenchida. Só o aluno responde. Faça a pergunta sem o campo answers.' } })
  const ops = (dele.options || []).map(o => o && o.label)
  if (!ops.includes(SIM) || !ops.includes('Não') || dele.multiSelect) fim({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: 'A pergunta do lote precisa ter só as opções "Sim, gerar este lote" e "Não", sem escolha múltipla.' } })
  fim()
}
if (modo !== 'post') fim()

const aviso = m => fim({ hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: m } })
let resp = e.tool_response
if (typeof resp === 'string') { try { resp = JSON.parse(resp) } catch { /* texto */ } }
// [validar] onde a resposta do AskUserQuestion aparece no PostToolUse: procuramos um objeto
// "answers" que liga o texto exato da pergunta ao rótulo escolhido.
const mapas = [resp && resp.answers, resp && resp.data && resp.data.answers, entrada.answers].filter(x => x && typeof x === 'object')
const escolha = mapas.map(m => m[dele.question]).find(v => typeof v === 'string')
if (escolha === undefined) aviso('Não consegui ler a sua resposta à pergunta do lote, então o lote não foi aprovado. Nada será gerado. Avise o aluno e não tente de novo por outro caminho.')

const base = process.env.CLAUDE_PROJECT_DIR || e.cwd || process.cwd()
const r = resolverRaiz(base)
if (!r.ok) aviso('Não achei a pasta fabrica/ para registrar a resposta. O lote não foi aprovado.')
const [, lote, h8, n, total] = dele.question.match(PERGUNTA)
const pend = cotacaoPendente(lerCustos(r.raiz), h8)
if (!pend || pend.lote !== lote || Number(pend.creditos) !== Number(total) || pend.pecas.length !== Number(n)) aviso('A pergunta não bate com a última cotação pendente (lote, hash, peças ou total). O lote não foi aprovado. Rode a cotação de novo.')
const aprovado = escolha === SIM
const { _i, ...copia } = pend
const linha = { ...copia, ts: agoraIso(), aprovado_pelo_aluno: aprovado, aprovado_por: APROVADOR }
mkdirSync(join(r.raiz, 'logs'), { recursive: true })
appendFileSync(join(r.raiz, 'logs', 'custos.jsonl'), JSON.stringify(linha) + '\n', 'utf8')
aviso(aprovado ? `Lote ${lote} (${h8}) aprovado pelo aluno: ${total} créditos. Gere exatamente as peças cotadas.` : `O aluno respondeu "${escolha}". Lote ${lote} recusado. Não gere nada.`)
