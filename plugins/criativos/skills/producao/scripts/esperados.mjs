#!/usr/bin/env node
// Lista os arquivos de mídia que o plano vai precisar (contrato 4.4.2), sem custo.
//   vídeo: um arquivo por gancho e por proporção, da tabela do gancho de cada roteiro;
//   imagem: um arquivo por proporção do conceito; carrossel: 3 cartões por proporção.
//   Imagem montada (--origem-imagem montada, o padrão do piloto): todo conceito de prioridade 1 que não é carrossel
//   ganha imagem em 4x5 e 9x16, também o de vídeo, para o plano rodar sem esperar a gravação. No conceito de vídeo,
//   o número da imagem é o primeiro depois dos números dos vídeos (c01-4x5-7.png quando os vídeos vão de 1 a 6),
//   para a imagem ser outro visual (contrato 4.4.2); a imagem que já tem linha em vereditos-midia.csv mantém o número.
// Só entra conceito com pelo menos uma copy "aprovado" e roteiro que não está "bloqueado".
// criativos/vereditos-midia.csv é lido pelo nome da coluna (id_peca, tipo, arquivo_midia, gancho,
// veredito, norma; contrato 4.7.1), não pela posição. Cada arquivo sai com o gancho que vai para o
// nome do anúncio: o slug da linha do gancho no vídeo; o gancho_slug do conceito na imagem.
// Uso: node esperados.mjs --raiz <raiz> [--ids c01,c03 | --todos] [--origem-imagem montada|designer|ia]
// origem da imagem: montada (criativos:montar-imagens, grátis, padrão do piloto), designer ou ia (Higgsfield, pago).
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { argumentos, resolverRaiz } from '../../../scripts/lib/raiz.mjs'
import { parseCsv } from '../../../scripts/lib/csv.mjs'
import { lerConceitos, chave } from '../../../scripts/lib/conceitos.mjs'
import { ganchosDoRoteiro } from '../../../scripts/lib/roteiros.mjs'

const a = argumentos()
const sair = (o, c = 0) => { process.stdout.write(JSON.stringify(o) + '\n'); process.exit(c) }
const r = a.raiz && a.raiz !== true ? { ok: true, raiz: a.raiz } : resolverRaiz()
if (!r.ok) sair({ ok: false, mensagem: r.mensagem }, 1)
const cr = join(r.raiz, 'criativos')
if (!existsSync(join(cr, 'conceitos.md'))) sair({ ok: false, mensagem: 'Falta criativos/conceitos.md. Digite /criativos:conceitos.' }, 1)
if (!existsSync(join(cr, 'copy.csv'))) sair({ ok: false, mensagem: 'Falta criativos/copy.csv. Digite /criativos:copy-anuncios.' }, 1)
const conceitos = lerConceitos(readFileSync(join(cr, 'conceitos.md'), 'utf8'))
const copy = parseCsv(readFileSync(join(cr, 'copy.csv'), 'utf8')).registros
const midia = existsSync(join(cr, 'vereditos-midia.csv')) ? parseCsv(readFileSync(join(cr, 'vereditos-midia.csv'), 'utf8')).registros : []
const vereditoRoteiro = id => (midia.find(m => m.id_peca === id && m.tipo === 'roteiro') || {}).veredito || 'pendente'
const ids = a.ids && a.ids !== true ? new Set(String(a.ids).split(',').map(x => x.trim())) : null
const origemImg = ['ia', 'montada'].includes(a['origem-imagem']) ? a['origem-imagem'] : 'designer'
const rots = existsSync(join(cr, 'roteiros')) ? readdirSync(join(cr, 'roteiros')).filter(f => /^c\d{2}-r\d+\.md$/.test(f)).sort() : []

