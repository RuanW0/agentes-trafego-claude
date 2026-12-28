#!/usr/bin/env node
// Confere se uma saída do plugin criativos passa no contrato (docs/contratos.md).
// Uso:
//   node conferir.mjs analise   <raiz>/criativos/analise.md
//   node conferir.mjs conceitos <raiz>/criativos/conceitos.md [--min 5] [--max 10] [--teste 3] [--tipos video,imagem] [--proporcoes 9x16,4x5] [--ofertas curso,mentoria] [--carrossel-min 1]
//   node conferir.mjs listar-conceitos <raiz>/criativos/conceitos.md   (só devolve conceitos[], sem validar quantidade e prioridade)
//   node conferir.mjs roteiros  <raiz>/criativos/roteiros [--conceitos <raiz>/criativos/conceitos.md]
//   node conferir.mjs copy      <raiz>/criativos/copy.csv [--conceitos <arquivo>] [--ofertas curso,mentoria] [--bairro "Boa Viagem"] [--registro "CRM-PE 12345"] [--anuncios <raiz>/pesquisa/anuncios.csv] [--regulado cfm]
//     Com --anuncios, o modelo_de precisa ser anúncio validado (lib/modelos.mjs): 14 dias ou mais no ar, sem
//     risco_politica, nem institucional ou vaga, nem antes e depois em saúde. Com --conceitos também, do mesmo
//     ângulo ou tipo de gancho do conceito, e o que está há mais tempo no ar entre os do mesmo tipo de gancho.
//   node conferir.mjs politica  <raiz>/criativos/politica.md [--regulado cfm,oab]
//   node conferir.mjs conversa  <raiz>/criativos/conversa.md --destino whatsapp|formulario_instantaneo
//   node conferir.mjs producao  <raiz>/criativos/producao.md
// Imprime JSON {ok, erros, avisos, ...}. Sai 0 quando ok, 1 quando há erro.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs'
import { join, basename } from 'node:path'
import { argumentos } from './lib/raiz.mjs'
import { parseCsv, contarChars } from './lib/csv.mjs'
import { lerConceitos, testeDePar, CAMPOS_CONCEITO, CONSCIENCIA, chave } from './lib/conceitos.mjs'
import { normalizar } from './lib/csv.mjs'
import { COLUNAS_COPY, COLUNAS_COPY_ANTIGAS, REGEX_MODELO_DE } from './lib/copy.mjs'
import { foraDoModelo, alvosDoConceito, tipoGancho, escolherModelo } from './lib/modelos.mjs'

const a = argumentos()
const [modo, alvo] = a._
const erros = []
const avisos = []
const extra = {}
const lista = v => (v && v !== true ? String(v).split(',').map(s => s.trim()).filter(Boolean) : null)

function ler(arq) {
  if (!arq || !existsSync(arq)) { erros.push(`arquivo não existe: ${arq}`); return null }
  return readFileSync(arq, 'utf8')
}

