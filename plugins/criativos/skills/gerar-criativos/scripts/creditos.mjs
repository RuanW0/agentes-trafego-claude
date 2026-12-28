#!/usr/bin/env node
// Mostra o teto de créditos Higgsfield, o gasto do mês e se uma cotação cabe.
// Uso: node creditos.mjs --raiz <raiz> [--cotacao 120]
import { argumentos, resolverRaiz, agoraIso } from '../../../scripts/lib/raiz.mjs'
import { lerTeto, lerCustos, lerLiberacoes, gastoNoMes, liberadoSemGasto } from '../../../scripts/lib/creditos.mjs'

const a = argumentos()
const r = a.raiz ? { ok: true, raiz: a.raiz } : resolverRaiz()
const sair = (o, c = 0) => { process.stdout.write(JSON.stringify(o) + '\n'); process.exit(c) }
if (!r.ok) sair({ ok: false, motivo: r.motivo, mensagem: r.mensagem }, 1)
const t = lerTeto(r.raiz)
if (!t.ok) sair({ ok: false, ligado: false, motivo: t.motivo, mensagem: 'Sem teto de créditos válido em config/teto.json. Use /criativos:producao, que não gasta crédito.' })
const mes = agoraIso().slice(0, 7)
const custos = lerCustos(r.raiz)
const gasto = gastoNoMes(custos, mes) + liberadoSemGasto(lerLiberacoes(r.raiz), custos, mes)
const out = { ok: true, ligado: t.max_lote > 0 && t.max_mes > 0, max_lote: t.max_lote, max_mes: t.max_mes, mes, gasto_mes: gasto, restante_mes: Math.max(0, t.max_mes - gasto) }
if (a.cotacao !== undefined) {
  const c = Number(a.cotacao)
  if (!Number.isFinite(c) || c < 0) sair({ ...out, ok: false, mensagem: '--cotacao precisa ser número de créditos' }, 1)
  out.cotacao = c
  out.cabe_no_lote = c <= t.max_lote
  out.cabe_no_mes = c <= out.restante_mes
  out.pode_pedir_confirmacao = out.ligado && out.cabe_no_lote && out.cabe_no_mes
}
sair(out)
