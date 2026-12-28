#!/usr/bin/env node
// Monta as imagens que criativos/producao.md lista, sem custo, a partir do anúncio validado do concorrente:
// o que está há mais tempo no ar no mesmo ângulo ou tipo de gancho (scripts/lib/modelos.mjs). Copia a
// estrutura (gancho, ordem, formato, layout e hierarquia), nunca o texto, o nome, o logo, as fotos ou a marca.
//
// Para cada imagem ou cartão de carrossel de producao.md (nome do contrato 4.4.2):
//   1. escolhe o modelo validado (formato imagem ou carrossel) e grava modelo_de (id, concorrente, dias no ar);
//      sem anúncio que sirva, segue o ângulo da estratégia e diz isso;
//   2. escolhe o layout (layouts.mjs) pela estrutura do modelo e o tratamento (fundo escuro, claro ou na cor viva da
//      marca). Imagens de conceitos diferentes do mesmo teste saem com layout e tratamento diferentes: a entrega da
//      Meta junta peças parecidas e trata como uma só, e o teste deixa de comparar os ângulos. Quando o layout do
//      modelo já está em outra imagem do teste, usa o anúncio validado seguinte e, sem ele, outro tipo de layout;
//   3. texto na arte: até 7 palavras da copy aprovada, de producao.md ou do arte= da revisão, a linha de apoio
//      (título aprovado) e o selo do botão; depoimento só com depoimento da ficha marcado autorizado: sim, e a
//      foto só a que o depoimento cita (campo foto); nada de antes e depois;
//   4. trava de similaridade contra pesquisa/anuncios.csv (scripts/lib/similaridade.mjs);
//   5. grava criativos/midia/fonte/<nome>.html e, com navegador, criativos/midia/<arquivo>.png;
//   6. registra as montadas em criativos/vereditos-midia.csv como pendente, origem montada, pelo vereditos.mjs.
// Sem navegador: grava só os HTML e devolve como instalar o Chrome.
//
// Uso: node montar.mjs --raiz <raiz> [--ids c03,c05 | --arquivos c03-4x5-1.png] [--refazer [arquivos]]
//        [--arte "<texto novo>" com um arquivo só em --arquivos: o arte= do ajustar da revisão; fica guardado
//        em montagem.json e vale nas próximas rodadas]
//        [--incluir-ia] [--sem-navegador] [--navegador <caminho>] [--sem-vereditos] [--agora <data e hora ISO>]
// montagem.json descreve o que está no disco: uma peça bloqueada, pulada ou com erro não apaga a entrada
// anterior (a imagem antiga continua lá, com o veredito que tinha).
// Saída: JSON {ok, navegador, como_instalar, montadas_agora, pecas, pendencias, vereditos}. Sai 1 só com erro de entrada.
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs'
import { join, dirname, basename, relative } from 'node:path'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { argumentos, resolverRaiz, agoraIso } from '../../../scripts/lib/raiz.mjs'
import { parseCsv, normalizar } from '../../../scripts/lib/csv.mjs'
import { lerConceitos, chave } from '../../../scripts/lib/conceitos.mjs'
import { ganchosDoRoteiro } from '../../../scripts/lib/roteiros.mjs'
import { escolherModelo, SAUDE } from '../../../scripts/lib/modelos.mjs'
import { comparar, lerBaseDaTrava } from '../../../scripts/lib/similaridade.mjs'
import { LAYOUTS, TAMANHOS, TRATAMENTO_PREFERIDO, montarHtml, paletaDoTratamento, textosVisiveis } from './layouts.mjs'
import { acharNavegador, comoInstalar, renderizar } from './navegador.mjs'

