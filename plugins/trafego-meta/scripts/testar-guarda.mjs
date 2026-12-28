// Prova os guardas sem conta da Meta e sem o Claude Code:
// 1. os casos de scripts/casos-guarda.json contra scripts/guarda-meta.mjs e scripts/guarda-arquivos.mjs,
//    no layout de um negócio só (fabrica/) e, com "layout": "agencia", no layout de agência
//    (fabrica/clientes/ingles-destravado/ e fabrica/config/cliente-ativo.json, contratos 2.2), montado aqui
//    a partir do mesmo caso fictício;
// 2. a lista oficial de tools do Meta Ads MCP (scripts/tools-meta.json) contra o matcher de hooks/hooks.json
//    e contra o guarda: toda escrita casa o matcher e é negada ou pede confirmação; toda leitura passa calada.
// 3. o plano e o piloto com as imagens montadas (testar-piloto.mjs).
// Uso: node testar-guarda.mjs        Sai 0 quando todos passam.
import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const aqui = dirname(fileURLToPath(import.meta.url))
const guardas = { meta: join(aqui, 'guarda-meta.mjs'), arquivos: join(aqui, 'guarda-arquivos.mjs') }
const exemplo = resolve(aqui, '..', 'exemplos', 'ingles-destravado', 'fabrica')
const { casos } = JSON.parse(readFileSync(join(aqui, 'casos-guarda.json'), 'utf8'))
const ganchos = JSON.parse(readFileSync(resolve(aqui, '..', 'hooks', 'hooks.json'), 'utf8')).hooks.PreToolUse
const oficiais = JSON.parse(readFileSync(join(aqui, 'tools-meta.json'), 'utf8'))

const porCaminho = (obj, caminho, valor) => {
  const partes = caminho.split('.')
  let alvo = obj
  for (const p of partes.slice(0, -1)) alvo = alvo[p]
  alvo[partes.at(-1)] = valor
}

function rodar (guarda, projeto, evento, bruto) {
  const r = spawnSync('node', [guarda], { input: bruto ?? JSON.stringify(evento), env: { ...process.env, CLAUDE_PROJECT_DIR: projeto }, encoding: 'utf8' })
  if (r.status !== 0) return { decisao: `erro (saída ${r.status})`, motivo: r.stderr.trim() }
  if (!r.stdout.trim()) return { decisao: 'segue', motivo: '' }
  const out = JSON.parse(r.stdout).hookSpecificOutput
  return { decisao: out.permissionDecision, motivo: out.permissionDecisionReason }
}

let falhas = 0
let total = 0
const resultado = (ok, texto) => { total++; if (!ok) falhas++; console.log(`${ok ? 'PASSOU' : 'FALHOU'} ${texto}`) }

// Monta a pasta do caso: fabrica/ (um negócio) ou fabrica/clientes/<slug>/ com o cliente ativo (agência).
// Devolve a raiz do cliente, onde ficam o plano, o teto e o log.
function montar (c, projeto) {
  if (c.projeto_vazio) return join(projeto, 'fabrica')
  if (c.layout !== 'agencia') {
    cpSync(exemplo, join(projeto, 'fabrica'), { recursive: true })
    return join(projeto, 'fabrica')
  }
  const raiz = join(projeto, 'fabrica', 'clientes', SLUG_AGENCIA)
  cpSync(exemplo, raiz, { recursive: true })
  mkdirSync(join(projeto, 'fabrica', 'config'), { recursive: true })
  if (!c.sem_cliente_ativo) {
    const ativo = { versao: 1, slug: c.cliente_ativo || SLUG_AGENCIA, trocado_em: '2026-11-03T09:00:00-03:00' }
    writeFileSync(join(projeto, 'fabrica', 'config', 'cliente-ativo.json'), JSON.stringify(ativo) + '\n')
  }
  return raiz
}
const SLUG_AGENCIA = 'ingles-destravado'
const lista = v => v === undefined ? [] : Array.isArray(v) ? v : [v]

