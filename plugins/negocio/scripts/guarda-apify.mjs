#!/usr/bin/env node
// Hook PreToolUse em toda tool do Apify (hooks/hooks.json, onFailure: block). Apify gasta credito em dolar.
// Invariante 3, contratos 4.2 e 4.10. O matcher manda para ca toda tool de servidor com "apify" no nome e
// toda tool call-actor, run-actor ou send-server-actor-request de qualquer servidor.
//   - Tools de leitura conhecidas (busca de actor, detalhes, status, dataset, log, docs): sai 0 sem imprimir.
//   - Toda outra tool e paga. So call-actor (ou run-actor) passa, e so assim:
//       conversa principal (subagente, entrada com agent_id: nega), num modo com humano (bypassPermissions, dontAsk e auto: nega);
//       teto em centavos, versao 1, confirmado, com Apify ligado; cliente ativo com slug valido no modo agencia;
//       callOptions.maxItems inteiro de 1 a 300; todo outro limite de itens da entrada no maximo igual a ele;
//       callOptions.maxTotalChargeUsd, se vier, no maximo o teto por execucao;
//       uma cotacao aprovada pelo aluno (AskUserQuestion, hook aprovacao-apify) nos ultimos 60 minutos, ainda sem
//       gasto, com o mesmo hash de actor, URLs e quantidade; valor dentro do teto por execucao e do que resta no mes.
//     Passando tudo: "ask", com o lote, os itens e o valor na tela.
// So modulos nativos do Node. Nunca le nem imprime token.
import { join } from 'node:path'
import { readFileSync } from 'node:fs'
import { lerEntrada, negar, perguntar, seguir, projeto, raizCliente, deSubagente, varrer, lerJsonl, hashPedidoApify, MODOS_SEM_HUMANO, APROVADOR, dolares } from './lib/hooks.mjs'

const LIMITE_ITENS = 300
const JANELA_MIN = 60
const LEITURA = ['search-actors', 'fetch-actor-details', 'get-actor-run', 'get-actor-run-list', 'get-actor-log', 'get-dataset', 'get-dataset-items', 'get-dataset-schema',
  'get-key-value-store', 'get-key-value-store-keys', 'get-key-value-store-record', 'search-apify-docs', 'fetch-apify-docs', 'fetch-actor-mcp-tool-list', 'get-actor-output', 'get-html-skeleton']
const PAGAS_OK = ['call-actor', 'run-actor']
const N = ' Nada foi executado no Apify.'
const nao = (m) => negar(m + N)

const e = lerEntrada('Não consegui ler o pedido ao Apify.' + N)
const toolCurta = String(e.tool_name || '').split('__').pop().toLowerCase().replace(/_/g, '-')
if (LEITURA.includes(toolCurta)) seguir()

if (deSubagente(e)) nao('Apify só roda na conversa principal, com você confirmando. Um subagente pediu e foi negado.')
if (MODOS_SEM_HUMANO.includes(e.permission_mode)) nao(`Neste modo (${e.permission_mode}) ninguém confirma o gasto. Saia desse modo para rodar o Apify.`)
if (!PAGAS_OK.includes(toolCurta)) nao(`A tool ${toolCurta} roda um actor pago sem o limite que este plugin exige. Use call-actor com callOptions.maxItems, depois da cotação de /negocio:anuncios-apify.`)

const base = projeto(e)
const r = raizCliente(base)
if (!r.ok) nao(r.motivo)
let teto
try { teto = JSON.parse(readFileSync(join(r.raiz, 'config', 'teto.json'), 'utf8')) } catch { nao('Não achei o teto em config/teto.json. Digite /negocio:diagnostico teto para configurar.') }
if (!teto || teto.versao !== 1 || teto.unidade !== 'centavos' || teto.confirmado_por_humano !== true) nao('O teto não tem versao 1, não está em centavos ou não foi confirmado por você. Digite /negocio:diagnostico teto.')
const maxExec = teto.apify && teto.apify.usd_centavos_max_execucao
const maxMes = teto.apify && teto.apify.usd_centavos_max_mes
if (!Number.isInteger(maxExec) || maxExec <= 0 || !Number.isInteger(maxMes) || maxMes <= 0) nao('O Apify está desligado no seu teto (0 por execução ou por mês). Para ligar, digite /negocio:diagnostico teto e defina os dois valores.')

