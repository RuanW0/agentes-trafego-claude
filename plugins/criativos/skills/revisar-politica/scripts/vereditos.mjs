#!/usr/bin/env node
// Grava os vereditos da revisão de política. Nunca muda texto de anúncio.
//   Copy (id c01-v1): só as colunas veredito, motivo_veredito e texto_substituto de criativos/copy.csv.
//   Roteiro (id c01-r1): uma linha por arquivo de vídeo declarado na tabela do gancho, em
//     criativos/vereditos-midia.csv. Arquivo de IA (tipo video_ia) não herda o veredito do roteiro.
//   Mídia (id = nome do arquivo, c03-4x5-1.png) e conversa (id "conversa"): uma linha cada.
//   Imagem de conceito com formato carrossel fica com tipo carrossel, também quando vem de IA.
// vereditos-midia.csv (contrato 4.7.1): id_peca,tipo,arquivo_midia,gancho,veredito,norma,origem
//   gancho: no vídeo de roteiro, o slug da linha da tabela do gancho que lista o arquivo;
//   em imagem, carrossel e vídeo de IA, o gancho_slug do conceito; vazio na conversa.
//   É o {gancho} do nome do anúncio que o trafego-meta monta. Arquivo antigo, sem a coluna,
//   ganha a coluna na próxima gravação.
//   origem: de onde sai o arquivo (gravacao, designer, ia, montada); vazio na conversa. "montada" é a
//   imagem feita por criativos:montar-imagens: o piloto não conta essas linhas na saída da revisão
//   (contrato 4.14.3), porque elas são revisadas na etapa producao. Arquivo antigo ganha a coluna.
// Uso:
//   node vereditos.mjs --raiz <raiz> --json '<lista>'   (ou a lista pela entrada padrão; nunca num arquivo na pasta
//        do projeto: se precisar de arquivo, use a pasta temporária do sistema e apague no fim)
//   node vereditos.mjs --raiz <raiz> --revisao-montadas --json '<lista>'
//        (revisão das imagens montadas, etapa 10: grava o veredito de cada imagem de origem montada, troca ou acrescenta
//        a linha dela na tabela de criativos/politica.md e grava a contagem delas na linha "Imagens montadas:", logo
//        depois do "Resumo:" (que é da revisão da etapa 9 e fica como está). É o único
//        jeito de mexer em politica.md nessa etapa; o piloto reconhece essas mudanças como saída da etapa, não como
//        edição do aluno. Item: {"id":"c03-4x5-1.png","veredito":"aprovado","norma":"","trecho":"...","texto_substituto":"arte=..."})
//   node vereditos.mjs --raiz <raiz> --producao      (põe como pendente cada arquivo de producao.md que ainda não tem linha)
//   node vereditos.mjs --raiz <raiz> --montadas c03-4x5-1.png,c03-9x16-1.png
//        (imagem montada agora por montar-imagens: volta a pendente, origem montada, até a revisão da peça pronta)
//   node vereditos.mjs <raiz>/criativos/copy.csv < vereditos.json   (forma antiga, só copy)
// vereditos.json: [{"id":"c01-v1","veredito":"aprovado","motivo":"...","texto_substituto":""}, ...]
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { parseCsv, serializarCsv } from '../../../scripts/lib/csv.mjs'
import { argumentos } from '../../../scripts/lib/raiz.mjs'
import { ganchosDoRoteiro } from '../../../scripts/lib/roteiros.mjs'
import { lerConceitos, chave } from '../../../scripts/lib/conceitos.mjs'

const a = argumentos()
const falhar = m => { process.stderr.write(m + '\n'); process.exit(1) }
const raiz = a.raiz && a.raiz !== true ? a.raiz : (a._[0] ? dirname(dirname(a._[0])) : null)
if (!raiz) falhar('uso: node vereditos.mjs --raiz <raiz> < vereditos.json')
const arqCopy = a._[0] || join(raiz, 'criativos', 'copy.csv')
const arqMidia = join(raiz, 'criativos', 'vereditos-midia.csv')
const COLS = ['id_peca', 'tipo', 'arquivo_midia', 'gancho', 'veredito', 'norma', 'origem']
const ORIGENS = ['gravacao', 'designer', 'ia', 'montada']
const VALIDOS = ['aprovado', 'ajustar', 'bloqueado', 'pendente']
const REGEX_MIDIA = /^(c\d{2})-(9x16|4x5|1x1)-(\d+)\.(mp4|mov|jpg|png)$/
const midia = existsSync(arqMidia) ? parseCsv(readFileSync(arqMidia, 'utf8')).registros : []
const porArquivo = new Map(midia.map(r => [r.arquivo_midia, r]))
const upsert = (arquivo, campos) => { const r = porArquivo.get(arquivo) || { arquivo_midia: arquivo }; Object.assign(r, campos); if (!porArquivo.has(arquivo)) { porArquivo.set(arquivo, r); midia.push(r) } return r }

