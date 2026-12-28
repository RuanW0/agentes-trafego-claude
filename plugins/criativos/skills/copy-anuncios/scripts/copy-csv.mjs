#!/usr/bin/env node
// Mexe em criativos/copy.csv sem regravar o que já foi revisado (contrato 4.7).
// Uso:
//   node copy-csv.mjs contar     <copy.csv>
//        Conta os caracteres e grava nas colunas chars_*. Não mexe em nenhuma outra coluna.
//   node copy-csv.mjs substituir <copy.csv> --ids c02-v2,c04-v1
//        Nas linhas "ajustar" pedidas, aplica os pares campo=texto de texto_substituto
//        (campos texto_principal, titulo, descricao, separados por " | "), volta só essas
//        linhas para "pendente" e reconta. As outras linhas ficam como estão.
//   node copy-csv.mjs mesclar    <copy.csv> <copy-novo.csv>
//        Acrescenta as linhas de copy-novo.csv no fim de copy.csv. O id continua a numeração
//        do conceito (c04-v1 já existe: a nova vira c04-v2), veredito "pendente", nenhuma
//        outra linha muda. Apaga copy-novo.csv no fim. Se só um dos dois tem a coluna modelo_de
//        (contrato 4.7), copy.csv passa a ter a coluna, vazia nas linhas antigas.
// Em seguida rode conferir.mjs copy.
import { readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs'
import { parseCsv, serializarCsv, contarChars } from '../../../scripts/lib/csv.mjs'
import { argumentos } from '../../../scripts/lib/raiz.mjs'
import { cabecalhoCopy } from '../../../scripts/lib/copy.mjs'

const a = argumentos()
const [modo, arq, novo] = a._
const sair = (o, c = 0) => { process.stdout.write(JSON.stringify(o) + '\n'); process.exit(c) }
const falhar = m => { process.stderr.write(m + '\n'); process.exit(1) }
const CAMPOS = ['texto_principal', 'titulo', 'descricao']
if (!['contar', 'substituir', 'mesclar'].includes(modo) || !arq) { process.stderr.write('uso: node copy-csv.mjs contar|substituir|mesclar <copy.csv> [...]\n'); process.exit(2) }
if (!existsSync(arq)) falhar(`não existe: ${arq}`)
const { cabecalho, registros } = parseCsv(readFileSync(arq, 'utf8'))
for (const c of CAMPOS) if (!cabecalho.includes('chars_' + c)) falhar(`falta a coluna chars_${c}`)
const contar = r => { const m = []; for (const c of CAMPOS) { const n = String(contarChars(r[c])); if (r['chars_' + c] !== n) m.push(`${r.id}.chars_${c}: ${r['chars_' + c] || '(vazio)'} -> ${n}`); r['chars_' + c] = n } return m }
const pendente = r => { r.veredito = 'pendente'; r.motivo_veredito = ''; r.texto_substituto = '' }

if (modo === 'contar') {
  const mudancas = registros.flatMap(contar)
  writeFileSync(arq, serializarCsv(cabecalho, registros), 'utf8')
  sair({ ok: true, linhas: registros.length, mudancas })
}

if (modo === 'substituir') {
  const ids = a.ids && a.ids !== true ? String(a.ids).split(',').map(x => x.trim()).filter(Boolean) : []
  if (!ids.length) falhar('use --ids c02-v2[,c04-v1]')
  const aplicados = []; const ignorados = []
  for (const id of ids) {
    const r = registros.find(x => x.id === id)
    if (!r) { ignorados.push({ id, motivo: 'não existe' }); continue }
    if (r.veredito !== 'ajustar' || !r.texto_substituto.trim()) { ignorados.push({ id, motivo: 'não está ajustar com texto substituto' }); continue }
    const pares = r.texto_substituto.split(/\s+\\?\|\s+/).map(p => p.match(/^\s*(texto_principal|titulo|descricao)\s*=\s*([\s\S]*)$/))
    if (pares.some(p => !p)) { ignorados.push({ id, motivo: 'texto_substituto fora do formato campo=texto' }); continue }
    for (const [, campo, texto] of pares) r[campo] = texto.trim()
    pendente(r); contar(r); aplicados.push(id)
  }
  writeFileSync(arq, serializarCsv(cabecalho, registros), 'utf8')
  sair({ ok: true, aplicados, ignorados })
}

// mesclar
if (!novo || !existsSync(novo)) falhar('uso: node copy-csv.mjs mesclar <copy.csv> <copy-novo.csv>')
const n = parseCsv(readFileSync(novo, 'utf8'))
const cabFinal = n.cabecalho.join(',') === cabecalho.join(',') ? cabecalho : cabecalhoCopy(cabecalho, n.cabecalho)
if (!cabFinal) falhar('copy-novo.csv com cabeçalho diferente de copy.csv')
const maior = {}
for (const r of registros) { const m = String(r.id).match(/^(c\d{2})-v(\d+)$/); if (m) maior[m[1]] = Math.max(maior[m[1]] || 0, Number(m[2])) }
const novos = []
for (const r of n.registros) {
  if (!/^c\d{2}$/.test(r.conceito)) falhar(`linha nova com conceito "${r.conceito}" fora do padrão c01`)
  const v = (maior[r.conceito] || 0) + 1
  maior[r.conceito] = v
  const linha = {}
  for (const k of cabFinal) linha[k] = r[k] ?? ''
  linha.id = `${r.conceito}-v${v}`
  pendente(linha); contar(linha)
  registros.push(linha); novos.push(linha.id)
}
writeFileSync(arq, serializarCsv(cabFinal, registros), 'utf8')
rmSync(novo)
sair({ ok: true, acrescentados: novos, linhas: registros.length })
