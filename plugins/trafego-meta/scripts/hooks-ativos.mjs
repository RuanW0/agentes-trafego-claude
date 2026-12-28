// Diz só se algum arquivo de configuração do Claude Code desliga os hooks do plugin, e mais nada.
// Esses arquivos costumam ter chaves de API em "env": por isso as skills não leem com Read, só por este script.
// Uso: node hooks-ativos.mjs
// Imprime só: { "disableAllHooks": true|false, "allowManagedHooksOnly": true|false, "arquivo": "<caminho ou null>" }
// Sai 0 quando os hooks do plugin podem rodar, 1 quando algum arquivo desliga.
import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

const projeto = process.env.CLAUDE_PROJECT_DIR || process.cwd()
const usuario = process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude')
const gerenciados = process.platform === 'darwin'
  ? ['/Library/Application Support/ClaudeCode/managed-settings.json']
  : process.platform === 'win32'
    ? ['C:\\Program Files\\ClaudeCode\\managed-settings.json']
    : ['/etc/claude-code/managed-settings.json']
const arquivos = [
  ...gerenciados,
  join(usuario, 'settings.json'),
  join(projeto, '.claude', 'settings.json'),
  join(projeto, '.claude', 'settings.local.json')
]

let disableAllHooks = false
let allowManagedHooksOnly = false
let arquivo = null
for (const a of arquivos) {
  if (!existsSync(a)) continue
  let j
  try { j = JSON.parse(readFileSync(a, 'utf8')) } catch { continue }
  if (j && j.disableAllHooks === true) { disableAllHooks = true; arquivo ??= a }
  if (j && j.allowManagedHooksOnly === true) { allowManagedHooksOnly = true; arquivo ??= a }
}
console.log(JSON.stringify({ disableAllHooks, allowManagedHooksOnly, arquivo }))
process.exit(disableAllHooks || allowManagedHooksOnly ? 1 : 0)
