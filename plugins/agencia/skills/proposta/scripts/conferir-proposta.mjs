#!/usr/bin/env node
// Confere comercial/proposta.md antes de a skill dizer que está pronta.
// Sai 0 quando passa; 1 com a lista do que corrigir. Só lê.
//
// Uso: node conferir-proposta.mjs --arquivo fabrica/clientes/<slug>/comercial/proposta.md [--ficticio]

import { lerArgumentos, lerTexto } from '../../../scripts/lib.mjs'

const { opc } = lerArgumentos(process.argv.slice(2))
const arquivo = opc.arquivo
if (typeof arquivo !== 'string') { process.stdout.write('Falta --arquivo\n'); process.exit(1) }
const texto = lerTexto(arquivo)
if (texto === null) { process.stdout.write(`Não achei ${arquivo}\n`); process.exit(1) }

const falhas = []
const minusculo = texto.toLowerCase()
// comentários HTML do modelo não contam como texto da proposta
const semComentario = texto.replace(/<!--[\s\S]*?-->/g, '')

// 1. seções obrigatórias, nesta ordem (docs/contratos.md, seção 5)
const secoes = ['Escopo', 'Entregáveis', 'Preço de referência', 'Conta da operação com agentes', 'Premissas']
const titulos = texto.split(/\r?\n/).filter(l => /^## /.test(l)).map(l => l.slice(3).trim())
let ultimo = -1
for (const s of secoes) {
  const i = titulos.findIndex(t => t.toLowerCase().startsWith(s.toLowerCase()))
  if (i < 0) falhas.push(`falta a seção "## ${s}"`)
  else if (i < ultimo) falhas.push(`a seção "## ${s}" está fora de ordem`)
  else ultimo = i
}

// 2. cabeçalho de origem
if (!/^Gerado por agencia:proposta em \d{4}-\d{2}-\d{2}\./m.test(texto)) falhas.push('falta a linha "Gerado por agencia:proposta em AAAA-MM-DD."')
if (opc.ficticio && !/caso fict[ií]cio/i.test(texto)) falhas.push('caso fictício sem o aviso "Caso fictício"')

// 3. promessas proibidas (referencia.md, "O que a proposta nunca diz")
const proibidos = [
  [/\bgarant\w*[^.\n]{0,80}\b(cpa|roas|resultado|vendas?|retorno|lucro|faturamento|leads?|clientes novos)\b/gi, 'promessa de resultado'],
  [/\b(cpa|roas|resultado|vendas|faturamento)\b[^.\n]{0,40}\bgarantid\w*/gi, 'promessa de resultado'],
  [/\b(zero|sem nenhum|nenhum) (humano|ser humano|pessoa)s?\b/gi, 'operação sem humano'],
  [/\b100% autom[aá]tic\w*/gi, 'operação sem humano'],
  [/\bsem (precisar de )?(ningu[eé]m|pessoas)\b/gi, 'operação sem humano'],
  [/\b(demit|cortar (a|sua) equipe|mandar embora)\w*/gi, 'discurso de corte de pessoas'],
  [/\bparceir[oa] oficial da meta\b/gi, 'parceria com a Meta que não existe']
]
for (const [re, motivo] of proibidos) {
  for (const m of semComentario.matchAll(re)) {
    // Exceção só para a negação colada no verbo: "não garantimos", "nunca garantimos".
    // "não só garantimos" e "não apenas garantimos" continuam sendo promessa.
    const antes = semComentario.slice(Math.max(0, m.index - 12), m.index).toLowerCase()
    if (/\b(n[aã]o|nunca)\s+$/.test(antes)) continue
    falhas.push(`${motivo}: "${m[0]}"`)
  }
}

// número de ROAS ou CPA como meta, com ou sem "garantir" ("ROAS 5 no primeiro mês", "entregamos ROAS 5").
// Fora da tabela de contas do cliente, o texto não traz ROAS ou CPA seguido de número.
for (const linha of semComentario.split(/\r?\n/)) {
  if (/^\s*\|/.test(linha)) continue
  const m = linha.match(/\b(roas|cpa)\s*(de\s*|=\s*|:\s*)?(r\$\s*)?\d/i)
  if (m && !/break[- ]even|teto|empate|empatar|diagn[oó]stico/i.test(linha)) falhas.push(`número de ${m[1].toUpperCase()} como meta: "${linha.trim().slice(0, 80)}"`)
}

// 4. os cinco pontos de aprovação humana
const pontos = [['ativar', /ativa(r|ção)/], ['orçamento', /or[cç]amento/], ['criativo final', /criativo final/], ['públicos com dados pessoais', /dados pessoais/], ['relação com o cliente', /rela[cç][aã]o com o cliente/]]
for (const [nome, re] of pontos) if (!re.test(minusculo)) falhas.push(`a cláusula de aprovação humana não cita "${nome}"`)

// 5. a conta precisa das premissas e da faixa de 10 a 20
if (!/10 a 20/.test(texto)) falhas.push('a conta não cita a equipe de 10 a 20 pessoas')
if (!/c[aâ]mbio/i.test(texto)) falhas.push('falta o câmbio com data nas premissas')
if (!/lgpd/i.test(texto)) falhas.push('falta a cláusula de LGPD')

// 6. marcadores do modelo e dados por conferir não vão para o cliente
if (/\[validar/i.test(semComentario)) falhas.push('a proposta tem "[validar"; confirme o dado ou tire a frase')
const sobra = semComentario.match(/<[a-zà-ú][^<>\n]{0,60}>|AAAA-MM-DD|HH:MM/i)
if (sobra) falhas.push(`sobrou marcador do modelo: "${sobra[0]}"`)
if (/relat[oó]rio interno/i.test(semComentario)) falhas.push('a proposta cita "relatório interno", que o cliente não tem como abrir; troque pela fonte pública com link e data')

// 7. nenhum segredo
if (/(EAA[A-Za-z0-9]{20,}|access_token|sk-ant-|Bearer\s+[A-Za-z0-9])/.test(texto)) falhas.push('o texto parece conter um token; tire antes de enviar')

if (falhas.length) {
  process.stdout.write('A proposta ainda não passa:\n' + [...new Set(falhas)].map(f => `- ${f}`).join('\n') + '\n')
  process.exit(1)
}
process.stdout.write('Proposta conferida: seções em ordem, sem promessa de resultado, com os cinco pontos de aprovação humana, LGPD e premissas.\n')
