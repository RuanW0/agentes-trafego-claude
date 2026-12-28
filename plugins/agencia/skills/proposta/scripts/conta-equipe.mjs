#!/usr/bin/env node
// Faz a conta "operação com agentes contra uma equipe de 10 a 20 pessoas" a partir
// das premissas de fabrica/agencia/custo-operacao.json (docs/contratos.md 4.17).
// Também soma o uso de modelo registrado em logs/custos.jsonl de cada cliente.
// Só lê. Toda cifra da proposta sai daqui; o modelo não faz a conta de cabeça.
//
// Uso:
//   node conta-equipe.mjs --premissas fabrica/agencia/custo-operacao.json [--raiz fabrica] [--json]
//   node conta-equipe.mjs --premissas <arquivo> --brief fabrica/clientes/<slug>/negocio/brief.yaml \
//     --fee-fixo 2000 --percentual 10 --so-viabilidade
// Com --so-viabilidade, imprime só a seção "Quanto precisa vender para pagar mídia e gestão",
// que vai dentro de "Preço de referência" na proposta. O aviso de fee alto sai em stderr, só para o aluno.

import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { lerArgumentos, lerJson, lerJsonl, lerYamlArquivo, ehPasta } from '../../../scripts/lib.mjs'

const { opc } = lerArgumentos(process.argv.slice(2))
const arquivo = typeof opc.premissas === 'string' ? opc.premissas : 'fabrica/agencia/custo-operacao.json'
const raiz = typeof opc.raiz === 'string' ? opc.raiz : 'fabrica'

function falhar (msg) {
  process.stdout.write(`Não fiz a conta: ${msg}\n`)
  process.exit(1)
}

const lido = lerJson(arquivo)
if (!lido.ok) falhar(`${arquivo} ${lido.erro}. Copie o modelo templates/custo-operacao.json para lá e confirme as premissas.`)
const p = lido.valor
if (p.versao !== 1) falhar('custo-operacao.json com versão desconhecida')

const num = (v, nome) => {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) falhar(`o campo ${nome} precisa ser um número maior ou igual a zero`)
  return v
}
const cambio = num(p.cambio?.brl_por_usd, 'cambio.brl_por_usd')
if (cambio === 0) falhar('câmbio zero')
const hm = p.humanos_que_ficam ?? {}
const eq = p.equipe_tradicional ?? {}
const cart = p.carteira ?? {}
for (const [o, k] of [[hm, 'pessoas_min'], [hm, 'pessoas_max'], [hm, 'custo_pessoa_min'], [hm, 'custo_pessoa_max'],
  [eq, 'pessoas_min'], [eq, 'pessoas_max'], [eq, 'custo_pessoa_min'], [eq, 'custo_pessoa_max'],
  [cart, 'contas_min'], [cart, 'contas_max']]) num(o[k], k)
if (cart.contas_min === 0) falhar('carteira.contas_min precisa ser maior que zero')
if (hm.pessoas_min > hm.pessoas_max || eq.pessoas_min > eq.pessoas_max || cart.contas_min > cart.contas_max) falhar('algum mínimo está maior que o máximo')
const porPessoa = cart.contas_por_pessoa_max === undefined ? null : num(cart.contas_por_pessoa_max, 'carteira.contas_por_pessoa_max')
if (porPessoa === 0) falhar('carteira.contas_por_pessoa_max precisa ser maior que zero')
// A carteira de cada cenário cabe nas pessoas daquele cenário.
const contasCabem = (contas, pessoas) => porPessoa === null ? contas : Math.min(contas, pessoas * porPessoa)

const linhasStack = (p.stack_usd_mes ?? []).filter(l => l.incluir === true)
for (const l of linhasStack) { num(l.min, `stack "${l.item}" min`); num(l.max, `stack "${l.item}" max`) }

