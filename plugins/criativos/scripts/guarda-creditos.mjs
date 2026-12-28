#!/usr/bin/env node
// Guarda de créditos do Higgsfield. Hook PreToolUse de hooks/hooks.json, ativo a sessão inteira,
// em toda tool de servidor MCP com "higgsfield" no nome. Falha fechada (onFailure: "block").
// Regras (docs/contratos.md 4.10.1 e 4.10.2):
//   1. Tools de conta, publicação, segredo e execução de código: sempre "deny".
//   2. Tools de leitura, cotação e organização de pasta (sem crédito): sem decisão (segue o pedido de permissão normal).
//      get_cost: true só vale em generate_image e generate_video.
//   3. Todo o resto gasta crédito: precisa da última cotação aprovada pelo aluno (hook do
//      AskUserQuestion), feita por criativos:gerar-criativos, com menos de 3 h, lote não gerado,
//      teto de lote e de mês. Cada peça da chamada precisa ter o hash de uma peça do lote ainda
//      não liberada. Passando, "ask" com o hash do lote, e a liberação vai para
//      logs/guarda-higgsfield.jsonl. Qualquer dúvida vira "deny".
//   4. Em subagente (entrada com agent_id) e em modo sem humano (permission_mode bypassPermissions,
//      auto ou dontAsk; contratos 6.2), toda tool que gasta crédito é negada.
// Território só deste plugin (contratos 6.1). A proteção de config/teto.json e de logs/custos.jsonl,
// em que este guarda confia, é do hook guarda-config do plugin negocio (dependência no plugin.json).
import { readFileSync, existsSync, appendFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { lerTeto, lerCustos, lerLiberacoes, gastoNoMes, liberadoSemGasto, cotacaoValida } from './lib/creditos.mjs'
import { pecasDaChamada, lerParams } from './lib/hash.mjs'
import { agoraIso } from './lib/raiz.mjs'

const responder = (decisao, motivo) => {
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: decisao, permissionDecisionReason: motivo } }))
  process.exit(0)
}
const negar = m => responder('deny', m + ' Nada foi gerado e nenhum crédito foi gasto.')

const MODOS_SEM_HUMANO = ['bypassPermissions', 'auto', 'dontAsk']
const SEMPRE_NEGAR = new Set(['update_preferences', 'cancel_trial_auto_renewal', 'show_plans_and_credits', 'deploy_website', 'website_secrets', 'website_repo_access', 'website_db', 'sandbox_exec', 'participate_in_contest', 'select_workspace', 'sync_agents', 'scene_builder_3d_run_python', 'scene_builder_3d_query_python'])
const NEGAR_PREFIXO = /^(publish_|unpublish_|tiktok_(publish|prepare_publish|connect|reconnect)|update_project_publication|confirm_project_publication|cancel_project_publication|save_project_publication|delete_|archive_)/
const SEM_CUSTO = /^(balance|transactions|models_explore|jobs_wait|job_display|animation_actions|apps_search|apps_describe|ai_influencer_prepare|media_upload|media_upload_widget|media_confirm|media_import_url|video_analysis_status|video_analysis_jobs|tiktok_accounts|tiktok_music_trending|resolve_explainer_preset|resolve_project_assets|create_project|create_folder|rename_folder|move_folder|move_project_asset|copy_project_asset|attach_project_asset|update_project)$|^(show_|get_|list_|search_|ads_studio_get_|ads_studio_list_|ai_influencer_get_|ai_influencer_list_|scene_builder_3d_get_|scene_builder_3d_list_|scene_builder_3d_search_|scene_builder_3d_show_)|_quote$/