function ganchosDe(id) {
  const f = join(raiz, 'criativos', 'roteiros', id + '.md')
  if (!existsSync(f)) return null
  return ganchosDoRoteiro(readFileSync(f, 'utf8'))
}
function arquivosDoRoteiro(id) {
  const g = ganchosDe(id)
  return g ? g.flatMap(x => x.arquivos) : null
}
let conceitos = null
function campoDoConceito(conceito, campo) {
  if (!conceitos) {
    const f = join(raiz, 'criativos', 'conceitos.md')
    conceitos = new Map(existsSync(f) ? lerConceitos(readFileSync(f, 'utf8')).map(b => [b.id, b.campos]) : [])
  }
  return (conceitos.get(conceito) || {})[campo] || ''
}
const ganchoSlugDoConceito = conceito => campoDoConceito(conceito, 'gancho_slug')
// Tipo de uma imagem: cartão de conceito em carrossel fica 'carrossel' (o trafego-meta junta os
// cartões pelo tipo, contrato 4.4.2); o resto fica 'imagem'.
const tipoDaImagem = arquivo => {
  const m = String(arquivo).match(REGEX_MIDIA)
  return m && chave(campoDoConceito(m[1], 'formato')) === 'carrossel' ? 'carrossel' : 'imagem'
}
// Gancho da linha (contrato 4.7.1). Sem a fonte (roteiro ou conceito), fica o valor que já estava.
function ganchoDaLinha(r) {
  if (r.tipo === 'conversa') return ''
  if (r.tipo === 'roteiro') {
    const g = (ganchosDe(r.id_peca) || []).find(x => x.arquivos.includes(r.arquivo_midia))
    return g ? g.slug : (r.gancho || '')
  }
  const m = String(r.arquivo_midia || '').match(REGEX_MIDIA)
  return (m && ganchoSlugDoConceito(m[1])) || r.gancho || ''
}
// Origem que dá para saber sem producao.md: vídeo de roteiro é gravado; vídeo de IA é ia.
const origemDaLinha = r => (ORIGENS.includes(r.origem) ? r.origem : r.tipo === 'roteiro' ? 'gravacao' : r.tipo === 'video_ia' ? 'ia' : '')
const gravarMidia = () => {
  for (const r of midia) { r.gancho = ganchoDaLinha(r); r.origem = origemDaLinha(r) }
  writeFileSync(arqMidia, serializarCsv(COLS, midia), 'utf8')
}

if (a.producao) {
  const f = join(raiz, 'criativos', 'producao.md')
  if (!existsSync(f)) falhar('falta criativos/producao.md')
  const novos = []
  for (const l of readFileSync(f, 'utf8').split('\n')) {
    const cel = l.startsWith('|') ? l.split(/(?<!\\)\|/).slice(1, -1).map(x => x.trim()) : []
    if (!REGEX_MIDIA.test(cel[0] || '')) continue
    const [arq, , origem, fonte, peca] = cel
    // peca guardada como tipo (carrossel continua carrossel, também com origem ia); vídeo vira roteiro ou video_ia.
    const tipo = peca === 'video' ? (origem === 'ia' ? 'video_ia' : 'roteiro') : (peca || tipoDaImagem(arq))
    const atual = porArquivo.get(arq)
    // Cartão gravado como imagem por versão antiga: corrige só o tipo e mantém o veredito.
    if (atual && atual.tipo === 'imagem' && tipo === 'carrossel') { atual.tipo = 'carrossel'; if (!atual.origem && ORIGENS.includes(origem)) atual.origem = origem; continue }
    if (atual && !(origem === 'ia' && atual.tipo === 'roteiro')) { if (!atual.origem && ORIGENS.includes(origem)) atual.origem = origem; continue }
    const idPeca = tipo === 'roteiro' ? String(fonte).split(/\s+/)[0] : arq
    upsert(arq, { id_peca: idPeca, tipo, veredito: 'pendente', norma: '', origem: ORIGENS.includes(origem) ? origem : '' })
    novos.push(arq)
  }
  gravarMidia()
  process.stdout.write(JSON.stringify({ ok: true, pendentes_novos: novos, total: midia.length }) + '\n')
  process.exit(0)
}

