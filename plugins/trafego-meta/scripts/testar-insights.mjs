// Prova o leitor de CSV (csv-para-insights.mjs) sem conta da Meta:
// 1. números no formato do Gerenciador em PT-BR ("1.465,07", "12.000", "R$ 263,55");
// 2. o CSV do caso fictício reescrito como export em PT-BR dá os mesmos totais do kit (R$ 1.465,07 na campanha de vendas);
// 3. com uma linha por dia e sem --periodo, alcance e frequência saem null, com aviso;
// 4. com --caixa, as vendas do checkout entram por anúncio (sck) e por campanha.
// Uso: node testar-insights.mjs        Sai 0 quando todos passam.
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { escreverCsv, lerCsv, numeroBr } from './comum.mjs'

const aqui = dirname(fileURLToPath(import.meta.url))
const dados = resolve(aqui, '..', 'exemplos', 'ingles-destravado', 'dados')
const script = join(aqui, 'csv-para-insights.mjs')
let falhas = 0
let total = 0
const confere = (ok, texto) => { total++; if (!ok) falhas++; console.log(`${ok ? 'PASSOU' : 'FALHOU'} ${texto}`) }

for (const [entrada, esperado] of [['1.465,07', 1465.07], ['12.000', 12000], ['R$ 263,55', 263.55], ['45.53', 45.53], ['1,465.07', 1465.07], ['0,8', 0.8], ['', 0]]) {
  confere(numeroBr(entrada) === esperado, `numero "${entrada}" vira ${numeroBr(entrada)} (esperado ${esperado})`)
}

const pasta = mkdtempSync(join(tmpdir(), 'insights-'))
const rodar = (csv, extra = []) => {
  const saida = join(pasta, `saida-${total}.json`)
  const r = spawnSync('node', [script, csv, '--saida', saida, '--fim', '2026-11-02', ...extra], { encoding: 'utf8' })
  if (r.status !== 0) return { erro: r.stderr }
  return JSON.parse(readFileSync(saida, 'utf8'))
}
const gastoVendas = j => j.linhas.find(l => l.nivel === 'campaign' && /_vendas_/.test(l.nome))?.gasto
try {
  const kit = rodar(join(dados, 'meta-14d.csv'), ['--periodo', join(dados, 'meta-periodo.csv')])
  confere(gastoVendas(kit) === 1465.07, `kit: campanha de vendas com R$ ${gastoVendas(kit)} (esperado 1465.07)`)

  // Mesmo CSV, como o Gerenciador exporta em PT-BR.
  const { registros } = lerCsv(readFileSync(join(dados, 'meta-14d.csv'), 'utf8'))
  const br = n => Number(n).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const inteiro = n => Number(n).toLocaleString('pt-BR')
  const cab = ['Dia', 'Identificação da campanha', 'Nome da campanha', 'Identificação do conjunto de anúncios', 'Nome do conjunto de anúncios',
    'Identificação do anúncio', 'Nome do anúncio', 'Valor usado (BRL)', 'Impressões', 'Alcance', 'Cliques no link', 'Resultados']
  const linhas = registros.map(r => ({ Dia: r.date, 'Identificação da campanha': r.campaign_id, 'Nome da campanha': r.campaign_name,
    'Identificação do conjunto de anúncios': r.adset_id, 'Nome do conjunto de anúncios': r.adset_name, 'Identificação do anúncio': r.ad_id,
    'Nome do anúncio': r.ad_name, 'Valor usado (BRL)': br(r.spend), Impressões: inteiro(r.impressions), Alcance: inteiro(r.reach),
    'Cliques no link': inteiro(r.clicks), Resultados: inteiro(r.results) }))
  const csvBr = join(pasta, 'gerenciador-pt-br.csv')
  writeFileSync(csvBr, escreverCsv(cab, linhas))
  const ptbr = rodar(csvBr)
  confere(gastoVendas(ptbr) === 1465.07, `export PT-BR: campanha de vendas com R$ ${gastoVendas(ptbr)} (esperado 1465.07)`)
  const impKit = kit.linhas.filter(l => l.nivel === 'campaign').reduce((s, l) => s + l.impressoes, 0)
  const impBr = ptbr.linhas.filter(l => l.nivel === 'campaign').reduce((s, l) => s + l.impressoes, 0)
  confere(impKit === impBr && impKit > 10000, `export PT-BR: ${impBr} impressões, igual ao kit (${impKit})`)
  const semPeriodo = ptbr.linhas.every(l => l.frequencia === null && l.alcance === null) && ptbr.avisos.length === 1
  confere(semPeriodo, 'uma linha por dia sem --periodo: frequência null e aviso')
  const comPeriodo = kit.linhas.find(l => l.nivel === 'ad' && /professora-recife_erro-comum_9x16/.test(l.nome))
  confere(comPeriodo?.frequencia === 3.36, `com --periodo: frequência ${comPeriodo?.frequencia} no anúncio com cansaço (esperado 3.36)`)

  // Caixa: 3 vendas no período, 2 com sck de um anúncio de vendas, 1 sem sck.
  const anuncio = comPeriodo.nome
  const csvCaixa = join(pasta, 'caixa.csv')
  writeFileSync(csvCaixa, 'data,valor,sck\n2026-10-28,"497,00",' + anuncio + '\n2026-10-30,497.00,' + anuncio + '\n2026-10-31,497.00,\n2026-10-10,497.00,' + anuncio + '\n')
  const comCaixa = rodar(join(dados, 'meta-14d.csv'), ['--periodo', join(dados, 'meta-periodo.csv'), '--caixa', csvCaixa])
  const ad = comCaixa.linhas.find(l => l.nivel === 'ad' && l.nome === anuncio)
  const camp = comCaixa.linhas.find(l => l.nivel === 'campaign' && /_vendas_/.test(l.nome))
  confere(ad?.vendas_caixa === 2 && camp?.vendas_caixa === 2 && comCaixa.caixa.vendas === 3 && comCaixa.caixa.vendas_sem_sck === 1,
    `caixa: anúncio ${ad?.vendas_caixa}, campanha ${camp?.vendas_caixa}, total ${comCaixa.caixa?.vendas}, sem sck ${comCaixa.caixa?.vendas_sem_sck} (esperado 2, 2, 3, 1)`)
} finally {
  rmSync(pasta, { recursive: true, force: true })
}
console.log(falhas ? `${falhas} de ${total} casos falharam.` : `Todos os ${total} casos passaram.`)
process.exit(falhas ? 1 : 0)
