// Biblioteca de layouts das imagens montadas: HTML e CSS inline, sem rede, sem fonte externa e sem script.
// Cada layout copia a estrutura de um tipo de anúncio validado (gancho, ordem e hierarquia), nunca o
// visual de uma marca. As fontes são as do sistema; foto e logo do aluno entram por caminho relativo.
//
// Layouts (7):
//   pergunta-dor      pergunta grande, apoio, o que a oferta inclui, preço e garantia, botão (gancho de pergunta, dor)
//   prova-numero      número grande da prova do brief, rótulo, frase, apoio, oferta e botão (número, prova social)
//   lista-oferta      frase, 2 a 4 benefícios reais, preço e parcelas, garantia, botão (lista, oferta)
//   nota-postit       frase escrita num bilhete, apoio, oferta e botão (afirmação forte, erro comum, objeção)
//   conversa-whatsapp conversa desenhada, só com mensagens do próprio negócio: ele é o contato do topo e as
//                     mensagens chegam à esquerda, em branco, como recebidas por quem vê (demonstração, comparação)
//   foto-faixa        foto do aluno com faixa de texto (quando há foto em criativos/fotos/)
//   depoimento        só com depoimento real da ficha do aluno, nunca de cliente de concorrente
//
// Todos os layouts preenchem a área útil sem buraco: o tamanho da letra sai de uma estimativa da altura de cada
// bloco (frase, apoio, lista, oferta, botão), e o espaço que sobra fica dividido igual entre os blocos.

// Tratamentos (3): o fundo e o peso visual da peça. Imagens de conceitos diferentes no mesmo teste saem com layout e
// tratamento diferentes (montar.mjs escolhe), para a entrega da Meta não juntar as peças como se fossem uma só:
//   escuro    fundo escuro da marca, letra clara, destaque na cor viva
//   claro     fundo claro com um toque da marca, letra escura, faixa lateral na cor viva
//   destaque  fundo na cor viva da marca, letra escura ou clara (a que contrastar mais), botão na cor escura
// As cores saem do bloco marca da ficha; sem ele, azul-escuro e âmbar. Todo par de cor passa no contraste do WCAG:
// texto 4,5:1 contra o fundo, letra de destaque 3:1 (texto grande), texto do botão 4,5:1 contra o botão.

export const LAYOUTS = ['pergunta-dor', 'prova-numero', 'lista-oferta', 'nota-postit', 'conversa-whatsapp', 'foto-faixa', 'depoimento']
export const TRATAMENTOS = ['escuro', 'claro', 'destaque']
// Ordem de preferência do tratamento em cada layout: o primeiro que ainda não foi usado no teste.
export const TRATAMENTO_PREFERIDO = {
  'pergunta-dor': ['escuro', 'claro', 'destaque'],
  'prova-numero': ['escuro', 'destaque', 'claro'],
  'lista-oferta': ['destaque', 'claro', 'escuro'],
  'nota-postit': ['claro', 'destaque', 'escuro'],
  'conversa-whatsapp': ['claro', 'escuro', 'destaque'],
  'foto-faixa': ['escuro', 'destaque', 'claro'],
  depoimento: ['claro', 'escuro', 'destaque']
}

// Tamanho de cada proporção. No 9x16, 14% de cima e 20% de baixo ficam sem texto (interface do Stories e do Reels).
export const TAMANHOS = {
  '4x5': { largura: 1080, altura: 1350, topo: 90, base: 90 },
  '1x1': { largura: 1080, altura: 1080, topo: 80, base: 80 },
  '9x16': { largura: 1080, altura: 1920, topo: Math.round(1920 * 0.14), base: Math.round(1920 * 0.20) }
}
const LADO = 90

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
const atr = s => esc(s).replace(/\\/g, '/')

