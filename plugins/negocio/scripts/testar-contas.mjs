#!/usr/bin/env node
// Testes sem modelo do comando contas de fabrica.mjs, com foco no bloco recomendacao (quanto investir e saldo).
// Uso: node scripts/testar-contas.mjs   (sai 0 quando todos passam)
// Cada caso roda o script de verdade, como a skill roda, e confere os numeros em centavos inteiros.
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const FABRICA = join(dirname(fileURLToPath(import.meta.url)), 'fabrica.mjs')
const FATOR = 8785
let falhas = 0, total = 0

function contas(...argv) {
  const r = spawnSync(process.execPath, [FABRICA, 'contas', ...argv], { encoding: 'utf8' })
  let j = null
  try { j = JSON.parse(r.stdout) } catch { /* sem JSON */ }
  return { status: r.status, j, saida: r.stdout + r.stderr }
}
function caso(nome, fn) {
  const erros = []
  const igual = (rotulo, veio, esperado) => { if (JSON.stringify(veio) !== JSON.stringify(esperado)) erros.push(`${rotulo}: esperado ${JSON.stringify(esperado)}, veio ${JSON.stringify(veio)}`) }
  const certo = (rotulo, cond) => { if (!cond) erros.push(rotulo) }
  try { fn(igual, certo) } catch (e) { erros.push('excecao: ' + e.message) }
  total++
  if (erros.length) falhas++
  console.log(`${erros.length ? 'FALHA' : 'ok   '} ${nome}${erros.length ? '\n      ' + erros.join('\n      ') : ''}`)
}
const texto = (rec) => rec.para_o_aluno.join('\n')