const aqui = dirname(fileURLToPath(import.meta.url))
const plugin = join(aqui, '..', '..', '..')
const a = argumentos()
const sair = (o, c = 0) => { process.stdout.write(JSON.stringify(o, null, 2) + '\n'); process.exit(c) }
const r = a.raiz && a.raiz !== true ? { ok: true, raiz: a.raiz } : resolverRaiz()
if (!r.ok) sair({ ok: false, erro: r.mensagem }, 1)
const raiz = r.raiz
const cr = join(raiz, 'criativos')
const lerSe = f => (existsSync(f) ? readFileSync(f, 'utf8') : null)
const lista = v => (v && v !== true ? String(v).split(',').map(s => s.trim()).filter(Boolean) : null)
const sha = s => createHash('sha256').update(s).digest('hex')
const agora = a.agora && a.agora !== true ? String(a.agora) : agoraIso()
const MAX_PALAVRAS = 7
const palavras = t => String(t || '').replace(/["“”]/g, '').trim().split(/\s+/).filter(Boolean).length

for (const [f, cmd] of [['conceitos.md', '/criativos:conceitos'], ['copy.csv', '/criativos:copy-anuncios'], ['producao.md', '/criativos:producao']]) {
  if (!existsSync(join(cr, f))) sair({ ok: false, erro: `Falta criativos/${f}. Digite ${cmd}.` }, 1)
}

// ---------- entradas ----------
const celulas = l => l.split(/(?<!\\)\|/).slice(1, -1).map(x => x.trim().replace(/\\\|/g, '|'))
const REGEX_MIDIA = /^(c\d{2})-(9x16|4x5|1x1)-(\d+)\.(mp4|mov|jpg|png)$/
function linhasDaProducao(texto) {
  const out = []
  const cartoes = new Map()
  let cartao = null
  for (const l of texto.split('\n')) {
    const h = l.match(/^###\s+(c\d{2}-(?:9x16|4x5|1x1)-\d+\.png)\s*$/)
    if (h) { cartao = h[1]; continue }
    const tc = cartao && l.match(/^-\s+Texto do cart[aã]o:\s*(.+)$/i)
    if (tc) cartoes.set(cartao, tc[1].trim())
    if (!l.startsWith('|')) continue
    const c = celulas(l)
    if (!REGEX_MIDIA.test(c[0] || '')) continue
    out.push({ arquivo: c[0], conceito: c[1], origem: c[2], fonte: c[3], peca: c[4], proporcao: c[5], texto_na_arte: c[6] || '' })
  }
  for (const x of out) if (!x.texto_na_arte && cartoes.has(x.arquivo)) x.texto_na_arte = cartoes.get(x.arquivo)
  return out
}
const producao = linhasDaProducao(readFileSync(join(cr, 'producao.md'), 'utf8'))
const conceitos = new Map(lerConceitos(readFileSync(join(cr, 'conceitos.md'), 'utf8')).map(b => [b.id, b]))
const copy = parseCsv(readFileSync(join(cr, 'copy.csv'), 'utf8')).registros
// anúncios e nomes de concorrente (nome inteiro, forma curta, slug, método, concorrentes_conhecidos)
const { anuncios, nomes } = lerBaseDaTrava(raiz)

// esperados.mjs da produção, com a origem montada: as imagens do primeiro teste (prioridade 1), uma por proporção
// de cada conceito, também o de vídeo (contrato 4.4.2). Imagem que falta em producao.md é montada do mesmo jeito.
const esp = spawnSync(process.execPath, [join(plugin, 'skills', 'producao', 'scripts', 'esperados.mjs'), '--raiz', raiz, '--origem-imagem', 'montada'], { encoding: 'utf8' })
let esperados = []
try { esperados = JSON.parse(esp.stdout).arquivos || [] } catch { /* segue com producao.md */ }
const porArquivo = new Map(esperados.map(x => [x.arquivo, x]))

// brief.yaml e ficha.yaml: leitura mínima, só módulos nativos
function bloco(texto, k) {
  if (!texto) return ''
  const ls = texto.split('\n')
  const i = ls.findIndex(l => l.startsWith(k + ':'))
  if (i < 0) return ''
  const fim = ls.findIndex((l, j) => j > i && /^\S/.test(l) && !l.startsWith('#'))
  return [ls[i].slice(k.length + 1), ...ls.slice(i + 1, fim < 0 ? undefined : fim)].join('\n')
}
const limpa = v => String(v ?? '').replace(/\s+#.*$/, '').trim().replace(/^["']|["']$/g, '')
const campo = (t, k, ind = 2) => { const m = String(t).match(new RegExp(`^ {${ind}}${k}:[ \\t]*(.*)$`, 'm')); const v = m ? limpa(m[1]) : ''; return v === 'null' || v === '~' ? '' : v }
const itens = t => String(t).split('\n').filter(l => /^ {2}- /.test(l)).map(l => l.replace(/^ {2}- /, '').trim())
const listaInline = v => (String(v).match(/^\[(.*)\]$/) ? String(v).slice(1, -1).split(',').map(s => limpa(s)).filter(Boolean) : [])
const flow = (s, k) => { const m = String(s).match(new RegExp(`\\b${k}:\\s*("([^"]*)"|'([^']*)'|([^,}]*))`)); return m ? limpa(m[2] ?? m[3] ?? m[4] ?? '') : '' }

const briefTxt = lerSe(join(raiz, 'negocio', 'brief.yaml')) || ''
const fichaTxt = lerSe(join(raiz, 'negocio', 'ficha.yaml')) || ''
const bNeg = bloco(briefTxt, 'negocio')
const nomeNegocio = campo(bNeg, 'nome') || campo(bloco(fichaTxt, 'negocio'), 'nome')
const regLinha = campo(bNeg, 'regulado')
const regulado = regLinha ? listaInline(regLinha) : [...((bNeg.match(/^ {2}regulado:[ \t]*\n((?: {4}- .*\n?)*)/m) || [])[1] || '').matchAll(/- (\S+)/g)].map(m => limpa(m[1]))
const saude = regulado.some(x => SAUDE.includes(x))
const rtBloco = (bNeg.match(/^ {2}responsavel_tecnico:[ \t]*\n((?: {4}.*\n?)*)/m) || [])[1] || ''
const rt = rtBloco ? { nome: campo(rtBloco, 'nome', 4), conselho: campo(rtBloco, 'conselho', 4), numero: campo(rtBloco, 'numero', 4), uf: campo(rtBloco, 'uf', 4), rqe: campo(rtBloco, 'rqe', 4) } : null
const provas = itens(bloco(briefTxt, 'provas')).map(s => ({ tipo: flow(s, 'tipo'), texto: flow(s, 'texto') || limpa(s) }))
const diferenciais = itens(bloco(briefTxt, 'diferenciais')).map(limpa)
const ofertas = bloco(briefTxt, 'ofertas').split(/^ {2}- /m).slice(1).map(t => ({
  id: limpa((t.match(/^id:[ \t]*(.*)$/m) || [])[1]), nome: campo(t, 'nome', 4), formato: campo(t, 'formato', 4), preco: campo(t, 'preco', 4), parcelamento: campo(t, 'parcelamento', 4),
  garantia_dias: campo(t, 'garantia_dias', 4), bonus: listaInline(campo(t, 'bonus', 4))
}))
const nicho = campo(bNeg, 'nicho')
// marca do aluno (opcional): bloco "marca:" da ficha ou do brief, cores em hexadecimal na ordem principal, secundária
const coresMarca = [...`${bloco(fichaTxt, 'marca')}\n${bloco(briefTxt, 'marca')}`.matchAll(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/g)].map(m => m[0])
// depoimentos reais: só os do bloco "depoimentos:" da ficha com autorizado: sim (texto, autor e, se houver,
// foto: o arquivo da pessoa em criativos/fotos/). Sem a autorização escrita, a fala não vai para a arte.
// Prova "depoimento" do brief não serve: não traz quem disse nem a autorização.
function depoimentosDaFicha() {
  const out = []
  const blocoDep = bloco(fichaTxt, 'depoimentos')
  for (const it of blocoDep.split(/^ {2}- /m).slice(1)) {
    const texto = /^texto:/m.test(it) ? limpa((it.match(/^\s*texto:[ \t]*(.*)$/m) || [])[1]) : limpa(it.split('\n')[0])
    const autor = limpa((it.match(/^\s*(?:autor|nome):[ \t]*(.*)$/m) || [])[1])
    const aut = limpa((it.match(/^\s*autoriza\w*:[ \t]*(.*)$/m) || [])[1]).toLowerCase()
    const foto = limpa((it.match(/^\s*foto:[ \t]*(.*)$/m) || [])[1]).replace(/^criativos\/fotos\//, '')
    if (texto) out.push({ texto, autor, foto: foto && foto !== 'null' ? basename(foto) : '', fonte: 'negocio/ficha.yaml', autorizado: ['sim', 'true', 'yes'].includes(aut) })
  }
  return out
}
const depoimentosFicha = depoimentosDaFicha()
const depoimentosReais = () => depoimentosFicha.filter(d => d.autorizado === true)

// logo e fotos do aluno (opcionais)
const IMG = /\.(png|jpe?g|webp|svg)$/i
const arqsDe = p => (existsSync(p) ? readdirSync(p).filter(f => IMG.test(f) && statSync(join(p, f)).isFile()).sort() : [])
const logo = arqsDe(join(cr, 'marca')).find(f => /^logo/i.test(f)) || arqsDe(join(cr, 'marca'))[0] || null
const fotos = arqsDe(join(cr, 'fotos'))
// foto própria do conceito (c03-*.jpg) ou foto geral da pasta (sem prefixo de conceito)
const fotoPropria = conceito => fotos.find(f => f.startsWith(conceito + '-') || f.startsWith(conceito + '.')) || null
const fotoGeral = fotos.find(f => !/^c\d{2}[-.]/.test(f)) || null
// foto no depoimento: só a que o próprio depoimento cita (campo foto), nunca uma foto qualquer da pasta
const fotoDoDepoimento = d => (d && d.foto && fotos.includes(d.foto) ? d.foto : null)

const CTA_PT = { LEARN_MORE: 'Saiba mais', SHOP_NOW: 'Comprar agora', SIGN_UP: 'Cadastre-se', SUBSCRIBE: 'Assinar', APPLY_NOW: 'Inscreva-se', GET_QUOTE: 'Peça um orçamento', CONTACT_US: 'Fale com a gente', BOOK_NOW: 'Agende agora', GET_OFFER: 'Ver oferta', ORDER_NOW: 'Peça agora', DOWNLOAD: 'Baixar', WATCH_MORE: 'Assista', WHATSAPP_MESSAGE: 'Chame no WhatsApp', MESSAGE_PAGE: 'Envie mensagem', CALL_NOW: 'Ligue agora', GET_DIRECTIONS: 'Como chegar', BUY_NOW: 'Comprar agora' }
const ORDEM = {
  'pergunta-dor': 'pergunta (dor) > apoio > botão',
  'prova-numero': 'prova em número > frase > apoio > botão',
  'lista-oferta': 'frase > benefícios > preço e garantia > botão',
  'nota-postit': 'frase forte > apoio > botão',
  'conversa-whatsapp': 'mensagem > resposta > botão',
  'foto-faixa': 'foto > frase > apoio > botão',
  depoimento: 'depoimento real > quem disse > botão'
}

// ---------- texto e layout de uma peça ----------
const n = normalizar
const dentro = (agulha, palheiro) => { const x = n(agulha).replace(/[^a-z0-9]+/g, ' ').trim(); return !!x && n(palheiro).replace(/[^a-z0-9]+/g, ' ').includes(x) }
// Item do brief (diferencial, bônus, formato da oferta, nicho) que a copy aprovada também diz, mesmo com outras
// palavras de ligação: 60% ou mais das palavras de conteúdo aparecem na copy (pelo começo da palavra, "prática"
// casa com "praticar"), e todo número do item aparece igual. O texto que vai para a arte é o do brief: real, da ficha.
const LIGACAO = new Set(['de', 'da', 'do', 'das', 'dos', 'em', 'no', 'na', 'nos', 'nas', 'com', 'para', 'por', 'um', 'uma', 'que', 'ao', 'aos', 'seu', 'sua', 'mais', 'ate'])
const termos = t => n(t).replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(w => w && (/\d/.test(w) || (w.length >= 3 && !LIGACAO.has(w))))
const raiz5 = w => (/\d/.test(w) ? w : w.slice(0, 5))
function dizNaCopy(item, blob) {
  const ts = termos(item)
  if (!ts.length) return false
  const doBlob = termos(blob)
  const tem = new Set(doBlob.map(raiz5))
  if (ts.filter(w => /\d/.test(w)).some(w => !doBlob.includes(w))) return false
  return ts.filter(w => tem.has(raiz5(w))).length >= Math.ceil(ts.length * 0.6)
}
const maiuscula = t => { const x = String(t || '').trim(); return x.charAt(0).toUpperCase() + x.slice(1) }
const citacoes = t => [...String(t).matchAll(/"([^"]+)"|“([^”]+)”/g)].map(m => m[1] || m[2])

// Texto na tela dos ganchos dos roteiros aprovados do conceito (imagem de conceito de vídeo): só os do gancho
// principal do conceito (gancho_slug), que é o {gancho} do nome do anúncio da imagem; a tela de outro gancho faria
// o nome do anúncio descrever um gancho que não está na arte. Roteiro aprovado = linha tipo roteiro com veredito
// aprovado em vereditos-midia.csv.
const pastaRoteiros = join(cr, 'roteiros')
const linhasMidia = existsSync(join(cr, 'vereditos-midia.csv')) ? parseCsv(readFileSync(join(cr, 'vereditos-midia.csv'), 'utf8')).registros : []
const roteiroAprovado = id => linhasMidia.some(r => r.tipo === 'roteiro' && r.id_peca === id && r.veredito === 'aprovado')
function telasDoRoteiro(b) {
  if (chave(b.campos.formato) !== 'video' || !existsSync(pastaRoteiros)) return []
  const gs = readdirSync(pastaRoteiros).filter(f => f.startsWith(b.id + '-') && /^c\d{2}-r\d+\.md$/.test(f)).sort()
    .filter(f => roteiroAprovado(f.replace(/\.md$/, '')))
    .flatMap(f => ganchosDoRoteiro(readFileSync(join(pastaRoteiros, f), 'utf8')).map(g => ({ ...g, roteiro: f.replace(/\.md$/, '') })))
    // texto que só faz sentido no vídeo ("Ouve isso", "assista até o fim") não vai para a imagem
    .filter(g => g.tela && !/\b(ouv\w*|ouc\w*|escut\w*|assist\w*|video|audio|som)\b/.test(n(g.tela)))
  return gs.filter(g => g.slug === b.campos.gancho_slug)
}

function textosDaPeca(x, b, arteRevisao = '') {
  const aprovadas = copy.filter(c => c.conceito === x.conceito && c.veredito === 'aprovado')
  if (!aprovadas.length) return { erro: 'conceito sem copy aprovada: digite /criativos:revisar-politica', pend: [] }
  const fonte = aprovadas.find(c => c.id === String(x.fonte).split(/\s+/)[0]) || aprovadas[0]
  const blob = aprovadas.map(c => [c.texto_principal, c.titulo, c.descricao].join('\n')).join('\n')
  const pend = []
  const pareceDepoimento = t => citacoes(aprovadas.map(c => c.texto_principal).join('\n')).some(q => dentro(t, q)) ||
    (b.campos.gancho_slug === 'prova-social' && /^(eu|hoje eu|minha|meu|meus|minhas)\b/.test(n(t)))
  const depoDe = t => depoimentosReais().find(d => dentro(t, d.texto))
  const candidatos = [
    ...(arteRevisao ? [{ t: arteRevisao, de: 'revisão (arte=)' }] : []),
    { t: x.texto_na_arte, de: 'producao.md' },
    ...telasDoRoteiro(b).map(g => ({ t: g.tela, de: `roteiro ${g.roteiro} gancho ${g.n} (texto na tela)` })),
    { t: fonte?.titulo, de: `copy ${fonte?.id} (título)` },
    ...aprovadas.filter(c => c !== fonte).map(c => ({ t: c.titulo, de: `copy ${c.id} (título)` })),
    { t: String(fonte?.texto_principal || '').split(/(?<=[.?!])\s|\n/)[0], de: `copy ${fonte?.id} (primeira frase)` }
  ]
  let escolha = null; let depo = null
  for (const c of candidatos) {
    const t = String(c.t || '').trim()
    if (!t) continue
    if (palavras(t) > MAX_PALAVRAS) { if (c.de === 'producao.md' || c.de === 'revisão (arte=)') pend.push(`${x.arquivo}: o texto na arte de producao.md tem ${palavras(t)} palavras; o limite é ${MAX_PALAVRAS}. Usei outro texto aprovado.`); continue }
    if (pareceDepoimento(t)) {
      const d = depoDe(t)
      if (!d) {
        const semAut = depoimentosFicha.find(q => dentro(t, q.texto))
        pend.push(semAut
          ? `${x.arquivo}: "${t}" está no bloco depoimentos da ficha sem autorizado: sim. Sem a autorização escrita, usei outro texto aprovado. Com a autorização assinada, marque autorizado: sim e monte de novo.`
          : `${x.arquivo}: "${t}" é fala de cliente e a ficha não tem esse depoimento. Sem depoimento real, usei outro texto aprovado. Para usar a fala, escreva o depoimento e a autorização no bloco depoimentos da ficha.`)
        continue
      }
      depo = d
    }
    escolha = { texto: t.replace(/^["“]|["”]$/g, ''), de: c.de }
    break
  }
  if (!escolha) return { erro: `nenhum texto aprovado com até ${MAX_PALAVRAS} palavras para a arte`, pend }
  if (!dentro(escolha.texto, blob) && (escolha.de === 'producao.md' || escolha.de === 'revisão (arte=)')) pend.push(`${x.arquivo}: o texto na arte não aparece igual na copy aprovada; a revisão confere.`)
  // apoio: título ou descrição aprovados; o nome do negócio sozinho não é apoio (a marca já aparece na arte)
  // (depois o título e a descrição das outras copies aprovadas do conceito), com até 12 palavras
  const apoio = [fonte?.titulo, fonte?.descricao, ...aprovadas.filter(c => c !== fonte).flatMap(c => [c.titulo, c.descricao])].map(s => String(s || '').trim())
    .find(s => s && palavras(s) <= 12 && n(s) !== n(escolha.texto) && n(s) !== n(nomeNegocio) && !pareceDepoimento(s)) || ''
  const prova = provas.find(p => p.tipo === 'numero' && dentro(p.texto, blob) && /\d/.test(p.texto))
  const mNum = prova && prova.texto.match(/^(.*?)(\d[\d.,]*)\s*(.*)$/)
  const oferta = ofertas.find(o => o.id === b.campos.oferta?.split(/\s/)[0]) || ofertas[0] || {}
  // benefícios: o que a oferta inclui no brief (diferenciais, bônus, formato) e a copy aprovada do conceito também diz;
  // de 2 a 4, sem repetir a frase principal nem o apoio
  const repete = i => dizNaCopy(i, escolha.texto)
  const itensOk = [...new Set([...diferenciais, ...(oferta.bonus || []), oferta.formato].filter(Boolean))]
    .filter(i => dizNaCopy(i, blob) && !repete(i))
    .map(maiuscula).slice(0, 4)
  const precoInt = oferta.preco ? String(Math.round(Number(oferta.preco))) : ''
  const temPreco = precoInt && new RegExp(`r\\$\\s?${precoInt}\\b`).test(n(blob))
  const parcela = oferta.parcelamento ? (n(blob).match(new RegExp(`\\b(em|ou)\\s+(ate\\s+)?${n(oferta.parcelamento).replace(/[^a-z0-9]/g, '')}\\b`)) || [])[0] : null
  const temParcela = oferta.parcelamento && dentro(oferta.parcelamento, blob)
  const d = oferta.garantia_dias
  const garantia = d && new RegExp(`\\b(${d}\\s+dias\\s+de\\s+garantia|garantia\\s+de\\s+${d}\\s+dias)\\b`).test(n(blob)) ? `Garantia de ${d} dias` : ''
  // contexto acima da frase principal: do que se trata, o nicho do brief ("Curso de inglês"). É identificação do
  // negócio, como o nome no topo, e não promessa; fica fora quando a frase principal ou o apoio já dizem isso.
  const contexto = [nicho].map(maiuscula).find(c => c && n(c) !== n(nomeNegocio) && !repete(c) && !(apoio && dizNaCopy(c, apoio) && termos(c).length > 1 && termos(c).every(w => termos(apoio).map(raiz5).includes(raiz5(w))))) || ''
  return {
    textos: {
      contexto,
      titulo_arte: escolha.texto,
      apoio,
      numero: mNum ? mNum[2] : '',
      numero_rotulo: mNum ? `${mNum[1]} ${mNum[3]}`.trim() : '',
      itens: itensOk,
      preco: temPreco ? `R$ ${precoInt}` : '',
      parcelas: temPreco && temParcela ? `${parcela ? parcela.replace(/^em ate/, 'em até') : 'ou'}${parcela ? '' : ' ' + oferta.parcelamento}` : '',
      garantia,
      autor: depo ? (depo.autor || 'Aluno ou cliente real') : '',
      cta: CTA_PT[fonte?.cta] || 'Saiba mais'
    },
    de: escolha.de,
    copy: fonte?.id || null,
    depo,
    pend
  }
}

// Layout que a estrutura de um anúncio validado pede.
function layoutDoModelo(m, t) {
  const tipo = m.tipo_gancho; const ang = m.angulo
  const temProva = !!t.textos.numero
  // lista-oferta pede de 2 a 4 benefícios reais; com menos, a frase vai num bilhete e a oferta fica na faixa de baixo
  const temOferta = t.textos.itens.length >= 2
  if (tipo === 'depoimento' || tipo === 'numero' || ang === 'prova_social') return temProva ? 'prova-numero' : 'nota-postit'
  if (tipo === 'pergunta' || ang === 'dor') return 'pergunta-dor'
  if (tipo === 'lista' || ['oferta', 'urgencia', 'educativo'].includes(ang)) return temOferta ? 'lista-oferta' : 'nota-postit'
  if (tipo === 'demonstracao' || ['comparacao', 'mecanismo'].includes(ang)) return 'conversa-whatsapp'
  return 'nota-postit'
}
// Sem anúncio validado: o layout sai do gancho do conceito.
function layoutDaEstrategia(b, t) {
  const g = b.campos.gancho_slug
  const temProva = !!t.textos.numero
  const temOferta = t.textos.itens.length >= 2
  if (g === 'pergunta' || /\?\s*$/.test(t.textos.titulo_arte)) return 'pergunta-dor'
  if (g === 'prova-social') return temProva ? 'prova-numero' : 'nota-postit'
  if (g === 'comparacao' || g === 'demonstracao') return 'conversa-whatsapp'
  if (g === 'oferta-direta') return temOferta ? 'lista-oferta' : 'nota-postit'
  return 'nota-postit'
}
// Outros tipos de layout que servem ao texto da peça, para quando os dos anúncios validados já estão em outras
// imagens do mesmo teste.
const outrosLayouts = t => [/\?\s*$/.test(t.textos.titulo_arte) && 'pergunta-dor', 'nota-postit', t.textos.numero && 'prova-numero', t.textos.itens.length >= 2 && 'lista-oferta', 'conversa-whatsapp', 'pergunta-dor'].filter(Boolean)

// Layouts possíveis de um visual, em ordem de preferência. Depoimento real e foto própria do conceito são fixos.
function opcoesDeLayout({ mod, b, t, conceito }) {
  if (t.depo) return { fixo: true, opcoes: [{ layout: 'depoimento', modelo: mod.modelo, de: 'depoimento', foto: fotoDoDepoimento(t.depo) }] }
  const propria = fotoPropria(conceito)
  if (propria) return { fixo: true, opcoes: [{ layout: 'foto-faixa', modelo: mod.modelo, de: 'foto', foto: propria }] }
  const op = []
  if (fotoGeral) op.push({ layout: 'foto-faixa', modelo: mod.modelo, de: 'foto', foto: fotoGeral })
  for (const m of mod.validados || []) op.push({ layout: layoutDoModelo(m, t), modelo: m, de: m.id === mod.modelo?.id ? 'modelo' : 'outro_modelo' })
  if (!mod.modelo) op.push({ layout: layoutDaEstrategia(b, t), modelo: null, de: 'estrategia' })
  for (const l of outrosLayouts(t)) op.push({ layout: l, modelo: mod.modelo, de: 'variedade' })
  const vistos = new Set()
  return { fixo: false, opcoes: op.filter(o => !vistos.has(o.layout) && vistos.add(o.layout)) }
}

// Um visual é uma imagem (as proporções dela) ou um carrossel (os cartões dele); é a mesma regra do plano (contrato 8.2).
const visualDe = x => (x.peca === 'carrossel' ? `${x.conceito}-carrossel` : `${x.conceito}-${x.arquivo.split('-')[2].replace(/\.png$/, '')}`)

// Distribui layout e tratamento entre os visuais de cada teste (conceitos com a mesma prioridade em conceitos.md):
// depoimento e foto própria primeiro, depois o visual cujo modelo está há mais tempo no ar, depois pelo nome. Cada um
// fica com a primeira opção de layout que ninguém do teste usa e com o primeiro tratamento livre na ordem do layout.
// Sem opção livre, repete o layout com outro tratamento: o par layout e tratamento não se repete enquanto houver par.
function distribuir(visuais) {
  const ordem = [...visuais].sort((p, q) => (q.fixo - p.fixo) || ((q.mod.modelo?.dias_no_ar ?? -1) - (p.mod.modelo?.dias_no_ar ?? -1)) || p.chave.localeCompare(q.chave))
  const grupos = new Map()
  const saida = new Map()
  for (const v of ordem) {
    if (!grupos.has(v.grupo)) grupos.set(v.grupo, { layouts: new Map(), tratamentos: new Set(), pares: new Set() })
    const g = grupos.get(v.grupo)
    const livre = v.opcoes.find(o => !g.layouts.has(o.layout))
    const escolha = livre || v.opcoes.find(o => TRATAMENTO_PREFERIDO[o.layout].some(t => !g.pares.has(`${o.layout}|${t}`))) || v.opcoes[0]
    const prefs = TRATAMENTO_PREFERIDO[escolha.layout]
    const tratamento = prefs.find(t => !g.tratamentos.has(t) && !g.pares.has(`${escolha.layout}|${t}`)) || prefs.find(t => !g.pares.has(`${escolha.layout}|${t}`)) || prefs[0]
    const primeiro = v.opcoes[0]
    const ocupados = v.opcoes.filter(o => g.layouts.has(o.layout) && o !== escolha).map(o => `${o.layout} em ${g.layouts.get(o.layout)}`)
    let motivo
    if (!livre) motivo = `os layouts que servem a esta peça já estão em outras imagens do mesmo teste (${ocupados.join(', ')}); repeti o layout com outro tratamento (${tratamento})`
    else if (escolha.de === 'outro_modelo') motivo = `o layout do anúncio validado ${primeiro.modelo?.id} já está em outra imagem do mesmo teste (${ocupados.join(', ')}); usei o anúncio validado seguinte (${escolha.modelo.id}, ${escolha.modelo.dias_no_ar} dias no ar)`
    else if (escolha.de === 'variedade') motivo = `os layouts dos anúncios validados já estão em outras imagens do mesmo teste (${ocupados.join(', ')}); usei outro tipo de layout para a Meta não juntar as imagens como uma só`
    else if (escolha.de === 'depoimento') motivo = 'depoimento real da ficha, com autorização'
    else if (escolha.de === 'foto') motivo = 'foto do aluno em criativos/fotos/'
    else if (escolha.de === 'estrategia') motivo = 'sem anúncio validado: layout pelo gancho do conceito'
    else motivo = 'layout do anúncio validado'
    g.layouts.set(escolha.layout, g.layouts.get(escolha.layout) || v.chave)
    g.tratamentos.add(tratamento)
    g.pares.add(`${escolha.layout}|${tratamento}`)
    saida.set(v.chave, { ...escolha, tratamento, motivo_layout: motivo })
  }
  return saida
}

// Texto que cada layout põe na arte (layouts.mjs): é o que vai para a revisão (varrer.mjs) e para a trava de similaridade.
const visiveis = textosVisiveis

// texto visível de um HTML que o aluno editou
const textoDoHtml = h => String(h).replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ').replace(/<title>[\s\S]*?<\/title>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&#8220;|&ldquo;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/✓/g, ' ').replace(/\s+/g, ' ').trim()

// ---------- execução ----------
const pastaMidia = join(cr, 'midia')
const pastaFonte = join(pastaMidia, 'fonte')
const arqManifesto = join(pastaFonte, 'montagem.json')
let manifesto = { versao: 1, gerado_por: 'criativos:montar-imagens', pecas: [] }
try { const m = JSON.parse(lerSe(arqManifesto) || 'null'); if (m && m.versao === 1 && Array.isArray(m.pecas)) manifesto = m } catch { /* recomeça */ }
const anterior = new Map(manifesto.pecas.map(p => [p.arquivo, p]))

const ids = lista(a.ids) ? new Set(lista(a.ids)) : null
const soArquivos = lista(a.arquivos) ? new Set(lista(a.arquivos)) : null
// --arte: o texto do ajustar da revisão (arte=<texto novo>) para um arquivo só; fica guardado em montagem.json
const arteNova = a.arte && a.arte !== true ? String(a.arte).replace(/\s+/g, ' ').trim() : null
if (a.arte !== undefined && !arteNova) sair({ ok: false, erro: '--arte precisa do texto novo entre aspas' }, 1)
if (arteNova && (!soArquivos || soArquivos.size !== 1)) sair({ ok: false, erro: 'use --arte com um arquivo só em --arquivos (o arquivo do ajustar da revisão)' }, 1)
if (arteNova && palavras(arteNova) > MAX_PALAVRAS) sair({ ok: false, erro: `o texto novo tem ${palavras(arteNova)} palavras; o limite na arte é ${MAX_PALAVRAS}` }, 1)
const arquivoArte = arteNova ? [...soArquivos][0] : null
const refazer = a.refazer === true ? 'todas' : (lista(a.refazer) ? new Set(lista(a.refazer)) : null)
const deveRefazer = arq => refazer === 'todas' || (refazer && refazer.has(arq)) || arq === arquivoArte
const nav = a['sem-navegador'] ? { caminho: null, motivo: 'pedido sem navegador (--sem-navegador)' } : acharNavegador({ indicado: a.navegador && a.navegador !== true ? String(a.navegador) : null })

const pecas = []; const pendencias = []; const montadasAgora = []
// arquivos cuja entrada anterior de montagem.json continua valendo (bloqueada: nada mudou no disco)
const manter = new Set()
// Imagem do primeiro teste que esperados.mjs lista e producao.md não (producao.md de antes da imagem para todo
// conceito, em 4x5 e 9x16): entra quando producao.md já usa a origem montada.
const faltamNaProducao = producao.some(x => x.origem === 'montada')
  ? esperados.filter(x => x.peca === 'imagem' && x.origem === 'montada' && !producao.some(p => p.arquivo === x.arquivo))
    .map(x => {
      // texto na arte da mesma imagem em outra proporção, se producao.md tem (é o mesmo visual)
      const irma = producao.find(p => p.conceito === x.conceito && ['imagem', 'carrossel'].includes(p.peca) && p.texto_na_arte && p.arquivo.split('-')[2] === x.arquivo.split('-')[2])
      return { arquivo: x.arquivo, conceito: x.conceito, origem: 'montada', fonte: irma?.fonte || x.fonte, peca: 'imagem', proporcao: x.proporcao, texto_na_arte: irma?.texto_na_arte || '', fora_da_producao: true }
    })
  : []
const todas = [...producao, ...faltamNaProducao].filter(x => ['imagem', 'carrossel'].includes(x.peca) && /\.png$/.test(x.arquivo))
const alvo = todas.filter(x => (!ids || ids.has(x.conceito)) && (!soArquivos || soArquivos.has(x.arquivo)))
for (const x of alvo.filter(y => y.fora_da_producao)) pendencias.push(`${x.arquivo}: não está em criativos/producao.md; montei pela lista da produção (imagem para todo conceito do primeiro teste). Digite /criativos:producao para atualizar a lista.`)
if (!alvo.length) pendencias.push('producao.md não lista imagem nem cartão de carrossel para montar (vídeo é gravado, não montado).')
if (arquivoArte && !alvo.some(x => x.arquivo === arquivoArte)) sair({ ok: false, erro: `${arquivoArte} não está em producao.md como imagem ou cartão de carrossel` }, 1)
const totalCartoes = c => alvo.filter(x => x.conceito === c.conceito && x.peca === 'carrossel' && x.proporcao === c.proporcao).length
const h1De = h => { const m = String(h).match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i); return m ? textoDoHtml(m[1]) : null }
const arteDe = x => (x.arquivo === arquivoArte ? arteNova : (anterior.get(x.arquivo)?.arte_da_revisao?.texto || ''))
const modeloDe = b => escolherModelo(b, anuncios, { formatos: ['imagem', 'carrossel'], regulado })

// Layout e tratamento de cada visual, decididos com todas as imagens da lista (também as fora de --ids e --arquivos),
// para a escolha não mudar conforme o pedido.
const visuais = new Map()
for (const x of todas) {
  const chaveVisual = visualDe(x)
  const b = conceitos.get(x.conceito)
  if (visuais.has(chaveVisual) || !b || (x.origem === 'ia' && !a['incluir-ia'])) continue
  const t = textosDaPeca(x, b, arteDe(x))
  if (t.erro) continue
  const mod = modeloDe(b)
  visuais.set(chaveVisual, { chave: chaveVisual, grupo: String(b.campos.prioridade || '').trim() || 'sem prioridade', mod, ...opcoesDeLayout({ mod, b, t, conceito: x.conceito }) })
}
const distribuicao = distribuir([...visuais.values()])

for (const x of alvo) {
  const reg = { arquivo: x.arquivo, conceito: x.conceito, peca: x.peca, proporcao: x.proporcao }
  const ant = anterior.get(x.arquivo)
  const pular = (situacao, motivo) => { pecas.push({ ...reg, situacao, motivo }); if (ant) ant.ultima_tentativa = { situacao, em: agora, motivo } }
  const b = conceitos.get(x.conceito)
  if (!b) { pular('pulada', 'conceito não existe em conceitos.md'); continue }
  if (x.origem === 'ia' && !a['incluir-ia']) { pular('pulada', 'origem ia em producao.md: gere com /criativos:gerar-criativos (pago) ou peça para montar mesmo assim'); continue }
  if (!TAMANHOS[x.proporcao]) { pular('pulada', `proporção ${x.proporcao} fora de 9x16, 4x5, 1x1`); continue }
  const png = join(pastaMidia, x.arquivo)
  const existe = existsSync(png)
  const nossa = !!(existe && ant && ant.png_bytes && ant.png_bytes === statSync(png).size)
  if (existe && !nossa && !deveRefazer(x.arquivo)) {
    pular('pulada', ant ? 'o arquivo mudou depois da montagem (alguém trocou a imagem): não mexi. Revise com /criativos:revisar-politica ' + x.arquivo : 'o arquivo já existe em criativos/midia/ e não foi montado aqui: não mexi')
    continue
  }
  // imagem que já está no disco, montada aqui: tamanho, data e o HTML de onde saiu
  const pngAnterior = nossa ? { png_bytes: ant.png_bytes, montada_em: ant.montada_em, png_html_sha256: ant.png_html_sha256 ?? ant.html_sha256 } : null
  const t = textosDaPeca(x, b, arteDe(x))
  for (const p of t.pend || []) pendencias.push(p)
  if (t.erro) { pular('pulada', t.erro); continue }
  const mod = modeloDe(b)
  // layout, tratamento, modelo e foto do visual (distribuir); depoimento: só a foto que o depoimento cita
  const dist = distribuicao.get(visualDe(x))
  if (!dist) { pular('pulada', 'sem layout para a peça'); continue }
  const { layout, tratamento, motivo_layout: motivoLayout } = dist
  const modelo = dist.modelo
  const foto = dist.foto || null
  if (!LAYOUTS.includes(layout)) { pular('pulada', `layout ${layout} desconhecido`); continue }
  const relFonte = p => relative(pastaFonte, p).split('\\').join('/')
  const comRegistro = saude || regulado.includes('oab')
  const registro = rt && rt.numero ? `${String(rt.conselho).toUpperCase()}${rt.uf ? '-' + String(rt.uf).toUpperCase() : ''} ${rt.numero}` : ''
  const rodape = comRegistro && registro ? [rt.nome, registro, saude && rt.rqe ? `RQE ${rt.rqe}` : ''].filter(Boolean).join(', ') : ''
  if (comRegistro && !rodape) pendencias.push(`${x.arquivo}: nicho regulado sem responsável técnico no brief; a imagem sai sem a identificação e a revisão vai pedir.`)
  if (saude && rodape && !rt.rqe) pendencias.push(`${x.arquivo}: o brief não traz o RQE do responsável técnico. Se o anúncio fala de especialidade, o RQE vai junto do registro no rodapé.`)
  const nCartao = Number(x.arquivo.match(/-(\d+)\.png$/)[1])
  const trocado = dist.de === 'variedade' ? '; layout trocado para ficar diferente das outras imagens do teste' : ''
  const estrutura = modelo ? `${modelo.concorrente} ${modelo.id}, ${modelo.dias_no_ar} dias no ar: gancho ${modelo.tipo_gancho}, ângulo ${modelo.angulo}, ${modelo.formato}; ordem ${ORDEM[layout]}${trocado}` : `ângulo ${chave(b.campos.angulo)} da estratégia; ordem ${ORDEM[layout]}${trocado}`
  const motivoModelo = dist.de === 'outro_modelo' ? `anúncio validado seguinte, ${modelo.dias_no_ar} dias no ar: o de ${mod.modelo.dias_no_ar} dias (${mod.modelo.id}) já deu o layout de outra imagem do mesmo teste` : mod.motivo
  const dados = {
    layout, tratamento, proporcao: x.proporcao, arquivo: x.arquivo, estrutura,
    cores: paletaDoTratamento(coresMarca, tratamento), textos: t.textos,
    marca: { nome: nomeNegocio, logo: logo ? relFonte(join(cr, 'marca', logo)) : null },
    foto: foto ? relFonte(join(cr, 'fotos', foto)) : null,
    rodape, indicador: x.peca === 'carrossel' ? `${nCartao}/${totalCartoes(x)}` : null
  }
  const naArte = visiveis(layout, t.textos, rodape)
  // HTML que o aluno editou depois da última montagem: vale o dele
  const arqHtml = join(pastaFonte, x.arquivo.replace(/\.png$/, '.html'))
  // html_gerado_sha256 é o que a montagem escreveu da última vez; diferente do arquivo atual, o aluno mexeu.
  const htmlAtual = lerSe(arqHtml)
  const gerado = montarHtml(dados)
  const editado = !!(htmlAtual && ant && ant.html_gerado_sha256 && sha(htmlAtual) !== ant.html_gerado_sha256 && !deveRefazer(x.arquivo))
  const html = editado ? htmlAtual : gerado
  const textoParaTrava = editado ? textoDoHtml(html) : Object.values(naArte).join('\n')
  // frase principal: a do h1 do HTML editado, ou a que a montagem escolheu
  const tituloArte = editado ? h1De(html) : t.textos.titulo_arte
  const nPalavras = tituloArte ? palavras(tituloArte) : null
  // trava no texto inteiro e, sozinhas, na frase principal e no apoio: a frase copiada do concorrente bloqueia mesmo
  // quando o resto da arte (benefícios, preço, botão) dilui a cobertura do texto inteiro
  const ORDEM_SIM = { ok: 0, atencao: 1, bloqueio: 2 }
  const partes = [textoParaTrava, tituloArte, ...(editado ? [] : [naArte.apoio])].filter(Boolean)
  const sim = partes.map(t => comparar(t, anuncios, nomes)).reduce((a, b) => (ORDEM_SIM[b.situacao] > ORDEM_SIM[a.situacao] ? b : a))
  const entrada = {
    ...reg,
    origem: 'montada',
    layout,
    tratamento,
    motivo_layout: motivoLayout,
    modelo_de: modelo ? { id: modelo.id, concorrente: modelo.concorrente, dias_no_ar: modelo.dias_no_ar, formato: modelo.formato, angulo: modelo.angulo, tipo_gancho: modelo.tipo_gancho } : null,
    motivo_modelo: motivoModelo,
    estrutura,
    textos: editado ? { editado_pelo_aluno: textoParaTrava } : naArte,
    titulo_arte: tituloArte,
    palavras_titulo_arte: nPalavras,
    texto_de: editado ? 'HTML editado pelo aluno' : t.de,
    copy: t.copy,
    depoimento_real: t.depo ? { fonte: t.depo.fonte, autor: t.depo.autor, autorizado: true, foto: foto ? `criativos/fotos/${foto}` : null } : null,
    foto: foto ? `criativos/fotos/${foto}` : null,
    logo: logo ? `criativos/marca/${logo}` : null,
    html: `criativos/midia/fonte/${basename(arqHtml)}`,
    html_sha256: sha(html),
    html_gerado_sha256: editado ? ant.html_gerado_sha256 : sha(gerado),
    editado_pelo_aluno: editado,
    similaridade: { situacao: sim.situacao, cobertura: sim.cobertura, sequencia: sim.sequencia, anuncio: sim.anuncio, motivos: sim.motivos },
    arte_da_revisao: x.arquivo === arquivoArte ? { texto: arteNova, em: agora } : (ant?.arte_da_revisao || null)
  }
  if (!entrada.arte_da_revisao) delete entrada.arte_da_revisao
  // bloqueada: nada muda no disco; a entrada anterior (e a imagem antiga, com o veredito dela) continua
  const bloquear = motivo => {
    pecas.push({ ...entrada, situacao: 'bloqueada', png: false, motivo })
    if (ant) { ant.ultima_tentativa = { situacao: 'bloqueada', em: agora, motivo }; manter.add(x.arquivo) }
  }
  if (editado && !tituloArte) { bloquear('no HTML editado não achei a frase principal (a tag h1). Sem ela, não dá para conferir o limite de 7 palavras. Ponha a frase entre <h1 class="titulo"> e </h1> e monte de novo.'); continue }
  if (editado && nPalavras > MAX_PALAVRAS) { bloquear(`a frase principal do HTML editado tem ${nPalavras} palavras; o limite na arte é ${MAX_PALAVRAS}. Encurte o texto do h1 em ${entrada.html} e monte de novo.`); continue }
  if (editado) pendencias.push(`${x.arquivo}: usei o HTML que você editou. A revisão confere o texto novo.`)
  if (foto) pendencias.push(`${x.arquivo}: usa a foto criativos/fotos/${foto}. Quem aparece precisa ter autorizado o uso da imagem.`)
  if (sim.situacao === 'bloqueio') { bloquear(`parecido demais com anúncio de concorrente: ${sim.motivos.join('; ')}`); continue }
  if (sim.situacao === 'atencao') pendencias.push(`${x.arquivo}: ${sim.motivos.join('; ')}. A revisão confere.`)
  mkdirSync(pastaFonte, { recursive: true })
  const emDia = pngAnterior && pngAnterior.png_html_sha256 === entrada.html_sha256 && !deveRefazer(x.arquivo)
  if (!editado) writeFileSync(arqHtml, html, 'utf8')
  if (emDia) { pecas.push({ ...entrada, situacao: 'em_dia', png: true, ...pngAnterior }); continue }
  // sem PNG novo: a imagem antiga (se for daqui) continua no disco e fica marcada como desatualizada
  const antiga = pngAnterior ? { png: true, ...pngAnterior, png_desatualizada: true } : { png: false }
  if (!nav.caminho) { pecas.push({ ...entrada, situacao: 'so_html', ...antiga }); continue }
  const rr = renderizar(nav.caminho, arqHtml, png, TAMANHOS[x.proporcao].largura, TAMANHOS[x.proporcao].altura)
  if (!rr.ok) { pecas.push({ ...entrada, situacao: 'erro', ...antiga, motivo: rr.erro }); continue }
  pecas.push({ ...entrada, situacao: 'montada', png: true, png_bytes: statSync(png).size, montada_em: agora, png_html_sha256: entrada.html_sha256 })
  montadasAgora.push(x.arquivo)
}

// manifesto: o que está no disco. Peça desta rodada com texto entra nova; bloqueada e pulada mantêm a
// entrada anterior; as das rodadas anteriores que não entraram agora ficam como estavam.
const daVez = new Set(pecas.filter(p => p.textos && !manter.has(p.arquivo)).map(p => p.arquivo))
manifesto = {
  versao: 1,
  gerado_por: 'criativos:montar-imagens',
  atualizado_em: agora,
  navegador: nav.caminho ? basename(nav.caminho) : null,
  regra_modelo: 'anúncio do concorrente há mais tempo no ar no mesmo ângulo ou tipo de gancho, 14 dias ou mais; copia a estrutura, nunca o texto, nome, logo, foto ou marca',
  regra_visual: 'imagens de conceitos diferentes do mesmo teste com layout e tratamento diferentes; o layout do modelo já usado passa para o anúncio validado seguinte e, sem ele, para outro tipo de layout',
  pecas: [...pecas.filter(p => daVez.has(p.arquivo)).map(({ motivo, ...p }) => (motivo ? { ...p, motivo } : p)), ...[...anterior.values()].filter(p => !daVez.has(p.arquivo))]
}
if (manifesto.pecas.length) { mkdirSync(pastaFonte, { recursive: true }); writeFileSync(arqManifesto, JSON.stringify(manifesto, null, 2) + '\n', 'utf8') }

// vereditos-midia.csv só pelo vereditos.mjs (contrato 4.7.1): montada nova ou refeita volta a pendente
let vereditos = null
if (montadasAgora.length && !a['sem-vereditos']) {
  const v = spawnSync(process.execPath, [join(plugin, 'skills', 'revisar-politica', 'scripts', 'vereditos.mjs'), '--raiz', raiz, '--montadas', montadasAgora.join(',')], { encoding: 'utf8' })
  try { vereditos = JSON.parse(v.stdout) } catch { vereditos = { ok: false, erro: (v.stderr || '').trim() } }
}

const conta = s => pecas.filter(p => p.situacao === s).length
const semNav = !nav.caminho && pecas.some(p => p.situacao === 'so_html')
if (semNav) pendencias.unshift(`Sem navegador para virar imagem (${nav.motivo}). Gravei só o HTML em criativos/midia/fonte/. ${comoInstalar()}`)
sair({
  ok: true,
  navegador: nav.caminho ? { caminho: nav.caminho, de: nav.de } : null,
  motivo_sem_navegador: nav.caminho ? null : nav.motivo,
  como_instalar: nav.caminho ? null : comoInstalar(),
  resumo: { montadas: conta('montada'), em_dia: conta('em_dia'), so_html: conta('so_html'), bloqueadas: conta('bloqueada'), puladas: conta('pulada'), erros: conta('erro') },
  montadas_agora: montadasAgora,
  pecas: pecas.map(p => ({ arquivo: p.arquivo, situacao: p.situacao, layout: p.layout || null, tratamento: p.tratamento || null, modelo_de: p.modelo_de || null, motivo_modelo: p.motivo_modelo || null, titulo_arte: p.titulo_arte ?? p.textos?.titulo_arte ?? null, palavras_titulo_arte: p.palavras_titulo_arte ?? null, similaridade: p.similaridade?.situacao ?? null, motivo: p.motivo || null })),
  pendencias: [...new Set(pendencias)],
  vereditos
})