// leitura da entrada: callOptions, limites de itens, teto de cobranca, actor e URLs
const ent = e.tool_input || {}
const ITENS = /^(maxitems|max-items|max_items|resultslimit|results-limit|results_limit|maxresults|max_results|limit|count|maxadsperpage|max_ads|maxrequestspercrawl|maxresultsperquery|maxpages)$/i
const opcoes = []; const itens = []; const cobranca = []; const urls = []
let actor = null
varrer(ent, (k, v, c) => {
  if (/^calloptions$/i.test(k) && v && typeof v === 'object') opcoes.push(v)
  else if (ITENS.test(k) && v !== null && v !== undefined) itens.push({ c, n: Number(v) })
  else if (/^(maxtotalchargeusd|max_total_charge_usd)$/i.test(k)) cobranca.push(Number(v))
  else if (/^(actor|actorid|actor_id|actorname)$/i.test(k) && typeof v === 'string' && !actor) actor = v
  else if (/^url$/i.test(k) && typeof v === 'string' && /(^|\.)starturls\.\d+\.url$/i.test(c)) urls.push(v)
  else if (/^starturls$/i.test(k) && Array.isArray(v)) v.filter((x) => typeof x === 'string').forEach((x) => urls.push(x))
})
if (opcoes.length !== 1) nao('Falta callOptions com maxItems (o limite que o Apify cobra). Peça no máximo ' + LIMITE_ITENS + ' itens.')
const q = Number(opcoes[0].maxItems)
if (!Number.isInteger(q) || q < 1 || q > LIMITE_ITENS) nao(`callOptions.maxItems precisa ser inteiro de 1 a ${LIMITE_ITENS}.`)
const fora = itens.filter((x) => !Number.isInteger(x.n) || x.n < 1 || x.n > q)
if (fora.length) nao(`O limite ${fora[0].c} (${fora[0].n}) não pode passar de callOptions.maxItems (${q}) e precisa ser inteiro.`)
if (cobranca.some((n) => !Number.isFinite(n) || n <= 0 || Math.round(n * 100) > maxExec)) nao(`O teto de cobrança pedido passa do seu teto por execução (${dolares(maxExec)}).`)
if (!actor) nao('Não achei o actor no pedido.')
if (!urls.length) nao('Não achei as URLs de partida (startUrls) no pedido.')

// cotacao aprovada pelo aluno, recente, sem gasto, com o mesmo pedido
const custos = lerJsonl(join(r.raiz, 'logs', 'custos.jsonl'))
const agora = Date.now()
const hash = hashPedidoApify(actor, urls, q)
const gastos = custos.filter((c) => c.servico === 'apify' && c.tipo === 'gasto')
const usados = new Set(gastos.map((c) => c.lote).filter(Boolean))
const aprov = custos.filter((c) => c.servico === 'apify' && c.tipo === 'cotacao' && c.aprovado_pelo_aluno === true && c.aprovado_por === APROVADOR &&
  c.hash_lote === hash && Number(c.quantidade) === q && !usados.has(c.lote) && agora - Date.parse(c.ts) <= JANELA_MIN * 60000 && agora - Date.parse(c.ts) >= 0).pop()
if (!aprov) nao(`Não achei uma cotação aprovada por você nos últimos ${JANELA_MIN} minutos para este mesmo pedido (actor, URLs e ${q} itens). Digite /negocio:anuncios-apify para cotar de novo.`)
const valor = Math.round(Number(aprov.valor) * 100)
if (!Number.isInteger(valor) || valor <= 0 || valor > maxExec) nao(`A cotação aprovada (${dolares(valor)}) passa do teto por execução (${dolares(maxExec)}).`)
const hoje = new Date()
const mes = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}`
const gastoMes = gastos.filter((c) => String(c.ts || '').slice(0, 7) === mes).reduce((s, c) => s + Math.round(Number(c.valor || 0) * 100), 0)
if (gastoMes + valor > maxMes) nao(`Com esta coleta o mês passaria do teto: já gasto ${dolares(gastoMes)}, cotação ${dolares(valor)}, teto do mês ${dolares(maxMes)}.`)

perguntar(`Apify: coleta ${aprov.lote}, até ${q} itens, cotada em ${dolares(valor)}. Teto por execução ${dolares(maxExec)}; depois desta, sobram ${dolares(maxMes - gastoMes - valor)} no mês. Confirme só se foi você que aprovou esta cotação.`)
