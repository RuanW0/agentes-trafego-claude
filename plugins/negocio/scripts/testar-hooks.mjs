#!/usr/bin/env node
// Roda os casos de casos-hooks.json contra os hooks do plugin negocio, cada um numa pasta de projeto nova.
// Uso: node scripts/testar-hooks.mjs   (sai 0 quando todos passam)
// Campos de um caso: nome, script, esperado (nada | deny | ask | contexto), entrada ou entrada_bruta,
//   teto_apify (centavos de dolar; null = teto quebrado; ausente = sem teto), teto_apify_mes, agencia (slug ativo),
//   arquivos ({caminho: conteudo}), cotacao ({actor, urls, quantidade, valor, minutos_atras, aprovado}),
//   gastos ([{valor, lote}]), argv ([...]), contem (trecho do motivo), sem_fabrica (projeto sem a pasta fabrica/),
//   links ({atalho: destino}, atalho criado com symlink, destino relativo a pasta do atalho),
//   atalho (true: cria <projeto>-atalho apontando para o projeto e troca <ATALHO> nas entradas; o projeto vai para o
//   hook pelo caminho real, como /private/tmp no lugar de /tmp).
// Caso com "matcher": confere a expressao do hooks.json para o script contra um nome de tool.
// Marcadores nas entradas: <PROJ> (pasta do projeto), <PLUGIN> (pasta do plugin), <HOME> (pasta do usuario).
// Decisao 3 (contratos 6.1 e 6.2): os casos provam que cada hook decide so no proprio territorio. "nada" num pedido
// de outro dono (canario, Higgsfield, cliente-ativo.json, acoes.jsonl) quer dizer que este plugin nao repete a regra.
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync, symlinkSync, realpathSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { tmpdir, homedir } from 'node:os'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { hashPedidoApify, APROVADOR } from './lib/hooks.mjs'