// 1. Infoproduto, o caso Ingles Destravado: R$ 497, 55%, verba de R$ 9.000, pre-pago. Verba basta.
caso('infoproduto com verba que basta (Ingles Destravado)', (igual, certo) => {
  const { status, j } = contas('--preco', '497', '--margem-percentual', '55', '--verba', '9000', '--meta', '30000', '--pagamento', 'pre_pago', '--tipo-negocio', 'infoproduto')
  igual('status', status, 0)
  // as contas antigas nao mudam
  igual('cpa_break_even_caixa', j.unit_economics.cpa_break_even_caixa, 273.35)
  igual('cpa_break_even', j.unit_economics.cpa_break_even, 240.14)
  igual('cpa_teto', j.unit_economics.cpa_teto, 191.35)
  igual('teto_centavos', j.teto_centavos, { orcamento_diario_max: 26355, orcamento_total_max: 790650, cpa_teto: 19135, cpa_break_even: 24014 })
  const r = j.recomendacao
  igual('nao_gravar_no_brief', r.nao_gravar_no_brief, true)
  igual('evento', r.evento, 'compra')
  igual('evento_origem', r.evento_origem, 'tipo_negocio')
  igual('pendente', r.pendente, false)
  igual('centavos', r.centavos, {
    custo_alvo: 16810, // cpa_teto_gerenciador
    verba_minima_teste: 168100, // 16810 x 10
    diario_minimo: 12008, // 168100 / 14 = 12007,14, para cima
    verba_aprendizado_semana: 840500, // 16810 x 50
    diario_aprendizado: 120072, // 840500 / 7 = 120071,43, para cima
    saldo_prepago: 192000, // 168100 / 0,8785 = 191348,9, para cima em R$ 10
    fatura_pospago: null,
    verba_mensal_recomendada: 411000, // 12008 x 30 / 0,8785 = 410062,6, para cima em R$ 10
    diario_da_verba_recomendada: 12035, // 411000 x 0,8785 / 30
    diario_da_verba_informada: 26355
  })
  igual('verba_minima_teste em reais', r.verba_minima_teste, 1681)
  igual('saldo_prepago em reais', r.saldo_prepago, 1920)
  igual('verba_informada_basta', r.verba_informada_basta, true)
  igual('aprendizado_cabe_na_verba', r.aprendizado_cabe_na_verba, false)
  igual('aviso', r.aviso, null)
  igual('saidas', r.saidas, [])
  igual('verba_origem', r.verba_origem, 'aluno')
  certo('texto cita o saldo R$ 1.920,00', texto(r).includes('Saldo para recarregar: R$ 1.920,00'))
  certo('texto diz que a verba basta', texto(r).includes('Sua verba basta para o teste'))
  certo('texto cita o diario minimo R$ 120,08', texto(r).includes('R$ 120,08 por dia'))
  certo('a regua de 10 em 14 dias e do curso, nao da Meta', texto(r).startsWith('Régua do curso: o teste dá uma primeira resposta com 10 vendas em 14 dias.') && !/Meta precisa de 10/.test(texto(r)))
  certo('a frase dos 50 eventos leva [validar]', /50 vendas em 7 dias por conjunto de anúncios \[validar/.test(texto(r)))
  certo('frases antigas sem a regua antiga', !j.para_o_aluno.join('\n').includes('aprende devagar'))
})

// 2. Servico local com WhatsApp: evento conversa, custo alvo = custo_conversa_teto.
caso('servico-local-whatsapp otimiza para conversa', (igual, certo) => {
  const { status, j } = contas('--preco', '300', '--margem-percentual', '60', '--verba', '2000', '--tipo-negocio', 'servico-local-whatsapp', '--taxa-fechamento-percentual', '30', '--pagamento', 'pre_pago')
  igual('status', status, 0)
  const r = j.recomendacao
  igual('evento', r.evento, 'conversa')
  // caixa 18000; break-even 15813; teto no Gerenciador 11069; conversa 11069 x 0,30 = 3321
  igual('custo_conversa_teto', Math.round(j.derivados.custo_conversa_teto * 100), 3321)
  igual('custo_alvo', r.centavos.custo_alvo, 3321)
  igual('verba_minima_teste', r.centavos.verba_minima_teste, 33210)
  igual('diario_minimo', r.centavos.diario_minimo, 2373)
  igual('saldo_prepago', r.centavos.saldo_prepago, 38000)
  igual('verba_informada_basta', r.verba_informada_basta, true) // 2000 x 0,8785 / 30 = 58,57 por dia
  certo('texto fala em conversas', texto(r).includes('10 conversas em 14 dias'))
  certo('frases antigas nao contradizem (sem "Abaixo de 50")', !/Abaixo de (10|50)/.test(j.para_o_aluno.join('\n')))
})

// 3. Servico sem taxa de fechamento: a recomendacao fica pendente, com a pergunta.
caso('servico sem taxa de fechamento fica pendente', (igual, certo) => {
  const { status, j } = contas('--preco', '300', '--margem-percentual', '60', '--verba', '2000', '--tipo-negocio', 'servico-local-whatsapp')
  igual('status', status, 0)
  const r = j.recomendacao
  igual('pendente', r.pendente, true)
  igual('centavos', r.centavos, null)
  certo('pergunta da taxa', /De cada 10 pessoas/.test(r.pergunta))
  certo('nenhum valor em reais no texto', !/R\$/.test(texto(r)))
  igual('forma estavel no pendente', [r.verba_informada_basta, r.aviso, r.saidas], [null, null, []])
  const lead = contas('--preco', '497', '--margem-percentual', '55', '--verba', '9000', '--evento', 'lead').j.recomendacao
  certo('concordancia do lead', texto(lead).includes('falta saber quantos contatos (leads) viram cliente'))
})

// 4. Verba que nao basta: aviso, minimo e as saidas.
caso('verba que nao basta: aviso, minimo e saidas', (igual, certo) => {
  const { status, j } = contas('--preco', '497', '--margem-percentual', '55', '--verba', '1500', '--tipo-negocio', 'infoproduto')
  igual('status', status, 0)
  const r = j.recomendacao
  igual('verba_informada_basta', r.verba_informada_basta, false)
  igual('diario da verba', r.centavos.diario_da_verba_informada, 4393) // 1500 x 0,8785 / 30
  certo('aviso com o minimo por dia', r.aviso && r.aviso.includes('R$ 120,08') && r.aviso.includes('R$ 43,93'))
  // com 1 conjunto (o padrao), "testar um conjunto so" nao muda nada e nao aparece
  igual('saidas', r.saidas.map((s) => s.saida), ['subir_verba', 'evento_mais_barato'])
  igual('subir_verba', [r.saidas[0].verba_mensal, r.saidas[0].verba_basta_depois], [411000, true])
  certo('evento mais barato sem conta, sem taxa', r.saidas[1].evento === null && r.saidas[1].verba_basta_depois === null && !/R\$/.test(r.saidas[1].texto))
  certo('saidas no texto ao aluno', texto(r).includes('1. Subir a verba para R$ 4.110,00 por mês. Com isso, sua verba basta.'))
  certo('diz que so subir a verba resolve', texto(r).includes('só subir a verba resolve'))
})

// 4b. Verba mensal maior que o saldo do teste e mesmo assim nao basta: o aviso explica que falta por dia.
caso('verba do mes cobre o teste, mas nao o minimo por dia', (igual, certo) => {
  const { j } = contas('--preco', '497', '--margem-percentual', '55', '--verba', '2000', '--tipo-negocio', 'infoproduto')
  const r = j.recomendacao
  igual('basta', r.verba_informada_basta, false)
  igual('saldo do teste menor que a verba', [r.centavos.saldo_prepago, j.entrada.verba_mensal_centavos], [192000, 200000])
  certo('aviso explica o teto por dia', r.aviso.includes('mais do que os R$ 1.681,00 do teste') && r.aviso.includes('dividida por 30 dias'))
  const curto = contas('--preco', '497', '--margem-percentual', '55', '--verba', '1500', '--tipo-negocio', 'infoproduto').j.recomendacao
  certo('sem a explicacao quando o mes nao cobre o teste', !curto.aviso.includes('O que falta é por dia'))
})

// 4c. Com 2 conjuntos, cada saida diz se resolve.
caso('saidas dizem se a verba passa a bastar', (igual, certo) => {
  const { j } = contas('--preco', '497', '--margem-percentual', '55', '--verba', '2000', '--tipo-negocio', 'infoproduto', '--conjuntos', '2', '--taxa-fechamento-percentual', '20')
  const r = j.recomendacao
  igual('saidas', r.saidas.map((s) => [s.saida, s.verba_basta_depois]), [['subir_verba', true], ['menos_conjuntos', false], ['evento_mais_barato', true]])
  certo('menos conjuntos avisa que nao basta', r.saidas[1].texto.includes('Ainda não basta: sua verba dá R$ 58,57 por dia.'))
  certo('sem a frase de so subir', !texto(r).includes('só subir a verba resolve'))
  certo('aprendizado por conjunto', texto(r).includes('por conjunto de anúncios') && texto(r).includes('Com 2 conjuntos, isso dá R$ 16.810,00 por semana'))
})

// 5. Verba que nao basta, com 3 conjuntos e taxa: as saidas trazem a conta de 1 conjunto e de conversa.
caso('verba que nao basta com 3 conjuntos e taxa de fechamento', (igual) => {
  const { j } = contas('--preco', '497', '--margem-percentual', '55', '--verba', '1500', '--tipo-negocio', 'infoproduto', '--taxa-fechamento-percentual', '20', '--conjuntos', '3')
  const r = j.recomendacao
  igual('verba_minima_teste', r.centavos.verba_minima_teste, 504300)
  igual('um conjunto', [r.saidas[1].verba_minima_teste, r.saidas[1].verba_basta_depois], [168100, false])
  igual('conversa', [r.saidas[2].evento, r.saidas[2].custo_alvo, r.saidas[2].verba_minima_teste, r.saidas[2].verba_basta_depois], ['conversa', 3362, 100860, false]) // 16810 x 0,20
  // nenhuma sozinha resolve; as duas juntas, sim: 3362 x 10 = 33620, 2402 por dia contra 4393
  igual('juntas', [r.saidas[3].saida, r.saidas[3].verba_minima_teste, r.saidas[3].diario_minimo, r.saidas[3].verba_basta_depois], ['um_conjunto_e_evento_mais_barato', 33620, 2402, true])
})

// 6. Verba desconhecida: propoe a verba minima, nao monta teto; aceita a proposta, a verba basta.
caso('verba desconhecida propoe a verba e nao monta teto', (igual, certo) => {
  for (const sem of [[], ['--verba', 'nao_sei'], ['--verba', '']]) {
    const { status, j } = contas('--preco', '497', '--margem-percentual', '55', '--tipo-negocio', 'infoproduto', ...sem)
    igual(`status ${sem.join(' ')}`, status, 0)
    const r = j.recomendacao
    igual('teto_centavos', j.teto_centavos, null)
    igual('verba_informada_basta', r.verba_informada_basta, null)
    igual('verba_origem', r.verba_origem, null)
    igual('verba_mensal_recomendada', r.centavos.verba_mensal_recomendada, 411000)
    certo('aviso com a proposta', r.aviso && r.aviso.includes('Proposta: R$ 4.110,00 por mês') && r.aviso.includes('R$ 120,35 por dia'))
  }
  // verba ilegivel ou zero nao vira "voce nao informou": vira erro, e a skill pergunta de novo
  for (const ruim of ['1500 reais', '0', 'mil']) igual(`verba ${ruim}`, contas('--preco', '497', '--margem-percentual', '55', '--tipo-negocio', 'infoproduto', '--verba', ruim).status, 1)
  const aceita = contas('--preco', '497', '--margem-percentual', '55', '--tipo-negocio', 'infoproduto', '--verba', '4110', '--verba-origem', 'recomendada')
  igual('verba_origem aceita', aceita.j.recomendacao.verba_origem, 'recomendada')
  igual('entrada.verba_origem', aceita.j.entrada.verba_origem, 'recomendada')
  igual('basta com a verba recomendada', aceita.j.recomendacao.verba_informada_basta, true)
  igual('teto da verba aceita', aceita.j.teto_centavos.orcamento_diario_max, 12035)
})

// 7. Pos-pago: fatura no lugar do saldo. Pagamento desconhecido: os dois.
caso('pos-pago mostra a fatura no lugar do saldo', (igual, certo) => {
  const { j } = contas('--preco', '497', '--margem-percentual', '55', '--verba', '9000', '--tipo-negocio', 'infoproduto', '--pagamento', 'pos_pago')
  const r = j.recomendacao
  igual('pagamento', r.pagamento, 'pos_pago')
  igual('saldo_prepago', r.saldo_prepago, null)
  igual('fatura_pospago', r.centavos.fatura_pospago, 191349) // 168100 / 0,8785, para cima no centavo
  certo('texto da fatura', texto(r).includes('Conta no cartão: não precisa recarregar') && !texto(r).includes('Saldo para recarregar'))
  const d = contas('--preco', '497', '--margem-percentual', '55', '--verba', '9000', '--tipo-negocio', 'infoproduto', '--pagamento', 'nao_sei').j.recomendacao
  igual('desconhecido', [d.pagamento, d.centavos.saldo_prepago, d.centavos.fatura_pospago], ['desconhecido', 192000, 191349])
  const e = contas('--preco', '497', '--margem-percentual', '55', '--verba', '9000', '--pagamento', 'nao_sei').j
  igual('entrada e recomendacao dizem o mesmo', [e.entrada.pagamento, e.recomendacao.pagamento], ['desconhecido', 'desconhecido'])
})

// 8. Perfis e entradas.
caso('perfil escolhe o evento; entrada errada vira erro', (igual, certo) => {
  const ev = (perfil) => contas('--preco', '1000', '--margem-percentual', '50', '--tipo-negocio', perfil, '--taxa-fechamento-percentual', '20').j.recomendacao.evento
  igual('ecommerce', ev('ecommerce'), 'compra')
  igual('lancamento', ev('lancamento'), 'compra')
  const lanc = contas('--preco', '1000', '--margem-percentual', '50', '--tipo-negocio', 'lancamento').j.recomendacao
  certo('lancamento avisa que a captacao custa menos', texto(lanc).includes('No lançamento, a captação otimiza para inscrito (lead)'))
  igual('negocio-local-loja', ev('negocio-local-loja'), 'conversa')
  igual('b2b-lead', ev('b2b-lead'), 'lead')
  igual('sem perfil', contas('--preco', '1000', '--margem-percentual', '50').j.recomendacao.evento_origem, 'padrao_compra')
  igual('--evento vence o perfil', contas('--preco', '1000', '--margem-percentual', '50', '--tipo-negocio', 'infoproduto', '--evento', 'lead', '--taxa-fechamento-percentual', '20').j.recomendacao.evento, 'lead')
  igual('perfil invalido', contas('--preco', '1000', '--margem-percentual', '50', '--tipo-negocio', 'loja').status, 1)
  igual('conjuntos invalido', contas('--preco', '1000', '--margem-percentual', '50', '--conjuntos', '0').status, 1)
  igual('evento invalido', contas('--preco', '1000', '--margem-percentual', '50', '--evento', 'clique').status, 1)
})

// 9. Sem margem (Clinica Vertice): as contas nao rodam, e a recomendacao fica pendente junto.
caso('sem margem nem preco (Clinica Vertice): nada calculado', (igual, certo) => {
  const sem = contas('--preco', '', '--tipo-negocio', 'servico-local-whatsapp', '--taxa-fechamento-percentual', '30')
  igual('sem preco', sem.status, 1)
  const semMargem = contas('--preco', '350', '--tipo-negocio', 'servico-local-whatsapp', '--taxa-fechamento-percentual', '30')
  igual('sem margem', semMargem.status, 1)
  certo('sem bloco recomendacao', semMargem.j && semMargem.j.recomendacao === undefined)
})

// 10. Propriedades numa grade: saldo cobre o minimo; verba recomendada da pelo menos o diario minimo; tudo inteiro.
caso('propriedades numa grade de precos, margens e taxas', (igual, certo) => {
  let n = 0
  for (const preco of ['97', '497', '1997.5', '4800']) for (const margem of ['8', '35', '55', '90']) for (const extra of [[], ['--taxa-fechamento-percentual', '25', '--tipo-negocio', 'servico-local-whatsapp']]) {
    const { j } = contas('--preco', preco, '--margem-percentual', margem, '--pagamento', 'nao_sei', ...extra)
    const c = j.recomendacao.centavos
    for (const [k, v] of Object.entries(c)) if (v !== null) certo(`${preco}/${margem} ${k} inteiro`, Number.isInteger(v))
    certo(`${preco}/${margem} saldo multiplo de R$ 10`, c.saldo_prepago % 1000 === 0)
    certo(`${preco}/${margem} saldo cobre o minimo`, Math.floor((c.saldo_prepago * FATOR) / 10000) >= c.verba_minima_teste)
    certo(`${preco}/${margem} fatura cobre o minimo`, Math.floor((c.fatura_pospago * FATOR) / 10000) >= c.verba_minima_teste)
    certo(`${preco}/${margem} diario x 14 cobre o minimo`, c.diario_minimo * 14 >= c.verba_minima_teste)
    const aceita = contas('--preco', preco, '--margem-percentual', margem, '--verba', String(c.verba_mensal_recomendada / 100), ...extra).j
    certo(`${preco}/${margem} verba recomendada basta`, aceita.recomendacao.verba_informada_basta === true)
    n++
  }
  igual('casos da grade', n, 32)
})

// 11. Imóveis pede o CRECI no brief, como os conselhos de saúde e a OAB (conferir brief)
caso('imoveis pede o CRECI no brief', (igual, certo) => {
  const base = join(dirname(FABRICA), '..', '..', 'trafego-meta', 'exemplos', 'ingles-destravado', 'fabrica', 'negocio', 'brief.yaml')
  const original = readFileSync(base, 'utf8')
  const pasta = mkdtempSync(join(tmpdir(), 'creci-'))
  try {
    mkdirSync(join(pasta, 'negocio'), { recursive: true })
    const conferir = (brief) => {
      writeFileSync(join(pasta, 'negocio', 'brief.yaml'), brief)
      const r = spawnSync(process.execPath, [FABRICA, 'conferir', 'brief', '--raiz', pasta], { encoding: 'utf8' })
      let j = {}; try { j = JSON.parse(r.stdout) } catch { /* segue */ }
      return { status: r.status, erros: (j.erros || []).join(' | ') }
    }
    const imoveis = original.replace(/^ {2}regulado: \[\]$/m, '  regulado: [imoveis]')
    certo('o exemplo tem a linha regulado: []', imoveis !== original)
    const sem = conferir(imoveis)
    igual('sem CRECI e sem pendência falha', sem.status, 1)
    certo('o erro pede o responsável técnico', /imoveis, que pede o responsavel tecnico/.test(sem.erros))
    const com = conferir(imoveis.replace(/^ {2}responsavel_tecnico: null$/m, '  responsavel_tecnico: {nome: Imobiliária Sol, conselho: creci, numero: "1234-J", uf: PE, rqe: null}'))
    certo(`com CRECI passa a regra do responsável (${com.erros})`, !/responsavel/.test(com.erros))
  } finally { rmSync(pasta, { recursive: true, force: true }) }
})

console.log(`\n${total - falhas} de ${total} casos passaram.`)
process.exit(falhas ? 1 : 0)
