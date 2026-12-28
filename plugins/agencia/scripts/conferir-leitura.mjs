#!/usr/bin/env node
// Confere, antes de cada relatório da rotina diária, que trafego-meta:relatorio cliente <slug>
// vai ler e gravar na pasta desse cliente, e não na do cliente ativo (docs/contratos.md 9.2).
// Roda o raiz.mjs do trafego-meta com "cliente <slug>" e compara a resposta com o slug pedido.
// Uma versão antiga do trafego-meta ignora o argumento e devolve a raiz do cliente ativo: aí sai ok false.
// Não grava nada.
//
// Uso:
//   node conferir-leitura.mjs --slug <slug>              no projeto atual (pasta com fabrica/)
//   opções: --raiz-mjs <arquivo> (outro raiz.mjs, para teste)
// Imprime JSON: { "ok", "slug", "raiz", "raiz_mjs", "motivo" }. Sai 0 com ok true, 1 com ok false.

import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { lerArgumentos, ehPasta, acharScriptTrafegoMeta, SLUG } from './lib.mjs'

const { opc } = lerArgumentos(process.argv.slice(2))
const slug = typeof opc.slug === 'string' ? opc.slug : ''

function sair (ok, raiz, raizMjs, motivo) {
  process.stdout.write(JSON.stringify({ ok, slug: slug || null, raiz, raiz_mjs: raizMjs, motivo }) + '\n')
  process.exit(ok ? 0 : 1)
}

function acharRaizMjs () {
  if (typeof opc['raiz-mjs'] === 'string') return resolve(opc['raiz-mjs'])
  return acharScriptTrafegoMeta(join('scripts', 'raiz.mjs'))
}

if (!SLUG.test(slug)) sair(false, null, null, 'Falta --slug válido (letras minúsculas, números e hífen).')
if (!ehPasta(join('fabrica', 'clientes', slug))) sair(false, null, null, `Não achei fabrica/clientes/${slug}/.`)

const raizMjs = acharRaizMjs()
if (!raizMjs || !existsSync(raizMjs)) sair(false, null, null, 'Não achei o raiz.mjs do trafego-meta. Instale o plugin trafego-meta.')

const r = spawnSync(process.execPath, [raizMjs, 'cliente', slug], { encoding: 'utf8', timeout: 15000 })
const linhas = String(r.stdout || '').trim().split('\n').filter(Boolean)
let resposta = null
try { resposta = JSON.parse(linhas.at(-1)) } catch { /* segue com null */ }
if (!resposta) sair(false, null, raizMjs, `O raiz.mjs não devolveu JSON (saída ${r.status}).`)

const esperada = `fabrica/clientes/${slug}`
const raiz = typeof resposta.raiz === 'string' ? resposta.raiz.replace(/\/+$/, '') : null
if (resposta.ok !== true) sair(false, raiz, raizMjs, `O raiz.mjs recusou: ${resposta.erro || 'sem motivo'}.`)
if (resposta.slug !== slug || raiz !== esperada) {
  sair(false, raiz, raizMjs, `O raiz.mjs devolveu ${raiz || 'nada'} (slug ${resposta.slug || 'nenhum'}), não ${esperada}. Esta versão do trafego-meta não lê um cliente sem trocar o ativo: marque "sem leitura nova hoje".`)
}
sair(true, raiz, raizMjs, null)