for (const c of casos) {
  const projeto = mkdtempSync(join(tmpdir(), 'guarda-'))
  try {
    const raizCaso = montar(c, projeto)
    const caminhoPlano = join(raizCaso, 'trafego', 'plano.json')
    const caminhoTeto = join(raizCaso, 'config', 'teto.json')
    if (c.editar_plano) {
      const plano = JSON.parse(readFileSync(caminhoPlano, 'utf8'))
      for (const [k, v] of Object.entries(c.editar_plano)) porCaminho(plano, k, v)
      writeFileSync(caminhoPlano, JSON.stringify(plano, null, 2))
    }
    if (c.editar_teto) {
      const teto = JSON.parse(readFileSync(caminhoTeto, 'utf8'))
      Object.assign(teto, c.editar_teto)
      writeFileSync(caminhoTeto, JSON.stringify(teto, null, 2))
    }
    if (c.remover_teto) rmSync(caminhoTeto)
    let entrada = c.entrada ? structuredClone(c.entrada) : null
    if (c.do_plano) {
      const plano = JSON.parse(readFileSync(join(exemplo, 'trafego', 'plano.json'), 'utf8'))
      entrada = structuredClone(plano.objetos.find(o => o.ref === c.do_plano).payload)
    }
    for (const k of c.remover || []) delete entrada[k]
    Object.assign(entrada || {}, c.mudar || {})
    for (const [k, v] of Object.entries(c.mudar_caminho || {})) porCaminho(entrada, k, v)
    if ('tool_input_bruto' in c) entrada = c.tool_input_bruto
    const evento = { session_id: 'teste', tool_use_id: `toolu_${c.nome}`, cwd: projeto, hook_event_name: 'PreToolUse',
      permission_mode: 'default', tool_name: c.tool, tool_input: entrada, mcp_server: { name: 'meta-ads', source: 'user' }, ...(c.evento_extra || {}) }
    for (const k of c.remover_do_evento || []) delete evento[k]
    const guarda = guardas[c.guarda || 'meta']
    const { decisao, motivo } = rodar(guarda, projeto, evento, c.bruto)

    const log = join(raizCaso, 'logs', 'acoes.jsonl')
    const textoLog = existsSync(log) ? readFileSync(log, 'utf8') : ''
    let regra = null
    const minha = textoLog.trim().split('\n').filter(Boolean).map(l => { try { return JSON.parse(l) } catch { return {} } }).find(l => l.tool_use_id === `toolu_${c.nome}`)
    if (minha) regra = minha.regra
    // Guarda de arquivos e leitura não gravam log; sem pasta fabrica/ não há onde gravar.
    const semLogEsperado = c.sem_log || c.guarda === 'arquivos' || c.projeto_vazio || c.bruto
    const logou = semLogEsperado ? !minha : !!minha
    const vazou = (c.log_sem || []).filter(s => textoLog.includes(s))
    const faltouNoLog = minha ? lista(c.log_contem).filter(s => !JSON.stringify(minha).includes(s)) : lista(c.log_contem)
    const faltouNoMotivo = lista(c.esperado.motivo_contem).filter(s => !motivo.includes(s))
    // Sem log (sem pasta onde gravar), a regra é conferida pelo texto do motivo (motivo_contem).
    const regraOk = !c.esperado.regra || regra === c.esperado.regra || (semLogEsperado && !minha)
    const criou = lista(c.nao_cria).filter(rel => existsSync(join(projeto, rel)))
    const ok = decisao === c.esperado.decisao && regraOk && logou && !vazou.length && !faltouNoLog.length && !faltouNoMotivo.length && !criou.length
    const porque = [`esperado ${c.esperado.decisao}${c.esperado.regra ? '/' + c.esperado.regra : ''}`, `log ${logou ? 'ok' : 'errado'}`]
    if (vazou.length) porque.push('vazou no log: ' + vazou.join(', '))
    if (faltouNoLog.length) porque.push('faltou no log: ' + faltouNoLog.join(', '))
    if (faltouNoMotivo.length) porque.push('motivo sem: ' + faltouNoMotivo.map(s => `"${s}"`).join(', '))
    if (criou.length) porque.push('criou pasta: ' + criou.join(', '))
    resultado(ok, `${c.nome}: ${decisao}${regra ? '/' + regra : ''}${ok ? '' : ` (${porque.join('; ')})`}${motivo ? ` | ${motivo}` : ''}`)
  } finally {
    rmSync(projeto, { recursive: true, force: true })
  }
}

// Lista oficial contra o matcher e o guarda.
const matcherMeta = ganchos.find(g => g.hooks.some(h => (h.args || []).some(a => a.endsWith('guarda-meta.mjs'))))
const re = new RegExp(matcherMeta.matcher)
const projeto = mkdtempSync(join(tmpdir(), 'guarda-lista-'))
try {
  cpSync(exemplo, join(projeto, 'fabrica'), { recursive: true })
  const naoCasam = []
  const escritaQuePassa = []
  const leituraBarrada = []
  for (const nome of [...oficiais.escrita, ...oficiais.leitura]) {
    for (const servidor of ['meta-ads', 'claude_ai_Meta_Ads']) {
      const tool = `mcp__${servidor}__${nome}`
      const escrita = oficiais.escrita.includes(nome)
      if (escrita && !re.test(tool)) naoCasam.push(tool)
      const { decisao } = rodar(guardas.meta, projeto, { session_id: 'lista', tool_use_id: `lista_${nome}`, cwd: projeto, permission_mode: 'default', tool_name: tool, tool_input: {} })
      if (escrita && decisao === 'segue') escritaQuePassa.push(tool)
      if (!escrita && decisao !== 'segue') leituraBarrada.push(`${tool}: ${decisao}`)
    }
  }
  resultado(!naoCasam.length, `matcher_pega_toda_escrita_oficial: ${oficiais.escrita.length} tools de escrita${naoCasam.length ? '; fora do matcher: ' + naoCasam.join(', ') : ''}`)
  resultado(!escritaQuePassa.length, `guarda_barra_toda_escrita_oficial${escritaQuePassa.length ? ': passaram ' + escritaQuePassa.join(', ') : ''}`)
  resultado(!leituraBarrada.length, `guarda_deixa_passar_toda_leitura_oficial: ${oficiais.leitura.length} tools de leitura${leituraBarrada.length ? '; barradas ' + leituraBarrada.join(', ') : ''}`)
} finally {
  rmSync(projeto, { recursive: true, force: true })
}

// Plano e piloto com as imagens montadas (scripts/testar-piloto.mjs): um caso aqui, com o detalhe na saída.
{
  const p = spawnSync('node', [join(aqui, 'testar-piloto.mjs')], { encoding: 'utf8' })
  process.stdout.write(p.stdout)
  resultado(p.status === 0, `plano_e_piloto_com_imagens_montadas${p.status === 0 ? '' : ': ' + (p.stderr || '').trim().split('\n').slice(-2).join(' | ')}`)
}

console.log(falhas ? `${falhas} de ${total} casos falharam.` : `Todos os ${total} casos passaram.`)
process.exit(falhas ? 1 : 0)
