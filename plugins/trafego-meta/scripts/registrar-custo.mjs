// Acrescenta uma linha de estimativa de uso de modelo em logs/custos.jsonl (docs/contratos.md, 4.10).
// Uso: node registrar-custo.mjs <raiz> --skill <plugin:skill> --agente <plugin:agente> --modelo <alias>
//        [--etapa <id>] [--chamadas N] [--tokens N] [--fonte resultado_do_agente|contagem_aproximada|desconhecida]
// Nunca inventa número: sem --tokens grava null e fonte "desconhecida".
import { appendFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { agoraIso } from './comum.mjs'

const [raiz, ...a] = process.argv.slice(2)
const opt = n => { const i = a.indexOf('--' + n); return i > -1 ? a[i + 1] : null }
if (!raiz || !opt('skill') || !opt('modelo')) { console.error('Uso: node registrar-custo.mjs <raiz> --skill <s> --agente <a> --modelo <m> [--etapa] [--chamadas] [--tokens] [--fonte]'); process.exit(2) }
const tokens = opt('tokens') && /^[0-9]+$/.test(opt('tokens')) ? Number(opt('tokens')) : null
const linha = {
  versao: 1, ts: agoraIso(), skill: opt('skill'), etapa: opt('etapa'), servico: 'claude', tipo: 'estimativa',
  agente: opt('agente'), modelo: opt('modelo'), chamadas: Number(opt('chamadas') || 1),
  tokens_entrada: null, tokens_saida: null, tokens_total: tokens, valor: null, moeda: 'USD',
  fonte_estimativa: tokens === null ? 'desconhecida' : (opt('fonte') || 'contagem_aproximada')
}
mkdirSync(join(raiz, 'logs'), { recursive: true })
appendFileSync(join(raiz, 'logs', 'custos.jsonl'), JSON.stringify(linha) + '\n')
console.log(JSON.stringify({ ok: true, linha }))