const r2 = v => Math.round(v * 100) / 100
const stackUsdMin = r2(linhasStack.reduce((s, l) => s + l.min, 0))
const stackUsdMax = r2(linhasStack.reduce((s, l) => s + l.max, 0))
const stackBrlMin = r2(stackUsdMin * cambio)
const stackBrlMax = r2(stackUsdMax * cambio)
const humanosMin = r2(hm.pessoas_min * hm.custo_pessoa_min)
const humanosMax = r2(hm.pessoas_max * hm.custo_pessoa_max)
const operacaoMin = r2(stackBrlMin + humanosMin)
const operacaoMax = r2(stackBrlMax + humanosMax)
const equipeMin = r2(eq.pessoas_min * eq.custo_pessoa_min)
const equipeMax = r2(eq.pessoas_max * eq.custo_pessoa_max)

const cenarios = [
  { id: 'enxuto', descricao: 'operação no mínimo contra equipe no mínimo', operacao: operacaoMin, equipe: equipeMin, contas: contasCabem(cart.contas_max, hm.pessoas_min) },
  { id: 'cheio', descricao: 'operação no máximo contra equipe no máximo', operacao: operacaoMax, equipe: equipeMax, contas: contasCabem(cart.contas_min, hm.pessoas_max) },
  { id: 'pior_caso', descricao: 'operação no máximo contra equipe no mínimo', operacao: operacaoMax, equipe: equipeMin, contas: contasCabem(cart.contas_min, hm.pessoas_max) }
].map(c => ({
  ...c,
  diferenca: r2(c.equipe - c.operacao),
  percentual: c.equipe > 0 ? r2((c.operacao / c.equipe) * 100) : null,
  operacao_por_conta: r2(c.operacao / c.contas),
  equipe_por_conta: r2(c.equipe / c.contas)
}))

// uso medido em logs/custos.jsonl
const arquivosCusto = []
if (ehPasta(join(raiz, 'clientes'))) {
  for (const s of readdirSync(join(raiz, 'clientes'))) arquivosCusto.push(join(raiz, 'clientes', s, 'logs/custos.jsonl'))
  arquivosCusto.push(join(raiz, 'agencia/custos.jsonl'))
} else {
  arquivosCusto.push(join(raiz, 'logs/custos.jsonl'))
}
const porModelo = {}
let pagoServicos = { creditos_higgsfield: 0, usd_apify: 0 }
let linhasLidas = 0
for (const a of arquivosCusto) {
  for (const l of lerJsonl(a).linhas) {
    linhasLidas++
    if (l.servico === 'claude') {
      const m = l.modelo ?? 'desconhecido'
      porModelo[m] = porModelo[m] ?? { tokens: 0, chamadas: 0, valor_usd_registrado: 0 }
      porModelo[m].tokens += Number.isFinite(l.tokens_total) ? l.tokens_total : 0
      porModelo[m].chamadas += Number.isFinite(l.chamadas) ? l.chamadas : 1
      if (l.moeda === 'USD' && Number.isFinite(l.valor)) porModelo[m].valor_usd_registrado += l.valor
    } else if (l.tipo === 'gasto' && l.servico === 'higgsfield' && Number.isFinite(l.creditos)) {
      pagoServicos.creditos_higgsfield += l.creditos
    } else if (l.tipo === 'gasto' && l.servico === 'apify' && Number.isFinite(l.valor)) {
      pagoServicos.usd_apify += l.valor
    }
  }
}
const precos = p.precos_api_usd_por_milhao ?? {}
const parteEntrada = typeof precos.parte_entrada_quando_so_total === 'number' ? precos.parte_entrada_quando_so_total : 0.8
let apiEquivalente = 0
const usoModelos = Object.entries(porModelo).map(([m, u]) => {
  const pr = precos[m]
  const valor = pr ? r2((u.tokens / 1e6) * (parteEntrada * pr.entrada + (1 - parteEntrada) * pr.saida)) : null
  if (valor !== null) apiEquivalente += valor
  return { modelo: m, tokens: u.tokens, chamadas: u.chamadas, usd_api_equivalente: valor }
})