// Proporções da imagem montada do primeiro teste: 4x5 para o feed e 9x16 para Stories e Reels.
const PROPORCOES_MONTADA = ['4x5', '9x16']
const REGEX_ARQ = /^(c\d{2})-(9x16|4x5|1x1)-(\d+)\.(mp4|mov|jpg|png)$/
const arquivos = []; const fora = []; const pendencias = []
for (const b of conceitos) {
  const prio = Number(b.campos.prioridade)
  if (ids ? !ids.has(b.id) : (!a.todos && prio !== 1)) continue
  const aprovadas = copy.filter(x => x.conceito === b.id && x.veredito === 'aprovado').map(x => x.id)
  if (!aprovadas.length) { fora.push({ conceito: b.id, motivo: 'nenhuma copy aprovado' }); continue }
  const formato = chave(b.campos.formato)
  const props = String(b.campos.proporcoes || '').split(',').map(x => x.trim()).filter(Boolean)
  const imagemMontada = origemImg === 'montada' && prio === 1 && formato !== 'carrossel'
  const imagem = (p, n, extra = {}) => ({ arquivo: `${b.id}-${p}-${n}.png`, conceito: b.id, origem: origemImg, fonte: aprovadas[0], peca: 'imagem', proporcao: p, gancho: b.campos.gancho_slug || '', texto_na_arte: null, copies_aprovadas: aprovadas, ...extra })
  if (formato === 'video') {
    const doConceito = rots.filter(f => f.startsWith(b.id + '-'))
    if (imagemMontada) {
      // número da imagem: o que ela já tem em vereditos-midia.csv, ou o primeiro depois dos vídeos do conceito
      const nVideo = new Set([...doConceito.flatMap(f => ganchosDoRoteiro(readFileSync(join(cr, 'roteiros', f), 'utf8')).flatMap(g => g.arquivos)),
        ...midia.map(m => m.arquivo_midia)].map(x => String(x).match(REGEX_ARQ)).filter(m => m && m[1] === b.id && /^(mp4|mov)$/.test(m[4])).map(m => Number(m[3])))
      const jaTem = midia.map(m => String(m.arquivo_midia).match(REGEX_ARQ)).find(m => m && m[1] === b.id && /^(png|jpg)$/.test(m[4]) && !nVideo.has(Number(m[3])))
      const n = jaTem ? Number(jaTem[3]) : Math.max(0, ...nVideo) + 1
      for (const p of PROPORCOES_MONTADA) arquivos.push(imagem(p, n, { motivo: 'imagem montada do conceito de vídeo: o plano roda com ela sem esperar a gravação' }))
    }
    if (!doConceito.length) { pendencias.push(`${b.id}: sem roteiro. Digite /criativos:roteiros ${b.id}.`); continue }
    for (const f of doConceito) {
      const idr = f.replace(/\.md$/, '')
      const v = vereditoRoteiro(idr)
      if (v === 'bloqueado') { fora.push({ conceito: b.id, roteiro: idr, motivo: 'roteiro bloqueado' }); continue }
      if (v !== 'aprovado') pendencias.push(`${idr}: roteiro com veredito ${v}. Digite /criativos:revisar-politica antes de gravar.`)
      for (const g of ganchosDoRoteiro(readFileSync(join(cr, 'roteiros', f), 'utf8')))
        for (const arq of g.arquivos) arquivos.push({ arquivo: arq, conceito: b.id, origem: 'gravacao', fonte: `${idr} gancho ${g.n}`, peca: 'video', proporcao: arq.split('-')[1], gancho: g.slug, texto_na_arte: g.tela, veredito_roteiro: v })
    }
  } else if (formato === 'carrossel') {
    for (const p of props) for (let n = 1; n <= 3; n++) arquivos.push({ ...imagem(p, n), peca: 'carrossel' })
  } else {
    const todas = imagemMontada ? [...props, ...PROPORCOES_MONTADA.filter(p => !props.includes(p))] : props
    for (const p of todas) arquivos.push(imagem(p, 1))
  }
}
const linhaMidia = new Map(midia.map(m => [m.arquivo_midia, m]))
for (const x of arquivos) {
  x.ja_existe = existsSync(join(cr, 'midia', x.arquivo))
  x.veredito_midia = (linhaMidia.get(x.arquivo) || {}).veredito || null
}
sair({ ok: true, arquivos, fora, pendencias })
