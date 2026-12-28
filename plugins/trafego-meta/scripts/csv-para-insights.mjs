// Converte um CSV diário por anúncio (export do Gerenciador ou o CSV do caso de treino)
// no formato de trafego/insights/AAAA-MM-DD.json (docs/contratos.md, 4.13 e 8.4).
// Uso:
//   node csv-para-insights.mjs <arquivo.csv> --saida <insights.json> [--inicio AAAA-MM-DD] [--fim AAAA-MM-DD]
//        [--objetos <logs/objetos.jsonl>] [--cliente <slug>] [--conta act_<id>] [--fator 0.8785] [--ficticio]
//        [--periodo <csv sem quebra por dia>] [--caixa <csv de vendas aprovadas do checkout>]
// Sem --inicio e --fim: os 7 últimos dias do arquivo. O período anterior, do mesmo tamanho, vai em "anterior".
// Números aceitos: 1465.07 (kit) e "1.465,07" ou "R$ 1.465,07" (Gerenciador em PT-BR).
// Alcance não soma entre dias. Com uma linha por dia, alcance e frequência saem null, a não ser que venha
// --periodo: o export do mesmo período sem quebra por dia (uma linha por objeto e período).
// --caixa: vendas aprovadas do checkout (Cakto, Hotmart, Kiwify), com data, valor e sck (ou utm_content) igual
// ao nome do anúncio. Grava vendas_caixa, receita_caixa, cpa_caixa e mer por linha.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { agoraIso, lerCsv, numeroBr } from './comum.mjs'

const args = process.argv.slice(2)
const arquivo = args[0]
const opt = (nome, padrao = null) => { const i = args.indexOf('--' + nome); return i > -1 ? args[i + 1] : padrao }
if (!arquivo || !opt('saida')) {
  console.error('Uso: node csv-para-insights.mjs <arquivo.csv> --saida <insights.json> [--inicio] [--fim] [--objetos] [--cliente] [--conta] [--fator] [--ficticio]')
  process.exit(2)
}
const fator = Number(opt('fator', '0.8785'))

// Nomes de coluna aceitos: CSV do kit (inglês) e export do Gerenciador em PT-BR [validar nomes do export].
const ALIAS = {
  data: ['date', 'Dia', 'Data', 'Início dos relatórios'],
  campanha_id: ['campaign_id', 'Identificação da campanha'],
  campanha: ['campaign_name', 'Nome da campanha'],
  conjunto_id: ['adset_id', 'Identificação do conjunto de anúncios'],
  conjunto: ['adset_name', 'Nome do conjunto de anúncios'],
  anuncio_id: ['ad_id', 'Identificação do anúncio'],
  anuncio: ['ad_name', 'Nome do anúncio'],
  gasto: ['spend', 'Valor usado (BRL)', 'Valor gasto (BRL)'],
  impressoes: ['impressions', 'Impressões'],
  alcance: ['reach', 'Alcance'],
  cliques: ['clicks', 'Cliques no link'],
  resultados: ['results', 'Resultados'],
  inicio_periodo: ['reporting_starts', 'Início dos relatórios'],
  fim_periodo: ['reporting_ends', 'Término dos relatórios']
}
const ALIAS_CAIXA = {
  data: ['date', 'data', 'Data', 'Data da venda', 'Data de aprovação'],
  valor: ['value', 'valor', 'Valor', 'Valor da venda', 'Valor líquido'],
  sck: ['sck', 'utm_content', 'SCK', 'UTM content']
}
const colunasDe = (cab, alias) => Object.fromEntries(Object.entries(alias).map(([c, nomes]) => [c, nomes.find(n => cab.includes(n)) ?? null]))
const { cabecalho, registros } = lerCsv(readFileSync(arquivo, 'utf8'))
const coluna = colunasDe(cabecalho, ALIAS)
if (!coluna.data && coluna.inicio_periodo) coluna.data = coluna.inicio_periodo
const faltam = ['data', 'anuncio', 'gasto', 'impressoes'].filter(c => !coluna[c])
if (faltam.length) { console.error(`O CSV não tem as colunas: ${faltam.join(', ')}. Colunas achadas: ${cabecalho.join(', ')}`); process.exit(2) }

const num = numeroBr
const linhas = registros.map(r => Object.fromEntries(Object.entries(coluna).map(([c, n]) => [c, n ? r[n] : null])))
const datas = [...new Set(linhas.map(l => l.data))].sort()
const somaDias = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10) }
const fim = opt('fim', datas[datas.length - 1])
const inicio = opt('inicio', somaDias(fim, -6))
const dias = Math.round((new Date(fim) - new Date(inicio)) / 86400000) + 1
const antFim = somaDias(inicio, -1)
const antInicio = somaDias(antFim, -(dias - 1))

const objetos = new Map()
const caminhoObjetos = opt('objetos')
if (caminhoObjetos && existsSync(caminhoObjetos)) {
  for (const l of readFileSync(caminhoObjetos, 'utf8').split('\n').filter(Boolean)) {
    try { const o = JSON.parse(l); if (o.id) objetos.set(String(o.id), o) } catch { /* linha ruim é ignorada */ }
  }
}

