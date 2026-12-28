// Guarda de arquivos do plugin trafego-meta (docs/contratos.md, 8.7).
// Roda como hook PreToolUse em Write, Edit, MultiEdit, NotebookEdit, Bash e PowerShell, em qualquer layout.
// Uma regra só: nega escrita em fabrica/**/logs/acoes.jsonl, por arquivo ou citado num comando de terminal,
// porque só o guarda de dinheiro (guarda-meta.mjs) escreve nesse log.
// Qualquer outro arquivo: sai calado, sem log. Os arquivos de config/ e logs/custos.jsonl têm outro dono,
// o guarda-config do plugin negocio (contratos 6.1), e este guarda não repete as regras dele.
// Se este script falhar, a escrita segue (onFailure: continue): sem Node, o guarda de dinheiro já bloqueia
// toda escrita na Meta.
import { readFileSync } from 'node:fs'
import { isAbsolute, join, normalize } from 'node:path'

function negar (motivo) {
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: motivo }
  }))
  process.exit(0)
}

const partes = p => normalize(p).split(/[\\/]+/)
function ehLogDoGuarda (p) {
  const s = partes(p)
  return s.at(-1) === 'acoes.jsonl' && s.at(-2) === 'logs' && s.includes('fabrica')
}

let evento
try { evento = JSON.parse(readFileSync(0, 'utf8')) } catch { process.exit(0) }
if (!evento || typeof evento !== 'object') process.exit(0)
const tool = String(evento.tool_name || '')
const entrada = evento.tool_input && typeof evento.tool_input === 'object' ? evento.tool_input : {}
const projeto = process.env.CLAUDE_PROJECT_DIR || evento.cwd || process.cwd()

try {
  if (tool === 'Bash' || tool === 'PowerShell') {
    if (/acoes\.jsonl/i.test(String(entrada.command || ''))) {
      negar('Comando de terminal que cita logs/acoes.jsonl está bloqueado: só o guarda de dinheiro escreve nesse log. Para ler, use a leitura de arquivo (Read). Nada foi feito.')
    }
    process.exit(0)
  }

  const caminhoBruto = entrada.file_path ?? entrada.notebook_path
  if (typeof caminhoBruto !== 'string' || !caminhoBruto) process.exit(0)
  const caminho = isAbsolute(caminhoBruto) ? caminhoBruto : join(projeto, caminhoBruto)
  if (ehLogDoGuarda(caminho)) {
    negar('Só o guarda de dinheiro escreve em logs/acoes.jsonl. Nenhuma skill nem agente grava nesse arquivo. Nada foi gravado.')
  }
} catch {
  // Na dúvida sobre o log do guarda, nega; o resto segue.
  const alvo = String(entrada.file_path ?? entrada.notebook_path ?? entrada.command ?? '')
  if (/acoes\.jsonl/.test(alvo)) negar('O guarda de arquivos não conseguiu ler este pedido, que cita logs/acoes.jsonl. Só o guarda de dinheiro escreve nesse log. Nada foi gravado.')
}
process.exit(0)
