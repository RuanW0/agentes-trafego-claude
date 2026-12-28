// Conferência de trafego/plano.json contra o teto, a copy aprovada e a mídia (docs/contratos.md, 4.4, 4.4.2 e 8.2).
// Só calcula: quem imprime é conferir-plano.mjs (leitura) e quem grava é gravar-plano.mjs (só planejar-campanha).
// Veredito e gancho de cada arquivo de mídia vêm de criativos/vereditos-midia.csv (contrato 4.7.1), lido pelo
// nome da coluna: id_peca, tipo, arquivo_midia, gancho, veredito, norma e origem (montada, gravacao, designer, ia).
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { basename, join } from 'node:path'
import { REGEX_MIDIA, REGEX_NOME, hashPlano, lerCsv, lerJson } from './comum.mjs'

export const VEREDITOS_MIDIA = 'criativos/vereditos-midia.csv'
export const CONVERSA = 'criativos/conversa.md'
const DESTINOS_COM_CONVERSA = ['whatsapp', 'formulario_instantaneo']

// Nicho do brief (negocio.regulado) que pede categoria especial na campanha. Uma tabela só, para qualquer nicho:
// o plugin não tem perfil por nicho. O primeiro nome é o que o media-buyer usa; os outros também são aceitos
// [validar os nomes no tools/list do Meta Ads MCP e se a Meta exige a declaração no Brasil].
export const CATEGORIA_POR_REGULADO = {
  imoveis: ['HOUSING'],
  vagas_emprego: ['EMPLOYMENT'],
  financeiro: ['FINANCIAL_PRODUCTS_SERVICES', 'CREDIT']
}
// Raio mínimo de público em volta de um endereço com categoria especial: 15 milhas, arredondado para cima [validar].
export const RAIO_MIN_CATEGORIA_KM = 25

