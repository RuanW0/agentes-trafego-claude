#!/usr/bin/env node
// Trava de similaridade (regra e limites em lib/similaridade.mjs): compara o texto do aluno com o texto dos
// anúncios dos concorrentes de pesquisa/anuncios.csv. Copia-se a estrutura, nunca o texto, o nome ou a marca.
// Uso:
//   node similaridade.mjs --raiz <raiz> --copy [--ids c01-v1,c02-v1]   texto_principal, titulo e descricao de copy.csv
//   node similaridade.mjs --raiz <raiz> --montagem [--so c03-4x5-1.png]  texto na arte das imagens montadas
//   node similaridade.mjs --raiz <raiz> --texto "<texto avulso>"
// Saída: JSON {ok, limites, pecas: [{id, situacao, cobertura, sequencia, anuncio, concorrente, trecho, marcas, motivos}],
// bloqueio: [ids], atencao: [ids]}. Sai 0 sem bloqueio, 1 com bloqueio, 2 com uso errado.
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { argumentos, resolverRaiz } from './lib/raiz.mjs'
import { parseCsv } from './lib/csv.mjs'
import { LIMITES, comparar, lerBaseDaTrava } from './lib/similaridade.mjs'

const a = argumentos()
const sair = (o, c) => { process.stdout.write(JSON.stringify(o, null, 2) + '\n'); process.exit(c) }
const r = a.raiz && a.raiz !== true ? { ok: true, raiz: a.raiz } : resolverRaiz()
if (!r.ok) sair({ ok: false, erro: r.mensagem }, 2)
if (!a.copy && !a.montagem && !(a.texto && a.texto !== true)) sair({ ok: false, erro: 'use --copy, --montagem ou --texto "<texto>"' }, 2)

// nomes: concorrentes.csv, anuncios.csv, concorrentes_conhecidos do brief e da ficha, forma curta, slug e método
const { anuncios, nomes } = lerBaseDaTrava(r.raiz)
const lista = v => (v && v !== true ? new Set(String(v).split(',').map(s => s.trim()).filter(Boolean)) : null)

const pecas = []
if (a.copy) {
  const f = join(r.raiz, 'criativos', 'copy.csv')
  if (!existsSync(f)) sair({ ok: false, erro: 'falta criativos/copy.csv' }, 2)
  const ids = lista(a.ids)
  for (const x of parseCsv(readFileSync(f, 'utf8')).registros) {
    if (ids && !ids.has(x.id)) continue
    pecas.push({ id: x.id, tipo: 'copy', ...comparar([x.texto_principal, x.titulo, x.descricao].join('\n'), anuncios, nomes) })
  }
}
if (a.montagem) {
  const f = join(r.raiz, 'criativos', 'midia', 'fonte', 'montagem.json')
  if (!existsSync(f)) sair({ ok: false, erro: 'falta criativos/midia/fonte/montagem.json. Digite /criativos:montar-imagens.' }, 2)
  const so = lista(a.so)
  const m = JSON.parse(readFileSync(f, 'utf8'))
  for (const p of m.pecas || []) {
    if (so && !so.has(p.arquivo)) continue
    if (!p.textos) continue
    // o texto inteiro da arte e, sozinhas, a frase principal e o apoio (o resto da arte não dilui a frase copiada)
    const ordem = { ok: 0, atencao: 1, bloqueio: 2 }
    const partes = [Object.values(p.textos).filter(Boolean).join('\n'), p.textos.titulo_arte, p.textos.apoio].filter(Boolean)
    const pior = partes.map(t => comparar(t, anuncios, nomes)).reduce((x, y) => (ordem[y.situacao] > ordem[x.situacao] ? y : x))
    pecas.push({ id: p.arquivo, tipo: 'arte', ...pior })
  }
}
if (a.texto && a.texto !== true) pecas.push({ id: 'texto-avulso', tipo: 'texto', ...comparar(String(a.texto), anuncios, nomes) })

const bloqueio = pecas.filter(p => p.situacao === 'bloqueio').map(p => p.id)
const atencao = pecas.filter(p => p.situacao === 'atencao').map(p => p.id)
const aviso = anuncios.length ? null : 'pesquisa/anuncios.csv sem anúncios: a comparação só confere nomes de concorrente.'
sair({ ok: !bloqueio.length, limites: LIMITES, anuncios_comparados: anuncios.length, aviso, bloqueio, atencao, pecas }, bloqueio.length ? 1 : 0)
