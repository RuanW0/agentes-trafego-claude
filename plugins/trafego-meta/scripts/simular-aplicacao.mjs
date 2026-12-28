// Ensaia a aplicação do plano sem tocar na Meta: monta, na ordem, a entrada de cada tool
// como aplicar-campanha vai mandar (com ids de mentira, só dígitos, e hash de imagem de mentira, em hexadecimal)
// e passa cada uma pelo guarda, numa cópia temporária da raiz. Nada é gravado na raiz real.
// O guarda responde "ask" (vai pedir a sua confirmação) em cada criação aceita; "deny" é recusa.
// Uso: node simular-aplicacao.mjs <raiz-do-cliente> [--servidor meta-ads]
// Sai 0 quando o guarda deixaria passar todas as chamadas.
import { spawnSync } from 'node:child_process'
import { cpSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { lerJson } from './comum.mjs'

const [raiz, ...a] = process.argv.slice(2)
if (!raiz) { console.error('Uso: node simular-aplicacao.mjs <raiz-do-cliente> [--servidor <nome>]'); process.exit(2) }
const servidor = a.includes('--servidor') ? a[a.indexOf('--servidor') + 1] : 'meta-ads'
const guarda = join(dirname(fileURLToPath(import.meta.url)), 'guarda-meta.mjs')
const plano = lerJson(join(raiz, 'trafego', 'plano.json'))

const projeto = mkdtempSync(join(tmpdir(), 'simular-'))
cpSync(resolve(raiz), join(projeto, 'fabrica'), { recursive: true, filter: f => !f.includes(`${'/'}logs${'/'}`) })
const ids = {}
let n = 1
const chamadas = []
try {
  for (const o of plano.objetos) {
    const entrada = structuredClone(o.payload)
    if (o.tipo === 'adset') entrada.campaign_id = ids[o.pai_ref]
    if (o.tipo === 'ad') { entrada.adset_id = ids[o.pai_ref]; entrada.creative = { creative_id: ids[o.criativo_ref] } }
    if (o.tipo === 'creative') {
      const arquivo = basename((o.midia || [])[0] || '')
      const spec = entrada.object_story_spec || {}
      if (/\.(mp4|mov)$/.test(arquivo) && spec.video_data) spec.video_data.video_id = String(8000000000000000 + n)
      else if (spec.link_data) spec.link_data.image_hash = n.toString(16).padStart(32, '0')
    }
    const evento = { session_id: 'simulacao', tool_use_id: `sim_${o.ref}`, cwd: projeto, hook_event_name: 'PreToolUse',
      tool_name: `mcp__${servidor}__${o.tool}`, tool_input: entrada, mcp_server: { name: servidor, source: 'user' } }
    const r = spawnSync('node', [guarda], { input: JSON.stringify(evento), env: { ...process.env, CLAUDE_PROJECT_DIR: projeto }, encoding: 'utf8' })
    let decisao = 'segue'
    let motivo = null
        if (r.status !== 0) { decisao = 'erro'; motivo = r.stderr.trim() } else if (r.stdout.trim()) {
      const s = JSON.parse(r.stdout).hookSpecificOutput
      decisao = s.permissionDecision; motivo = s.permissionDecisionReason
    }
    ids[o.ref] = String(9000000000000000 + n)
    chamadas.push({ ordem: n++, ref: o.ref, tipo: o.tipo, tool: o.tool, nome: o.nome, guarda: decisao, motivo, entrada })
  }
} finally {
  rmSync(projeto, { recursive: true, force: true })
}
// Criação aceita volta como "ask": o guarda vai pedir a confirmação do aluno em cada objeto.
const negadas = chamadas.filter(c => c.guarda !== 'ask')
console.log(JSON.stringify({ ok: !negadas.length, plano_hash: plano.hash, total: chamadas.length, negadas: negadas.length, chamadas }, null, 2))
process.exit(negadas.length ? 1 : 0)