if (a.montadas) {
  const arqs = a.montadas === true ? [] : String(a.montadas).split(',').map(x => x.trim()).filter(Boolean)
  if (!arqs.length) falhar('use --montadas c03-4x5-1.png[,c03-9x16-1.png]')
  const feitas = []; const ignoradas = []
  for (const arq of arqs) {
    if (!REGEX_MIDIA.test(arq) || !/\.(png|jpg)$/.test(arq)) { ignoradas.push({ arquivo: arq, motivo: 'não é imagem no padrão <conceito>-<proporcao>-<n>.png' }); continue }
    if (!existsSync(join(raiz, 'criativos', 'midia', arq))) { ignoradas.push({ arquivo: arq, motivo: 'arquivo não existe em criativos/midia/' }); continue }
    const atual = porArquivo.get(arq)
    const tipo = atual && ['imagem', 'carrossel'].includes(atual.tipo) ? atual.tipo : tipoDaImagem(arq)
    upsert(arq, { id_peca: arq, tipo, veredito: 'pendente', norma: '', origem: 'montada' })
    feitas.push(arq)
  }
  gravarMidia()
  process.stdout.write(JSON.stringify({ ok: true, pendentes_montadas: feitas, ignoradas, total: midia.length }) + '\n')
  process.exit(0)
}

let lista
try { lista = JSON.parse(a.json && a.json !== true ? String(a.json) : readFileSync(0, 'utf8')) } catch { falhar('JSON de vereditos ilegível') }
if (!Array.isArray(lista)) falhar('o JSON precisa ser uma lista')
const conferirItem = v => {
  const id = String(v && v.id)
  if (!VALIDOS.includes(v?.veredito)) falhar(`${id}: veredito "${v?.veredito}" inválido`)
  if (v.veredito === 'ajustar' && !String(v.texto_substituto || '').trim()) falhar(`${id}: ajustar sem texto_substituto`)
  if (['ajustar', 'bloqueado'].includes(v.veredito) && !String(v.motivo || v.norma || '').trim()) falhar(`${id}: ${v.veredito} sem motivo`)
  return id
}

// ---------- criativos/politica.md: linhas das imagens montadas e a contagem delas ----------
// A linha "Resumo:" é da revisão da etapa 9 (copy, roteiros, conversa) e fica como está. As imagens montadas têm a
// própria linha, logo depois do resumo: "Imagens montadas: 6 revisadas: 6 aprovadas, 0 para ajustar, 0 bloqueadas."
// O piloto ignora essa linha e as linhas da tabela dessas imagens na saída da revisão (regra 4.14.3).
const PREFIXO_MONTADAS = 'Imagens montadas:'
const celulasDe = l => l.split(/(?<!\\)\|/).slice(1, -1).map(x => x.trim())
const escCelula = t => String(t ?? '').replace(/\r?\n/g, ' ').replace(/(?<!\\)\|/g, '\\|').trim()
function linhaDasMontadas(linhasTabela, montadas) {
  const c = { total: 0, aprovado: 0, ajustar: 0, bloqueado: 0 }
  for (const l of linhasTabela) {
    const [id, veredito] = celulasDe(l)
    if (!montadas.has(id)) continue
    c.total++
    if (c[veredito] !== undefined) c[veredito]++
  }
  const pl = (n, um, varios) => `${n} ${n === 1 ? um : varios}`
  return `${PREFIXO_MONTADAS} ${pl(c.total, 'revisada', 'revisadas')}: ${pl(c.aprovado, 'aprovada', 'aprovadas')}, ${c.ajustar} para ajustar, ${pl(c.bloqueado, 'bloqueada', 'bloqueadas')}.`
}
function atualizarPolitica(itens, montadas) {
  const f = join(raiz, 'criativos', 'politica.md')
  if (!existsSync(f)) return { gravado: false, aviso: 'criativos/politica.md não existe; rode /criativos:revisar-politica antes' }
  const linhas = readFileSync(f, 'utf8').split('\n')
  const cab = linhas.findIndex(l => /^\|\s*id\s*\|/.test(l))
  if (cab < 0) return { gravado: false, aviso: 'criativos/politica.md sem a tabela | id | veredito | ...' }
  let fim = cab + 1
  while (fim + 1 < linhas.length && linhas[fim + 1].startsWith('|')) fim++
  const novas = []; const trocadas = []
  for (const v of itens) {
    const sub = String(v.texto_substituto || '').trim()
    const linha = `| ${[v.id, v.veredito, v.norma || (v.veredito === 'aprovado' ? '' : v.motivo), v.trecho, sub && !/^arte=/.test(sub) ? `arte=${sub}` : sub].map(escCelula).join(' | ')} |`.replace(/ {2,}\|/g, ' |')
    const i = linhas.findIndex((l, j) => j > cab + 1 && j <= fim && celulasDe(l)[0] === v.id)
    if (i >= 0) { linhas[i] = linha; trocadas.push(v.id) } else { linhas.splice(++fim, 0, linha); novas.push(v.id) }
  }
  const resumo = linhaDasMontadas(linhas.slice(cab + 2, fim + 1), montadas)
  const existente = linhas.findIndex(l => l.startsWith(PREFIXO_MONTADAS))
  if (existente >= 0) linhas[existente] = resumo
  else {
    // logo depois do "Resumo:"; sem ele, antes da linha das melhorias da Meta ou da tabela
    const r = linhas.findIndex(l => /^Resumo:/.test(l))
    const antes = r >= 0 ? r + 1 : [linhas.findIndex(l => /^Melhorias de criativo da Meta:/.test(l)), linhas.findIndex(l => /^\|\s*id\s*\|/.test(l))].find(x => x >= 0)
    linhas.splice(antes, 0, ...(r >= 0 ? ['', resumo] : [resumo, '']))
  }
  writeFileSync(f, linhas.join('\n'), 'utf8')
  return { gravado: true, linhas_novas: novas, linhas_trocadas: trocadas, resumo_montadas: resumo }
}

