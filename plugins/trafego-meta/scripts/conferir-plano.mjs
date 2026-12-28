// Confere trafego/plano.json contra o teto, a copy aprovada e a mídia (docs/contratos.md, 4.4 e 8.2). Só lê.
// Uso: node conferir-plano.mjs <raiz-do-cliente>
// Sai 0 quando todos os checks passam e o hash do arquivo bate, 1 quando algo falha, 2 quando não consegue ler.
// Para gravar checks, totais e hash, quem roda é planejar-campanha, com scripts/gravar-plano.mjs.
import { conferir, hashPlano, midiaQueFalta } from './checks-plano.mjs'

const [raiz] = process.argv.slice(2)
if (!raiz) { console.error('Uso: node conferir-plano.mjs <raiz-do-cliente>'); process.exit(2) }
let r
try { r = conferir(raiz) } catch (e) { console.error(`Não consegui ler o plano ou o teto: ${e.message}`); process.exit(2) }
const hashAtual = hashPlano(r.plano)
const hashBate = r.plano.hash === hashAtual
const checksGravadosOk = Array.isArray(r.plano.checks) && r.plano.checks.length > 0 && r.plano.checks.every(c => c.ok === true)
console.log(JSON.stringify({ ok: r.ok && hashBate && checksGravadosOk, hash: hashAtual, hash_bate: hashBate, totais: r.totais, checks: r.checks, midia_que_falta: midiaQueFalta(raiz) }, null, 2))
process.exit(r.ok && hashBate && checksGravadosOk ? 0 : 1)