function principal() {
  let e = null
  try { e = JSON.parse(readFileSync(0, 'utf8')) } catch { /* abaixo */ }
  if (!e || typeof e !== 'object' || Array.isArray(e)) negar('Não consegui ler o pedido de geração.')
  const tool = String(e.tool_name || '')
  const partes = tool.split('__')
  const servidor = String((e.mcp_server && e.mcp_server.name) || partes[1] || '')
  if (partes[0] !== 'mcp' || !/higgsfield/i.test(servidor + ' ' + (partes[1] || ''))) process.exit(0)
  const nome = partes.slice(2).join('__')
  if (!nome) negar('Nome de tool do Higgsfield que eu não reconheço.')

  if (SEMPRE_NEGAR.has(nome) || NEGAR_PREFIXO.test(nome)) negar(`A tool ${nome} mexe em conta, plano, publicação ou segredo. Este plugin nunca usa. Se você precisa disso, faça no site do Higgsfield.`)

  const entrada = e.tool_input && typeof e.tool_input === 'object' ? e.tool_input : {}
  const params = lerParams(entrada.params)
  if (params && params.get_cost === true) {
    if (/^generate_(image|video)$/.test(nome)) responder('allow', 'Só cotação (get_cost: true): não gasta crédito.')
    negar(`A tool ${nome} não aceita cotação por get_cost. Cote com generate_image ou generate_video, uma unidade de cada tipo.`)
  }
  if (SEM_CUSTO.test(nome)) process.exit(0)

  // Daqui para baixo, a tool gasta crédito ou pode gastar.
  if (MODOS_SEM_HUMANO.includes(e.permission_mode)) negar(`Você está num modo em que o Claude Code não para para pedir a sua confirmação (${e.permission_mode}). Geração paga só roda com o seu "sim" na tela: volte ao modo normal (aperte Shift+Tab até sair desse modo, ou abra o Claude Code sem --permission-mode) e peça de novo.`)
  if (e.agent_id) negar('Geração paga só roda na conversa principal, pela skill /criativos:gerar-criativos, nunca dentro de um agente.')

  const base = process.env.CLAUDE_PROJECT_DIR || e.cwd || process.cwd()
  const fabrica = join(base, 'fabrica')
  if (!existsSync(fabrica)) negar('Não achei a pasta fabrica/ deste projeto, então não sei qual é o seu teto de créditos.')
  let raiz = fabrica
  if (existsSync(join(fabrica, 'clientes'))) {
    try {
      const ca = JSON.parse(readFileSync(join(fabrica, 'config', 'cliente-ativo.json'), 'utf8'))
      if (!/^[a-z0-9-]+$/.test(String(ca.slug))) throw new Error('slug')
      raiz = join(fabrica, 'clientes', ca.slug)
    } catch { negar('Há vários clientes e não sei qual está ativo. Rode /agencia:multi-cliente.') }
  }

  const t = lerTeto(raiz)
  if (!t.ok) negar(`O teto de créditos em config/teto.json não está válido (${t.motivo}).`)
  if (t.max_lote <= 0 || t.max_mes <= 0) negar('O teto de créditos do Higgsfield está em 0, o que desliga a geração paga. Use /criativos:producao ou ajuste o teto em /negocio:diagnostico.')

  const custos = lerCustos(raiz)
  const liberacoes = lerLiberacoes(raiz)
  const mes = agoraIso().slice(0, 7)
  const usado = gastoNoMes(custos, mes) + liberadoSemGasto(liberacoes, custos, mes)
  if (usado >= t.max_mes) negar(`O teto do mês (${t.max_mes} créditos) já foi usado: ${usado} créditos em ${mes}.`)

  const v = cotacaoValida(custos, Date.now())
  if (!v.ok) negar(v.motivo)
  const cot = v.cotacao
  const h8 = String(cot.hash_lote).slice(0, 8)
  if (Number(cot.creditos) > t.max_lote) negar(`A cotação aprovada (${cot.creditos} créditos) passa do teto por lote (${t.max_lote}).`)

  const pecas = pecasDaChamada(tool, entrada)
  if (!pecas || !pecas.length) negar(`Não consegui ler as peças desta chamada (${nome}).`)

  // Peças do lote ainda livres (multiconjunto: cada peça cotada vale uma geração).
  const usadas = liberacoes.filter(l => l.decisao === 'ask' && l.hash_lote === cot.hash_lote).flatMap(l => l.pecas || [])
  const livres = cot.pecas.map(p => ({ ...p }))
  for (const h of usadas) { const k = livres.findIndex(p => p.hash === h && !p._usada); if (k >= 0) livres[k]._usada = true }
  let creditos = 0
  for (const p of pecas) {
    const k = livres.findIndex(x => x.hash === p.hash && !x._usada)
    if (k < 0) negar(`Esta chamada tem uma peça (${p.tipo}) que não está no lote aprovado ${cot.lote} (${h8}), ou que já foi liberada. Gere só as peças cotadas, com os mesmos parâmetros, ou faça uma cotação nova.`)
    livres[k]._usada = true
    creditos += Number(livres[k].creditos) || 0
  }
  if (usado + creditos > t.max_mes) negar(`Esta chamada (${creditos} créditos) passa do que resta no mês (${t.max_mes - usado}).`)
  const esperado = Number(entrada.expected_credits)
  if (entrada.expected_credits !== undefined && (!Number.isFinite(esperado) || esperado > creditos)) negar(`Esta chamada espera ${entrada.expected_credits} créditos, acima da cotação aprovada para estas peças (${creditos}).`)

  mkdirSync(join(raiz, 'logs'), { recursive: true })
  appendFileSync(join(raiz, 'logs', 'guarda-higgsfield.jsonl'), JSON.stringify({ versao: 1, ts: agoraIso(), sessao: e.session_id ?? null, tool_use_id: e.tool_use_id ?? null, tool, servidor, lote: cot.lote, hash_lote: cot.hash_lote, pecas: pecas.map(p => p.hash), creditos, decisao: 'ask' }) + '\n', 'utf8')
  const restam = livres.filter(x => !x._usada).length
  responder('ask', `Geração paga no Higgsfield (${nome}): ${pecas.length} peça(s), ${creditos} créditos, do lote ${cot.lote} (${h8}) que você aprovou por ${cot.creditos} créditos. Restam ${restam} peça(s) do lote. Usado no mês: ${usado} de ${t.max_mes}. Se recusar aqui, estas peças saem do lote e precisam de cotação nova.`)
}

try { principal() } catch { negar('Erro interno do guarda de créditos.') }