function luminancia(hex) {
  const m = String(hex).replace('#', '')
  const v = m.length === 3 ? m.split('').map(c => c + c).join('') : m
  const [r, g, b] = [0, 2, 4].map(i => parseInt(v.slice(i, i + 2), 16) / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export const contraste = hex => (luminancia(hex) > 0.35 ? '#141414' : '#ffffff')
const hexOk = h => /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(String(h || ''))

// Razão de contraste WCAG entre duas cores (1 a 21).
export const razao = (a, b) => { const [x, y] = [luminancia(a), luminancia(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
// Texto grande (número da prova, aspas) pede 3:1 contra o fundo (WCAG 2.x, 1.4.3, texto grande).
export const MIN_CONTRASTE_GRANDE = 3

// Cores: as da marca do aluno quando existem (ficha, bloco marca); senão um par neutro de alto contraste.
// destaqueTexto é a cor do destaque quando ele vira letra sobre o fundo (número, aspas): se a cor da marca
// não tem 3:1 contra o fundo, a letra sai na cor do texto, que sempre tem.
export function paleta(marca = []) {
  const [p, s] = marca.filter(hexOk)
  const fundo = p || '#14213d'
  const destaque = s || (luminancia(fundo) > 0.35 ? '#14213d' : '#fca311')
  const texto = contraste(fundo)
  const destaqueTexto = razao(destaque, fundo) >= MIN_CONTRASTE_GRANDE ? destaque : texto
  return { fundo, texto, destaque, sobreDestaque: contraste(destaque), destaqueTexto }
}

// ---------- cores por tratamento ----------
const normHex = h => { const m = String(h).replace('#', '').toLowerCase(); return '#' + (m.length === 3 ? m.split('').map(c => c + c).join('') : m) }
const rgb = h => [0, 2, 4].map(i => parseInt(normHex(h).slice(1 + i, 3 + i), 16))
const hex = v => '#' + v.map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('')
// mistura a cor a com b; t é a parte de b (0 a 1)
export const misturar = (a, b, t) => { const [x, y] = [rgb(a), rgb(b)]; return hex(x.map((c, i) => c + (y[i] - c) * t)) }
const croma = h => { const v = rgb(h); return (Math.max(...v) - Math.min(...v)) / 255 }
// A cor que contrasta mais com o fundo, entre quase preto e branco.
export const melhorTexto = fundo => (razao('#141414', fundo) >= razao('#ffffff', fundo) ? '#141414' : '#ffffff')
// Escurece (ou clareia) a cor aos poucos até ter o contraste mínimo contra o fundo; null quando não chega.
function ajustarAte(cor, fundo, min) {
  if (razao(cor, fundo) >= min) return cor
  const alvo = luminancia(fundo) > 0.18 ? '#000000' : '#ffffff'
  for (let t = 0.05; t <= 1.0001; t += 0.05) { const c = misturar(cor, alvo, t); if (razao(c, fundo) >= min) return c }
  return null
}
export const MIN_CONTRASTE_TEXTO = 4.5
// Cor que leva texto em cima (fundo, botão): escurecida até o texto branco ter 4,5:1 quando nem preto nem branco têm.
const comTexto = cor => (razao(melhorTexto(cor), cor) >= MIN_CONTRASTE_TEXTO ? cor : (ajustarAte(cor, '#ffffff', MIN_CONTRASTE_TEXTO) || '#141414'))
const NEUTRAS = ['#14213d', '#fca311']

// Cores da marca: a escura (a de menor luminância, escurecida até 7:1 com o branco quando precisa) e a viva (a de mais
// croma; sem cor viva na marca, um tom mais claro da escura).
export function coresDaMarca(marca = []) {
  const lista = [...new Set(marca.filter(hexOk).map(normHex))]
  const cores = lista.length ? lista : NEUTRAS
  const base = [...cores].sort((a, b) => luminancia(a) - luminancia(b))[0]
  const escura = razao(base, '#ffffff') >= 7 ? base : (ajustarAte(misturar(base, '#000000', 0.35), '#ffffff', 7) || '#141414')
  const vivas = cores.filter(c => croma(c) >= 0.3).sort((a, b) => croma(b) - croma(a) || luminancia(b) - luminancia(a))
  const viva = vivas[0] || misturar(escura, '#ffffff', 0.55)
  return { escura, viva }
}

// Paleta de um tratamento. Campos: fundo, texto, destaque (botão, marcadores, selo), sobreDestaque (texto no botão),
// destaqueTexto (destaque usado como letra: número, aspas, contexto), cartao e borda (cartão e linhas), claro (fundo claro).
export function paletaDoTratamento(marca = [], tratamento = 'escuro') {
  const { escura, viva } = coresDaMarca(marca)
  let fundo; let destaque
  if (tratamento === 'claro') {
    fundo = misturar(escura, '#ffffff', 0.93)
    if (luminancia(fundo) < 0.8) fundo = '#f6f5f2'
    destaque = viva
  } else if (tratamento === 'destaque') {
    fundo = comTexto(viva)
    destaque = razao(escura, fundo) >= MIN_CONTRASTE_GRANDE ? escura : melhorTexto(fundo)
  } else {
    fundo = escura
    destaque = razao(viva, fundo) >= MIN_CONTRASTE_GRANDE ? viva : (ajustarAte(viva, fundo, MIN_CONTRASTE_GRANDE) || '#ffffff')
  }
  destaque = comTexto(destaque)
  const texto = tratamento === 'claro' && razao(escura, fundo) >= 7 ? escura : melhorTexto(fundo)
  const destaqueTexto = ajustarAte(destaque, fundo, MIN_CONTRASTE_GRANDE) || texto
  const claro = luminancia(fundo) > 0.35
  const cartao = tratamento === 'claro' || (claro && texto !== '#ffffff') ? '#ffffff' : 'rgba(255,255,255,.08)'
  const borda = claro ? 'rgba(0,0,0,.10)' : 'rgba(255,255,255,.14)'
  return { tratamento, fundo, texto, destaque, sobreDestaque: melhorTexto(destaque), destaqueTexto, cartao, borda, claro, escura, viva }
}

// ---------- medida estimada do texto (sem script no HTML: a conta é feita aqui) ----------
// Largura média de um caractere em em, pela espessura da letra das fontes do sistema.
const LARGURA = { forte: 0.55, media: 0.49 }
function nLinhas(texto, f, largura, fator) {
  const cw = f * fator; const esp = f * 0.3
  let l = 1; let x = 0
  for (const w of String(texto || '').split(/\s+/).filter(Boolean)) {
    const ww = w.length * cw
    if (x && x + esp + ww > largura) { l++; x = ww } else x += (x ? esp : 0) + ww
  }
  return l
}
const alturaTexto = (texto, f, largura, lh, fator = LARGURA.media) => (texto ? nLinhas(texto, f, largura, fator) * f * lh : 0)

// Escolhe a escala dos blocos (k) e o corpo da frase principal (ft) para a soma das alturas caber na área útil
// sem sobra grande: entre as combinações que ocupam 86% ou mais da altura, a de frase principal maior (a frase é o
// gancho), sem deixar o resto do texto pequeno demais; sem nenhuma assim, a que ocupa mais.
function ajustar(medir, dispTotal, { ftMax, ftMin }) {
  // 6% da altura fica de folga: a estimativa erra um pouco e o respiro entre os blocos sai daí
  const disp = dispTotal * 0.94
  const opcoes = []
  for (let k = 1.3; k >= 0.6; k = Math.round((k - 0.05) * 100) / 100) {
    let ft = Math.round(ftMax * Math.min(1.1, k))
    while (ft > ftMin && medir(k, ft) > disp) ft -= 2
    if (medir(k, ft) <= disp) opcoes.push({ k, ft, ocupa: medir(k, ft) / disp })
  }
  if (!opcoes.length) return { k: 0.6, ft: ftMin }
  // o resto do texto (apoio, benefícios, preço) não fica pequeno demais para ler no celular: k de 0.85 para cima
  for (const kMin of [0.85, 0.7, 0]) {
    const cheias = opcoes.filter(o => o.k >= kMin && o.ocupa >= 0.86 && o.ft >= ftMin + 4)
    if (cheias.length) return cheias.sort((a, b) => b.ft - a.ft || b.k - a.k)[0]
  }
  return opcoes.sort((a, b) => b.ocupa - a.ocupa)[0]
}

function base(d, css, corpoHtml) {
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src file: data:; style-src 'unsafe-inline'">
<!-- Montado por criativos:montar-imagens. Layout ${esc(d.layout)}${d.tratamento ? `, tratamento ${esc(d.tratamento)}` : ''}, ${d.largura}x${d.altura}. Edite o texto entre as tags e rode /criativos:montar-imagens de novo, ou abra no navegador e salve a imagem. -->
<!-- Estrutura de: ${esc(d.estrutura || 'ângulo da estratégia')}. Só a estrutura; nenhum texto, nome, logo ou foto do concorrente. -->
<title>${esc(d.arquivo || 'imagem')}</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${d.largura}px;height:${d.altura}px;overflow:hidden}
body{position:relative;background-color:${d.cores.fundo};color:${d.cores.texto};font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased}
.palco{position:absolute;left:${LADO}px;right:${LADO}px;top:${d.seguro.topo}px;bottom:${d.seguro.base}px;display:flex;flex-direction:column;justify-content:space-between}
.marca{display:flex;align-items:center;gap:18px;font-weight:800;font-size:${px(34 * d.k)};letter-spacing:.01em;line-height:1.2}
.marca img{max-height:${px(72 * d.k)};max-width:360px;object-fit:contain}
.contexto{display:flex;align-items:center;gap:16px;font-weight:800;font-size:${px(30 * d.k)};letter-spacing:.08em;text-transform:uppercase;line-height:1.2;color:${d.cores.destaqueTexto};margin-bottom:${px(22 * d.k)}}
.contexto::before{content:"";flex:0 0 auto;width:${px(44 * d.k)};height:${px(8 * d.k)};border-radius:4px;background:${d.cores.destaque}}
.titulo{font-weight:900;line-height:1.04;letter-spacing:-.015em;font-size:${px(d.ft)}}
.apoio{font-weight:600;line-height:1.2;opacity:.94;font-size:${px(44 * d.k)};margin-top:${px(26 * d.k)}}
.itens{list-style:none;display:flex;flex-direction:column;gap:${px(20 * d.k)}}
.itens li{display:flex;align-items:flex-start;gap:${px(22 * d.k)};font-size:${px(40 * d.k)};font-weight:650;line-height:1.25}
.itens li b{flex:0 0 auto;width:${px(46 * d.k)};height:${px(46 * d.k)};border-radius:50%;background:${d.cores.destaque};position:relative;margin-top:${px(2 * d.k)}}
.itens li b::after{content:"";position:absolute;left:36%;top:20%;width:24%;height:44%;border-right:${px(6 * d.k)} solid ${d.cores.sobreDestaque};border-bottom:${px(6 * d.k)} solid ${d.cores.sobreDestaque};transform:rotate(45deg)}
.faixa-oferta{display:flex;align-items:center;flex-wrap:wrap;gap:${px(16 * d.k)} ${px(28 * d.k)};font-size:${px(36 * d.k)};font-weight:700;line-height:1.2}
.faixa-oferta .preco-c{font-weight:900;font-size:${px(52 * d.k)};letter-spacing:-.01em}
.faixa-oferta .preco-c small{font-size:${px(34 * d.k)};font-weight:700;opacity:.9;margin-left:${px(10 * d.k)}}
.faixa-oferta .garantia-c{display:inline-flex;align-items:center;gap:${px(12 * d.k)};border:${px(4 * d.k)} solid ${d.cores.destaque};border-radius:999px;padding:${px(10 * d.k)} ${px(24 * d.k)};font-size:${px(30 * d.k)};font-weight:800}
.faixa-oferta .garantia-c::before{content:"";width:${px(18 * d.k)};height:${px(18 * d.k)};border-radius:50%;background:${d.cores.destaque}}
.pe{display:flex;flex-direction:column;align-items:flex-start;gap:${px(18 * d.k)}}
.cta{display:inline-flex;align-items:center;gap:22px;align-self:flex-start;background:${d.cores.destaque};color:${d.cores.sobreDestaque};font-weight:800;font-size:${px(40 * d.k)};padding:${px(24 * d.k)} ${px(46 * d.k)};border-radius:999px;line-height:1.1}
.cta i{display:block;width:${px(18 * d.k)};height:${px(18 * d.k)};border-top:${px(6 * d.k)} solid currentColor;border-right:${px(6 * d.k)} solid currentColor;transform:rotate(45deg)}
.rodape{font-size:28px;font-weight:600;opacity:.92;line-height:1.3}
.indicador{position:absolute;right:${LADO}px;top:${d.seguro.topo}px;font-weight:800;font-size:30px;opacity:.85}
${d.proporcao === '9x16' ? `.enfeite{position:absolute;left:0;right:0;bottom:0;height:${d.seguro.base}px;background:linear-gradient(180deg,rgba(0,0,0,0) 0%,rgba(0,0,0,.18) 100%)}
.enfeite::before{content:"";position:absolute;right:-140px;bottom:-240px;width:540px;height:540px;border-radius:50%;border:${px(54 * d.k)} solid ${d.cores.destaque};opacity:.35}` : ''}
${formaDoTratamento(d)}
${css}
</style>
</head>
<body>
${d.proporcao === '9x16' ? '<div class="enfeite"></div>\n' : ''}${corpoHtml}
</body>
</html>
`
}
const px = v => `${Math.round(v)}px`

// Forma de fundo de cada tratamento, sem texto: no claro, uma faixa na cor viva na borda esquerda; no destaque, um
// círculo grande e suave no canto de cima. Layouts com fundo próprio (conversa) não usam.
function formaDoTratamento(d) {
  if (d.semForma) return ''
  if (d.tratamento === 'claro') return `body::before{content:"";position:absolute;left:0;top:0;bottom:0;width:28px;background:${d.cores.destaque}}`
  if (d.tratamento === 'destaque') return `body::before{content:"";position:absolute;right:-300px;top:-300px;width:820px;height:820px;border-radius:50%;background:${d.cores.texto === '#ffffff' ? 'rgba(255,255,255,.10)' : 'rgba(0,0,0,.06)'}}`
  return ''
}
// No tratamento destaque, os layouts de frase grande saem centralizados (outra composição, não só outra cor).
const CENTRO = `.palco{text-align:center}.marca,.contexto,.autor{justify-content:center}.pe{align-items:center}.cta{align-self:center}
.itens{align-self:center;text-align:left}.faixa-oferta{justify-content:center}`
const centro = d => (d.tratamento === 'destaque' ? CENTRO : '')

// ---------- blocos comuns ----------
const marcaHtml = d => `<div class="marca">${d.marca.logo ? `<img src="${atr(d.marca.logo)}" alt="">` : esc(d.marca.nome || '')}</div>`
const contextoHtml = d => (d.textos.contexto ? `<div class="contexto">${esc(d.textos.contexto)}</div>` : '')
const tituloHtml = d => `<h1 class="titulo">${esc(d.textos.titulo_arte)}</h1>`
const apoioHtml = d => (d.textos.apoio ? `<p class="apoio">${esc(d.textos.apoio)}</p>` : '')
const ctaHtml = d => (d.textos.cta ? `<div class="cta">${esc(d.textos.cta)}<i></i></div>` : '')
const rodapeHtml = d => (d.rodape ? `<div class="rodape">${esc(d.rodape)}</div>` : '')
const indicadorHtml = d => (d.indicador ? `<div class="indicador">${esc(d.indicador)}</div>` : '')
const peHtml = d => `<div class="pe">${ctaHtml(d)}${rodapeHtml(d)}</div>`
const itensHtml = (d, lista, classe = 'itens') => (lista.length ? `<ul class="${classe}">${lista.map(i => `<li><b></b><span>${esc(i)}</span></li>`).join('')}</ul>` : '')
const temOferta = t => !!(t.preco || t.garantia)
const faixaOfertaHtml = d => (temOferta(d.textos) ? `<div class="faixa-oferta">${d.textos.preco ? `<div class="preco-c">${esc(d.textos.preco)}${d.textos.parcelas ? `<small>${esc(d.textos.parcelas)}</small>` : ''}</div>` : ''}${d.textos.garantia ? `<div class="garantia-c">${esc(d.textos.garantia)}</div>` : ''}</div>` : '')

// Quantos benefícios cada layout mostra (o que vai para a revisão sai daqui também: textosVisiveis).
const MAX_ITENS = { 'lista-oferta': 4, 'pergunta-dor': 3, 'prova-numero': 2, 'nota-postit': 3, 'conversa-whatsapp': 3, 'foto-faixa': 2, depoimento: 2 }
const itensDo = (layout, t) => (t.itens || []).slice(0, MAX_ITENS[layout] ?? 0)
const util = d => d.largura - 2 * LADO
const alto = d => d.altura - d.seguro.topo - d.seguro.base

// Altura estimada dos blocos comuns na escala k.
const hMarca = (d, k) => (d.marca.logo ? 72 * k : 34 * k * 1.2)
const hContexto = (d, k) => (d.textos.contexto ? 30 * k * 1.2 + 22 * k : 0)
const hApoio = (d, k, largura = util(d)) => (d.textos.apoio ? alturaTexto(d.textos.apoio, 44 * k, largura, 1.2) + 26 * k : 0)
const hItens = (d, k, lista, largura = util(d)) => (lista.length ? lista.reduce((s, i) => s + alturaTexto(i, 40 * k, largura - 70 * k, 1.25), 0) + (lista.length - 1) * 20 * k : 0)
const hFaixaOferta = (d, k) => (temOferta(d.textos) ? 52 * k * 1.2 + 4 * k : 0)
const hPe = (d, k) => 40 * k * 1.1 + 48 * k + (d.rodape ? 18 * k + alturaTexto(d.rodape, 28, util(d), 1.3) : 0)
const GAP = 34

// ---------- layouts ----------
function perguntaDor(d0) {
  const lista = itensDo('pergunta-dor', d0.textos)
  const blocos = (d, k, ft) => [hMarca(d, k), hContexto(d, k) + alturaTexto(d.textos.titulo_arte, ft, util(d), 1.04, LARGURA.forte) + 14 * k + 40 * k + hApoio(d, k), hItens(d, k, lista), hFaixaOferta(d, k), hPe(d, k)].filter(h => h > 0)
  const medir = (k, ft) => { const b = blocos(d0, k, ft); return b.reduce((s, h) => s + h, 0) + (b.length - 1) * GAP }
  const { k, ft } = ajustar(medir, alto(d0), { ftMax: 150, ftMin: 64 })
  const d = { ...d0, k, ft }
  const css = `${d.tratamento === 'escuro' || !d.tratamento ? `body{background:linear-gradient(165deg,${d.cores.fundo} 0%,${d.cores.fundo} 58%,rgba(0,0,0,.30) 150%),${d.cores.fundo}}` : ''}
${centro(d)}
.barra{width:${px(120 * k)};height:${px(14 * k)};background:${d.cores.destaque};border-radius:7px;margin-bottom:${px(40 * k)}${d.tratamento === 'destaque' ? ';margin-left:auto;margin-right:auto' : ''}}
.itens{padding-left:${px(4 * k)}}`
  return base(d, css, `<div class="palco">
  ${marcaHtml(d)}
  <div>${d.textos.contexto ? contextoHtml(d) : '<div class="barra"></div>'}${tituloHtml(d)}${apoioHtml(d)}</div>
  ${itensHtml(d, lista)}
  ${faixaOfertaHtml(d)}
  ${peHtml(d)}
</div>${indicadorHtml(d)}`)
}

function provaNumero(d0) {
  const lista = itensDo('prova-numero', d0.textos)
  const fnBase = d => Math.min(330, util(d) / (0.62 * Math.max(2, String(d.textos.numero).length)))
  const blocos = (d, k, ft) => [hMarca(d, k),
    hContexto(d, k) + fnBase(d) * k * 1.04 + 54 * k * 1.2 + 6 + 2 * 40 * k + alturaTexto(d.textos.titulo_arte, ft, util(d), 1.04, LARGURA.forte) + hApoio(d, k),
    hItens(d, k, lista), hFaixaOferta(d, k), hPe(d, k)].filter(h => h > 0)
  const medir = (k, ft) => { const b = blocos(d0, k, ft); return b.reduce((s, h) => s + h, 0) + (b.length - 1) * GAP }
  const { k, ft } = ajustar(medir, alto(d0), { ftMax: 110, ftMin: 52 })
  const d = { ...d0, k, ft }
  const fn = Math.round(fnBase(d) * k)
  const css = `.numero{font-size:${px(fn)};font-weight:900;line-height:.9;color:${d.cores.destaqueTexto || d.cores.destaque};letter-spacing:-.03em}
.rotulo{font-size:${px(54 * k)};font-weight:800;margin-top:${px(fn * 0.14)};line-height:1.2}
.linha{height:6px;width:100%;background:${d.cores.texto};opacity:.18;margin:${px(40 * k)} 0}
${centro(d)}`
  return base(d, css, `<div class="palco">
  ${marcaHtml(d)}
  <div>${contextoHtml(d)}<div class="numero">${esc(d.textos.numero)}</div><div class="rotulo">${esc(d.textos.numero_rotulo)}</div><div class="linha"></div>
  ${tituloHtml(d)}${apoioHtml(d)}</div>
  ${itensHtml(d, lista)}
  ${faixaOfertaHtml(d)}
  ${peHtml(d)}
</div>${indicadorHtml(d)}`)
}

function listaOferta(d0) {
  const lista = itensDo('lista-oferta', d0.textos)
  const temSelo = !!d0.textos.garantia
  const hOferta = (d, k) => (d.textos.preco || temSelo ? Math.max(d.textos.preco ? 96 * k + (d.textos.parcelas ? 40 * k * 1.2 + 8 * k : 0) : 0, temSelo ? 210 * k : 0) : 0)
  const hCartao = (d, k) => (lista.length ? hItens(d, k, lista, util(d) - 2 * 40 * k) + 2 * 38 * k : 0)
  const blocos = (d, k, ft) => [hMarca(d, k), hContexto(d, k) + alturaTexto(d.textos.titulo_arte, ft, util(d), 1.04, LARGURA.forte) + hApoio(d, k), hCartao(d, k), hOferta(d, k), hPe(d, k)].filter(h => h > 0)
  const medir = (k, ft) => { const b = blocos(d0, k, ft); return b.reduce((s, h) => s + h, 0) + (b.length - 1) * GAP }
  const { k, ft } = ajustar(medir, alto(d0), { ftMax: 116, ftMin: 54 })
  const d = { ...d0, k, ft }
  const css = `.cartao{background:${d.cores.cartao};border:2px solid ${d.cores.borda};border-radius:${px(30 * k)};padding:${px(38 * k)} ${px(40 * k)}}
.oferta{display:flex;align-items:center;justify-content:space-between;gap:30px}
.preco{font-size:${px(96 * k)};font-weight:900;line-height:1;letter-spacing:-.02em}.preco small{display:block;font-size:${px(40 * k)};font-weight:700;opacity:.92;margin-top:${px(8 * k)};letter-spacing:0}
.selo{flex:0 0 auto;width:${px(210 * k)};height:${px(210 * k)};border-radius:50%;background:${d.cores.destaque};color:${d.cores.sobreDestaque};display:flex;align-items:center;justify-content:center;text-align:center;font-weight:900;font-size:${px(34 * k)};line-height:1.1;padding:${px(26 * k)};transform:rotate(-8deg);box-shadow:0 0 0 ${px(8 * k)} ${d.cores.borda}}`
  const oferta = d.textos.preco || temSelo ? `<div class="oferta">${d.textos.preco ? `<div class="preco">${esc(d.textos.preco)}${d.textos.parcelas ? `<small>${esc(d.textos.parcelas)}</small>` : ''}</div>` : '<div></div>'}${temSelo ? `<div class="selo">${esc(d.textos.garantia)}</div>` : ''}</div>` : ''
  return base(d, css, `<div class="palco">
  ${marcaHtml(d)}
  <div>${contextoHtml(d)}${tituloHtml(d)}${apoioHtml(d)}</div>
  ${lista.length ? `<div class="cartao">${itensHtml(d, lista)}</div>` : ''}
  ${oferta}
  ${peHtml(d)}
</div>${indicadorHtml(d)}`)
}

function notaPostit(d0) {
  const lista = itensDo('nota-postit', d0.textos)
  const larguraNota = d => util(d) - 2 * 64
  const blocos = (d, k, ft) => [hMarca(d, k), hContexto(d, k) + alturaTexto(d.textos.titulo_arte, ft, larguraNota(d), 1.12, LARGURA.media) + (80 + 70) * k + 30, hApoio(d, k), hItens(d, k, lista), hFaixaOferta(d, k), hPe(d, k)].filter(h => h > 0)
  const medir = (k, ft) => { const b = blocos(d0, k, ft); return b.reduce((s, h) => s + h, 0) + (b.length - 1) * GAP }
  const { k, ft } = ajustar(medir, alto(d0), { ftMax: 120, ftMin: 56 })
  const d = { ...d0, k, ft }
  // claro: papel pautado e bilhete amarelo; escuro: fundo escuro e bilhete amarelo; destaque: fundo vivo e bilhete branco
  const papel = '#f2eee6'
  const fundo = d.tratamento === 'claro' || !d.tratamento ? `repeating-linear-gradient(0deg,${papel} 0,${papel} 46px,#e6e0d4 47px,${papel} 48px)` : d.cores.fundo
  const nota = d.tratamento === 'destaque' ? '#ffffff' : '#ffe27a'
  const css = `body{background:${fundo}}
${centro(d)}
.nota{position:relative;background:${nota};padding:${px(80 * k)} ${px(64 * k)} ${px(70 * k)};transform:rotate(-1.5deg);box-shadow:0 30px 50px rgba(0,0,0,.18),0 6px 10px rgba(0,0,0,.08)}
.nota::before{content:"";position:absolute;left:50%;top:-26px;width:220px;height:56px;margin-left:-110px;background:rgba(255,255,255,.55);transform:rotate(3deg)}
.titulo{font-family:"Marker Felt","Bradley Hand","Segoe Print","Chalkboard SE","Comic Sans MS",cursive;font-weight:700;line-height:1.12;color:#1d1d1d;letter-spacing:0}
.apoio{margin-top:0}`
  return base(d, css, `<div class="palco">
  ${marcaHtml(d)}
  <div>${contextoHtml(d)}<div class="nota">${tituloHtml(d)}</div></div>
  ${apoioHtml(d)}
  ${itensHtml(d, lista)}
  ${faixaOfertaHtml(d)}
  ${peHtml(d)}
</div>${indicadorHtml(d)}`)
}

function conversa(d0) {
  const lista = itensDo('conversa-whatsapp', d0.textos)
  const largBolha = d => util(d) * 0.9 - 2 * 40
  const oferta = [d0.textos.preco && [d0.textos.preco, d0.textos.parcelas].filter(Boolean).join(' '), d0.textos.garantia].filter(Boolean).join('. ')
  const hBolha = (d, k, h) => h + 2 * 32 * k
  const blocos = (d, k, ft) => {
    const b = [84 * k + 44 * k + 26 * k, hBolha(d, k, alturaTexto(d.textos.titulo_arte, ft, largBolha(d), 1.08, LARGURA.forte))]
    if (d.textos.apoio) b.push(hBolha(d, k, alturaTexto(d.textos.apoio, 42 * k, largBolha(d), 1.25)))
    if (lista.length) b.push(hBolha(d, k, hItens(d, k, lista, largBolha(d))))
    if (oferta) b.push(hBolha(d, k, alturaTexto(oferta, 40 * k, largBolha(d), 1.25)))
    b.push(hPe(d, k))
    return b
  }
  const medir = (k, ft) => { const b = blocos(d0, k, ft); return b.reduce((s, h) => s + h, 0) + (b.length - 1) * 24 * k }
  const { k, ft } = ajustar(medir, alto(d0), { ftMax: 96, ftMin: 48 })
  const d0b = { ...d0, k, ft, semForma: true }
  const inicial = esc(String(d0b.marca.nome || '?').trim().charAt(0).toUpperCase())
  // claro: o tema claro do aplicativo; escuro: o tema escuro; destaque: fundo na cor viva da marca e bolhas brancas
  const c = d0b.tratamento === 'escuro'
    ? { fundo: '#0b141a', topo: '#1f2c34', topoTexto: '#e9edef', av: '#25d366', avTexto: '#0b3d1f', bolha: '#1f2c34', bolhaTexto: '#e9edef', marcador: '#25d366', marca: '#0b3d1f', cta: '#25d366', ctaTexto: '#0b3d1f', texto: '#e9edef' }
    : d0b.tratamento === 'destaque'
      ? { fundo: d0b.cores.fundo, topo: d0b.cores.destaque, topoTexto: d0b.cores.sobreDestaque, av: d0b.cores.fundo, avTexto: d0b.cores.texto, bolha: '#ffffff', bolhaTexto: '#111111', marcador: d0b.cores.escura, marca: '#ffffff', cta: d0b.cores.destaque, ctaTexto: d0b.cores.sobreDestaque, texto: d0b.cores.texto }
      : { fundo: '#ece5dd', topo: '#075e54', topoTexto: '#ffffff', av: '#25d366', avTexto: '#ffffff', bolha: '#ffffff', bolhaTexto: '#111111', marcador: '#25d366', marca: '#0b3d1f', cta: '#25d366', ctaTexto: '#0b3d1f', texto: '#111111' }
  // o enfeite do 9x16 sai na cor do botão da conversa
  const d = { ...d0b, cores: { ...d0b.cores, destaque: c.cta } }
  const css = `body{background:${c.fundo};color:${c.texto}}
.palco{gap:${px(24 * k)}}
.topo{display:flex;align-items:center;gap:24px;background:${c.topo};color:${c.topoTexto};border-radius:28px;padding:${px(22 * k)} 30px}
.topo .av{width:${px(84 * k)};height:${px(84 * k)};border-radius:50%;background:${c.av};color:${c.avTexto};box-shadow:0 0 0 3px ${c.topoTexto};display:flex;align-items:center;justify-content:center;font-weight:900;font-size:${px(40 * k)}}
.topo .nome{font-weight:800;font-size:${px(40 * k)};line-height:1.1}.topo .nome small{display:block;font-weight:600;font-size:${px(26 * k)};opacity:.85;margin-top:4px}
.bolha{align-self:flex-start;max-width:90%;background:${c.bolha};color:${c.bolhaTexto};border-radius:6px 30px 30px 30px;padding:${px(32 * k)} ${px(40 * k)};box-shadow:0 2px 3px rgba(0,0,0,.12);font-size:${px(42 * k)};font-weight:600;line-height:1.25}
.bolha .titulo{color:${c.bolhaTexto};line-height:1.08}
.bolha .itens li b{background:${c.marcador}}.bolha .itens li b::after{border-color:${c.marca}}
.bolha.oferta{font-size:${px(40 * k)};font-weight:800}
.cta{background:${c.cta};color:${c.ctaTexto}}.rodape{color:${c.texto}}.indicador{color:${c.texto}}`
  return base(d, css, `<div class="palco">
    <div class="topo"><div class="av">${inicial}</div><div class="nome">${esc(d.marca.nome || '')}${d.textos.contexto ? `<small>${esc(d.textos.contexto)}</small>` : ''}</div></div>
    <div class="bolha">${tituloHtml(d)}</div>
    ${d.textos.apoio ? `<div class="bolha apoio">${esc(d.textos.apoio)}</div>` : ''}
    ${lista.length ? `<div class="bolha">${itensHtml(d, lista)}</div>` : ''}
    ${oferta ? `<div class="bolha oferta">${esc(oferta)}</div>` : ''}
  ${peHtml(d)}
</div>${indicadorHtml(d)}`)
}

function fotoFaixa(d0) {
  const lista = itensDo('foto-faixa', d0.textos)
  const faixaTopo = Math.round(d0.altura * (d0.proporcao === '9x16' ? 0.42 : 0.46))
  const disp = d0.altura - d0.seguro.base - (faixaTopo + 56)
  const blocos = (d, k, ft) => [hContexto(d, k) + alturaTexto(d.textos.titulo_arte, ft, util(d), 1.04, LARGURA.forte) + hApoio(d, k), hItens(d, k, lista), hFaixaOferta(d, k), hPe(d, k)].filter(h => h > 0)
  const medir = (k, ft) => { const b = blocos(d0, k, ft); return b.reduce((s, h) => s + h, 0) + (b.length - 1) * 26 }
  const { k, ft } = ajustar(medir, disp, { ftMax: 100, ftMin: 48 })
  const d = { ...d0, k, ft }
  const css = `.foto{position:absolute;left:0;top:0;width:100%;height:${faixaTopo + 60}px;object-fit:cover}
.faixa{position:absolute;left:0;right:0;top:${faixaTopo}px;bottom:0;background:${d.cores.fundo}}
.faixa::before{content:"";position:absolute;left:0;right:0;top:-10px;height:14px;background:${d.cores.destaque}}
.palco{top:${faixaTopo + 56}px}
.marca{position:absolute;left:${LADO}px;top:${faixaTopo - 40}px;transform:translateY(-100%);background:rgba(0,0,0,.55);color:#fff;padding:14px 24px;border-radius:16px}`
  return base(d, css, `<img class="foto" src="${atr(d.foto)}" alt="">
<div class="faixa"></div>
${marcaHtml(d)}
<div class="palco">
  <div>${contextoHtml(d)}${tituloHtml(d)}${apoioHtml(d)}</div>
  ${itensHtml(d, lista)}
  ${faixaOfertaHtml(d)}
  ${peHtml(d)}
</div>${indicadorHtml(d)}`)
}

function depoimento(d0) {
  const lista = itensDo('depoimento', d0.textos)
  const blocos = (d, k, ft) => [hMarca(d, k), hContexto(d, k) + 130 * k + alturaTexto(d.textos.titulo_arte, ft, util(d), 1.12, LARGURA.forte) + 44 * k + Math.max(d.foto ? 140 * k : 0, 38 * k * 1.2 + 18 + 26 * 1.2), hItens(d, k, lista), hFaixaOferta(d, k), hPe(d, k)].filter(h => h > 0)
  const medir = (k, ft) => { const b = blocos(d0, k, ft); return b.reduce((s, h) => s + h, 0) + (b.length - 1) * GAP }
  const { k, ft } = ajustar(medir, alto(d0), { ftMax: 100, ftMin: 50 })
  const d = { ...d0, k, ft }
  const css = `.aspas{font-family:Georgia,"Times New Roman",serif;font-size:${px(260 * k)};line-height:1;color:${d.cores.destaqueTexto || d.cores.destaque};height:${px(130 * k)};overflow:hidden;margin-top:${px(10 * k)}}
.titulo{font-weight:800;line-height:1.12}
.autor{display:flex;align-items:center;gap:26px;margin-top:${px(44 * k)};font-size:${px(38 * k)};font-weight:700;line-height:1.2}
.autor img{width:${px(140 * k)};height:${px(140 * k)};border-radius:50%;object-fit:cover;border:6px solid ${d.cores.destaque}}
.selo-real{display:inline-block;margin-top:${px(12 * k)};font-size:${px(28 * k)};font-weight:700;opacity:.85}
${centro(d)}`
  return base(d, css, `<div class="palco">
  ${marcaHtml(d)}
  <div>${contextoHtml(d)}<div class="aspas">&#8220;</div>${tituloHtml(d)}
  <div class="autor">${d.foto ? `<img src="${atr(d.foto)}" alt="">` : ''}<div>${esc(d.textos.autor || '')}<br><span class="selo-real">Depoimento real, com autorização</span></div></div></div>
  ${itensHtml(d, lista)}
  ${faixaOfertaHtml(d)}
  ${peHtml(d)}
</div>${indicadorHtml(d)}`)
}

const MONTAR = {
  'pergunta-dor': perguntaDor,
  'prova-numero': provaNumero,
  'lista-oferta': listaOferta,
  'nota-postit': notaPostit,
  'conversa-whatsapp': conversa,
  'foto-faixa': fotoFaixa,
  depoimento
}

// Texto que cada layout põe na arte: é o que vai para a revisão (varrer.mjs) e para a trava de similaridade.
export function textosVisiveis(layout, t, rodape) {
  const v = { contexto: t.contexto, titulo_arte: t.titulo_arte }
  if (layout === 'depoimento') Object.assign(v, { autor: t.autor, selo: 'Depoimento real, com autorização' })
  else v.apoio = t.apoio
  if (layout === 'prova-numero') v.prova = `${t.numero} ${t.numero_rotulo}`.trim()
  Object.assign(v, { itens: itensDo(layout, t).join(' | '), preco: [t.preco, t.parcelas].filter(Boolean).join(' '), garantia: t.garantia, cta: t.cta, rodape })
  for (const k of Object.keys(v)) if (!v[k]) delete v[k]
  return v
}

// d: { layout, tratamento, proporcao, arquivo, estrutura, cores, textos, marca: {nome, logo}, foto, rodape, indicador }
// Sem cores, a paleta sai do tratamento com as cores neutras.
export function montarHtml(d) {
  const t = TAMANHOS[d.proporcao]
  if (!t) throw new Error(`proporção ${d.proporcao} fora de 9x16, 4x5, 1x1`)
  const fn = MONTAR[d.layout]
  if (!fn) throw new Error(`layout ${d.layout} desconhecido`)
  const cores = d.cores || paletaDoTratamento([], d.tratamento || 'escuro')
  return fn({ ...d, cores, textos: { itens: [], ...d.textos }, largura: t.largura, altura: t.altura, seguro: { topo: t.topo, base: t.base } })
}