// quanto o cliente precisa vender para pagar mídia e gestão
let viabilidade = null
if (typeof opc.brief === 'string') {
  const b = lerYamlArquivo(opc.brief)
  if (!b.ok) falhar(`${opc.brief} ${b.erro}`)
  const verba = b.valor?.verba?.mensal_atual
  const ue = b.valor?.unit_economics ?? {}
  const feeFixo = opc['fee-fixo'] === undefined ? 0 : Number(opc['fee-fixo'])
  const percentual = opc.percentual === undefined ? 0 : Number(opc.percentual)
  if (!Number.isFinite(feeFixo) || feeFixo < 0 || !Number.isFinite(percentual) || percentual < 0 || percentual > 100) falhar('--fee-fixo e --percentual precisam ser números (percentual de 0 a 100)')
  if (typeof verba !== 'number' || verba <= 0 || typeof ue.cpa_break_even_caixa !== 'number' || ue.cpa_break_even_caixa <= 0) {
    viabilidade = { ok: false, motivo: 'o brief não tem verba.mensal_atual ou unit_economics.cpa_break_even_caixa; a conta fica para depois do diagnóstico' }
  } else {
    const fator = typeof ue.fator_imposto === 'number' ? ue.fator_imposto : 0.8785
    const fee = r2(feeFixo + verba * percentual / 100)
    const vendas = Math.ceil((verba + fee) / ue.cpa_break_even_caixa)
    viabilidade = {
      ok: true,
      verba_mensal: verba,
      fee_total: fee,
      fee_sobre_verba: r2(fee / verba * 100),
      fee_sobre_midia_liquida: r2(fee / (verba * fator) * 100),
      cpa_break_even_caixa: ue.cpa_break_even_caixa,
      cpa_teto: typeof ue.cpa_teto === 'number' ? ue.cpa_teto : null,
      vendas_minimas: vendas,
      cpa_real_medio_maximo: r2(verba / vendas),
      fee_acima_de_25: fee / verba > 0.25
    }
  }
}