const r2 = v => v === null || !Number.isFinite(v) ? null : Math.round(v * 100) / 100
const tipoResultado = nome => /_vendas(-[a-z0-9-]+)?_/.test(nome || '') ? 'purchase' : /_leads(-[a-z0-9-]+)?_/.test(nome || '') ? 'lead' : null

function agregar (de, ate, nivel) {
  const grupos = new Map()
  for (const l of linhas) {
    if (l.data < de || l.data > ate) continue
    const chave = nivel === 'ad' ? (l.anuncio_id || l.anuncio) : nivel === 'adset' ? (l.conjunto_id || l.conjunto) : (l.campanha_id || l.campanha)
    if (!grupos.has(chave)) {
      grupos.set(chave, {
        nivel,
        id: nivel === 'ad' ? (l.anuncio_id || null) : nivel === 'adset' ? (l.conjunto_id || null) : (l.campanha_id || null),
        nome: nivel === 'ad' ? l.anuncio : nivel === 'adset' ? l.conjunto : l.campanha,
        campanha: l.campanha,
        campanha_chave: l.campanha_id || l.campanha,
        conjunto: l.conjunto,
        gasto: 0, impressoes: 0, alcance: 0, cliques: 0, resultados: 0, linhas: 0, diasComGasto: new Set()
      })
    }
    const g = grupos.get(chave)
    g.gasto += num(l.gasto); g.impressoes += num(l.impressoes); g.alcance += num(l.alcance)
    g.cliques += num(l.cliques); g.resultados += num(l.resultados); g.linhas++
    if (num(l.gasto) > 0) g.diasComGasto.add(l.data)
  }
  return grupos
}

// Alcance do período (--periodo): chave "<inicio>|<fim>|<nivel>|<id ou nome>".
const alcancePeriodo = new Map()
const caminhoPeriodo = opt('periodo')
if (caminhoPeriodo) {
  const p = lerCsv(readFileSync(caminhoPeriodo, 'utf8'))
  const col = colunasDe(p.cabecalho, ALIAS)
  if (!col.inicio_periodo || !col.fim_periodo || !col.alcance) {
    console.error('O arquivo de --periodo precisa das colunas de início e fim do relatório e de alcance (reporting_starts, reporting_ends, reach).'); process.exit(2)
  }
  for (const r of p.registros) {
    const v = c => col[c] ? r[col[c]] : ''
    const nivel = v('anuncio_id') || v('anuncio') ? 'ad' : v('conjunto_id') || v('conjunto') ? 'adset' : 'campaign'
    const chave = nivel === 'ad' ? (v('anuncio_id') || v('anuncio')) : nivel === 'adset' ? (v('conjunto_id') || v('conjunto')) : (v('campanha_id') || v('campanha'))
    alcancePeriodo.set(`${v('inicio_periodo')}|${v('fim_periodo')}|${nivel}|${chave}`, num(v('alcance')))
  }
}

// Vendas do caixa (--caixa), por nome do anúncio (sck).
const caminhoCaixa = opt('caixa')
const caixa = { vendas: [], semSck: 0 }
if (caminhoCaixa) {
  const c = lerCsv(readFileSync(caminhoCaixa, 'utf8'))
  const col = colunasDe(c.cabecalho, ALIAS_CAIXA)
  if (!col.data || !col.valor) { console.error('O arquivo de --caixa precisa das colunas de data e valor da venda.'); process.exit(2) }
  for (const r of c.registros) {
    const sck = col.sck ? String(r[col.sck] || '').trim() : ''
    caixa.vendas.push({ data: String(r[col.data]).slice(0, 10), valor: num(r[col.valor]), sck })
  }
}

let quebraPorDia = false
function linha (g, de, ate, gastoCampanha) {
  const obj = g.id ? objetos.get(String(g.id)) : null
  if (g.linhas > 1) quebraPorDia = true
  const alcanceP = alcancePeriodo.get(`${de}|${ate}|${g.nivel}|${g.id || g.nome}`)
  const alcance = alcanceP !== undefined ? alcanceP : g.linhas === 1 ? g.alcance : null
  let vendasCaixa = null
  let receitaCaixa = null
  if (caminhoCaixa) {
    const doPeriodo = caixa.vendas.filter(v => v.data >= de && v.data <= ate)
    const daLinha = g.nivel === 'ad' ? doPeriodo.filter(v => v.sck === g.nome)
      : doPeriodo.filter(v => anuncioDaVenda(v.sck, g))
    vendasCaixa = daLinha.length
    receitaCaixa = r2(daLinha.reduce((s, v) => s + v.valor, 0))
  }
  return {
    nivel: g.nivel,
    id: g.id,
    nome: g.nome,
    ref: obj?.ref ?? null,
    conceito: obj?.conceito ?? null,
    status: null,
    gasto: r2(g.gasto),
    gasto_real: r2(g.gasto / fator),
    impressoes: g.impressoes,
    alcance: alcance || null,
    frequencia: alcance ? r2(g.impressoes / alcance) : null,
    dias_com_gasto: g.diasComGasto.size,
    parte_do_gasto: g.nivel !== 'campaign' && gastoCampanha ? r2(g.gasto / gastoCampanha * 100) : null,
    cliques_link: coluna.cliques ? g.cliques : null,
    ctr_link: coluna.cliques && g.impressoes ? r2(g.cliques / g.impressoes * 100) : null,
    cpm: g.impressoes ? r2(g.gasto / g.impressoes * 1000) : null,
    resultados: coluna.resultados ? g.resultados : null,
    tipo_resultado: tipoResultado(g.campanha),
    custo_por_resultado: g.resultados ? r2(g.gasto / g.resultados) : null,
    custo_por_resultado_real: g.resultados ? r2(g.gasto / fator / g.resultados) : null,
    receita: null,
    roas: null,
    vendas_caixa: vendasCaixa,
    receita_caixa: receitaCaixa,
    cpa_caixa: vendasCaixa ? r2(g.gasto / vendasCaixa) : null,
    mer: receitaCaixa !== null && g.gasto ? r2(receitaCaixa / (g.gasto / fator)) : null
  }
}

