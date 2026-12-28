// Grava "fontes" (vereditos de mídia e conversa), "checks", "totais" e "hash" em trafego/plano.json
// (docs/contratos.md, 4.4 e 4.4.1). Só planejar-campanha usa.
// Uso: node gravar-plano.mjs <raiz-do-cliente>
// Sai 0 quando todos os checks passam, 1 quando algum falha (o hash é gravado do mesmo jeito), 2 quando não consegue ler.
// A saída traz também "midia_que_falta": as linhas de criativos/vereditos-midia.csv sem arquivo em criativos/midia/,
// para a seção "Mídia que falta" do plano.md.
import { existsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { CONVERSA, VEREDITOS_MIDIA, conferir, destinoComConversa, destinoDoPerfil, hashPlano, midiaQueFalta } from './checks-plano.mjs'

const [raiz] = process.argv.slice(2)
if (!raiz) { console.error('Uso: node gravar-plano.mjs <raiz-do-cliente>'); process.exit(2) }
let r
try { r = conferir(raiz) } catch (e) { console.error(`Não consegui ler o plano ou o teto: ${e.message}`); process.exit(2) }
const { plano } = r
// fontes: vereditos de mídia sempre; conversa quando o destino do perfil é whatsapp ou formulario_instantaneo e o arquivo existe.
const fontes = { ...(plano.fontes && typeof plano.fontes === 'object' ? plano.fontes : {}), vereditos_midia: VEREDITOS_MIDIA }
if (destinoComConversa(destinoDoPerfil(raiz)) && existsSync(join(raiz, CONVERSA))) fontes.conversa = CONVERSA
else delete fontes.conversa
plano.fontes = fontes
plano.totais = r.totais
plano.checks = r.checks
plano.hash = hashPlano(plano)
writeFileSync(join(raiz, 'trafego', 'plano.json'), JSON.stringify(plano, null, 2) + '\n')
console.log(JSON.stringify({ ok: r.ok, hash: plano.hash, hash_bate: true, totais: r.totais, checks: r.checks, midia_que_falta: midiaQueFalta(raiz) }, null, 2))
process.exit(r.ok ? 0 : 1)