const brl = v => (v < 0 ? '-' : '') + 'R$ ' + Math.abs(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const usd = v => 'US$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const pct = v => v === null ? 'n/d' : v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%'

const resultado = {
  versao: 1,
  premissas: arquivo,
  premissas_confirmadas: p.confirmado_por_humano === true && p.cambio?.confirmado === true,
  cambio: { brl_por_usd: cambio, data: p.cambio?.data ?? null },
  stack: { usd_min: stackUsdMin, usd_max: stackUsdMax, brl_min: stackBrlMin, brl_max: stackBrlMax, linhas: linhasStack.map(l => l.item) },
  humanos_que_ficam: { pessoas: [hm.pessoas_min, hm.pessoas_max], brl_min: humanosMin, brl_max: humanosMax },
  operacao_com_agentes: { brl_min: operacaoMin, brl_max: operacaoMax },
  equipe_tradicional: { pessoas: [eq.pessoas_min, eq.pessoas_max], brl_min: equipeMin, brl_max: equipeMax },
  carteira: [cart.contas_min, cart.contas_max],
  cenarios,
  contas_por_pessoa_max: porPessoa,
  viabilidade,
  uso_medido: { arquivos_lidos: arquivosCusto.length, linhas: linhasLidas, modelos: usoModelos, usd_api_equivalente_total: r2(apiEquivalente), pago: pagoServicos }
}

if (opc.json) {
  process.stdout.write(JSON.stringify(resultado, null, 2) + '\n')
  process.exit(0)
}

function secaoViabilidade () {
  const linhas = ['### Quanto precisa vender para pagar mídia e gestão', '']
  if (!viabilidade.ok) {
    linhas.push(`Conta não feita: ${viabilidade.motivo}.`)
    return linhas
  }
  const v = viabilidade
  linhas.push(`Com ${brl(v.verba_mensal)} de verba e ${brl(v.fee_total)} de gestão, o negócio precisa de ${v.vendas_minimas} vendas por mês para empatar no caixa (cada venda deixa ${brl(v.cpa_break_even_caixa)}). Isso pede custo real por venda de até ${brl(v.cpa_real_medio_maximo)}${v.cpa_teto === null ? '' : `; o teto do diagnóstico é ${brl(v.cpa_teto)}`}.`)
  linhas.push('')
  linhas.push('| conta | valor |')
  linhas.push('|---|---|')
  linhas.push(`| verba paga à Meta por mês | ${brl(v.verba_mensal)} |`)
  linhas.push(`| gestão por mês | ${brl(v.fee_total)} |`)
  linhas.push(`| gestão sobre a verba paga | ${pct(v.fee_sobre_verba)} |`)
  linhas.push(`| gestão sobre a mídia líquida (verba x 0,8785) | ${pct(v.fee_sobre_midia_liquida)} |`)
  linhas.push(`| vendas por mês para empatar no caixa | ${v.vendas_minimas} |`)
  linhas.push(`| custo real por venda que fecha a conta | ${brl(v.cpa_real_medio_maximo)} |`)
  return linhas
}

if (opc['so-viabilidade']) {
  if (!viabilidade) falhar('--so-viabilidade precisa de --brief')
  if (viabilidade.fee_acima_de_25) {
    process.stderr.write(`Só para você, não vai na proposta: a gestão fica em ${pct(viabilidade.fee_sobre_verba)} da verba paga, acima de 25%. Diga isso ao aluno e ofereça um valor menor.\n`)
  }
  process.stdout.write(secaoViabilidade().join('\n') + '\n')
  process.exit(0)
}

const md = []
md.push(`Câmbio usado: ${cambio.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} reais por dólar, de ${p.cambio?.data ?? 'data não informada'}${p.cambio?.confirmado ? '' : ' (ainda não confirmado)'}.`)
md.push(`Carteira considerada: de ${cart.contas_min} a ${cart.contas_max} contas, a mesma nos dois lados da conta${porPessoa === null ? '' : `, com até ${porPessoa} contas por pessoa que continua`}.`)
md.push('')
md.push('| linha | mínimo | máximo |')
md.push('|---|---|---|')
md.push(`| ferramentas (stack), em dólar | ${usd(stackUsdMin)} | ${usd(stackUsdMax)} |`)
md.push(`| ferramentas (stack), em reais | ${brl(stackBrlMin)} | ${brl(stackBrlMax)} |`)
md.push(`| pessoas que continuam (${hm.pessoas_min} a ${hm.pessoas_max}) | ${brl(humanosMin)} | ${brl(humanosMax)} |`)
md.push(`| operação com agentes, total por mês | ${brl(operacaoMin)} | ${brl(operacaoMax)} |`)
md.push(`| equipe tradicional (${eq.pessoas_min} a ${eq.pessoas_max} pessoas), por mês | ${brl(equipeMin)} | ${brl(equipeMax)} |`)
md.push('')
md.push('| cenário | operação | equipe | operação / equipe | diferença por mês | operação por conta |')
md.push('|---|---|---|---|---|---|')
const nomes = { enxuto: 'enxuto', cheio: 'cheio', pior_caso: 'pior caso' }
for (const c of cenarios) {
  md.push(`| ${nomes[c.id]}: ${c.descricao} | ${brl(c.operacao)} | ${brl(c.equipe)} | ${pct(c.percentual)} | ${brl(c.diferenca)} | ${brl(c.operacao_por_conta)} (${c.contas} contas) |`)
}
md.push('')
if (usoModelos.length) {
  md.push('Uso de modelo registrado nesta pasta (logs/custos.jsonl):')
  md.push('')
  md.push('| modelo | tokens | chamadas | equivalente em API |')
  md.push('|---|---|---|---|')
  for (const u of usoModelos) md.push(`| ${u.modelo} | ${u.tokens.toLocaleString('pt-BR')} | ${u.chamadas} | ${u.usd_api_equivalente === null ? 'sem tabela de preço' : usd(u.usd_api_equivalente)} |`)
  md.push('')
  md.push(`Equivalente em API: ${usd(r2(apiEquivalente))}, supondo ${Math.round(parteEntrada * 100)}% dos tokens como entrada quando só o total foi registrado. Quem usa assinatura Pro, Max ou Ultra não paga esse valor por token; ele serve para comparar papéis e modelos.`)
} else {
  md.push('Uso de modelo: nenhuma linha em logs/custos.jsonl ainda. A linha de API acima é premissa, não medida.')
}
if (!resultado.premissas_confirmadas) {
  md.push('')
  md.push('Atenção: as premissas ou o câmbio ainda não foram confirmados por você. Confirme antes de enviar a proposta.')
}
process.stdout.write(md.join('\n') + '\n')
