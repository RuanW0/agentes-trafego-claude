#!/usr/bin/env node
// Registra a cotação de um lote do Higgsfield como PENDENTE em logs/custos.jsonl (contrato 4.10.1).
// Calcula o sha256 de cada peça e o hash do lote, confere o teto e devolve a pergunta exata
// que a skill faz ao aluno com AskUserQuestion. Só o hook aprovacao-lote.mjs marca a cotação
// como aprovada, a partir da resposta do aluno. Este script nunca aprova.
// Uso: node cotacao.mjs --raiz <raiz> --pecas <arquivo.json>
//      node cotacao.mjs --raiz <raiz> --pecas -        (lê o JSON da entrada padrão)
// pecas: [{"tool":"generate_video","params":{...mesmos params da cotação, sem get_cost...},"creditos":270,"arquivo":"c01-9x16-1.mp4"}]
import { readFileSync, appendFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { argumentos, resolverRaiz, agoraIso } from './lib/raiz.mjs'
import { lerTeto, lerCustos, lerLiberacoes, gastoNoMes, liberadoSemGasto, SKILL_PAGA } from './lib/creditos.mjs'
import { tipoPeca, lerParams, hashPeca, hashLote } from './lib/hash.mjs'

const a = argumentos()
const sair = (o, c = 0) => { process.stdout.write(JSON.stringify(o) + '\n'); process.exit(c) }
const r = a.raiz && a.raiz !== true ? { ok: true, raiz: a.raiz } : resolverRaiz()
if (!r.ok) sair({ ok: false, mensagem: r.mensagem }, 1)
if (!a.pecas || a.pecas === true) sair({ ok: false, mensagem: 'use --pecas <arquivo.json> ou --pecas -' }, 1)
let lista
try { lista = JSON.parse(readFileSync(a.pecas === '-' ? 0 : a.pecas, 'utf8')) } catch { sair({ ok: false, mensagem: 'JSON das peças ilegível' }, 1) }
if (!Array.isArray(lista) || !lista.length || lista.length > 24) sair({ ok: false, mensagem: 'as peças precisam ser uma lista de 1 a 24 itens' }, 1)

const pecas = []
for (const [i, p] of lista.entries()) {
  const tipo = tipoPeca(p && p.tool)
  const params = lerParams(p && p.params)
  const cred = Number(p && p.creditos)
  if (!tipo || !params) sair({ ok: false, mensagem: `peça ${i + 1}: falta tool ou params` }, 1)
  if (!Number.isInteger(cred) || cred < 0) sair({ ok: false, mensagem: `peça ${i + 1}: creditos precisa ser inteiro, como a cotação devolveu` }, 1)
  if (params.get_cost === true && !/^generate_(image|video)$/.test(tipo)) sair({ ok: false, mensagem: `peça ${i + 1}: get_cost só existe em generate_image e generate_video` }, 1)
  pecas.push({ tipo, hash: hashPeca(tipo, params), creditos: cred, arquivo: p.arquivo ? String(p.arquivo) : null })
}
const total = pecas.reduce((s, p) => s + p.creditos, 0)

const t = lerTeto(r.raiz)
if (!t.ok) sair({ ok: false, motivo: t.motivo, mensagem: 'Sem teto de créditos válido em config/teto.json. Só a produção sem custo (/criativos:producao) está disponível.' }, 1)
const custos = lerCustos(r.raiz)
const agora = agoraIso(); const mes = agora.slice(0, 7)
const usado = gastoNoMes(custos, mes) + liberadoSemGasto(lerLiberacoes(r.raiz), custos, mes)
const restante = Math.max(0, t.max_mes - usado)
if (total > t.max_lote || total > restante) sair({ ok: false, cabe_no_lote: total <= t.max_lote, cabe_no_mes: total <= restante, creditos: total, max_lote: t.max_lote, restante_mes: restante, mensagem: 'O lote passa do teto. Proponha um lote menor e cote de novo. Não peça confirmação.' }, 1)

const hoje = agora.slice(0, 10)
const n = custos.filter(c => c.servico === 'higgsfield' && c.tipo === 'cotacao' && String(c.lote || '').startsWith(hoje + '-')).map(c => Number(String(c.lote).split('-').pop()) || 0).reduce((m, x) => Math.max(m, x), 0) + 1
const lote = `${hoje}-${n}`
const hl = hashLote(lote, pecas)
const linha = { versao: 1, ts: agora, skill: SKILL_PAGA, etapa: null, servico: 'higgsfield', tipo: 'cotacao', creditos: total, valor: null, moeda: null, aprovado_pelo_aluno: false, aprovado_por: null, teto_lote: t.max_lote, lote, hash_lote: hl, pecas }
mkdirSync(join(r.raiz, 'logs'), { recursive: true })
appendFileSync(join(r.raiz, 'logs', 'custos.jsonl'), JSON.stringify(linha) + '\n', 'utf8')
const h8 = hl.slice(0, 8)
sair({ ok: true, lote, hash_lote: hl, hash8: h8, creditos: total, pecas: pecas.length, max_lote: t.max_lote, restante_mes: restante,
  pergunta: `Gerar o lote ${lote} (${h8}) de ${pecas.length} peça${pecas.length > 1 ? 's' : ''} por ${total} créditos?`,
  opcoes: ['Sim, gerar este lote', 'Não'] })
