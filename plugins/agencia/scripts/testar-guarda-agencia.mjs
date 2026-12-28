#!/usr/bin/env node
// Testa o guarda da agência (guarda-agencia.mjs) sem Claude e sem conta da Meta.
// Monta pastas temporárias a partir do exemplo do plugin e confere a decisão de cada caso.
// Cada pedido passa primeiro pelos matchers de hooks/hooks.json: se nenhum casa, o guarda nem roda.
// Uso: node testar-guarda-agencia.mjs   (sai 0 quando todos passam)

import { spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const AQUI = dirname(fileURLToPath(import.meta.url))
const GUARDA = join(AQUI, 'guarda-agencia.mjs')
const EXEMPLO = join(AQUI, '../exemplos/ingles-destravado/fabrica')
const ENTRADAS = JSON.parse(readFileSync(join(AQUI, '../hooks/hooks.json'), 'utf8')).hooks.PreToolUse
const MATCHERS = ENTRADAS.map(h => new RegExp(h.matcher))
const base = mkdtempSync(join(tmpdir(), 'guarda-agencia-'))

function montar (nome, ajustar) {
  const dir = join(base, nome)
  mkdirSync(dir, { recursive: true })
  cpSync(EXEMPLO, join(dir, 'fabrica'), { recursive: true })
  ajustar?.(dir)
  return dir
}
const arqTeto = (dir, slug = 'ingles-destravado') => join(dir, 'fabrica/clientes', slug, 'config/teto.json')
function tetoReal (dir, slug = 'ingles-destravado', mudar) {
  const t = JSON.parse(readFileSync(arqTeto(dir, slug), 'utf8'))
  delete t.caso_ficticio
  t.conta = 'act_123456789'
  t.tipo_conta = 'real'
  mudar?.(t)
  writeFileSync(arqTeto(dir, slug), JSON.stringify(t))
}
const ativar = (dir, slug) => writeFileSync(join(dir, 'fabrica/config/cliente-ativo.json'), JSON.stringify({ versao: 1, slug, trocado_em: '2026-11-07T07:00:00-03:00' }))
const meta = (tool, entrada, extra = {}) => ({ tool_name: `mcp__meta-ads__${tool}`, tool_input: entrada, ...extra })
const ATIVO = 'fabrica/config/cliente-ativo.json'
const novoAtivo = slug => JSON.stringify({ versao: 1, slug, trocado_em: '2026-11-07T08:00:00-03:00' })

const pastas = {
  exemplo: montar('exemplo'),
  real: montar('real', d => tetoReal(d)),
  outro: montar('outro', d => {
    tetoReal(d)
    mkdirSync(join(d, 'fabrica/clientes/clinica-vertice/config'), { recursive: true })
    cpSync(arqTeto(d), arqTeto(d, 'clinica-vertice'))
    ativar(d, 'clinica-vertice')
  }),
  sem_campo_cliente: montar('sem_campo_cliente', d => tetoReal(d, 'ingles-destravado', t => { delete t.cliente })),
  conta_zero: montar('conta_zero', d => tetoReal(d, 'ingles-destravado', t => { t.conta = 'act_000000000000000' })),
  sem_teto: montar('sem_teto', d => { tetoReal(d); ativar(d, 'clinica-vertice') }),
  sem_pasta: montar('sem_pasta', d => { tetoReal(d); ativar(d, 'pilates-alameda') }),
  sem_ativo: montar('sem_ativo', d => { tetoReal(d); rmSync(join(d, 'fabrica/config/cliente-ativo.json')) }),
  unico: (() => { const d = join(base, 'unico'); mkdirSync(join(d, 'fabrica/config'), { recursive: true }); return d })()
}

const CANARIO = { entity_id: '0', status: 'PAUSED', _canario_fabrica: true }
const CRIAR = { name: 'AI-ingles-destravado-conversao-c01', status: 'PAUSED', daily_budget: 26355 }

// [nome, pasta, evento, esperado, trecho que o motivo precisa ter]
const casos = [
  // Meta: o que fica com o guarda de dinheiro sai calado aqui
  ['canário com cliente coerente sem decisão', 'real', meta('ads_update_entity', CANARIO), null],
  ['criação com cliente coerente sem decisão', 'real', meta('ads_create_campaign', CRIAR), null],
  ['pausa com cliente coerente sem decisão', 'real', meta('ads_update_entity', { entity_id: '120200000000000001', status: 'PAUSED' }), null],
  ['criação com agent_type e sem agent_id sem decisão', 'real', meta('ads_create_campaign', CRIAR, { agent_type: 'trafego-meta:media-buyer' }), null],
  ['criação com agent_id sem decisão (subagente é do guarda de dinheiro)', 'real', meta('ads_create_campaign', CRIAR, { agent_id: 'a1', agent_type: 'x' }), null],
  ['ACTIVE sem decisão (ativar é do guarda de dinheiro)', 'real', meta('ads_update_entity', { entity_id: '1', status: 'ACTIVE' }), null],
  ['conta diferente sem decisão (conta_errada é do guarda de dinheiro)', 'real', meta('ads_create_campaign', { ...CRIAR, account_id: 'act_999' }), null],
  ['público com dado pessoal sem decisão', 'real', meta('ads_update_custom_audience_users', { users: [] }), null],
  ['ads_catalog_create sem decisão (tool desconhecida é do guarda de dinheiro)', 'real', meta('ads_catalog_create', { name: 'x' }), null],
  ['ads_pixel_event_read sem decisão', 'real', meta('ads_pixel_event_read', {}), null],
  ['ads_catalog_list_catalogs sem decisão', 'exemplo', meta('ads_catalog_list_catalogs', {}), null],
  ['ads_get_ad_entities sem decisão', 'exemplo', meta('ads_get_ad_entities', {}), null],
  ['ads_studio_generate sem decisão', 'exemplo', { tool_name: 'mcp__higgsfield__ads_studio_generate', tool_input: {}, mcp_server: { name: 'higgsfield' } }, null],
  ['servidor Higgsfield com nome de escrita sem decisão', 'exemplo', { tool_name: 'mcp__Higgsfield__ads_create_x', tool_input: {} }, null],
  ['um negócio só: criação sem decisão', 'unico', meta('ads_create_campaign', CRIAR), null],
  ['um negócio só: entrada em lista sem decisão', 'unico', meta('ads_update_entity', [1]), null],
  ['teto ausente sem decisão (teto_ausente é do guarda de dinheiro)', 'sem_teto', meta('ads_create_campaign', CRIAR), null],
  // Meta: as quatro regras do modo agência
  ['teto de outro cliente nega', 'outro', meta('ads_create_campaign', CRIAR), 'deny', 'é do cliente "ingles-destravado"'],
  ['teto sem o campo cliente nega', 'sem_campo_cliente', meta('ads_create_campaign', CRIAR), 'deny', 'falta o campo cliente'],
  ['conta de exemplo nega', 'conta_zero', meta('ads_create_campaign', CRIAR), 'deny', 'Caso de treino'],
  ['caso fictício nega', 'exemplo', meta('ads_create_campaign', CRIAR), 'deny', 'Caso de treino'],
  ['canário no caso fictício nega com motivo da agência', 'exemplo', meta('ads_update_entity', CANARIO), 'deny', 'Caso de treino'],
  ['cliente ativo sem pasta nega', 'sem_pasta', meta('ads_create_campaign', CRIAR), 'deny', 'não tem pasta'],
  ['sem cliente-ativo.json nega', 'sem_ativo', meta('ads_update_entity', { entity_id: '1', status: 'PAUSED' }), 'deny', 'não achei fabrica/config/cliente-ativo.json'],
  ['entrada em lista no modo agência nega', 'real', meta('ads_update_entity', [1]), 'deny', 'não consegui ler'],
  // Arquivos: só fabrica/config/cliente-ativo.json
  ['Write no teto sem decisão', 'real', { tool_name: 'Write', tool_input: { file_path: 'fabrica/clientes/clinica-vertice/config/teto.json', content: '{}' } }, null],
  ['Write em acoes.jsonl sem decisão', 'real', { tool_name: 'Write', tool_input: { file_path: 'fabrica/clientes/ingles-destravado/logs/acoes.jsonl', content: '' } }, null],
  ['cp do teto sem decisão', 'real', { tool_name: 'Bash', tool_input: { command: 'cp fabrica/clientes/ingles-destravado/config/teto.json fabrica/clientes/clinica-vertice/config/' } }, null],
  ['Write de subagente em cliente-ativo.json nega', 'real', { tool_name: 'Write', tool_input: { file_path: ATIVO, content: novoAtivo('clinica-vertice') }, agent_id: 'a1', agent_type: 'agencia:orquestrador' }, 'deny', 'subagente'],
  ['cliente-ativo.json com slug sem pasta nega', 'real', { tool_name: 'Write', tool_input: { file_path: ATIVO, content: novoAtivo('pilates-alameda') } }, 'deny', 'não tem pasta'],
  ['cliente-ativo.json sem versao nega', 'real', { tool_name: 'Write', tool_input: { file_path: ATIVO, content: '{"slug":"clinica-vertice"}' } }, 'deny', '"versao": 1'],
  ['cliente-ativo.json que não abre nega', 'real', { tool_name: 'Write', tool_input: { file_path: ATIVO, content: 'clinica-vertice' } }, 'deny', 'não abre como JSON'],
  ['Edit que deixa o slug sem pasta nega', 'real', { tool_name: 'Edit', tool_input: { file_path: ATIVO, old_string: 'ingles-destravado', new_string: 'pilates-alameda' } }, 'deny', 'não tem pasta'],
  ['Write válido em cliente-ativo.json pergunta', 'real', { tool_name: 'Write', tool_input: { file_path: ATIVO, content: novoAtivo('clinica-vertice') } }, 'ask', 'Prefira /agencia:multi-cliente trocar'],
  ['Write com agent_type e sem agent_id pergunta', 'real', { tool_name: 'Write', tool_input: { file_path: ATIVO, content: novoAtivo('clinica-vertice') }, agent_type: 'agencia:orquestrador' }, 'ask'],
  ['Edit válido em cliente-ativo.json pergunta', 'real', { tool_name: 'Edit', tool_input: { file_path: ATIVO, old_string: 'ingles-destravado', new_string: 'clinica-vertice' } }, 'ask'],
  ['Write válido em cliente-ativo.json em bypassPermissions nega', 'real', { tool_name: 'Write', tool_input: { file_path: ATIVO, content: novoAtivo('clinica-vertice') }, permission_mode: 'bypassPermissions' }, 'deny', 'modo sem confirmação'],
  ['cp para cliente-ativo.json em modo auto nega', 'real', { tool_name: 'Bash', tool_input: { command: 'cp /tmp/x.json fabrica/config/cliente-ativo.json' }, permission_mode: 'auto' }, 'deny', 'modo sem confirmação'],
  ['criação com cliente coerente em bypassPermissions sem decisão (modo sem humano na Meta é do guarda de dinheiro)', 'real', meta('ads_create_campaign', CRIAR, { permission_mode: 'bypassPermissions' }), null],
  ['cp para cliente-ativo.json pergunta', 'real', { tool_name: 'Bash', tool_input: { command: 'cp /tmp/x.json fabrica/config/cliente-ativo.json' } }, 'ask', 'cliente-ativo.json'],
  ['Bash de subagente que grava cliente-ativo.json nega', 'real', { tool_name: 'Bash', tool_input: { command: 'echo {} > fabrica/config/cliente-ativo.json' }, agent_id: 'a1' }, 'deny', 'subagente'],
  ['redirecionar para cliente-ativo.json pergunta, mesmo com 2>/dev/null', 'real', { tool_name: 'Bash', tool_input: { command: 'echo {} 2>/dev/null > fabrica/config/cliente-ativo.json' } }, 'ask'],
  ['>/dev/null.bak não é descarte', 'real', { tool_name: 'Bash', tool_input: { command: 'cat fabrica/config/cliente-ativo.json >/dev/null.bak' } }, 'ask'],
  ['append em cliente-ativo.json pergunta', 'real', { tool_name: 'Bash', tool_input: { command: 'cat x 2>&1 >> fabrica/config/cliente-ativo.json' } }, 'ask'],
  ['ler cliente-ativo.json sem decisão', 'real', { tool_name: 'Bash', tool_input: { command: 'cat fabrica/config/cliente-ativo.json' } }, null],
  ['cat com 2>/dev/null sem decisão', 'real', { tool_name: 'Bash', tool_input: { command: 'cat cliente.yaml && cat negocio/brief.yaml 2>/dev/null; cat ../../config/cliente-ativo.json' } }, null],
  ['ler com >/dev/null e 2>&1 sem decisão', 'real', { tool_name: 'Bash', tool_input: { command: 'cat fabrica/config/cliente-ativo.json >/dev/null 2>&1 && echo ok' } }, null],
  ['script trocar sem decisão', 'real', { tool_name: 'Bash', tool_input: { command: 'node /plugins/agencia/scripts/cliente-ativo.mjs trocar --slug clinica-vertice' } }, null],
  ['editar outro arquivo sem decisão', 'real', { tool_name: 'Edit', tool_input: { file_path: 'fabrica/clientes/ingles-destravado/trafego/plano.md', old_string: 'a', new_string: 'b' } }, null],
  // PowerShell (Windows sem Git Bash): mesmas regras do Bash
  ['PowerShell Set-Content em cliente-ativo.json pergunta', 'real', { tool_name: 'PowerShell', tool_input: { command: "Set-Content fabrica\\config\\cliente-ativo.json '{}'" } }, 'ask', 'cliente-ativo.json'],
  ['PowerShell Copy-Item para cliente-ativo.json em modo auto nega', 'real', { tool_name: 'PowerShell', tool_input: { command: 'Copy-Item C:\\tmp\\x.json fabrica\\config\\cliente-ativo.json' }, permission_mode: 'auto' }, 'deny', 'modo sem confirmação'],
  ['PowerShell de subagente que grava cliente-ativo.json nega', 'real', { tool_name: 'PowerShell', tool_input: { command: "'{}' | Out-File fabrica\\config\\cliente-ativo.json" }, agent_id: 'a1' }, 'deny', 'subagente'],
  ['PowerShell lê cliente-ativo.json sem decisão', 'real', { tool_name: 'PowerShell', tool_input: { command: 'Get-Content fabrica\\config\\cliente-ativo.json' } }, null],
  ['PowerShell lê com > $null sem decisão', 'real', { tool_name: 'PowerShell', tool_input: { command: 'Get-Content fabrica\\config\\cliente-ativo.json > $null' } }, null],
  // Caminho com ./, // ou .. continua sendo o cliente-ativo.json (o guarda normaliza antes de comparar)
  ['Write de subagente em fabrica/./config/cliente-ativo.json nega', 'real', { tool_name: 'Write', tool_input: { file_path: 'fabrica/./config/cliente-ativo.json', content: novoAtivo('clinica-vertice') }, agent_id: 'a1' }, 'deny', 'subagente'],
  ['Write de subagente em fabrica//config/cliente-ativo.json nega', 'real', { tool_name: 'Write', tool_input: { file_path: 'fabrica//config/cliente-ativo.json', content: novoAtivo('clinica-vertice') }, agent_id: 'a1' }, 'deny', 'subagente'],
  ['Write de subagente em fabrica/clientes/x/../../config/cliente-ativo.json nega', 'real', { tool_name: 'Write', tool_input: { file_path: 'fabrica/clientes/x/../../config/cliente-ativo.json', content: novoAtivo('clinica-vertice') }, agent_id: 'a1' }, 'deny', 'subagente'],
  ['Write com .. e slug sem pasta nega', 'real', { tool_name: 'Write', tool_input: { file_path: 'fabrica/clientes/ingles-destravado/../../config/cliente-ativo.json', content: novoAtivo('pilates-alameda') } }, 'deny', 'não tem pasta'],
  ['Write em fabrica/./config/cliente-ativo.json pergunta', 'real', { tool_name: 'Write', tool_input: { file_path: 'fabrica/./config/cliente-ativo.json', content: novoAtivo('clinica-vertice') } }, 'ask'],
  ['Write em cliente-ativo.json fora de fabrica/config sem decisão', 'real', { tool_name: 'Write', tool_input: { file_path: 'fabrica/clientes/ingles-destravado/config/cliente-ativo.json', content: '{}' } }, null]
]

function rodar (entrada, cwd) {
  const r = spawnSync('node', [GUARDA], { input: entrada, cwd, env: { ...process.env, CLAUDE_PROJECT_DIR: cwd }, encoding: 'utf8' })
  let saida = null
  try { saida = JSON.parse(r.stdout).hookSpecificOutput } catch { /* sem saída */ }
  return { status: r.status, decisao: saida?.permissionDecision ?? null, motivo: saida?.permissionDecisionReason ?? '', erro: r.stderr }
}

let falhas = 0
let total = 0
function conferir (nome, ok, detalhe) {
  total++
  if (!ok) falhas++
  process.stdout.write(`${ok ? 'ok   ' : 'FALHA'} ${nome}${ok ? '' : `: ${detalhe}`}\n`)
}

for (const [nome, pasta, evento, esperado, trecho] of casos) {
  const cwd = pastas[pasta]
  const casa = MATCHERS.some(m => m.test(evento.tool_name))
  const r = casa ? rodar(JSON.stringify({ ...evento, cwd }), cwd) : { status: 0, decisao: null, motivo: '' }
  const motivoOk = r.decisao === null || r.motivo.startsWith('Agência:')
  const trechoOk = !trecho || r.motivo.includes(trecho)
  conferir(nome, r.status === 0 && r.decisao === esperado && motivoOk && trechoOk,
    `esperado ${esperado ?? 'nada'}, veio ${r.decisao ?? 'nada'}${r.motivo ? ` ("${r.motivo}")` : ''}${casa ? '' : ' (nenhum matcher casa)'}`)
}

// O próprio guarda também sai calado numa leitura, se for chamado por engano.
{
  const r = rodar(JSON.stringify({ ...meta('ads_pixel_event_read', {}), cwd: pastas.exemplo }), pastas.exemplo)
  conferir('leitura chamada direto no guarda sem decisão', r.status === 0 && r.decisao === null, `veio ${r.decisao}`)
}
// Entrada do hook que não é um objeto. O guarda sai com código 1, sem JSON; quem decide é o
// onFailure de cada entrada do hooks.json: a da Meta (block) bloqueia, a de arquivos (continue) segue.
{
  const bloqueia = (r, e) => r.decisao === 'deny' || r.status === 2 || (r.status !== 0 && e.hooks[0].onFailure === 'block')
  const segue = (r, e) => r.decisao === null && (r.status === 0 || (r.status !== 2 && e.hooks[0].onFailure === 'continue'))
  const meta = ENTRADAS.find(e => new RegExp(e.matcher).test('mcp__meta-ads__ads_create_campaign'))
  const arquivos = ENTRADAS.find(e => new RegExp(e.matcher).test('Write'))
  for (const bruto of ['[1]', 'não é json', '']) {
    const r = rodar(bruto, pastas.real)
    conferir(`stdin ${JSON.stringify(bruto)} no modo agência: entrada da Meta bloqueia`, r.status === 1 && bloqueia(r, meta) && r.erro.startsWith('Agência:'), `status ${r.status}, decisão ${r.decisao}`)
    conferir(`stdin ${JSON.stringify(bruto)} no modo agência: entrada de arquivos segue`, segue(r, arquivos), `status ${r.status}, decisão ${r.decisao}, onFailure ${arquivos.hooks[0].onFailure}`)
  }
  const u = rodar('[1]', pastas.unico)
  conferir('stdin em lista num negócio só sem decisão', u.status === 0 && u.decisao === null, `veio ${u.decisao}`)
}
// O guarda não grava nada na pasta do cliente.
{
  const antes = readFileSync(join(pastas.outro, 'fabrica/clientes/clinica-vertice/config/teto.json'), 'utf8')
  rodar(JSON.stringify({ ...meta('ads_create_campaign', CRIAR), cwd: pastas.outro }), pastas.outro)
  let log = null
  try { log = readFileSync(join(pastas.outro, 'fabrica/clientes/clinica-vertice/logs/acoes.jsonl'), 'utf8') } catch { /* não existe */ }
  conferir('negação não grava log', log === null && antes === readFileSync(join(pastas.outro, 'fabrica/clientes/clinica-vertice/config/teto.json'), 'utf8'), 'o guarda gravou em logs/')
}

rmSync(base, { recursive: true, force: true })
process.stdout.write(`${total - falhas}/${total} casos passaram.\n`)
process.exit(falhas ? 1 : 0)
