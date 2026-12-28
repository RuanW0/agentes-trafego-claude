#!/usr/bin/env node
// Lê e troca o cliente ativo (fabrica/config/cliente-ativo.json, docs/contratos.md 4.3) para o agencia:ciclo.
// Grava o arquivo pelo Node, sem passar por tool: por isso o comando não cita cliente-ativo.json
// e o guarda da agência fica calado (contrato 9.1).
// A rotina diária não troca o cliente ativo: ela lê cada cliente com trafego-meta:relatorio cliente <slug> (contrato 9.2).
//
// Uso:
//   node cliente-ativo.mjs ler                       mostra o cliente ativo
//   node cliente-ativo.mjs trocar --slug <slug>      troca o cliente ativo (agencia:ciclo)
//   opção comum: --raiz <pasta> (padrão ./fabrica)

import { mkdirSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { lerArgumentos, lerJson, ehPasta, agoraIso, SLUG } from './lib.mjs'

const { pos, opc } = lerArgumentos(process.argv.slice(2))
const comando = pos[0]
const raiz = typeof opc.raiz === 'string' ? opc.raiz : 'fabrica'
const ARQ = join(raiz, 'config', 'cliente-ativo.json')

function sair (msg, codigo = 0) {
  process.stdout.write(msg + '\n')
  process.exit(codigo)
}

function gravar (arq, obj) {
  mkdirSync(dirname(arq), { recursive: true })
  writeFileSync(arq + '.tmp', JSON.stringify(obj) + '\n', 'utf8')
  renameSync(arq + '.tmp', arq)
}

function atual () {
  const a = lerJson(ARQ)
  return a.ok && typeof a.valor.slug === 'string' ? a.valor.slug : null
}

function exigirSlug () {
  const s = typeof opc.slug === 'string' ? opc.slug : null
  if (!s || !SLUG.test(s)) sair('Falta --slug válido (letras minúsculas, números e hífen).', 1)
  if (!ehPasta(join(raiz, 'clientes', s))) sair(`Não achei ${join(raiz, 'clientes', s)}/. Nada mudou.`, 1)
  return s
}

if (!ehPasta(join(raiz, 'clientes'))) sair(`Sem ${raiz}/clientes/: layout de um negócio só, não há cliente ativo para trocar.`, 0)

if (comando === 'ler') {
  sair(JSON.stringify({ slug: atual() }))
}

if (comando === 'trocar') {
  const s = exigirSlug()
  gravar(ARQ, { versao: 1, slug: s, trocado_em: agoraIso() })
  sair(`Cliente ativo agora: ${s}.`)
}

sair('Comandos: ler, trocar --slug <slug>.', 1)
