#!/usr/bin/env node
// Guarda a rodada anterior de criativos antes de /criativos:conceitos refazer (contrato 5.1).
// Move (não apaga) para <raiz>/criativos/rodadas/<AAAA-MM-DD>[-n]/ tudo o que depende dos ids
// de conceito: conceitos.md, copy.csv, copy-novo.csv, conversa.md, roteiros/, politica.md,
// vereditos-midia.csv, producao.md, briefing/ e midia/. analise.md e frames/ ficam.
// Uso: node arquivar-rodada.mjs --raiz <raiz>
import { existsSync, mkdirSync, renameSync } from 'node:fs'
import { join } from 'node:path'
import { argumentos, resolverRaiz, agoraIso } from './lib/raiz.mjs'

const a = argumentos()
const sair = (o, c = 0) => { process.stdout.write(JSON.stringify(o) + '\n'); process.exit(c) }
const r = a.raiz && a.raiz !== true ? { ok: true, raiz: a.raiz } : resolverRaiz()
if (!r.ok) sair({ ok: false, mensagem: r.mensagem }, 1)
const pasta = join(r.raiz, 'criativos')
const itens = ['conceitos.md', 'copy.csv', 'copy-novo.csv', 'conversa.md', 'roteiros', 'politica.md', 'vereditos-midia.csv', 'producao.md', 'briefing', 'midia']
const existentes = itens.filter(i => existsSync(join(pasta, i)))
if (!existentes.length) sair({ ok: true, movido: [], mensagem: 'Nada para guardar.' })
const dia = agoraIso().slice(0, 10)
let destino = join(pasta, 'rodadas', dia); let n = 1
while (existsSync(destino)) destino = join(pasta, 'rodadas', `${dia}-${++n}`)
mkdirSync(destino, { recursive: true })
for (const i of existentes) renameSync(join(pasta, i), join(destino, i))
const rel = destino.slice(r.raiz.length + 1).split('\\').join('/')
sair({ ok: true, destino: rel, movido: existentes, mensagem: `Guardei a rodada anterior em ${rel}/. Os vídeos e imagens de lá não entram no próximo plano.` })