// negocio.regulado do brief, em lista inline ([a, b]) ou em bloco (- a), e as categorias que ele pede.
export function categoriasEsperadas (raiz) {
  let texto = ''
  try { texto = readFileSync(join(raiz, 'negocio', 'brief.yaml'), 'utf8') } catch { return { regulado: [], esperadas: [] } }
  const linhas = texto.split(/\r?\n/)
  const i = linhas.findIndex(l => /^ {2}regulado:/.test(l))
  if (i < 0) return { regulado: [], esperadas: [] }
  const limpar = s => s.replace(/#.*$/, '').trim().replace(/^["']|["']$/g, '')
  const resto = limpar(linhas[i].replace(/^ {2}regulado:/, ''))
  let regulado = []
  if (resto.startsWith('[')) regulado = resto.replace(/^\[|\]$/g, '').split(',').map(limpar).filter(Boolean)
  else if (!resto) {
    for (const l of linhas.slice(i + 1)) {
      const m = l.match(/^ {4}- (.*)$/)
      if (!m) break
      regulado.push(limpar(m[1]))
    }
  }
  const esperadas = regulado.filter(r => CATEGORIA_POR_REGULADO[r]).map(r => ({ regulado: r, aceitas: CATEGORIA_POR_REGULADO[r] }))
  return { regulado, esperadas }
}

// Linhas de criativos/vereditos-midia.csv por nome de arquivo, ou null quando o arquivo falta ou não abre.
export function lerVereditosMidia (raiz) {
  const p = join(raiz, VEREDITOS_MIDIA)
  if (!existsSync(p)) return null
  try {
    const { cabecalho, registros } = lerCsv(readFileSync(p, 'utf8'))
    if (!['arquivo_midia', 'gancho', 'veredito'].every(c => cabecalho.includes(c))) return null
    return new Map(registros.map(r => [r.arquivo_midia, r]))
  } catch { return null }
}

// destino de trafego/perfil.yaml (contrato 4.15), ou null.
export function destinoDoPerfil (raiz) {
  try { return (readFileSync(join(raiz, 'trafego', 'perfil.yaml'), 'utf8').match(/^destino:[ \t]*([a-z_]+)/m) || [])[1] ?? null } catch { return null }
}
export const destinoComConversa = d => DESTINOS_COM_CONVERSA.includes(d)

// Linhas de vereditos-midia.csv (fora a conversa) sem arquivo em criativos/midia/: a seção "Mídia que falta" do plano.md.
export function midiaQueFalta (raiz) {
  const vereditos = lerVereditosMidia(raiz)
  if (!vereditos) return null
  const pasta = join(raiz, 'criativos', 'midia')
  const tem = new Set(existsSync(pasta) ? readdirSync(pasta) : [])
  return [...vereditos.values()].filter(r => r.tipo !== 'conversa' && r.arquivo_midia !== 'conversa.md' && !tem.has(r.arquivo_midia))
    .map(r => ({ arquivo: `criativos/midia/${r.arquivo_midia}`, id_peca: r.id_peca, tipo: r.tipo, gancho: r.gancho || null, veredito: r.veredito }))
}

// Um visual (contrato 8.2): as proporções do mesmo gancho são um visual (c01-9x16-1.mp4 e c01-4x5-1.mp4);
// os cartões de um carrossel do mesmo conceito também (c05-1x1-1.png a c05-1x1-3.png).
function visualDe (arquivo, vereditos) {
  const nome = basename(arquivo)
  const m = nome.match(/^(c[0-9]{2})-(9x16|4x5|1x1)-([0-9]+)\./)
  if (!m) return nome
  if (vereditos?.get(nome)?.tipo === 'carrossel') return `${m[1]}-carrossel`
  return `${m[1]}-${m[3]}`
}

// Layout e tratamento de cada imagem montada, de criativos/midia/fonte/montagem.json (contrato 5.2), por nome de
// arquivo. Entrada sem tratamento (montagem de antes do campo) conta como tratamento único: as imagens daquela versão
// saíam todas com o mesmo fundo. Sem o arquivo, ou ilegível, mapa vazio.
export const MONTAGEM = 'criativos/midia/fonte/montagem.json'
export function lerMontagem (raiz) {
  try {
    const m = JSON.parse(readFileSync(join(raiz, MONTAGEM), 'utf8'))
    return new Map((Array.isArray(m.pecas) ? m.pecas : []).filter(p => p && p.arquivo && p.layout)
      .map(p => [p.arquivo, { layout: p.layout, tratamento: p.tratamento || 'sem tratamento' }]))
  } catch { return new Map() }
}

// Conceitos com "- prioridade: 1" em criativos/conceitos.md (blocos "## c01: <nome>"), ou null sem o arquivo.
export function conceitosPrioridade1 (raiz) {
  const p = join(raiz, 'criativos', 'conceitos.md')
  if (!existsSync(p)) return null
  const ids = new Set()
  for (const bloco of readFileSync(p, 'utf8').split(/^## /m).slice(1)) {
    const id = (bloco.match(/^(c[0-9]{2})\b/) || [])[1]
    if (id && /^-[ \t]*prioridade:[ \t]*1[ \t]*$/m.test(bloco)) ids.add(id)
  }
  return ids
}

// Valores de call_to_action.type aceitos no plano [validar no tools/list do Meta Ads MCP].
export const CTAS_CONHECIDOS = ['LEARN_MORE', 'SIGN_UP', 'SHOP_NOW', 'BUY_NOW', 'ORDER_NOW', 'SUBSCRIBE', 'APPLY_NOW',
  'CONTACT_US', 'GET_QUOTE', 'GET_OFFER', 'BOOK_NOW', 'DOWNLOAD', 'WATCH_MORE', 'MESSAGE_PAGE', 'WHATSAPP_MESSAGE', 'CALL_NOW', 'GET_DIRECTIONS']

// Devolve { plano, teto, checks, totais, ok } ou lança erro com mensagem em PT-BR.
export function conferir (raiz) {
  const plano = lerJson(join(raiz, 'trafego', 'plano.json'))
  const teto = lerJson(join(raiz, 'config', 'teto.json'))
  let vereditos = new Map()
  try {
    const { registros } = lerCsv(readFileSync(join(raiz, 'criativos', 'copy.csv'), 'utf8'))
    vereditos = new Map(registros.map(r => [r.id, r.veredito]))
  } catch { /* sem copy.csv: politica_aprovada falha */ }

  const objetos = Array.isArray(plano.objetos) ? plano.objetos : []
  const porRef = new Map(objetos.map(o => [o.ref, o]))
  const checks = []
  const check = (id, ok, detalhe) => checks.push({ id, ok, detalhe })

  // 1. orçamento
  const max = teto.orcamento_diario_max
  const totalMax = teto.orcamento_total_max
  let diario = 0
  let orcOk = Number.isInteger(max) && max > 0 && teto.unidade === 'centavos'
  const detalhes = []
  for (const o of objetos) {
    const p = o.payload || {}
    for (const campo of ['daily_budget', 'lifetime_budget', 'spend_cap']) {
      if (p[campo] === undefined) continue
      if (!Number.isInteger(p[campo]) || p[campo] < 0) { orcOk = false; detalhes.push(`${o.ref}.${campo} não é inteiro`) }
    }
    if (Number.isInteger(p.daily_budget)) {
      if (p.daily_budget > max) { orcOk = false; detalhes.push(`${o.ref}: ${p.daily_budget} > ${max}`) }
      const pai = porRef.get(o.pai_ref)
      const paiTemOrcamento = o.tipo === 'adset' && pai && Number.isInteger(pai.payload?.daily_budget)
      if (!paiTemOrcamento) diario += p.daily_budget
    }
    if (Number.isInteger(p.lifetime_budget) && p.lifetime_budget > totalMax) { orcOk = false; detalhes.push(`${o.ref}: lifetime ${p.lifetime_budget} > ${totalMax}`) }
    if (Number.isInteger(p.spend_cap) && p.spend_cap > totalMax) { orcOk = false; detalhes.push(`${o.ref}: spend_cap ${p.spend_cap} > ${totalMax}`) }
  }
  if (diario > max) orcOk = false
  check('orcamento_dentro_do_teto', orcOk, detalhes.length ? detalhes.join('; ') : `${diario} <= ${max}`)

  // 2. tudo pausado (criativo não tem status de entrega e não pode trazer status)
  const comStatus = objetos.filter(o => o.tipo !== 'creative')
  const pausados = comStatus.filter(o => o.payload?.status === 'PAUSED').length
  const criativosSemStatus = objetos.filter(o => o.tipo === 'creative').every(o => o.payload?.status === undefined)
  check('tudo_pausado', pausados === comStatus.length && criativosSemStatus,
    `${pausados} de ${comStatus.length} com status PAUSED` + (criativosSemStatus ? '' : '; criativo com status'))

  // 3. prefixo e nomenclatura
  let nomesOk = 0
  const problemasNome = []
  const vistos = new Set()
  for (const o of objetos) {
    const ok = o.nome === o.payload?.name && REGEX_NOME.test(o.nome || '') && String(o.nome).startsWith(teto.prefixo)
    if (ok) nomesOk++; else problemasNome.push(o.ref)
    if (o.pai_ref && !vistos.has(o.pai_ref)) problemasNome.push(`${o.ref}: pai ${o.pai_ref} não vem antes`)
    if (o.tipo === 'ad' && o.criativo_ref && !vistos.has(o.criativo_ref)) problemasNome.push(`${o.ref}: criativo ${o.criativo_ref} não vem antes`)
    vistos.add(o.ref)
  }
  // nome repetido no mesmo tipo de objeto (anúncio de imagem e de vídeo do mesmo conceito com o mesmo gancho, por
  // exemplo): o aplicar e o relatório acham o objeto pelo nome. Criativo e anúncio podem ter o mesmo nome.
  const nomesPorTipo = new Map()
  for (const o of objetos) {
    const k = `${o.tipo}|${o.nome}`
    if (nomesPorTipo.has(k)) problemasNome.push(`${o.ref}: nome repetido de ${nomesPorTipo.get(k)} (no anúncio de imagem, ponha primeiro a proporção que o vídeo do mesmo gancho não usa primeiro: 9x16 quando o vídeo começa em 4x5)`)
    else nomesPorTipo.set(k, o.ref)
  }
  const contaOk = plano.conta === teto.conta && plano.prefixo === teto.prefixo && plano.tipo_conta === teto.tipo_conta
  check('prefixo_e_nomenclatura', nomesOk === objetos.length && !problemasNome.length && contaOk,
    `${nomesOk} de ${objetos.length} nomes batem com a regex` + (problemasNome.length ? `; problemas: ${problemasNome.join(', ')}` : '') + (contaOk ? '' : '; conta, prefixo ou tipo_conta diferente do teto'))

  // 4. política
  const comCopy = objetos.filter(o => o.tipo === 'ad' || o.tipo === 'creative')
  const semAprovacao = comCopy.filter(o => vereditos.get(o.copy) !== 'aprovado').map(o => `${o.ref}:${o.copy}`)
  const copies = [...new Set(comCopy.map(o => o.copy))]
  check('politica_aprovada', comCopy.length > 0 && !semAprovacao.length,
    semAprovacao.length ? `sem veredito aprovado: ${semAprovacao.join(', ')}` : `copy ${copies.join(', ')} com veredito aprovado`)

  // 5. mídia
  const anuncios = objetos.filter(o => o.tipo === 'ad')
  const faltando = []
  for (const o of anuncios) {
    const lista = Array.isArray(o.midia) ? o.midia : []
    if (!lista.length) faltando.push(`${o.ref}: sem mídia`)
    for (const m of lista) {
      if (!m.startsWith('criativos/midia/') || !REGEX_MIDIA.test(basename(m)) || !existsSync(join(raiz, m))) faltando.push(`${o.ref}: ${m}`)
    }
  }
  check('midia_presente', anuncios.length > 0 && !faltando.length,
    faltando.length ? `falta: ${faltando.join(', ')}` : `${anuncios.length} de ${anuncios.length} anúncios com arquivo em criativos/midia/`)

  // Mídia de cada anúncio e de cada criativo (contrato 8.2: o criativo também leva midia). Criativo sem midia
  // própria usa a dos anúncios que apontam para ele por criativo_ref.
  const criativos = objetos.filter(o => o.tipo === 'creative')
  const listaMidia = o => Array.isArray(o.midia) ? o.midia : []
  const midiaDe = o => {
    if (o.tipo !== 'creative' || listaMidia(o).length) return listaMidia(o)
    return [...new Set(anuncios.filter(a => a.criativo_ref === o.ref).flatMap(listaMidia))]
  }
  const comMidia = [...anuncios, ...criativos]

  // 5b. mídia aprovada: cada arquivo de midia (anúncio e criativo) com linha "aprovado" em vereditos-midia.csv;
  // com destino whatsapp ou formulario_instantaneo, também a linha da conversa (contrato 4.4.2).
  const vereditosMidia = lerVereditosMidia(raiz)
  const arquivosDosAnuncios = [...new Set(comMidia.flatMap(midiaDe).map(m => basename(m)))]
  const destino = destinoDoPerfil(raiz)
  if (!vereditosMidia) {
    check('midia_aprovada', false, `falta ${VEREDITOS_MIDIA} com as colunas arquivo_midia, gancho e veredito. Rode /criativos:revisar-politica`)
  } else {
    const naoAprovados = arquivosDosAnuncios.filter(a => vereditosMidia.get(a)?.veredito !== 'aprovado')
      .map(a => `${a} (${vereditosMidia.get(a)?.veredito ?? 'sem linha'})`)
    let conversa = ''
    if (destinoComConversa(destino)) {
      const linha = [...vereditosMidia.values()].find(r => r.id_peca === 'conversa' || r.arquivo_midia === 'conversa.md')
      if (linha?.veredito !== 'aprovado') naoAprovados.push(`conversa.md (${linha?.veredito ?? 'sem linha'})`)
      else conversa = '; conversa aprovada'
    }
    check('midia_aprovada', arquivosDosAnuncios.length > 0 && !naoAprovados.length,
      naoAprovados.length ? `sem veredito aprovado em ${VEREDITOS_MIDIA}: ${naoAprovados.join(', ')}`
        : `${arquivosDosAnuncios.length} de ${arquivosDosAnuncios.length} arquivos com veredito aprovado em ${VEREDITOS_MIDIA}${conversa}`)
  }

  // 5c. nome com gancho: no nome do anúncio e do criativo, o segmento {gancho} (o antepenúltimo, antes de
  // {formato}_v{n}) é igual à coluna gancho do arquivo de mídia (contrato 4.4.2). Compara pela posição, e não
  // por trecho do nome, porque um slug de conceito pode ser igual a um gancho (erro-comum).
  const semGancho = []
  for (const o of comMidia) {
    const ganchos = [...new Set(midiaDe(o).map(m => vereditosMidia?.get(basename(m))?.gancho ?? ''))]
    if (!ganchos.length || ganchos.some(g => !g)) { semGancho.push(`${o.ref}: arquivo sem gancho em ${VEREDITOS_MIDIA}`); continue }
    if (ganchos.length > 1) { semGancho.push(`${o.ref}: mídia de ganchos diferentes (${ganchos.join(', ')}); um gancho por anúncio`); continue }
    const partes = String(o.nome || '').split('_')
    const noNome = partes.length >= 4 ? partes[partes.length - 3] : ''
    if (noNome !== ganchos[0]) semGancho.push(`${o.ref}: gancho no nome é "${noNome}", o do arquivo é "${ganchos[0]}"`)
  }
  check('nome_com_gancho', anuncios.length > 0 && !semGancho.length,
    semGancho.length ? semGancho.join('; ')
      : `${anuncios.length} de ${anuncios.length} anúncios` + (criativos.length ? ` e ${criativos.length} de ${criativos.length} criativos` : '') + ' com o gancho do arquivo no nome')

  // 5d. imagem por conceito (contrato 4.4.2): todo conceito de prioridade 1 de criativos/conceitos.md (sem o arquivo,
  // os conceitos que estão no plano) com imagem aprovada em criativos/midia/ e copy aprovada tem pelo menos um anúncio
  // com imagem dele. Sem isso, um plano só com o vídeo de um conceito passaria e a Meta não compararia os ângulos.
  const prioridade1 = conceitosPrioridade1(raiz)
  const conceitoDe = m => (basename(m).match(/^(c[0-9]{2})-/) || [])[1]
  const ehImagem = m => /\.(png|jpg)$/.test(m)
  const noPlano = new Set(anuncios.flatMap(listaMidia).map(conceitoDe).filter(Boolean))
  const alvo = prioridade1 || noPlano
  const pastaMidia = join(raiz, 'criativos', 'midia')
  const imagensAprovadas = new Map()
  for (const r of vereditosMidia ? vereditosMidia.values() : []) {
    const c = conceitoDe(r.arquivo_midia || '')
    if (!c || !alvo.has(c) || r.veredito !== 'aprovado' || !ehImagem(r.arquivo_midia)) continue
    if (!REGEX_MIDIA.test(r.arquivo_midia) || !existsSync(join(pastaMidia, r.arquivo_midia))) continue
    if (![...vereditos].some(([id, v]) => id.startsWith(`${c}-`) && v === 'aprovado')) continue
    if (!imagensAprovadas.has(c)) imagensAprovadas.set(c, [])
    imagensAprovadas.get(c).push(r.arquivo_midia)
  }
  const comImagem = new Set(anuncios.flatMap(listaMidia).filter(ehImagem).map(conceitoDe))
  const semAnuncioDeImagem = [...imagensAprovadas].filter(([c]) => !comImagem.has(c))
    .map(([c, arqs]) => `${c} (${arqs.sort().join(', ')})`)
  check('imagem_por_conceito', !semAnuncioDeImagem.length,
    semAnuncioDeImagem.length ? `conceito com imagem aprovada sem anúncio de imagem: ${semAnuncioDeImagem.join('; ')}. Monte um anúncio com a imagem de cada um`
      : `${imagensAprovadas.size} de ${imagensAprovadas.size} conceitos com imagem aprovada têm anúncio de imagem`)

  // 6. só inteiros
  const naoInteiros = []
  const varrer = (v, c) => {
    if (typeof v === 'number' && !Number.isInteger(v)) naoInteiros.push(c)
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) varrer(x, `${c}.${k}`)
  }
  varrer({ ...plano, checks: undefined }, 'plano')
  check('so_inteiros', !naoInteiros.length, naoInteiros.length ? `número não inteiro em ${naoInteiros.join(', ')}` : 'todos os números são inteiros')

  // 7. ids que faltam (o media-buyer escreve "PREENCHER" quando não sabe o id)
  const semId = objetos.filter(o => JSON.stringify(o.payload || {}).includes('PREENCHER')).map(o => o.ref)
  check('ids_preenchidos', !semId.length, semId.length ? `falta id em ${semId.join(', ')} (PREENCHER)` : 'nenhum id faltando')

  // 8. cada anúncio de um conjunto com visual próprio (variação só de texto conta como o mesmo anúncio;
  // as proporções de um gancho e os cartões de um carrossel contam como um visual). Imagem montada (montagem.json)
  // de outro visual com o mesmo layout e o mesmo tratamento de outra do conjunto também repete: só o texto muda, e a
  // entrega da Meta junta as duas como um anúncio só.
  const repetidos = []
  const parecidas = []
  const visuais = new Map()
  const montagem = lerMontagem(raiz)
  const aparencias = new Map()
  for (const o of anuncios) {
    for (const v of new Set((o.midia || []).map(m => visualDe(m, vereditosMidia)))) {
      const chave = `${o.pai_ref}|${v}`
      if (visuais.has(chave) && visuais.get(chave) !== o.ref) repetidos.push(`${o.ref} repete o visual ${v} de ${visuais.get(chave)}`)
      else visuais.set(chave, o.ref)
    }
    for (const m of new Set((o.midia || []).map(x => basename(x)))) {
      const mont = montagem.get(m)
      if (!mont) continue
      const chave = `${o.pai_ref}|${mont.layout}|${mont.tratamento}`
      const outra = aparencias.get(chave)
      if (outra && outra.ref !== o.ref && visualDe(outra.arquivo, vereditosMidia) !== visualDe(m, vereditosMidia)) {
        if (parecidas.some(x => x.startsWith(`${o.ref} (`) && x.endsWith(` de ${outra.ref} (${outra.arquivo})`))) continue
        parecidas.push(`${o.ref} (${m}) tem o mesmo layout (${mont.layout}) e o mesmo tratamento (${mont.tratamento}) de ${outra.ref} (${outra.arquivo})`)
      } else if (!outra) aparencias.set(chave, { ref: o.ref, arquivo: m })
    }
  }
  const problemasVisual = [
    ...(repetidos.length ? [`${repetidos.join('; ')}. Variação de texto do mesmo visual vai como opção de texto, não como anúncio separado`] : []),
    ...(parecidas.length ? [`${[...new Set(parecidas)].join('; ')}. Só o texto muda, e a Meta trata as duas como o mesmo anúncio. Monte de novo com /criativos:montar-imagens refazer <arquivos>, que dá layout e tratamento diferentes a cada conceito do teste`] : [])
  ]
  check('visual_distinto_por_anuncio', !problemasVisual.length,
    problemasVisual.length ? problemasVisual.join('. ') : `${anuncios.length} anúncios com visual próprio`)

  // 9. botão (call_to_action.type) numa lista conhecida [validar a lista no tools/list do Meta Ads MCP]
  const ctas = []
  const acharCta = v => {
    if (Array.isArray(v)) v.forEach(acharCta)
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { if (k === 'call_to_action' && x && typeof x === 'object') ctas.push(x.type); else acharCta(x) }
  }
  for (const o of objetos.filter(x => x.tipo === 'creative')) acharCta(o.payload)
  const ctaRuim = ctas.filter(c => !CTAS_CONHECIDOS.includes(c))
  check('cta_conhecido', !ctaRuim.length, ctaRuim.length ? `botão fora da lista: ${[...new Set(ctaRuim)].join(', ')}` : `${ctas.length} botões na lista conhecida`)

  // 10. categoria especial da Meta pelo nicho do brief (negocio.regulado), para qualquer nicho da tabela
  const { regulado, esperadas } = categoriasEsperadas(raiz)
  const problemasCategoria = []
  const campanhas = objetos.filter(o => o.tipo === 'campaign')
  for (const c of campanhas) {
    const cats = Array.isArray(c.payload?.special_ad_categories) ? c.payload.special_ad_categories : []
    if (!cats.length) problemasCategoria.push(`${c.ref} sem special_ad_categories`)
    for (const e of esperadas) {
      if (!e.aceitas.some(a => cats.includes(a))) problemasCategoria.push(`${c.ref}: nicho ${e.regulado} pede ${e.aceitas.join(' ou ')} em special_ad_categories (está ${JSON.stringify(cats)})`)
    }
    if (esperadas.length && cats.includes('NONE')) problemasCategoria.push(`${c.ref}: NONE junto com categoria especial`)
  }
  if (esperadas.length) {
    const comCategoria = new Set(campanhas.map(c => c.ref))
    for (const o of objetos.filter(x => x.tipo === 'adset' && comCategoria.has(x.pai_ref))) {
      const t = o.payload?.targeting || {}
      if (Array.isArray(t.genders) && t.genders.length) problemasCategoria.push(`${o.ref}: categoria especial não escolhe gênero (tire genders)`)
      if (t.age_min !== undefined && t.age_min !== 18) problemasCategoria.push(`${o.ref}: categoria especial usa idade mínima 18 (está ${t.age_min})`)
      if (t.age_max !== undefined && t.age_max !== 65) problemasCategoria.push(`${o.ref}: categoria especial usa idade máxima 65 (está ${t.age_max})`)
      for (const l of t.geo_locations?.custom_locations || []) {
        const km = l.distance_unit === 'mile' ? Number(l.radius) * 1.609 : Number(l.radius)
        if (!(km >= RAIO_MIN_CATEGORIA_KM)) problemasCategoria.push(`${o.ref}: raio de ${l.radius} ${l.distance_unit || 'kilometer'}; a categoria especial pede no mínimo ${RAIO_MIN_CATEGORIA_KM} km`)
      }
    }
  }
  check('categoria_especial', !problemasCategoria.length,
    problemasCategoria.length ? `${problemasCategoria.join('; ')}. Monte de novo com /trafego-meta:planejar-campanha`
      : esperadas.length ? `nicho ${regulado.join(', ')}: ${esperadas.map(e => e.aceitas[0]).join(', ')} declarada em ${campanhas.length === 1 ? '1 campanha' : `${campanhas.length} campanhas`}, público dentro das regras`
        : 'nicho sem categoria especial')

  const totais = { orcamento_diario: diario, objetos: objetos.length }
  return { plano, teto, checks, totais, ok: checks.every(c => c.ok) }
}

export { hashPlano }