function cabecalhoMd(texto, skill, arq) {
  const l = texto.split('\n')
  if (!/^# \S/.test(l[0] || '')) erros.push(`${arq}: a primeira linha precisa ser "# <título>"`)
  const g = l.slice(1, 4).find(x => x.startsWith('Gerado por '))
  if (!g) erros.push(`${arq}: falta a linha "Gerado por ${skill} em AAAA-MM-DD." logo abaixo do título`)
  else if (!new RegExp(`^Gerado por ${skill.replace(/[:]/g, '\\:')} em \\d{4}-\\d{2}-\\d{2}\\.`).test(g)) erros.push(`${arq}: linha de origem fora do formato: "${g}"`)
}

function secoesEmOrdem(texto, secoes, arq) {
  const hs = texto.split('\n').filter(x => /^## /.test(x)).map(x => x.slice(3).trim().toLowerCase())
  let pos = -1
  for (const s of secoes) {
    const i = hs.findIndex((h, k) => k > pos && h.startsWith(s.toLowerCase()))
    if (i === -1) { erros.push(`${arq}: falta a seção "## ${s}" (ou está fora de ordem)`); continue }
    pos = i
  }
}

const LIMITES = {
  texto_principal: { recomendado: 125, maximo: 2200 },
  titulo: { recomendado: 40, maximo: 255 },
  descricao: { recomendado: 30, maximo: 255 }
}
const CTAS = ['LEARN_MORE', 'SHOP_NOW', 'SIGN_UP', 'SUBSCRIBE', 'APPLY_NOW', 'GET_QUOTE', 'CONTACT_US', 'BOOK_NOW', 'GET_OFFER', 'ORDER_NOW', 'DOWNLOAD', 'WATCH_MORE', 'WHATSAPP_MESSAGE', 'MESSAGE_PAGE', 'CALL_NOW', 'GET_DIRECTIONS']

const celulas = l => l.split(/(?<!\\)\|/).slice(1, -1).map(x => x.trim())
// Linhas de dados da primeira tabela cujo cabeçalho começa com "| <primeira> |".
function tabela(texto, primeira) {
  const todas = texto.split('\n')
  const k0 = todas.findIndex(l => new RegExp('^\\|\\s*' + primeira + '\\s*\\|').test(l))
  if (k0 < 0) return null
  const cab = celulas(todas[k0]).map(x => x.toLowerCase())
  const linhas = []
  for (let k = k0 + 1; k < todas.length && todas[k].startsWith('|'); k++) if (!/^\|[\s:|-]+\|?\s*$/.test(todas[k])) linhas.push(celulas(todas[k]))
  return { cab, linhas }
}
const palavras = t => String(t || '').replace(/["“”]/g, '').trim().split(/\s+/).filter(Boolean).length
const REGEX_MIDIA = /^(c\d{2})-(9x16|4x5|1x1)-(\d+)\.(mp4|mov|jpg|png)$/

function idsConceitos() {
  if (!a.conceitos || a.conceitos === true) return null
  const t = ler(a.conceitos)
  return t ? new Set(lerConceitos(t).map(b => b.id)) : null
}

if (modo === 'analise') {
  const t = ler(alvo)
  if (t) {
    cabecalhoMd(t, 'criativos:analise-criativos', basename(alvo))
    secoesEmOrdem(t, ['Padrões de gancho, ângulo, formato, prova e CTA', 'Ofertas e mecanismos', 'Matriz ângulo x persona', 'Lacunas'], basename(alvo))
  }
} else if (modo === 'conceitos') {
  const t = ler(alvo)
  if (t) {
    cabecalhoMd(t, 'criativos:conceitos', basename(alvo))
    const blocos = lerConceitos(t)
    const min = Number(a.min || 5); const max = Number(a.max || 10); const teste = Number(a.teste || 3)
    if (blocos.length < min || blocos.length > max) erros.push(`são ${blocos.length} conceitos; o pedido é de ${min} a ${max}`)
    const vistos = new Set(); const slugs = new Set()
    blocos.forEach((b, i) => {
      const esperado = 'c' + String(i + 1).padStart(2, '0')
      if (b.id !== esperado) erros.push(`${b.id}: esperava ${esperado} (ids em sequência)`)
      if (vistos.has(b.id)) erros.push(`${b.id} repetido`)
      vistos.add(b.id)
      for (const c of CAMPOS_CONCEITO) if (!b.campos[c]) erros.push(`${b.id}: falta "- ${c}:"`)
      const slug = b.campos.slug || ''
      if (slug && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) erros.push(`${b.id}: slug "${slug}" fora do padrão [a-z0-9-]`)
      if (slugs.has(slug)) erros.push(`${b.id}: slug "${slug}" repetido`)
      slugs.add(slug)
      if (b.campos.gancho_slug && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(b.campos.gancho_slug)) erros.push(`${b.id}: gancho_slug fora do padrão`)
      if (b.campos.consciencia && !CONSCIENCIA.includes(chave(b.campos.consciencia))) erros.push(`${b.id}: consciencia "${b.campos.consciencia}" fora de ${CONSCIENCIA.join(', ')}`)
      if (b.campos.objecao && !/#\d+/.test(b.campos.objecao)) avisos.push(`${b.id}: objecao sem o número da citação de voz-do-cliente.md`)
      if (b.campos.hipotese && !/\bse\b.+\bem\s+\d+\s+dias\b/i.test(b.campos.hipotese)) avisos.push(`${b.id}: hipotese fora do formato "se <métrica> ficar <limite> em <n> dias, o ângulo vale"`)
      if (b.campos.angulo && !/^a\d{2}\b/.test(b.campos.angulo)) erros.push(`${b.id}: angulo precisa começar com o id de estrategia.md (a01 a a05)`)
      const p = Number(b.campos.prioridade)
      if (![1, 2, 3].includes(p)) erros.push(`${b.id}: prioridade precisa ser 1, 2 ou 3`)
      const f = chave(b.campos.formato)
      if (f && !['video', 'imagem', 'carrossel'].includes(f)) erros.push(`${b.id}: formato "${f}" fora de video, imagem, carrossel`)
      const tipos = lista(a.tipos)
      if (tipos && f && !tipos.includes(f) && !(f === 'carrossel' && tipos.includes('imagem'))) avisos.push(`${b.id}: formato ${f} não está nos tipos do perfil (${tipos.join(', ')})`)
      const props = (b.campos.proporcoes || '').split(',').map(s => s.trim()).filter(Boolean)
      for (const pr of props) if (!['9x16', '4x5', '1x1'].includes(pr)) erros.push(`${b.id}: proporção "${pr}" fora de 9x16, 4x5, 1x1`)
      const perfilProps = lista(a.proporcoes)
      if (perfilProps && props.length && !props.some(pr => perfilProps.includes(pr))) avisos.push(`${b.id}: nenhuma proporção do perfil (${perfilProps.join(', ')})`)
      const ofertas = lista(a.ofertas)
      if (ofertas && b.campos.oferta && !ofertas.includes(chave(b.campos.oferta))) erros.push(`${b.id}: oferta "${b.campos.oferta}" não existe no brief (${ofertas.join(', ')})`)
      if (!/(voz-do-cliente|anuncios\.csv|mercado\.md|estrategia\.md|#\d+)/i.test(b.campos.evidencia || '')) avisos.push(`${b.id}: evidência sem referência a voz-do-cliente.md, anuncios.csv, mercado.md ou estrategia.md`)
    })
    const p1 = blocos.filter(b => Number(b.campos.prioridade) === 1)
    if (p1.length < teste) erros.push(`só ${p1.length} conceitos com prioridade 1; o perfil pede ${teste} no primeiro teste`)
    if (new Set(p1.map(b => chave(b.campos.angulo))).size < Math.min(2, p1.length)) erros.push('os conceitos de prioridade 1 usam um ângulo só; o teste pede pelo menos 2 ângulos')
    const cmin = Number(a['carrossel-min'] || 0)
    if (cmin && blocos.filter(b => chave(b.campos.formato) === 'carrossel').length < cmin) erros.push(`o perfil pede pelo menos ${cmin} conceito(s) em carrossel`)
    const falhas = testeDePar(blocos)
    for (const f of falhas) erros.push(`teste de par: ${f.par.join(' e ')} diferem em só ${f.diferentes} eixo(s); iguais em ${f.iguais.join(', ')}`)
    extra.conceitos = blocos.map(b => ({ id: b.id, slug: b.campos.slug, formato: chave(b.campos.formato), prioridade: Number(b.campos.prioridade), proporcoes: b.campos.proporcoes, oferta: chave(b.campos.oferta) }))
    extra.teste_de_par = falhas
  }
} else if (modo === 'listar-conceitos') {
  const t = ler(alvo)
  if (t) extra.conceitos = lerConceitos(t).map(b => ({ id: b.id, slug: b.campos.slug, formato: chave(b.campos.formato), prioridade: Number(b.campos.prioridade), proporcoes: b.campos.proporcoes, oferta: chave(b.campos.oferta) }))
} else if (modo === 'roteiros') {
  if (!alvo || !existsSync(alvo) || !statSync(alvo).isDirectory()) erros.push(`pasta não existe: ${alvo}`)
  else {
    const ids = idsConceitos()
    const arqs = readdirSync(alvo).filter(f => f.endsWith('.md')).sort()
    if (!arqs.length) erros.push('nenhum roteiro em criativos/roteiros/')
    extra.roteiros = []
    const arquivosVistos = new Map()
    for (const f of arqs) {
      const m = f.match(/^(c\d{2})-r(\d+)\.md$/)
      if (!m) { erros.push(`${f}: nome fora do padrão <conceito>-r<n>.md`); continue }
      if (ids && !ids.has(m[1])) erros.push(`${f}: conceito ${m[1]} não existe em conceitos.md`)
      const t = readFileSync(join(alvo, f), 'utf8')
      cabecalhoMd(t, 'criativos:roteiros', f)
      secoesEmOrdem(t, ['Gancho 0 a 3 s', 'Desenvolvimento', 'Prova', 'CTA', 'Cena e texto na tela por trecho'], f)
      const meta = {}
      for (const l of t.split('\n')) { const x = l.match(/^-\s+(conceito|formato|proporcoes|duracao_alvo_s|oferta|quem_aparece|legenda):\s*(.+)$/); if (x) meta[x[1]] = x[2].trim() }
      for (const k of ['conceito', 'formato', 'proporcoes', 'duracao_alvo_s', 'oferta', 'quem_aparece', 'legenda']) if (!meta[k]) erros.push(`${f}: falta "- ${k}:" no topo`)
      if (meta.conceito && meta.conceito !== m[1]) erros.push(`${f}: conceito do topo (${meta.conceito}) diferente do nome do arquivo`)
      const d = Number(meta.duracao_alvo_s)
      const teto = meta.formato === 'vsl-curta' ? 180 : 60
      if (meta.duracao_alvo_s && (!Number.isInteger(d) || d < 6 || d > teto)) erros.push(`${f}: duracao_alvo_s ${meta.duracao_alvo_s} fora de 6 a ${teto} s para ${meta.formato}`)
      if (meta.formato && !['ugc', 'reels', 'vsl-curta'].includes(meta.formato)) erros.push(`${f}: formato "${meta.formato}" fora de ugc, reels, vsl-curta`)
      const props = (meta.proporcoes || '').split(',').map(x => x.trim().split(/[\s(]/)[0]).filter(Boolean)
      for (const pr of props) if (!['9x16', '4x5', '1x1'].includes(pr)) erros.push(`${f}: proporção "${pr}" fora de 9x16, 4x5, 1x1`)
      if (meta.proporcoes && !/grava/i.test(meta.proporcoes)) avisos.push(`${f}: diga qual proporção é a gravação, ex.: "9x16 (gravação), 4x5 (recorte do mesmo vídeo)"`)
      const sec = t.split(/^## /m).find(x => x.toLowerCase().startsWith('gancho 0 a 3 s')) || ''
      const tb = tabela(sec, 'n')
      const esperadoCab = ['n', 'slug', 'fala', 'texto na tela', 'primeiro quadro', 'arquivo']
      const ganchos = []
      if (!tb) erros.push(`${f}: o gancho precisa da tabela "| n | slug | fala | texto na tela | primeiro quadro | arquivo |"`)
      else {
        if (tb.cab.join('|') !== esperadoCab.join('|')) erros.push(`${f}: colunas do gancho: ${tb.cab.join(', ')}; esperado: ${esperadoCab.join(', ')}`)
        if (tb.linhas.length !== 3) erros.push(`${f}: o gancho precisa de exatamente 3 linhas; tem ${tb.linhas.length}`)
        for (const [n, slug, fala, tela, , arquivos] of tb.linhas) {
          if (!/^\d+$/.test(n || '')) erros.push(`${f}: n "${n}" precisa ser número`)
          if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug || '')) erros.push(`${f}: slug de gancho "${slug}" fora do padrão [a-z0-9-]`)
          if (!(fala || '').trim()) erros.push(`${f}: gancho ${n} sem fala`)
          if (!(tela || '').trim()) erros.push(`${f}: gancho ${n} sem texto na tela`)
          else if (palavras(tela) > 7) avisos.push(`${f}: texto na tela do gancho ${n} com ${palavras(tela)} palavras; o limite é 7`)
          const lista = (arquivos || '').split(',').map(x => x.trim().replace(/^criativos\/midia\//, '')).filter(Boolean)
          if (!lista.length) erros.push(`${f}: gancho ${n} sem arquivo`)
          for (const arq of lista) {
            const mm = arq.match(REGEX_MIDIA)
            if (!mm) { erros.push(`${f}: arquivo "${arq}" fora do padrão <conceito>-<proporcao>-<n>.<ext>`); continue }
            if (mm[1] !== m[1]) erros.push(`${f}: arquivo ${arq} é de outro conceito`)
            if (mm[3] !== n) erros.push(`${f}: arquivo ${arq} não tem o n do gancho (${n})`)
            if (props.length && !props.includes(mm[2])) erros.push(`${f}: arquivo ${arq} numa proporção que o topo não lista`)
            if (arquivosVistos.has(arq)) erros.push(`${f}: arquivo ${arq} já aparece em ${arquivosVistos.get(arq)}; o n continua entre os roteiros do conceito`)
            arquivosVistos.set(arq, f)
          }
          ganchos.push({ n: Number(n), slug, arquivos: lista })
        }
        const slugs = ganchos.map(g => g.slug)
        if (new Set(slugs).size < slugs.length) erros.push(`${f}: os três ganchos precisam de tipos diferentes (slugs repetidos: ${slugs.join(', ')})`)
      }
      extra.roteiros.push({ arquivo: f, conceito: m[1], ganchos })
    }
  }
} else if (modo === 'copy') {
  const t = ler(alvo)
  if (t) {
    let csv
    try { csv = parseCsv(t) } catch (e) { erros.push(`copy.csv não abre: ${e.message}`) }
    if (csv) {
      const cab = csv.cabecalho.join(',')
      // copy.csv de antes da coluna modelo_de ainda vale, com aviso; o novo traz o anúncio validado de cada variação
      const antigo = cab === COLUNAS_COPY_ANTIGAS.join(',')
      const colunas = antigo ? COLUNAS_COPY_ANTIGAS : COLUNAS_COPY
      if (antigo) avisos.push('copy.csv sem a coluna modelo_de (anúncio validado que serviu de estrutura). Na próxima rodada de /criativos:copy-anuncios ela entra.')
      else if (cab !== COLUNAS_COPY.join(',')) erros.push(`cabeçalho diferente do contrato 4.7. Esperado: ${COLUNAS_COPY.join(',')}`)
      let idsAnuncios = null
      let anuncios = []
      if (a.anuncios && a.anuncios !== true && existsSync(a.anuncios)) { anuncios = parseCsv(readFileSync(a.anuncios, 'utf8')).registros; idsAnuncios = new Set(anuncios.map(x => String(x.id))) }
      const porIdAnuncio = new Map(anuncios.map(x => [String(x.id), x]))
      const regulado = lista(a.regulado) || []
      const blocosConceito = a.conceitos && a.conceitos !== true && existsSync(a.conceitos) ? new Map(lerConceitos(readFileSync(a.conceitos, 'utf8')).map(b => [b.id, b])) : null
      // modelo_de tem de ser o anúncio validado (regra decidida em lib/modelos.mjs), não um teste qualquer
      const conferirModelo = (id, m, conceito) => {
        const b = blocosConceito && blocosConceito.get(conceito)
        if (m.startsWith('estrategia:')) {
          if (b && anuncios.length) { const e = escolherModelo(b, anuncios, { regulado }); if (e.modelo) avisos.push(`${id}: modelo_de ${m}, mas há anúncio validado para o conceito: ${e.modelo.id} (${e.modelo.dias_no_ar} dias no ar). Use a estrutura dele.`) }
          return
        }
        const x = porIdAnuncio.get(m)
        if (!x) return
        const fora = foraDoModelo(x, { regulado })
        if (fora) { erros.push(`${id}: modelo_de ${m} não é anúncio validado: ${fora}. Veja o validado com modelos.mjs --ids ${conceito}`); return }
        if (!b) return
        const alvos = alvosDoConceito(b.campos)
        const casa = y => alvos.citados.includes(String(y.id)) || alvos.tipos.includes(tipoGancho(y)) || alvos.angulos.includes(chave(y.angulo))
        if (!casa(x)) { erros.push(`${id}: modelo_de ${m} (ângulo ${x.angulo}, gancho ${tipoGancho(x)}) não é do mesmo ângulo nem do mesmo tipo de gancho do conceito ${conceito}`); return }
        const maisAntigo = anuncios.filter(y => !foraDoModelo(y, { regulado }) && casa(y) && tipoGancho(y) === tipoGancho(x) && Number(y.dias_no_ar) > Number(x.dias_no_ar)).sort((p, q) => Number(q.dias_no_ar) - Number(p.dias_no_ar))[0]
        if (maisAntigo) erros.push(`${id}: modelo_de ${m} (${x.dias_no_ar} dias no ar) não é o validado do gancho ${tipoGancho(x)}: ${maisAntigo.id} está há ${maisAntigo.dias_no_ar} dias no ar`)
      }
      const ids = idsConceitos(); const ofertas = lista(a.ofertas)
      const vistos = new Set()
      const contagem = { pendente: 0, aprovado: 0, ajustar: 0, bloqueado: 0 }
      for (const r of csv.registros) {
        const id = r.id
        if (r.__colunas !== colunas.length) erros.push(`linha ${r.__linha}: ${r.__colunas} colunas; o contrato tem ${colunas.length}`)
        if (!antigo) {
          const m = String(r.modelo_de || '').trim()
          if (!m) erros.push(`${id}: modelo_de vazio. Use o id do anúncio validado (scripts/modelos.mjs) ou estrategia:aNN quando não havia anúncio`)
          else if (!REGEX_MODELO_DE.test(m)) erros.push(`${id}: modelo_de "${m}" fora do formato (id do anúncio ou estrategia:a01)`)
          else if (idsAnuncios && !m.startsWith('estrategia:') && !idsAnuncios.has(m)) erros.push(`${id}: modelo_de ${m} não existe em pesquisa/anuncios.csv`)
          else if (idsAnuncios) conferirModelo(id, m, r.conceito)
        }
        if (!/^c\d{2}-v\d+$/.test(id)) erros.push(`linha ${r.__linha}: id "${id}" fora do padrão c01-v1`)
        if (vistos.has(id)) erros.push(`${id} repetido`)
        vistos.add(id)
        if (!id.startsWith(r.conceito + '-')) erros.push(`${id}: coluna conceito (${r.conceito}) não bate com o id`)
        if (ids && !ids.has(r.conceito)) erros.push(`${id}: conceito ${r.conceito} não existe em conceitos.md`)
        if (ofertas && !ofertas.includes(r.oferta)) erros.push(`${id}: oferta "${r.oferta}" não existe no brief`)
        for (const campo of ['texto_principal', 'titulo', 'descricao']) {
          const n = contarChars(r[campo])
          const declarado = r['chars_' + campo]
          if (String(n) !== String(declarado)) erros.push(`${id}: chars_${campo} diz ${declarado}, o texto tem ${n} (rode copy-csv.mjs contar)`)
          const lim = LIMITES[campo]
          if (n > lim.maximo) erros.push(`${id}: ${campo} com ${n} caracteres passa do máximo de ${lim.maximo}`)
          else if (n > lim.recomendado && campo !== 'texto_principal') avisos.push(`${id}: ${campo} com ${n} caracteres; o recomendado é até ${lim.recomendado}`)
        }
        if (!r.texto_principal.trim()) erros.push(`${id}: texto_principal vazio`)
        if (!r.titulo.trim()) erros.push(`${id}: titulo vazio`)
        const primeira = r.texto_principal.split('\n')[0]
        if (contarChars(primeira) > LIMITES.texto_principal.recomendado) avisos.push(`${id}: a primeira linha passa de 125 caracteres e pode ser cortada no "ver mais"`)
        if (r.cta === 'SEND_WHATSAPP_MESSAGE') erros.push(`${id}: o botão SEND_WHATSAPP_MESSAGE não existe na Meta. Troque por WHATSAPP_MESSAGE.`)
        else if (r.cta && !CTAS.includes(r.cta)) avisos.push(`${id}: CTA "${r.cta}" fora da lista conhecida [validar no MCP]`)
        if (!r.cta) erros.push(`${id}: cta vazio`)
        if (r.url_destino && /[?&]utm_/i.test(r.url_destino)) erros.push(`${id}: url_destino com UTM; planejar-campanha acrescenta a UTM`)
        if (r.url_destino && !/^https:\/\//.test(r.url_destino)) erros.push(`${id}: url_destino precisa começar com https://`)
        if (a.bairro && a.bairro !== true && !normalizar(r.texto_principal + ' ' + r.titulo).includes(normalizar(a.bairro))) avisos.push(`${id}: o perfil pede o bairro no texto ("${a.bairro}")`)
        if (a.registro && a.registro !== true && !normalizar(r.texto_principal).includes(normalizar(a.registro))) erros.push(`${id}: falta a identificação do responsável técnico no texto principal ("${a.registro}")`)
        if (!(r.veredito in contagem)) erros.push(`${id}: veredito "${r.veredito}" fora de pendente, aprovado, ajustar, bloqueado`)
        else contagem[r.veredito]++
        if (r.veredito === 'ajustar' && !r.texto_substituto.trim()) erros.push(`${id}: veredito ajustar sem texto_substituto`)
        if (['ajustar', 'bloqueado'].includes(r.veredito) && !r.motivo_veredito.trim()) erros.push(`${id}: veredito ${r.veredito} sem motivo_veredito`)
      }
      extra.linhas = csv.registros.length
      extra.vereditos = contagem
    }
  }
} else if (modo === 'politica') {
  const t = ler(alvo)
  if (t) {
    cabecalhoMd(t, 'criativos:revisar-politica', basename(alvo))
    const cab = t.split('\n').find(l => /^\|\s*id\s*\|/.test(l))
    if (!cab) erros.push('falta a tabela com cabeçalho "| id | veredito | norma ou política | trecho | texto substituto |"')
    else {
      const celulas = l => l.split(/(?<!\\)\|/).slice(1, -1).map(s => s.trim())
      const cols = celulas(cab).map(s => s.toLowerCase())
      const esperado = ['id', 'veredito', 'norma ou política', 'trecho', 'texto substituto']
      if (cols.join('|') !== esperado.join('|')) erros.push(`colunas da tabela: ${cols.join(', ')}; esperado: ${esperado.join(', ')}`)
      const todas = t.split('\n')
      const linhas = []
      for (let k = todas.indexOf(cab) + 1; k < todas.length && todas[k].startsWith('|'); k++) if (!/^\|[\s:|-]+\|?\s*$/.test(todas[k])) linhas.push(todas[k])
      const pecas = linhas.map(celulas)
      for (const p of pecas) if (!['aprovado', 'ajustar', 'bloqueado'].includes(p[1])) erros.push(`peça ${p[0]}: veredito "${p[1]}" fora de aprovado, ajustar, bloqueado`)
      for (const p of pecas) if (p[1] !== 'aprovado' && !p[2]) erros.push(`peça ${p[0]}: ${p[1]} sem norma ou política citada`)
      extra.pecas = pecas.length
    }
    const mel = t.split('\n').find(l => /^Melhorias de criativo da Meta:/i.test(l))
    if (!mel) erros.push('falta a linha "Melhorias de criativo da Meta: desligar" (ou "pode ligar") logo depois do resumo')
    else if (lista(a.regulado) && !/:\s*desligar\b/i.test(mel)) erros.push('nicho regulado: as melhorias de criativo da Meta precisam ficar desligadas')
    extra.melhorias_de_criativo = mel ? (/:\s*desligar\b/i.test(mel) ? 'desligar' : 'pode_ligar') : null
  }
} else if (modo === 'conversa') {
  const t = ler(alvo)
  if (t) {
    cabecalhoMd(t, 'criativos:copy-anuncios', basename(alvo))
    const dest = a.destino && a.destino !== true ? String(a.destino) : null
    if (dest === 'whatsapp') {
      secoesEmOrdem(t, ['Mensagem pronta', 'Boas-vindas', 'Perguntas rápidas', 'Primeira resposta de quem atende'], basename(alvo))
      const sec = t.split(/^## /m).find(x => x.toLowerCase().startsWith('mensagem pronta')) || ''
      const msg = sec.split('\n').slice(1).map(x => x.trim()).find(Boolean) || ''
      if (contarChars(msg.replace(/^"|"$/g, '')) > 80) erros.push(`mensagem pronta com ${contarChars(msg)} caracteres; o limite é 80`)
      const pq = t.split(/^## /m).find(x => x.toLowerCase().startsWith('perguntas rápidas')) || ''
      if (pq.split('\n').filter(l => /^\d+\.\s+\S/.test(l)).length !== 3) erros.push('perguntas rápidas: precisa de exatamente 3, numeradas')
    } else if (dest === 'formulario_instantaneo') {
      secoesEmOrdem(t, ['Título do formulário', 'Perguntas', 'Texto de privacidade', 'Agradecimento'], basename(alvo))
      const pq = t.split(/^## /m).find(x => x.toLowerCase().startsWith('perguntas')) || ''
      if (pq.split('\n').filter(l => /^\d+\.\s+\S/.test(l)).length !== 3) erros.push('formulário: precisa de exatamente 3 perguntas, numeradas')
    } else erros.push('use --destino whatsapp ou --destino formulario_instantaneo')
  }
} else if (modo === 'producao') {
  const t = ler(alvo)
  if (t) {
    cabecalhoMd(t, 'criativos:producao', basename(alvo))
    secoesEmOrdem(t, ['Arquivos esperados', 'Como entregar'], basename(alvo))
    const tb = tabela(t, 'arquivo')
    const esperadoCab = ['arquivo', 'conceito', 'origem', 'fonte', 'peca', 'proporcao', 'texto na arte']
    if (!tb) erros.push('falta a tabela "| arquivo | conceito | origem | fonte | peca | proporcao | texto na arte |"')
    else {
      if (tb.cab.join('|') !== esperadoCab.join('|')) erros.push(`colunas: ${tb.cab.join(', ')}; esperado: ${esperadoCab.join(', ')}`)
      const vistos = new Set()
      for (const [arq, conceito, origem, fonte, peca, prop, arte] of tb.linhas) {
        const mm = String(arq || '').match(REGEX_MIDIA)
        if (!mm) { erros.push(`arquivo "${arq}" fora do padrão <conceito>-<proporcao>-<n>.<ext>`); continue }
        if (vistos.has(arq)) erros.push(`${arq} repetido`)
        vistos.add(arq)
        if (mm[1] !== conceito) erros.push(`${arq}: coluna conceito (${conceito}) não bate com o nome`)
        if (mm[2] !== prop) erros.push(`${arq}: coluna proporcao (${prop}) não bate com o nome`)
        if (!['gravacao', 'designer', 'ia', 'montada'].includes(origem)) erros.push(`${arq}: origem "${origem}" fora de gravacao, designer, ia, montada`)
        if (!['video', 'imagem', 'carrossel'].includes(peca)) erros.push(`${arq}: peca "${peca}" fora de video, imagem, carrossel`)
        if (!(fonte || '').trim()) erros.push(`${arq}: falta a fonte (roteiro e gancho, ou id da copy)`)
        if (palavras(arte) > 7) erros.push(`${arq}: texto na arte com ${palavras(arte)} palavras; o limite é 7`)
      }
      extra.arquivos = [...vistos]
    }
  }
} else {
  erros.push('modo desconhecido; use analise, conceitos, listar-conceitos, roteiros, copy, politica, conversa ou producao')
}

process.stdout.write(JSON.stringify({ ok: erros.length === 0, modo, alvo, erros, avisos, ...extra }, null, 2) + '\n')
process.exit(erros.length ? 1 : 0)
