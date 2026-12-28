#!/usr/bin/env node
// Acrescenta uma linha em <raiz>/logs/custos.jsonl (docs/contratos.md 4.10).
// Uso:
//   node registrar-custo.mjs --skill criativos:conceitos --etapa conceitos \
//     --servico claude --tipo estimativa --agente criativos:diretor-criativo \
//     --modelo sonnet --chamadas 1 --tokens-total 42000 --fonte resultado_do_agente
//   node registrar-custo.mjs --skill criativos:gerar-criativos --servico higgsfield \
//     --tipo gasto --creditos 270 --lote 2026-11-03-1
// Cotação do Higgsfield não passa por aqui: use cotacao.mjs (grava pendente) e a resposta do
// aluno no AskUserQuestion (hook aprovacao-lote.mjs grava a aprovação). Este script nunca aprova.
// Nunca inventa número: campo sem valor vira null.
import { appendFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { resolverRaiz, argumentos, agoraIso } from './lib/raiz.mjs'
import { lerCustos, APROVADOR } from './lib/creditos.mjs'

const a = argumentos()
const falhar = m => { process.stderr.write(m + '\n'); process.exit(1) }

const r = a.raiz ? { ok: true, raiz: a.raiz } : resolverRaiz()
if (!r.ok) falhar(r.mensagem)

const servicos = ['higgsfield', 'apify', 'claude']
const tipos = ['cotacao', 'gasto', 'estimativa']
const fontes = ['resultado_do_agente', 'contagem_aproximada', 'desconhecida']
if (!a.skill || !/^[a-z0-9-]+:[a-z0-9-]+$/.test(a.skill)) falhar('--skill obrigatório no formato plugin:skill')
if (!servicos.includes(a.servico)) falhar(`--servico deve ser ${servicos.join(', ')}`)
if (!tipos.includes(a.tipo)) falhar(`--tipo deve ser ${tipos.join(', ')}`)

const inteiro = (v, nome) => {
  if (v === undefined || v === null || v === true || v === 'null' || v === '') return null
  if (!/^\d+$/.test(String(v))) falhar(`${nome} precisa ser inteiro`)
  return Number(v)
}
const numero = (v, nome) => {
  if (v === undefined || v === true || v === 'null' || v === '') return null
  const n = Number(v)
  if (!Number.isFinite(n)) falhar(`${nome} precisa ser número`)
  return n
}

const linha = {
  versao: 1,
  ts: agoraIso(),
  skill: a.skill,
  etapa: a.etapa && a.etapa !== true && a.etapa !== 'null' ? a.etapa : null,
  servico: a.servico,
  tipo: a.tipo
}
if (a.servico === 'claude') {
  if (a.tipo !== 'estimativa') falhar('servico claude só aceita tipo estimativa')
  const fonte = a.fonte || 'desconhecida'
  if (!fontes.includes(fonte)) falhar(`--fonte deve ser ${fontes.join(', ')}`)
  Object.assign(linha, {
    agente: a.agente && a.agente !== true ? a.agente : null,
    modelo: a.modelo && a.modelo !== true ? a.modelo : null,
    chamadas: inteiro(a.chamadas, '--chamadas') ?? 1,
    tokens_entrada: inteiro(a['tokens-entrada'], '--tokens-entrada'),
    tokens_saida: inteiro(a['tokens-saida'], '--tokens-saida'),
    tokens_total: inteiro(a['tokens-total'], '--tokens-total'),
    valor: numero(a.valor, '--valor'),
    moeda: 'USD',
    fonte_estimativa: fonte
  })
} else {
  if (a.tipo === 'estimativa') falhar('estimativa só vale para servico claude')
  if (a.servico === 'higgsfield') {
    if (a.tipo === 'cotacao') falhar('cotação do Higgsfield se registra com cotacao.mjs; a aprovação só vem da resposta do aluno')
    if (a.skill !== 'criativos:gerar-criativos') falhar('gasto do Higgsfield só pela skill criativos:gerar-criativos')
    if (!a.lote || a.lote === true || !/^\d{4}-\d{2}-\d{2}-\d+$/.test(String(a.lote))) falhar('gasto do Higgsfield pede --lote AAAA-MM-DD-n, o mesmo da cotação aprovada')
    if (!lerCustos(r.raiz).some(c => c.servico === 'higgsfield' && c.tipo === 'cotacao' && c.lote === String(a.lote) && c.aprovado_pelo_aluno === true && c.aprovado_por === APROVADOR)) falhar(`não há cotação aprovada pelo aluno para o lote ${a.lote}`)
  }
  const creditos = inteiro(a.creditos, '--creditos')
  const valor = numero(a.valor, '--valor')
  if (a.servico === 'higgsfield' && creditos === null) falhar('higgsfield pede --creditos')
  Object.assign(linha, {
    creditos,
    valor,
    moeda: valor === null ? null : (a.moeda || 'USD'),
    aprovado_pelo_aluno: a.servico === 'higgsfield' ? true : (a.aprovado === true || a.aprovado === 'true'),
    teto_lote: inteiro(a['teto-lote'], '--teto-lote')
  })
  if (a.lote && a.lote !== true) linha.lote = String(a.lote)
}

mkdirSync(join(r.raiz, 'logs'), { recursive: true })
appendFileSync(join(r.raiz, 'logs', 'custos.jsonl'), JSON.stringify(linha) + '\n', 'utf8')
process.stdout.write(JSON.stringify({ ok: true, arquivo: join(r.raiz, 'logs', 'custos.jsonl'), linha }) + '\n')