if (a['revisao-montadas']) {
  const montadas = new Set(midia.filter(r => r.origem === 'montada').map(r => r.arquivo_midia))
  const aplicados = []; const ignorados = []
  for (const v of lista) {
    const id = conferirItem(v)
    if (!montadas.has(id)) { ignorados.push({ id, motivo: 'não é imagem de origem montada em vereditos-midia.csv; use a revisão normal' }); continue }
    const norma = String(v.norma || v.motivo || '')
    upsert(id, { veredito: v.veredito, norma: v.veredito === 'aprovado' ? '' : norma })
    aplicados.push({ ...v, id })
  }
  if (aplicados.length) gravarMidia()
  const politica = aplicados.length ? atualizarPolitica(aplicados, montadas) : { gravado: false }
  process.stdout.write(JSON.stringify({ ok: true, aplicados: aplicados.map(v => v.id), ignorados, politica }) + '\n')
  process.exit(0)
}
const copy = existsSync(arqCopy) ? parseCsv(readFileSync(arqCopy, 'utf8')) : { cabecalho: [], registros: [] }
const porId = new Map(copy.registros.map(r => [r.id, r]))
const aplicados = []; const ignorados = []; let mexeuMidia = false
for (const v of lista) {
  const id = conferirItem(v)
  const norma = String(v.norma || v.motivo || '')
  if (/^c\d{2}-v\d+$/.test(id)) {
    const r = porId.get(id)
    if (!r) { ignorados.push({ id, motivo: 'id não existe em copy.csv' }); continue }
    r.veredito = v.veredito
    r.motivo_veredito = String(v.motivo || '')
    r.texto_substituto = v.veredito === 'ajustar' ? String(v.texto_substituto) : ''
    aplicados.push(id)
  } else if (/^c\d{2}-r\d+$/.test(id)) {
    const arqs = arquivosDoRoteiro(id)
    if (!arqs) { ignorados.push({ id, motivo: 'roteiro não existe' }); continue }
    if (!arqs.length) { ignorados.push({ id, motivo: 'roteiro sem arquivos na tabela do gancho' }); continue }
    for (const arq of arqs) {
      if (porArquivo.get(arq)?.tipo === 'video_ia') continue
      upsert(arq, { id_peca: id, tipo: 'roteiro', veredito: v.veredito, norma: v.veredito === 'aprovado' ? '' : norma })
    }
    mexeuMidia = true; aplicados.push(id)
  } else if (REGEX_MIDIA.test(id) || id === 'conversa') {
    const atual = porArquivo.get(id)
    const semLinha = /\.(mp4|mov)$/.test(id) ? 'video_ia' : tipoDaImagem(id)
    const tipo = id === 'conversa' ? 'conversa' : (atual?.tipo && atual.tipo !== 'roteiro' ? (atual.tipo === 'imagem' ? semLinha : atual.tipo) : semLinha)
    upsert(id === 'conversa' ? 'conversa.md' : id, { id_peca: id, tipo, veredito: v.veredito, norma: v.veredito === 'aprovado' ? '' : norma })
    mexeuMidia = true; aplicados.push(id)
  } else ignorados.push({ id, motivo: 'id que não é copy, roteiro, arquivo de mídia nem conversa' })
}
if (copy.cabecalho.length) writeFileSync(arqCopy, serializarCsv(copy.cabecalho, copy.registros), 'utf8')
if (mexeuMidia) gravarMidia()
const semVeredito = copy.registros.filter(r => !aplicados.includes(r.id)).map(r => r.id)
const conta = copy.registros.reduce((o, r) => { o[r.veredito] = (o[r.veredito] || 0) + 1; return o }, {})
process.stdout.write(JSON.stringify({ ok: true, aplicados, ignorados, sem_veredito_nesta_rodada: semVeredito, totais: conta, midia: midia.length }) + '\n')
