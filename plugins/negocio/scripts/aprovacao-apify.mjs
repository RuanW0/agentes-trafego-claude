#!/usr/bin/env node
// Hook do AskUserQuestion (hooks/hooks.json). So a resposta do aluno aprova uma coleta paga no Apify.
// Mesmo desenho do aprovacao-lote.mjs do plugin criativos.
//   pre:  PreToolUse. Nega a pergunta de coleta que ja chega com "answers" preenchido, que vem de subagente (agent_id)
//         ou que nao tem so as opcoes "Sim, rodar esta coleta" e "Não".
//   post: PostToolUse. Le a resposta a pergunta "Rodar a coleta <lote> (<hash8>) de até <n> anúncios por até US$ <v>?".
//         Com "Sim, rodar esta coleta", acrescenta em logs/custos.jsonl a copia aprovada da cotacao pendente
//         (aprovado_por: "aluno:AskUserQuestion"). Com outra resposta, a copia recusada. Sem resposta legivel,
//         nao grava nada e o guarda-apify continua negando (falha fechada).
// Pergunta que nao e de coleta: sai 0 sem imprimir nada.
import { readFileSync, appendFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { projeto, raizCliente, deSubagente, lerJsonl, SIM_APIFY, PERGUNTA_APIFY, APROVADOR } from './lib/hooks.mjs'

const modo = process.argv[2]
const fim = (obj) => { if (obj) process.stdout.write(JSON.stringify(obj)); process.exit(0) }
const negarPre = (m) => fim({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: m } })
const aviso = (m) => fim({ hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: m } })
let e
try { e = JSON.parse(readFileSync(0, 'utf8')) } catch { e = null }
if (!e || typeof e !== 'object') { if (modo === 'pre') negarPre('Não consegui ler a pergunta. Tente de novo.'); fim() }
const entrada = e.tool_input && typeof e.tool_input === 'object' ? e.tool_input : {}
const perguntas = Array.isArray(entrada.questions) ? entrada.questions : []
const dela = perguntas.find((q) => q && typeof q.question === 'string' && PERGUNTA_APIFY.test(q.question))
if (!dela) fim()

if (modo === 'pre') {
  if (deSubagente(e)) negarPre('A pergunta de aprovação do Apify só sai da conversa principal.')
  if (entrada.answers && Object.keys(entrada.answers).length) negarPre('A pergunta de aprovação da coleta chegou com a resposta já preenchida. Só o aluno responde. Faça a pergunta sem o campo answers.')
  const ops = (dela.options || []).map((o) => o && o.label)
  if (ops.length !== 2 || !ops.includes(SIM_APIFY) || !ops.includes('Não') || dela.multiSelect) negarPre(`A pergunta da coleta precisa ter só as opções "${SIM_APIFY}" e "Não", sem escolha múltipla.`)
  fim()
}
if (modo !== 'post') fim()

let resp = e.tool_response
if (typeof resp === 'string') { try { resp = JSON.parse(resp) } catch { /* texto */ } }
// [validar] onde a resposta do AskUserQuestion aparece no PostToolUse (mesma leitura do plugin criativos)
const mapas = [resp && resp.answers, resp && resp.data && resp.data.answers, entrada.answers].filter((x) => x && typeof x === 'object')
const escolha = mapas.map((m) => m[dela.question]).find((v) => typeof v === 'string')
if (escolha === undefined) aviso('Não consegui ler a sua resposta à pergunta da coleta, então ela não foi aprovada. Nada será executado no Apify. Avise o aluno e não tente de novo por outro caminho.')

const r = raizCliente(projeto(e))
if (!r.ok) aviso(`${r.motivo} A coleta não foi aprovada.`)
const [, lote, h8, n, valor] = dela.question.match(PERGUNTA_APIFY)
const custos = lerJsonl(join(r.raiz, 'logs', 'custos.jsonl'))
const pend = custos.filter((c) => c.servico === 'apify' && c.tipo === 'cotacao' && c.lote === lote && c.aprovado_pelo_aluno === false && !c.aprovado_por).pop()
if (!pend || String(pend.hash_lote || '').slice(0, 8) !== h8 || Number(pend.quantidade) !== Number(n) || Number(pend.valor).toFixed(2) !== valor) aviso('A pergunta não bate com a cotação pendente (lote, hash, quantidade ou valor). A coleta não foi aprovada. Cote de novo.')
const aprovado = escolha === SIM_APIFY
const ts = (() => { const d = new Date(); const o = -d.getTimezoneOffset(); const p = (x) => String(Math.floor(Math.abs(x))).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}${o >= 0 ? '+' : '-'}${p(o / 60)}:${p(o % 60)}` })()
const linha = { ...pend, ts, aprovado_pelo_aluno: aprovado, aprovado_por: APROVADOR }
mkdirSync(join(r.raiz, 'logs'), { recursive: true })
appendFileSync(join(r.raiz, 'logs', 'custos.jsonl'), JSON.stringify(linha) + '\n', 'utf8')
aviso(aprovado ? `Coleta ${lote} (${h8}) aprovada pelo aluno: até ${n} anúncios por até US$ ${valor}. Rode exatamente o pedido cotado, com callOptions.maxItems ${n}.` : `O aluno respondeu "${escolha}". Coleta ${lote} recusada. Não rode nada no Apify.`)
