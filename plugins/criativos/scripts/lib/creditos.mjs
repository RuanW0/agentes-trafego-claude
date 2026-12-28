// Lê o teto de créditos (config/teto.json, contrato 4.2), o gasto do mês e as cotações
// (logs/custos.jsonl, 4.10) e o que o guarda já liberou (logs/guarda-higgsfield.jsonl, 4.10.2).
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'

export const JANELA_MS = 3 * 3600 * 1000
export const SKILL_PAGA = 'criativos:gerar-criativos'
export const APROVADOR = 'aluno:AskUserQuestion'

export function lerTeto(raiz) {
  const arq = join(raiz, 'config', 'teto.json')
  if (!existsSync(arq)) return { ok: false, motivo: 'teto_ausente' }
  let t
  try { t = JSON.parse(readFileSync(arq, 'utf8')) } catch { return { ok: false, motivo: 'teto_ilegivel' } }
  if (!t || typeof t !== 'object') return { ok: false, motivo: 'teto_ilegivel' }
  if (t.versao !== 1) return { ok: false, motivo: 'teto_versao' }
  if (t.confirmado_por_humano !== true) return { ok: false, motivo: 'teto_sem_confirmacao' }
  const c = t.creditos || {}
  const lote = Number(c.higgsfield_max_lote); const mes = Number(c.higgsfield_max_mes)
  if (!Number.isInteger(lote) || !Number.isInteger(mes) || lote < 0 || mes < 0) return { ok: false, motivo: 'teto_creditos_invalido' }
  return { ok: true, max_lote: lote, max_mes: mes, cliente: t.cliente ?? null }
}

// Linhas na ordem do arquivo; cada uma ganha o índice "_i" para desempate.
export function lerJsonl(arq) {
  if (!existsSync(arq)) return []
  const out = []
  readFileSync(arq, 'utf8').split('\n').forEach((l, i) => {
    if (!l.trim()) return
    try { const j = JSON.parse(l); if (j && j.versao === 1) out.push({ ...j, _i: i }) } catch { /* linha ruim é ignorada */ }
  })
  return out
}
export const lerCustos = raiz => lerJsonl(join(raiz, 'logs', 'custos.jsonl'))
export const lerLiberacoes = raiz => lerJsonl(join(raiz, 'logs', 'guarda-higgsfield.jsonl'))

export function gastoNoMes(custos, mes) {
  return custos.filter(c => c.servico === 'higgsfield' && c.tipo === 'gasto' && String(c.ts || '').startsWith(mes)).reduce((s, c) => s + (Number(c.creditos) || 0), 0)
}

// Créditos já liberados pelo guarda no mês e ainda sem linha "gasto" do mesmo lote.
// Conta como gasto para o teto do mês: o guarda não espera o modelo registrar o gasto.
export function liberadoSemGasto(liberacoes, custos, mes) {
  const comGasto = new Set(custos.filter(c => c.servico === 'higgsfield' && c.tipo === 'gasto' && c.lote).map(c => c.lote))
  return liberacoes.filter(l => l.decisao === 'ask' && String(l.ts || '').startsWith(mes) && !comGasto.has(l.lote)).reduce((s, l) => s + (Number(l.creditos) || 0), 0)
}

// Última cotação Higgsfield do arquivo (de qualquer estado), pela ordem das linhas.
// Regras: (1) a última precisa estar aprovada pelo aluno pelo hook de AskUserQuestion;
// (2) feita pela skill paga; (3) nas últimas 3 h; (4) lote sem linha "gasto" depois dela.
export function cotacaoValida(custos, agoraMs, janelaMs = JANELA_MS) {
  const cots = custos.filter(c => c.servico === 'higgsfield' && c.tipo === 'cotacao').sort((x, y) => x._i - y._i)
  const ult = cots.at(-1)
  if (!ult) return { ok: false, motivo: 'Não há cotação do Higgsfield em logs/custos.jsonl. A skill precisa cotar e pedir o seu "sim" antes de gerar.' }
  if (ult.aprovado_pelo_aluno !== true) return { ok: false, motivo: 'A cotação mais recente não foi aprovada por você (ou foi recusada). Nenhuma cotação anterior vale depois dela.' }
  if (ult.aprovado_por !== APROVADOR) return { ok: false, motivo: 'A aprovação da cotação não veio da sua resposta na pergunta da skill. Só a sua resposta "Sim, gerar este lote" vale.' }
  if (ult.skill !== SKILL_PAGA) return { ok: false, motivo: `A cotação não foi feita pela skill ${SKILL_PAGA}.` }
  if (!ult.hash_lote || !Array.isArray(ult.pecas) || !ult.pecas.length) return { ok: false, motivo: 'A cotação aprovada não tem as peças com hash. Faça uma cotação nova.' }
  const ms = Date.parse(ult.ts)
  if (!Number.isFinite(ms) || agoraMs - ms > janelaMs || agoraMs - ms < -60000) return { ok: false, motivo: 'A cotação aprovada tem mais de 3 horas. Faça uma cotação nova.' }
  const gastoDepois = custos.some(c => c.servico === 'higgsfield' && c.tipo === 'gasto' && c.lote === ult.lote && c._i > ult._i)
  if (gastoDepois) return { ok: false, motivo: `O lote ${ult.lote} já foi gerado e registrado. Cada lote vale uma vez. Faça uma cotação nova.` }
  return { ok: true, cotacao: ult }
}

// Pendente mais recente (aprovado false, sem aprovado_por) com o hash do lote.
export function cotacaoPendente(custos, hash8) {
  const cots = custos.filter(c => c.servico === 'higgsfield' && c.tipo === 'cotacao').sort((x, y) => x._i - y._i)
  const ult = cots.at(-1)
  if (!ult || ult.aprovado_pelo_aluno === true || ult.aprovado_por) return null
  return String(ult.hash_lote || '').startsWith(hash8) ? ult : null
}