// Nome do anúncio -> conjunto e campanha, para somar as vendas do caixa por nível.
const paisDoAnuncio = new Map(linhas.map(l => [l.anuncio, { conjunto: l.conjunto_id || l.conjunto, campanha: l.campanha_id || l.campanha }]))
function anuncioDaVenda (sck, g) {
  const pai = paisDoAnuncio.get(sck)
  if (!pai) return false
  return g.nivel === 'adset' ? pai.conjunto === (g.id || g.nome) : pai.campanha === (g.id || g.nome)
}

const saida = []
const campanhasAtual = agregar(inicio, fim, 'campaign')
const campanhasAnterior = agregar(antInicio, antFim, 'campaign')
for (const nivel of ['campaign', 'adset', 'ad']) {
  const atual = agregar(inicio, fim, nivel)
  const anterior = agregar(antInicio, antFim, nivel)
  for (const [chave, g] of atual) {
    const l = linha(g, inicio, fim, campanhasAtual.get(g.campanha_chave)?.gasto)
    const a = anterior.get(chave)
    l.anterior = a ? (({ gasto, frequencia, ctr_link, resultados, custo_por_resultado }) => ({ gasto, frequencia, ctr_link, resultados, custo_por_resultado }))(linha(a, antInicio, antFim, campanhasAnterior.get(a.campanha_chave)?.gasto)) : null
    saida.push(l)
  }
}
const avisos = []
if (quebraPorDia && !caminhoPeriodo) {
  avisos.push('Frequência não dá para somar por dia: alcance e frequência ficaram null. Exporte também o período inteiro sem quebra por dia e passe com --periodo.')
}
if (caminhoCaixa) {
  caixa.semSck = caixa.vendas.filter(v => v.data >= inicio && v.data <= fim && !paisDoAnuncio.has(v.sck)).length
  if (caixa.semSck) avisos.push(`${caixa.semSck} vendas do caixa no período sem sck de um anúncio do CSV: entram só no total.`)
}

const doc = {
  versao: 1,
  gerado_por: 'trafego-meta:relatorio',
  gerado_em: agoraIso(),
  caso_ficticio: args.includes('--ficticio'),
  cliente: opt('cliente'),
  conta: opt('conta'),
  unidade: 'reais',
  moeda: 'BRL',
  fator_imposto: fator,
  fonte: 'csv',
  periodo: { inicio, fim },
  periodo_anterior: { inicio: antInicio, fim: antFim },
  caixa: caminhoCaixa ? {
    arquivo: caminhoCaixa,
    vendas: caixa.vendas.filter(v => v.data >= inicio && v.data <= fim).length,
    receita: r2(caixa.vendas.filter(v => v.data >= inicio && v.data <= fim).reduce((s, v) => s + v.valor, 0)),
    vendas_sem_sck: caixa.semSck
  } : null,
  avisos,
  linhas: saida
}
mkdirSync(dirname(opt('saida')), { recursive: true })
writeFileSync(opt('saida'), JSON.stringify(doc, null, 2) + '\n')

const camp = saida.filter(l => l.nivel === 'campaign')
const total = camp.reduce((s, l) => s + l.gasto, 0)
console.log(JSON.stringify({
  ok: true,
  arquivo: opt('saida'),
  periodo: doc.periodo,
  periodo_anterior: doc.periodo_anterior,
  gasto_gerenciador: r2(total),
  gasto_real: r2(total / fator),
  campanhas: camp.map(l => ({ nome: l.nome, gasto: l.gasto, resultados: l.resultados, tipo: l.tipo_resultado, custo_por_resultado: l.custo_por_resultado, custo_por_resultado_real: l.custo_por_resultado_real, vendas_caixa: l.vendas_caixa, cpa_caixa: l.cpa_caixa, mer: l.mer })),
  anuncios: saida.filter(l => l.nivel === 'ad').length,
  avisos
}, null, 2))
