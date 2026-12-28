#!/usr/bin/env node
// Copia o caso fictício Inglês Destravado para ./fabrica/, só as entradas do plugin criativos.
// Nunca sobrescreve: se ./fabrica/ já existe, para e avisa.
// O teto do exemplo vem com os créditos do Higgsfield em 0: nada pago roda.
// O teto de verdade sai de /negocio:diagnostico, com o seu "sim".
// Uso: node copiar-exemplo.mjs [--com-saidas]   (--com-saidas grava o resultado esperado em fabrica/_esperado/criativos/)
import { cpSync, existsSync, mkdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { argumentos } from './lib/raiz.mjs'

const a = argumentos()
const origem = join(dirname(fileURLToPath(import.meta.url)), '..', 'exemplos', 'ingles-destravado', 'fabrica')
const destino = join(process.cwd(), 'fabrica')
const sair = (o, c = 0) => { process.stdout.write(JSON.stringify(o) + '\n'); process.exit(c) }
if (existsSync(destino)) sair({ ok: false, mensagem: 'Já existe uma pasta fabrica/ aqui. Não vou mexer nela. Abra o Claude Code numa pasta vazia para testar o exemplo.' }, 1)
const entradas = ['negocio', 'pesquisa', 'trafego', 'config']
mkdirSync(destino, { recursive: true })
for (const p of entradas) cpSync(join(origem, p), join(destino, p), { recursive: true, errorOnExist: true, force: false })
if (a['com-saidas']) cpSync(join(origem, 'criativos'), join(destino, '_esperado', 'criativos'), { recursive: true, errorOnExist: true, force: false })
mkdirSync(join(destino, 'criativos', 'roteiros'), { recursive: true })
mkdirSync(join(destino, 'logs'), { recursive: true })
sair({ ok: true, destino, copiado: a['com-saidas'] ? [...entradas, '_esperado/criativos'] : entradas, aviso: 'Caso fictício: Inglês Destravado. Nada aqui é real.' })
