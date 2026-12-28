#!/usr/bin/env node
// Para cada conceito, o anúncio validado do concorrente que serve de estrutura (regra em lib/modelos.mjs):
// o que está há mais tempo no ar no mesmo ângulo ou tipo de gancho, com 14 dias ou mais no ar.
// Usado por criativos:copy-anuncios (qualquer formato) e por montar-imagens (só imagem e carrossel).
// Uso: node modelos.mjs --raiz <raiz> [--ids c01,c03] [--formatos imagem,carrossel] [--com-texto]
// --com-texto traz o texto do anúncio, só para o copywriter ler a estrutura; nunca para copiar.
// Saída: JSON {ok, conceitos: [{conceito, modelo_de, modelo, motivo, alternativas}]}
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { argumentos, resolverRaiz } from './lib/raiz.mjs'
import { lerConceitos } from './lib/conceitos.mjs'
import { escolherModelo, lerAnuncios } from './lib/modelos.mjs'

const a = argumentos()
const sair = (o, c = 0) => { process.stdout.write(JSON.stringify(o, null, 2) + '\n'); process.exit(c) }
const r = a.raiz && a.raiz !== true ? { ok: true, raiz: a.raiz } : resolverRaiz()
if (!r.ok) sair({ ok: false, erro: r.mensagem }, 1)
const fc = join(r.raiz, 'criativos', 'conceitos.md')
if (!existsSync(fc)) sair({ ok: false, erro: 'Falta criativos/conceitos.md. Digite /criativos:conceitos.' }, 1)
const ids = a.ids && a.ids !== true ? new Set(String(a.ids).split(',').map(s => s.trim())) : null
const formatos = a.formatos && a.formatos !== true ? String(a.formatos).split(',').map(s => s.trim()) : null
const fb = join(r.raiz, 'negocio', 'brief.yaml')
const briefTxt = existsSync(fb) ? readFileSync(fb, 'utf8') : ''
const regInline = briefTxt.match(/^ {2}regulado:[ \t]*\[([^\]]*)\]/m)
const regulado = (regInline ? regInline[1].split(',') : [...((briefTxt.match(/^ {2}regulado:[ \t]*\n((?: {4}- .*\n?)*)/m) || [])[1] || '').matchAll(/- (\S+)/g)].map(m => m[1]))
  .map(s => s.trim().replace(/^["']|["']$/g, '')).filter(Boolean)
const anuncios = lerAnuncios(r.raiz)
const porId = new Map(anuncios.map(x => [String(x.id), x]))

const conceitos = lerConceitos(readFileSync(fc, 'utf8')).filter(b => !ids || ids.has(b.id)).map(b => {
  const e = escolherModelo(b, anuncios, { formatos, regulado })
  const out = { conceito: b.id, modelo_de: e.modelo_de, modelo: e.modelo, motivo: e.motivo, alternativas: e.alternativas }
  if (a['com-texto'] && e.modelo) {
    const x = porId.get(e.modelo.id)
    out.texto_do_modelo = { aviso: 'Só para ler a estrutura. Nunca copie frase, nome, marca ou mecanismo com nome.', gancho: x.gancho, texto_principal: x.texto_principal, titulo: x.titulo, descricao: x.descricao }
  }
  return out
})
sair({ ok: true, anuncios: anuncios.length, regra: 'há mais tempo no ar, mesmo ângulo ou tipo de gancho, 14 dias ou mais; copia a estrutura, nunca o texto', conceitos })
