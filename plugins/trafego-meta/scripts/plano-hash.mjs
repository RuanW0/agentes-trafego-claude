// Hash do plano (docs/contratos.md, 4.4.1). Referência para skill, guarda e conferência humana.
// Uso:
//   node plano-hash.mjs <plano.json>             imprime o hash calculado
//   node plano-hash.mjs <plano.json> --conferir  sai 0 se o campo "hash" bate, 1 se não bate
// Conferência no terminal, sem este script: jq -cjS 'del(.hash, .gerado_em)' plano.json | shasum -a 256
import { hashPlano, lerJson } from './comum.mjs'

const [arquivo, opcao] = process.argv.slice(2)
if (!arquivo) {
  console.error('Uso: node plano-hash.mjs <plano.json> [--conferir]')
  process.exit(2)
}
let plano
try { plano = lerJson(arquivo) } catch (e) {
  console.error(`Não consegui ler ${arquivo}: ${e.message}`)
  process.exit(2)
}
const calculado = hashPlano(plano)
if (opcao === '--conferir') {
  const ok = plano.hash === calculado
  console.log(JSON.stringify({ ok, hash_no_arquivo: plano.hash ?? null, hash_calculado: calculado }))
  process.exit(ok ? 0 : 1)
}
console.log(calculado)