const aqui = dirname(fileURLToPath(import.meta.url))
const plugin = join(aqui, '..')
const casos = JSON.parse(readFileSync(join(aqui, 'casos-hooks.json'), 'utf8'))
const hooks = JSON.parse(readFileSync(join(plugin, 'hooks', 'hooks.json'), 'utf8')).hooks.PreToolUse
const teto = (apify, mes) => JSON.stringify({ versao: 1, unidade: 'centavos', moeda: 'BRL', cliente: 'ingles-destravado', conta: 'act_000000000000000', tipo_conta: 'treino', prefixo: 'TREINO-', orcamento_diario_max: 26355, orcamento_total_max: 790650, cpa_teto: 19135, cpa_break_even: 24014, fator_imposto: 0.8785, creditos: { higgsfield_max_lote: 0, higgsfield_max_mes: 0 }, apify: { usd_centavos_max_execucao: apify, usd_centavos_max_mes: mes ?? apify * 4 }, atualizado_em: '2026-11-03', confirmado_por_humano: true })
const iso = (minAtras) => { const d = new Date(Date.now() - minAtras * 60000); const o = -d.getTimezoneOffset(); const p = (x) => String(Math.floor(Math.abs(x))).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}${o >= 0 ? '+' : '-'}${p(o / 60)}:${p(o % 60)}` }
let falhas = 0
for (const c of casos) {
  if (c.matcher) {
    const g = hooks.find((h) => h.hooks.some((x) => x.args && x.args[0].endsWith('/' + c.matcher)))
    const casou = new RegExp(g.matcher).test(c.tool)
    const ok = casou === c.esperado
    if (!ok) falhas++
    console.log(`${ok ? 'ok   ' : 'FALHA'} ${c.nome}: matcher de ${c.matcher} com ${c.tool}: esperado ${c.esperado}, veio ${casou}`)
    continue
  }
  const proj = mkdtempSync(join(tmpdir(), 'negocio-hooks-'))
  let raiz = join(proj, 'fabrica')
  mkdirSync(join(raiz, 'config'), { recursive: true })
  if (c.agencia) {
    writeFileSync(join(raiz, 'config', 'cliente-ativo.json'), JSON.stringify({ versao: 1, slug: c.agencia, trocado_em: '2026-11-03T09:00:00-03:00' }))
    raiz = join(raiz, 'clientes', c.agencia)
    mkdirSync(join(raiz, 'config'), { recursive: true })
  }
  mkdirSync(join(raiz, 'logs'), { recursive: true })
  if (c.teto_apify !== undefined) writeFileSync(join(raiz, 'config', 'teto.json'), c.teto_apify === null ? '{' : teto(c.teto_apify, c.teto_apify_mes))
  const linhas = []
  if (c.cotacao) {
    const q = c.cotacao
    const base = { versao: 1, skill: 'negocio:anuncios-apify', etapa: null, servico: 'apify', tipo: 'cotacao', creditos: null, valor: q.valor, moeda: 'USD', quantidade: q.quantidade, teto_lote: null, lote: '2026-11-03-1', hash_lote: hashPedidoApify(q.actor, q.urls, q.quantidade), run_id: null }
    linhas.push({ ...base, ts: iso((q.minutos_atras ?? 5) + 1), aprovado_pelo_aluno: false, aprovado_por: null })
    if (q.aprovado !== false) linhas.push({ ...base, ts: iso(q.minutos_atras ?? 5), aprovado_pelo_aluno: true, aprovado_por: APROVADOR })
  }
  for (const gs of c.gastos || []) linhas.push({ versao: 1, ts: iso(30), skill: 'negocio:anuncios-apify', servico: 'apify', tipo: 'gasto', valor: gs.valor, moeda: 'USD', lote: gs.lote || 'antigo' })
  if (linhas.length) writeFileSync(join(raiz, 'logs', 'custos.jsonl'), linhas.map((l) => JSON.stringify(l)).join('\n') + '\n')
  if (c.sem_fabrica) rmSync(join(proj, 'fabrica'), { recursive: true, force: true })
  for (const [rel, txt] of Object.entries(c.arquivos || {})) { mkdirSync(dirname(join(proj, rel)), { recursive: true }); writeFileSync(join(proj, rel), txt) }
  for (const [rel, destino] of Object.entries(c.links || {})) { mkdirSync(dirname(join(proj, rel)), { recursive: true }); symlinkSync(destino, join(proj, rel)) }
  const atalho = `${proj}-atalho`
  if (c.atalho) symlinkSync(proj, atalho)
  const projHook = c.atalho ? realpathSync(proj) : proj
  const troca = (s) => s.split('<PROJ>').join(proj).split('<ATALHO>').join(atalho).split('<PLUGIN>').join(plugin).split('<HOME>').join(homedir())
  let corpo
  if (c.entrada_bruta !== undefined) corpo = troca(c.entrada_bruta)
  else {
    const entrada = JSON.parse(troca(JSON.stringify({ session_id: 't', cwd: proj, hook_event_name: 'PreToolUse', permission_mode: 'default', ...c.entrada })))
    const ti = entrada.tool_input
    for (const k of ['file_path', 'path']) if (ti && typeof ti[k] === 'string' && !ti[k].startsWith('/') && !ti[k].startsWith('~')) ti[k] = join(proj, ti[k])
    corpo = JSON.stringify(entrada)
  }
  const r = spawnSync(process.execPath, [join(aqui, c.script), ...(c.argv || [])], { input: corpo, env: { ...process.env, CLAUDE_PROJECT_DIR: projHook, CLAUDE_PLUGIN_ROOT: plugin }, encoding: 'utf8' })
  let decisao = 'nada', motivo = ''
  if (r.stdout.trim()) {
    try { const h = JSON.parse(r.stdout).hookSpecificOutput; decisao = h.permissionDecision || (h.additionalContext ? 'contexto' : 'saida_sem_decisao'); motivo = h.permissionDecisionReason || h.additionalContext || '' } catch { decisao = 'saida_invalida' }
  }
  const ok = r.status === 0 && decisao === c.esperado && (!c.contem || motivo.includes(c.contem))
  if (!ok) falhas++
  console.log(`${ok ? 'ok   ' : 'FALHA'} ${c.nome}: esperado ${c.esperado}, veio ${decisao} (codigo ${r.status})${ok ? '' : ' ' + (motivo || r.stderr).slice(0, 200)}`)
}
console.log(falhas ? `${falhas} caso(s) falharam` : `todos os ${casos.length} casos passaram`)
process.exit(falhas ? 1 : 0)
