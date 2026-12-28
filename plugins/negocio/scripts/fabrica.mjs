#!/usr/bin/env node
// Ferramentas do plugin negocio. So modulos nativos do Node (docs/spec-plugin.md, 7.5).
// Uso: node fabrica.mjs <comando> [opcoes]
// Comandos: raiz, iniciar, contas, comparar-teto, sha256, conferir, custo, cotacao-apify, lgpd
// Regras: nunca le nem imprime token; nunca sobrescreve arquivo do aluno; escreve so dentro de fabrica/ do projeto
// (--cwd fora do projeto e recusado); nunca grava aprovacao de gasto (so o hook aprovacao-apify.mjs grava).

import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, statSync, appendFileSync, copyFileSync } from 'node:fs'
import { join, dirname, resolve, relative, sep, isAbsolute } from 'node:path'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { hashPedidoApify, lerJsonl, PERGUNTA_APIFY, SIM_APIFY, APROVADOR } from './lib/hooks.mjs'

const AQUI = dirname(fileURLToPath(import.meta.url))
const PLUGIN = resolve(AQUI, '..')
const FATOR = 8785 // 0,8785 em decimos de milesimo (contratos 1.2)

// ---------- utilidades ----------
function args(lista) {
  const o = { _: [] }
  for (let i = 0; i < lista.length; i++) {
    const a = lista[i]
    if (a.startsWith('--')) {
      const k = a.slice(2)
      const v = lista[i + 1]
      if (v === undefined || v.startsWith('--')) o[k] = true
      else { o[k] = v; i++ }
    } else o._.push(a)
  }
  return o
}
const sair = (codigo, texto) => { if (texto) process.stdout.write(texto.endsWith('\n') ? texto : texto + '\n'); process.exit(codigo) }
const json = (obj) => JSON.stringify(obj, null, 2)
const semAcento = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
const reais = (centavos) => 'R$ ' + (centavos / 100).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.')
const hoje = () => {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
const agoraIso = () => {
  const d = new Date()
  const off = -d.getTimezoneOffset()
  const p = (n) => String(Math.floor(Math.abs(n))).padStart(2, '0')
  const sinal = off >= 0 ? '+' : '-'
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}${sinal}${p(off / 60)}:${p(off % 60)}`
}

// Converte "R$ 1.997,00", "1997", "497.5" em centavos inteiros. Devolve null se nao der.
function paraCentavos(v) {
  if (v === undefined || v === null || v === true) return null
  let s = String(v).trim().replace(/^r\$\s*/i, '').replace(/\s/g, '')
  if (s === '') return null
  if (/,\d{1,2}$/.test(s)) s = s.replace(/\./g, '').replace(',', '.')
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '')
  if (!/^\d+(\.\d+)?$/.test(s)) return null
  const [int, dec = ''] = s.split('.')
  return Number(int) * 100 + Number((dec + '00').slice(0, 2)) + (Number((dec + '000')[2]) >= 5 ? 1 : 0)
}

// Pasta de trabalho: --cwd so vale dentro do projeto (CLAUDE_PROJECT_DIR ou a pasta atual).
function pastaProjeto(o) {
  const base = resolve(process.env.CLAUDE_PROJECT_DIR || process.cwd())
  const c = resolve(o.cwd && o.cwd !== true ? o.cwd : base)
  const rel = relative(base, c)
  if (rel.startsWith('..') || isAbsolute(rel)) sair(1, json({ ok: false, erro: `--cwd ${c} fica fora do projeto (${base}). O plugin so grava dentro de fabrica/ do projeto.` }))
  return c
}

// Raiz do cliente (contratos 2.2): fabrica/ ou fabrica/clientes/<slug>/
function raizCliente(cwd) {
  const fab = join(cwd, 'fabrica')
  const clientes = join(fab, 'clientes')
  if (existsSync(clientes) && statSync(clientes).isDirectory()) {
    const ativo = join(fab, 'config', 'cliente-ativo.json')
    if (!existsSync(ativo)) return { ok: false, modo: 'agencia', erro: 'Achei fabrica/clientes/, mas nao achei fabrica/config/cliente-ativo.json. Digite /agencia:multi-cliente para escolher o cliente.' }
    let slug
    try { slug = JSON.parse(readFileSync(ativo, 'utf8')).slug } catch { return { ok: false, modo: 'agencia', erro: 'fabrica/config/cliente-ativo.json nao abre como JSON. Digite /agencia:multi-cliente.' } }
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(String(slug || ''))) return { ok: false, modo: 'agencia', erro: 'O cliente ativo nao tem um slug valido. Digite /agencia:multi-cliente.' }
    return { ok: true, modo: 'agencia', raiz: `fabrica/clientes/${slug}`, cliente: slug }
  }
  return { ok: true, modo: 'negocio', raiz: 'fabrica', cliente: null }
}

// CSV RFC 4180
function lerCsv(texto) {
  const linhas = []
  let campo = '', linha = [], aspas = false
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i]
    if (aspas) {
      if (c === '"') { if (texto[i + 1] === '"') { campo += '"'; i++ } else aspas = false }
      else campo += c
    } else if (c === '"') aspas = true
    else if (c === ',') { linha.push(campo); campo = '' }
    else if (c === '\n') { linha.push(campo); linhas.push(linha); linha = []; campo = '' }
    else if (c === '\r') { /* ignora */ }
    else campo += c
  }
  if (campo !== '' || linha.length) { linha.push(campo); linhas.push(linha) }
  return linhas.filter((l) => !(l.length === 1 && l[0] === ''))
}

// ---------- raiz ----------
function cmdRaiz(o) {
  const r = raizCliente(pastaProjeto(o))
  sair(r.ok ? 0 : 1, json(r))
}

// ---------- iniciar ----------
const PASTAS = ['negocio', 'pesquisa/coleta/mercado', 'pesquisa/coleta/anuncios', 'pesquisa/fontes/aluno', 'pesquisa/fontes/coleta', 'criativos', 'trafego', 'config', 'logs']

function copiarSemSobrescrever(origem, destino, criados) {
  for (const nome of readdirSync(origem)) {
    if (nome === '.gitkeep' || nome === '.DS_Store') continue
    const o = join(origem, nome), d = join(destino, nome)
    if (statSync(o).isDirectory()) { mkdirSync(d, { recursive: true }); copiarSemSobrescrever(o, d, criados) }
    else if (!existsSync(d)) { copyFileSync(o, d); criados.push(d) }
  }
}

// Pasta do pacote do ZIP (tem INSTALAR.txt e o catalogo): a versao nova apaga essa pasta, e a fabrica/ iria junto.
// O repositorio nao tem INSTALAR.txt (o empacotar.mjs gera so no ZIP), entao quem mantem continua rodando na raiz.
// Sobe pelas pastas acima: uma pasta de projeto criada dentro do pacote (fabrica-trafego-ia/meu-negocio) some junto.
function recusarPastaDoPacote(cwd) {
  let pasta = resolve(cwd)
  for (;;) {
    if (existsSync(join(pasta, 'INSTALAR.txt')) && existsSync(join(pasta, '.claude-plugin', 'marketplace.json'))) break
    const acima = dirname(pasta)
    if (acima === pasta) return
    pasta = acima
  }
  sair(1, json({ ok: false, erro: 'Esta pasta e a do pacote da Fabrica, ou fica dentro dela (a que tem INSTALAR.txt e plugins). Ela e apagada quando sai versao nova, e a sua fabrica/ iria junto. Digite /exit, crie a pasta do seu projeto direto em Documentos, ao lado de fabrica-trafego-ia (por exemplo Documentos/meu-negocio), entre nela e abra o Claude Code de novo (INSTALAR.txt, passo 4, ou README, passo 6). Nada foi criado.' }))
}

function cmdIniciar(o) {
  const cwd = pastaProjeto(o)
  recusarPastaDoPacote(cwd)
  const r = raizCliente(cwd)
  if (!r.ok) sair(1, json(r))
  const raiz = join(cwd, r.raiz)
  if (o.exemplo) {
    if (r.modo === 'agencia') sair(1, json({ ok: false, erro: 'Esta pasta esta no modo agencia (fabrica/clientes/). O exemplo nao pode cair num cliente real. Abra o Claude Code numa pasta nova e vazia e digite /negocio:comecar exemplo de novo.' }))
    for (const f of ['negocio/ficha.yaml', 'negocio/brief.yaml', 'config/teto.json']) {
      if (existsSync(join(raiz, f))) sair(1, json({ ok: false, erro: `Ja existe ${r.raiz}/${f}. O exemplo nao pode misturar com o seu negocio. Abra o Claude Code numa pasta nova e vazia e digite /negocio:comecar exemplo de novo.` }))
    }
  }
  const criados = []
  for (const p of PASTAS) { const d = join(raiz, p); if (!existsSync(d)) { mkdirSync(d, { recursive: true }); criados.push(d + sep) } }
  const ficha = join(raiz, 'negocio', 'ficha.yaml')
  if (o.exemplo) {
    copiarSemSobrescrever(join(PLUGIN, 'exemplos', 'ingles-destravado', 'fabrica'), raiz, criados)
  } else if (!existsSync(ficha)) {
    copyFileSync(join(PLUGIN, 'skills', 'diagnostico', 'templates', 'ficha.yaml'), ficha)
    criados.push(ficha)
  }
  sair(0, json({ ok: true, raiz: r.raiz, criados: criados.map((c) => relative(cwd, c)), ficha: relative(cwd, ficha), ficha_ja_existia: !criados.includes(ficha) }))
}

// ---------- contas (contratos 1.2) ----------
// Margem: --margem-percentual 55 (de 0 a 100, o que a skill usa), --margem 0.55 (so fracao), --custo 220 (reais)
// ou --componentes "plataforma=9.9,imposto=6,comissao=0,reembolso=5,juros=0,entrega=0" (% do preco; entrega em reais).
// --taxa-fechamento-percentual 20 (de 10 conversas, 2 fecham) devolve o custo por conversa ou por lead.
// --tipo-negocio <perfil do brief> (ou --evento compra|conversa|lead), --conjuntos N (padrao 1) e --verba-origem
// recomendada|aluno alimentam o bloco recomendacao: verba minima do teste, por dia, saldo pre-pago, fatura pos-paga e se
// a verba informada basta. Sem --verba (ou --verba nao_sei), propoe a verba mensal minima; o aluno aceita ou nao.
// Escalas (contratos 1.2, versao 0.1.0): cpa_teto e cpa_break_even_caixa sao dinheiro do bolso, com imposto;
// cpa_break_even e os derivados (cpa_teto_gerenciador, custo_conversa_*) sao a escala do Gerenciador.
// Os derivados nao vao para o brief nem para o teto: quem le calcula. Saem aqui so para o texto do aluno e a prontidao.
const COMPONENTES = { plataforma: 'taxa da plataforma', imposto: 'imposto da empresa', comissao: 'comissão de afiliado ou sócio', reembolso: 'reembolsos', juros: 'juros do parcelamento', entrega: 'custo de entregar (reais)' }
function lerMargem(o, preco) {
  const num = (v) => Number(String(v).replace(',', '.').replace('%', '').trim())
  if (o['margem-percentual'] !== undefined && o['margem-percentual'] !== true) {
    const p = num(o['margem-percentual'])
    if (!Number.isFinite(p) || p <= 0 || p >= 100) return { erro: 'Margem invalida. Use --margem-percentual com um numero entre 0 e 100 (55 para 55%).' }
    if (p < 5) return { erro: `Margem de ${p}%? Confira com o aluno.` }
    return { bp: Math.round(p * 100), origem: 'margem_percentual' }
  }
  if (o.margem !== undefined && o.margem !== true) {
    const m = num(o.margem)
    if (!Number.isFinite(m) || m <= 0 || m >= 1) return { erro: '--margem aceita so fracao com ponto (0.55). Para percentual, use --margem-percentual 55.' }
    if (m < 0.05) return { erro: `Margem de ${(m * 100).toFixed(1)}%? Confira com o aluno.` }
    return { bp: Math.round(m * 10000), origem: 'margem' }
  }
  if (o.custo !== undefined && o.custo !== true) {
    const c = paraCentavos(o.custo)
    if (c === null || c >= preco) return { erro: 'Custo por venda ausente ou maior que o preco. Confira com o aluno.' }
    return { bp: Math.round(((preco - c) * 10000) / preco), origem: 'custo_por_venda' }
  }
  if (o.componentes !== undefined && o.componentes !== true) {
    const partes = {}
    for (const par of String(o.componentes).split(/[;,]/).map((x) => x.trim()).filter(Boolean)) {
      const [k, v] = par.split('=').map((x) => x.trim())
      if (!(k in COMPONENTES)) return { erro: `Componente "${k}" desconhecido. Use: ${Object.keys(COMPONENTES).join(', ')}.` }
      const n = k === 'entrega' ? paraCentavos(v) : num(v)
      if (n === null || !Number.isFinite(n) || n < 0 || (k !== 'entrega' && n >= 100)) return { erro: `Valor invalido em ${k}. Percentual de 0 a 100; entrega em reais.` }
      partes[k] = n
    }
    const pct = ['plataforma', 'imposto', 'comissao', 'reembolso', 'juros'].reduce((s, k) => s + (partes[k] || 0), 0)
    const bp = Math.round(10000 - pct * 100 - ((partes.entrega || 0) * 10000) / preco)
    if (bp < 500) return { erro: `Com esses custos sobra ${(bp / 100).toFixed(1)}% de cada venda. Confira cada item com o aluno.` }
    return { bp, origem: 'componentes', componentes: partes }
  }
  return { erro: 'Falta a margem (--margem-percentual 55), o custo por venda (--custo 220) ou os componentes (--componentes ...). Nao invente: pergunte ao aluno.' }
}

// ---------- recomendacao de verba e saldo (contas) ----------
// Constantes num lugar so. Toda conta em centavos inteiros, na escala do Gerenciador (midia, sem o imposto da Meta).
const RECOMENDACAO = {
  // Teste: 10 eventos de otimizacao em 14 dias por conjunto de anuncios. Regua do curso, nao da Meta. Fonte: pedido do
  // dono do curso (diagnostico com verba e saldo, 2026-11-05). A prontidao (referencia.md, secao 5) usa esta regua.
  eventos_teste: 10,
  dias_teste: 14,
  // Fase de aprendizado: cerca de 50 eventos de otimizacao em 7 dias depois da ultima edicao significativa.
  // Fonte: Central de Ajuda da Meta para Empresas, "Sobre a fase de aprendizado",
  // https://www.facebook.com/business/help/112167992830700 [validar: a pagina nao abriu para leitura em 2026-11-05;
  // o numero veio de fontes secundarias que citam a pagina]. O texto ao aluno leva a mesma marca.
  eventos_aprendizado: 50,
  dias_aprendizado: 7,
  validar_aprendizado: '[validar: número ainda não conferido na página da Meta]',
  // Saldo da conta pre-paga arredondado para cima em R$ 10 (1.000 centavos). Fonte: pedido do dono do curso.
  arredondar_saldo: 1000,
  // Dias de um mes, como no orcamento_diario_max (contratos 1.2: verba mensal x 0,8785 / 30).
  dias_mes: 30
}
// Evento de otimizacao pelo perfil do brief (contratos 4.1, negocio.tipo_negocio). conversa e lead precisam da taxa de
// fechamento (custo_conversa_teto); sem ela, a recomendacao fica pendente. lancamento conta pela venda do carrinho: a
// ficha nao tem a taxa de inscrito para venda, e a captacao (evento LEAD no perfil lancamento) sai do plano de campanha.
// O texto ao aluno avisa que, no lancamento, a conta fica acima do que a captacao pede (decisao do dono: rever).
const EVENTO_POR_PERFIL = { infoproduto: 'compra', ecommerce: 'compra', lancamento: 'compra', 'servico-local-whatsapp': 'conversa', 'negocio-local-loja': 'conversa', 'b2b-lead': 'lead' }
const NOME_EVENTO = { compra: 'venda', conversa: 'conversa', lead: 'contato (lead)' }
const PLURAL_EVENTO = { compra: 'vendas', conversa: 'conversas', lead: 'contatos (leads)' }
const QUANTOS_EVENTO = { compra: 'quantas vendas', conversa: 'quantas conversas', lead: 'quantos contatos (leads)' }
const PERGUNTA_TAXA = 'De cada 10 pessoas que chamam ou deixam o contato, quantas viram cliente?'
const divCima = (a, b) => { const q = Math.floor(a / b); return q * b < a ? q + 1 : q } // a, b inteiros positivos
const paraBruto = (midia) => divCima(midia * 10000, FATOR) // midia / 0,8785, para cima no centavo
const saldoDe = (midia) => divCima(paraBruto(midia), RECOMENDACAO.arredondar_saldo) * RECOMENDACAO.arredondar_saldo
const diarioDaVerba = (verba) => Math.round((verba * FATOR) / 10000 / RECOMENDACAO.dias_mes) // orcamento_diario_max
// Verba mensal (valor pago a Meta) que deixa o orcamento_diario_max em pelo menos `diario` centavos, arredondada para
// cima em R$ 10. Como orcamento_diario_max = round(verba x 0,8785 / 30), o arredondamento para cima garante o minimo.
const verbaMensalPara = (diario) => divCima(divCima(diario * RECOMENDACAO.dias_mes * 10000, FATOR), RECOMENDACAO.arredondar_saldo) * RECOMENDACAO.arredondar_saldo

function lerPagamentoRecomendacao(v) {
  const p = semAcento(v === undefined || v === true ? 'pre_pago' : v).replace(/[\s-]/g, '_')
  if (p === 'pos_pago' || p === 'pospago' || p === 'cartao') return 'pos_pago'
  if (p === 'nao_sei' || p === 'desconhecido') return 'desconhecido'
  return 'pre_pago'
}

// Le --verba: { desconhecida: true } (sem a opcao, vazia ou nao_sei), { centavos } ou { erro }.
// Verba ilegivel ou zero vira erro: o diagnostico pergunta de novo, em vez de dizer que o aluno nao informou.
function lerVerba(v) {
  const bruto = v === undefined || v === true || v === null ? '' : String(v).trim()
  if (bruto === '' || /^nao[\s_-]?sei$/.test(semAcento(bruto))) return { desconhecida: true, centavos: null }
  const c = paraCentavos(bruto)
  if (c === null || !Number.isFinite(c)) return { erro: `Verba ilegivel ("${bruto}"). Use so o numero em reais: --verba 1500. Se o aluno nao sabe, rode sem --verba (ou --verba nao_sei).` }
  if (c <= 0) return { erro: 'Verba zero: nao ha teste com R$ 0 por mes. Pergunte ao aluno quanto pode pagar a Meta por mes, ou rode sem --verba para propor a verba.' }
  return { desconhecida: false, centavos: c }
}

// Monta o bloco recomendacao. tetoG: cpa_teto_gerenciador; conversaTeto: custo_conversa_teto (ou null);
// diarioMax: teto diario da verba informada (ou null sem verba); liquida: verba x 0,8785 (ou null).
function recomendar(o, { tetoG, conversaTeto, diarioMax, liquida, verba }) {
  const R = RECOMENDACAO
  const perfil = o['tipo-negocio'] === undefined || o['tipo-negocio'] === true ? null : String(o['tipo-negocio']).trim()
  const eventoPedido = o.evento === undefined || o.evento === true ? null : semAcento(o.evento)
  if (perfil !== null && !(perfil in EVENTO_POR_PERFIL)) return { erro: `--tipo-negocio "${perfil}" fora dos seis perfis: ${Object.keys(EVENTO_POR_PERFIL).join(', ')}.` }
  if (eventoPedido !== null && !(eventoPedido in NOME_EVENTO)) return { erro: '--evento aceita compra, conversa ou lead.' }
  const evento = eventoPedido || (perfil ? EVENTO_POR_PERFIL[perfil] : 'compra')
  const eventoOrigem = eventoPedido ? 'evento' : perfil ? 'tipo_negocio' : 'padrao_compra'
  let conjuntos = 1
  if (o.conjuntos !== undefined && o.conjuntos !== true) {
    conjuntos = Number(o.conjuntos)
    if (!Number.isInteger(conjuntos) || conjuntos < 1 || conjuntos > 20) return { erro: '--conjuntos precisa ser um inteiro de 1 a 20.' }
  }
  const pagamento = lerPagamentoRecomendacao(o.pagamento)
  const verbaOrigem = verba === null ? null : (o['verba-origem'] === 'recomendada' ? 'recomendada' : 'aluno')
  const base = { evento, evento_nome: NOME_EVENTO[evento], evento_origem: eventoOrigem, tipo_negocio: perfil, conjuntos, pagamento, verba_origem: verbaOrigem, regua: { eventos_teste: R.eventos_teste, dias_teste: R.dias_teste, fonte_teste: 'régua do curso (pedido do dono, 2026-11-05)', eventos_aprendizado: R.eventos_aprendizado, dias_aprendizado: R.dias_aprendizado, fonte_aprendizado: 'https://www.facebook.com/business/help/112167992830700 [validar]' } }
  const custoAlvo = evento === 'compra' ? tetoG : conversaTeto
  if (!custoAlvo) {
    return { ...base, pendente: true, motivo: `Otimizar para ${NOME_EVENTO[evento]} pede a taxa de fechamento (--taxa-fechamento-percentual).`, pergunta: PERGUNTA_TAXA, verba_informada_basta: null, aviso: null, saidas: [], centavos: null, para_o_aluno: [`Quanto investir fica pendente: falta saber ${QUANTOS_EVENTO[evento]} viram cliente. ${PERGUNTA_TAXA}`] }
  }
  const porConjunto = custoAlvo * R.eventos_teste
  const minimoTeste = porConjunto * conjuntos
  const diarioMinimo = divCima(minimoTeste, R.dias_teste)
  const aprendizadoSemana = custoAlvo * R.eventos_aprendizado * conjuntos
  const aprendizadoDiario = divCima(aprendizadoSemana, R.dias_aprendizado)
  const saldo = pagamento === 'pos_pago' ? null : saldoDe(minimoTeste)
  const fatura = pagamento === 'pre_pago' ? null : paraBruto(minimoTeste)
  const verbaRecomendada = verbaMensalPara(diarioMinimo)
  const basta = diarioMax === null ? null : diarioMax >= diarioMinimo
  const aprendizadoCabe = diarioMax === null ? null : diarioMax >= aprendizadoDiario
  const bastaCom = (diario) => (diarioMax === null ? null : diarioMax >= diario)
  // Saida "evento mais barato": so com conta feita (compra -> conversa quando ha taxa de fechamento).
  let alternativa = null
  if (evento === 'compra' && conversaTeto && conversaTeto < tetoG) {
    const m = conversaTeto * R.eventos_teste * conjuntos
    alternativa = { evento: 'conversa', custo_alvo: conversaTeto, conjuntos, verba_minima_teste: m, diario_minimo: divCima(m, R.dias_teste) }
  }
  const umConjunto = conjuntos > 1 ? { conjuntos: 1, verba_minima_teste: porConjunto, diario_minimo: divCima(porConjunto, R.dias_teste) } : null
  const centavos = {
    custo_alvo: custoAlvo,
    verba_minima_teste: minimoTeste,
    diario_minimo: diarioMinimo,
    verba_aprendizado_semana: aprendizadoSemana,
    diario_aprendizado: aprendizadoDiario,
    saldo_prepago: saldo,
    fatura_pospago: fatura,
    verba_mensal_recomendada: verbaRecomendada,
    diario_da_verba_recomendada: diarioDaVerba(verbaRecomendada),
    diario_da_verba_informada: diarioMax
  }
  const t = []
  const ev = NOME_EVENTO[evento], evs = PLURAL_EVENTO[evento]
  if (conjuntos > 1) t.push(`Régua do curso: o teste dá uma primeira resposta com ${R.eventos_teste} ${evs} em ${R.dias_teste} dias em cada conjunto de anúncios. Com ${conjuntos} conjuntos e a meta de ${reais(custoAlvo)} por ${ev} no Gerenciador, isso pede ${reais(minimoTeste)} de anúncio: ${reais(diarioMinimo)} por dia.`)
  else t.push(`Régua do curso: o teste dá uma primeira resposta com ${R.eventos_teste} ${evs} em ${R.dias_teste} dias. Na meta de ${reais(custoAlvo)} por ${ev} no Gerenciador, isso pede ${reais(minimoTeste)} de anúncio: ${reais(diarioMinimo)} por dia.`)
  if (saldo !== null) t.push(`${pagamento === 'desconhecido' ? 'Se a conta for pré-paga (Pix ou boleto), saldo' : 'Saldo'} para recarregar: ${reais(saldo)}. Com o imposto de 12,15%, esse valor vira pelo menos ${reais(minimoTeste)} de anúncio, o teste no mínimo de ${reais(diarioMinimo)} por dia. Orçamento maior por dia pede mais saldo.`)
  if (fatura !== null) t.push(`${pagamento === 'desconhecido' ? 'Se a conta for no cartão (pós-paga), a' : 'Conta no cartão: não precisa recarregar. A'} fatura do teste fica em cerca de ${reais(fatura)}, já com o imposto.`)
  t.push(`Para sair da fase de aprendizado, a referência atribuída à Meta é de cerca de ${R.eventos_aprendizado} ${evs} em ${R.dias_aprendizado} dias por conjunto de anúncios ${R.validar_aprendizado}. ${conjuntos > 1 ? `Com ${conjuntos} conjuntos, isso` : 'Na sua meta, isso'} dá ${reais(aprendizadoSemana)} por semana. Não é preciso chegar lá no primeiro teste.`)
  if (perfil === 'lancamento' && evento === 'compra') t.push('No lançamento, a captação otimiza para inscrito (lead), que custa menos que a venda. Esta conta usa a venda, então mostra mais do que a captação pede; o plano de campanha faz a conta da captação.')
  let aviso = null
  const saidas = []
  if (basta === null) {
    aviso = `Você não informou a verba. Proposta: ${reais(verbaRecomendada)} por mês. O teto por dia sai da verba do mês dividida por ${R.dias_mes} dias; com essa verba, ele fica em ${reais(centavos.diario_da_verba_recomendada)} por dia de anúncio, o mínimo do teste. Dessa verba, o teste em si usa ${reais(minimoTeste)} de anúncio nos ${R.dias_teste} dias.`
    t.push(aviso)
  } else if (!basta) {
    const fala = (ok) => (ok ? ' Com isso, sua verba basta.' : ` Ainda não basta: sua verba dá ${reais(diarioMax)} por dia.`)
    saidas.push({ saida: 'subir_verba', verba_mensal: verbaRecomendada, verba_basta_depois: true, texto: `Subir a verba para ${reais(verbaRecomendada)} por mês. Com isso, sua verba basta.` })
    if (umConjunto) {
      const ok = bastaCom(umConjunto.diario_minimo)
      saidas.push({ saida: 'menos_conjuntos', ...umConjunto, verba_basta_depois: ok, texto: `Testar um conjunto só, sem dividir a verba entre públicos: o mínimo cai para ${reais(umConjunto.diario_minimo)} por dia.${fala(ok)}` })
    }
    if (alternativa) {
      const ok = bastaCom(alternativa.diario_minimo)
      saidas.push({ saida: 'evento_mais_barato', ...alternativa, verba_basta_depois: ok, texto: `Otimizar para conversa no WhatsApp, a ${reais(alternativa.custo_alvo)} por conversa: o mínimo cai para ${reais(alternativa.diario_minimo)} por dia.${fala(ok)}` })
      if (umConjunto && !ok && !bastaCom(umConjunto.diario_minimo)) {
        const m = alternativa.custo_alvo * R.eventos_teste
        const d = divCima(m, R.dias_teste)
        const okJunto = bastaCom(d)
        saidas.push({ saida: 'um_conjunto_e_evento_mais_barato', evento: 'conversa', custo_alvo: alternativa.custo_alvo, conjuntos: 1, verba_minima_teste: m, diario_minimo: d, verba_basta_depois: okJunto, texto: `Juntar as duas: um conjunto só, otimizando para conversa: o mínimo cai para ${reais(d)} por dia.${fala(okJunto)}` })
      }
    } else if (evento === 'compra') {
      saidas.push({ saida: 'evento_mais_barato', evento: null, verba_basta_depois: null, texto: 'Otimizar para um passo antes da venda, como conversa no WhatsApp ou contato (lead), que custa menos. Para saber se resolve, preciso saber quantos desses viram cliente.' })
    }
    aviso = `Sua verba não basta para o teste: ela dá ${reais(diarioMax)} por dia de anúncio, e o mínimo é ${reais(diarioMinimo)} por dia.`
    // A verba do mes pode passar do saldo do teste e mesmo assim nao bastar: o teto por dia divide a verba por 30.
    if (liquida !== null && liquida >= minimoTeste) aviso += ` No mês, a sua verba vira ${reais(liquida)} de anúncio, mais do que os ${reais(minimoTeste)} do teste. O que falta é por dia: o teto por dia sai da verba do mês dividida por ${R.dias_mes} dias, e o teste pede ${reais(diarioMinimo)} por dia durante ${R.dias_teste} dias.`
    t.push(`${aviso} O que dá para fazer:`)
    saidas.forEach((s, i) => t.push(`${i + 1}. ${s.texto}`))
    if (!saidas.some((s) => s.saida !== 'subir_verba' && s.verba_basta_depois === true)) t.push('Com os números de hoje, só subir a verba resolve.')
  } else {
    t.push(`Sua verba basta para o teste: ela dá até ${reais(diarioMax)} por dia de anúncio, e o mínimo é ${reais(diarioMinimo)}.`)
  }
  return {
    ...base,
    pendente: false,
    custo_alvo: custoAlvo / 100,
    verba_minima_teste: minimoTeste / 100,
    diario_minimo: diarioMinimo / 100,
    verba_aprendizado_semana: aprendizadoSemana / 100,
    saldo_prepago: saldo === null ? null : saldo / 100,
    fatura_pospago: fatura === null ? null : fatura / 100,
    verba_mensal_recomendada: verbaRecomendada / 100,
    verba_informada_basta: basta,
    aprendizado_cabe_na_verba: aprendizadoCabe,
    aviso,
    saidas,
    centavos,
    para_o_aluno: t
  }
}

function cmdContas(o) {
  const preco = paraCentavos(o.preco)
  const lv = lerVerba(o.verba)
  const verba = lv.centavos === undefined ? null : lv.centavos
  const meta = paraCentavos(o.meta)
  if (!preco || preco <= 0) sair(1, json({ ok: false, erro: 'Preco ausente ou zero. Exemplo: --preco 497' }))
  const mg = lerMargem(o, preco)
  if (mg.erro) sair(1, json({ ok: false, erro: mg.erro }))
  if (lv.erro) sair(1, json({ ok: false, erro: lv.erro }))
  const margemBp = mg.bp // margem em decimos de milesimo (5500 = 55%)
  let taxa = null
  if (o['taxa-fechamento-percentual'] !== undefined && o['taxa-fechamento-percentual'] !== true) {
    const tp = Number(String(o['taxa-fechamento-percentual']).replace(',', '.').replace('%', ''))
    if (!(tp > 0 && tp <= 100)) sair(1, json({ ok: false, erro: 'Taxa de fechamento em percentual: 2 de cada 10 conversas vira 20.' }))
    taxa = tp / 100
  }

  const pagamento = lerPagamentoRecomendacao(o.pagamento)
  const prePago = pagamento !== 'pos_pago'
  const caixa = Math.round((preco * margemBp) / 10000)
  const breakEven = Math.round((caixa * FATOR) / 10000)
  const teto = Math.round((caixa * 70) / 100)           // cpa_teto: dinheiro do bolso, com imposto (contratos 1.2)
  const tetoG = Math.round((breakEven * 70) / 100)      // cpa_teto_gerenciador: o mesmo teto na tela do Gerenciador
  const roasCaixa = 10000 / margemBp
  const r2 = (x) => Math.round(x * 100 + 1e-9) / 100
  const conversaTeto = taxa ? Math.round(tetoG * taxa) : null
  const conversaBe = taxa ? Math.round(breakEven * taxa) : null
  const diarioMax = verba ? diarioDaVerba(verba) : null
  const liquida = verba ? Math.round((verba * FATOR) / 10000) : null
  const rec = recomendar(o, { tetoG, conversaTeto, diarioMax, liquida, verba })
  if (rec.erro) sair(1, json({ ok: false, erro: rec.erro }))
  const res = {
    ok: true,
    entrada: { preco_centavos: preco, margem_contribuicao: margemBp / 10000, margem_origem: mg.origem, componentes: mg.componentes || null, verba_mensal_centavos: verba, verba_origem: rec.verba_origem, meta_mensal_centavos: meta, pagamento, taxa_fechamento_percentual: taxa === null ? null : Math.round(taxa * 10000) / 100 },
    unit_economics: {
      fator_imposto: 0.8785,
      cpa_break_even_caixa: caixa / 100,
      cpa_break_even: breakEven / 100,
      cpa_teto: teto / 100,
      roas_break_even_caixa: r2(roasCaixa),
      roas_break_even: r2(roasCaixa / 0.8785),
      orcamento_diario_max: verba ? Math.round((verba * FATOR) / 10000 / 30) / 100 : null
    },
    derivados: {
      nao_gravar_no_brief: true,
      cpa_teto_gerenciador: tetoG / 100,
      custo_conversa_teto: conversaTeto !== null ? conversaTeto / 100 : null,
      custo_conversa_break_even: conversaBe !== null ? conversaBe / 100 : null
    },
    teto_centavos: verba ? {
      orcamento_diario_max: diarioMax,
      orcamento_total_max: Math.round((verba * FATOR) / 10000),
      cpa_teto: teto,
      cpa_break_even: breakEven
    } : null,
    // Quanto investir e quanto de saldo (diagnostico.md, secao "Quanto investir"). Como os derivados, nao vai para o
    // brief nem para o teto: o teto sai da verba aceita pelo aluno, com o sim dele.
    recomendacao: { nao_gravar_no_brief: true, ...rec },
    para_o_aluno: []
  }
  const t = res.para_o_aluno
  t.push(`De cada venda de ${reais(preco)}, sobram ${reais(caixa)} depois dos custos (${(margemBp / 100).toFixed(margemBp % 100 ? 1 : 0).replace('.', ',')}%).`)
  t.push(`No Gerenciador, a meta é custo por venda até ${reais(tetoG)}. Acima de ${reais(breakEven)}, cada venda dá prejuízo.`)
  t.push(`Em dinheiro que sai do seu bolso, com o imposto de 12,15%, isso é ${reais(teto)} e ${reais(caixa)}.`)
  if (taxa) t.push(`Se ${Math.round(taxa * 100)} de cada 100 conversas viram cliente, no Gerenciador a meta é custo por conversa até ${reais(conversaTeto)}; acima de ${reais(conversaBe)}, prejuízo.`)
  // Se a verba basta para o teste, quem diz e o bloco recomendacao (uma regua so: 10 eventos em 14 dias).
  if (verba) t.push(`Dos ${reais(verba)} que você paga por mês, ${reais(liquida)} viram anúncio (o resto é imposto). Isso dá no máximo ${reais(res.teto_centavos.orcamento_diario_max)} por dia.`)
  if (!prePago) t.push('Conta pós-paga (cartão): a Meta soma 12,15% na fatura. R$ 100 de anúncio viram R$ 113,83 cobrados. As contas são as mesmas: para a fatura fechar em R$ X por mês, o orçamento no Gerenciador soma no máximo X x 0,8785.')
  sair(0, json(res))
}

// ---------- comparar-teto ----------
// Compara o teto que o diagnostico gravaria com o config/teto.json atual, sem gravar nada (quem grava e a skill, com o
// "sim" do aluno). Igual e ja confirmado: a skill so informa e nao pergunta de novo.
// Uso: comparar-teto --diario <centavos> --total <centavos> --cpa-teto <centavos> --cpa-break-even <centavos>
//      --conta <act_...|vazio> --tipo-conta <treino|real> --cliente <slug> --caso-ficticio <true|false>
//      [--apify-execucao N --apify-mes N --higgsfield-lote N --higgsfield-mes N]  (sem estes, valem os atuais)
function cmdCompararTeto(o) {
  const cwd = pastaProjeto(o)
  const r = raizCliente(cwd)
  if (!r.ok) sair(1, json(r))
  const inteiro = (k) => { const v = o[k]; if (v === undefined || v === true) return undefined; const n = Number(v); return Number.isInteger(n) && n >= 0 ? n : NaN }
  const novo = {
    orcamento_diario_max: inteiro('diario'), orcamento_total_max: inteiro('total'),
    cpa_teto: inteiro('cpa-teto'), cpa_break_even: inteiro('cpa-break-even'),
    conta: o.conta === undefined || o.conta === true || o.conta === '' || o.conta === 'null' ? null : String(o.conta),
    tipo_conta: o['tipo-conta'] === true ? undefined : o['tipo-conta'],
    cliente: o.cliente === true ? undefined : o.cliente,
    caso_ficticio: o['caso-ficticio'] === undefined || o['caso-ficticio'] === true ? undefined : String(o['caso-ficticio']) === 'true'
  }
  const faltam = ['orcamento_diario_max', 'orcamento_total_max', 'cpa_teto', 'cpa_break_even'].filter((k) => !Number.isInteger(novo[k]))
  if (faltam.length) sair(1, json({ ok: false, erro: `Falta ou nao e inteiro em centavos: ${faltam.join(', ')}. Use os valores de teto_centavos do fabrica.mjs contas.` }))
  if (!['treino', 'real'].includes(novo.tipo_conta)) sair(1, json({ ok: false, erro: 'Falta --tipo-conta treino ou real.' }))
  if (novo.conta !== null && !/^act_\d+$/.test(novo.conta)) sair(1, json({ ok: false, erro: '--conta precisa ser act_ seguido de numeros, ou vazio.' }))
  const extras = { 'apify-execucao': ['apify', 'usd_centavos_max_execucao'], 'apify-mes': ['apify', 'usd_centavos_max_mes'], 'higgsfield-lote': ['creditos', 'higgsfield_max_lote'], 'higgsfield-mes': ['creditos', 'higgsfield_max_mes'] }
  const f = join(cwd, r.raiz, 'config', 'teto.json')
  if (!existsSync(f)) sair(0, json({ ok: true, existe: false, confirmado: false, igual: false, diferencas: [], para_o_aluno: 'Ainda não há teto gravado. Mostre os valores em reais e pergunte.' }))
  let atual
  try { atual = JSON.parse(readFileSync(f, 'utf8')) } catch { sair(0, json({ ok: true, existe: true, confirmado: false, igual: false, diferencas: [], para_o_aluno: 'O teto atual não abre como JSON. Mostre os valores novos em reais e pergunte.' })) }
  const pega = (obj, cam) => cam.reduce((x, c) => (x && typeof x === 'object' ? x[c] : undefined), obj)
  const comparar = [
    ['orcamento_diario_max', ['orcamento_diario_max'], novo.orcamento_diario_max, reais],
    ['orcamento_total_max', ['orcamento_total_max'], novo.orcamento_total_max, reais],
    ['cpa_teto', ['cpa_teto'], novo.cpa_teto, reais],
    ['cpa_break_even', ['cpa_break_even'], novo.cpa_break_even, reais],
    ['conta', ['conta'], novo.conta, String],
    ['tipo_conta', ['tipo_conta'], novo.tipo_conta, String],
    ['prefixo', ['prefixo'], novo.tipo_conta === 'real' ? 'AI-' : 'TREINO-', String]
  ]
  if (novo.cliente !== undefined) comparar.push(['cliente', ['cliente'], novo.cliente, String])
  if (novo.caso_ficticio !== undefined) comparar.push(['caso_ficticio', ['caso_ficticio'], novo.caso_ficticio, String])
  for (const [k, cam] of Object.entries(extras)) {
    const v = inteiro(k)
    if (v === undefined) continue
    if (Number.isNaN(v)) sair(1, json({ ok: false, erro: `--${k} precisa ser inteiro, 0 ou mais.` }))
    comparar.push([cam.join('.'), cam, v, k.startsWith('apify') ? (c) => `US$ ${(c / 100).toFixed(2)}` : String])
  }
  for (const k of ['unidade']) if (atual[k] !== 'centavos') comparar.push([k, [k], 'centavos', String])
  const diferencas = comparar.filter(([, cam, v]) => (pega(atual, cam) ?? null) !== (v ?? null)).map(([campo, cam, v, f2]) => {
    const a = pega(atual, cam) ?? null
    const txt = (x) => (x === null ? 'sem valor' : typeof x === 'number' ? f2(x) : String(x))
    return { campo, atual: a, novo: v ?? null, atual_texto: txt(a), novo_texto: txt(v ?? null) }
  })
  const confirmado = atual.confirmado_por_humano === true
  const igual = diferencas.length === 0 && confirmado
  const para = igual
    ? `O teto já gravado é o mesmo: ${reais(novo.orcamento_diario_max)} por dia e ${reais(novo.orcamento_total_max)} no total. Não mudou nada; não precisa confirmar de novo.`
    : !confirmado && diferencas.length === 0
      ? 'O teto gravado tem os mesmos valores, mas ainda não foi confirmado. Mostre em reais e pergunte.'
      : 'O teto mudou. Mostre o atual e o novo lado a lado, em reais, e pergunte.'
  sair(0, json({ ok: true, existe: true, confirmado, igual, diferencas, para_o_aluno: para }))
}

// ---------- sha256 ----------
function cmdSha(o) {
  const saida = {}
  for (const f of o._) {
    if (!existsSync(f)) { saida[f] = null; continue }
    saida[f] = createHash('sha256').update(readFileSync(f)).digest('hex')
  }
  sair(0, json(saida))
}

// ---------- lgpd ----------
const PADROES_LGPD = [
  { id: 'arroba', re: /(^|[\s(\["'])@[A-Za-z0-9_.]{3,}/g, msg: '@ de perfil' },
  { id: 'email', re: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, msg: 'e-mail' },
  { id: 'telefone', re: /\(?\b\d{2}\)?\s?9?\d{4}[-\s]?\d{4}\b/g, msg: 'telefone' },
  { id: 'cpf', re: /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/g, msg: 'CPF' }
]
function achadosLgpd(texto) {
  const out = []
  const linhas = texto.split('\n')
  linhas.forEach((l, i) => {
    const semUrl = l.replace(/https?:\/\/\S+/g, ' ').replace(/\b\d{4}-\d{2}-\d{2}\b/g, ' ')
    for (const p of PADROES_LGPD) {
      const m = semUrl.match(p.re)
      if (m) out.push({ linha: i + 1, tipo: p.msg, trecho: m[0].trim() })
    }
  })
  return out
}
function cmdLgpd(o) {
  const res = {}
  let total = 0
  for (const f of o._) { const a = existsSync(f) ? achadosLgpd(readFileSync(f, 'utf8')) : []; res[f] = a; total += a.length }
  sair(total ? 1 : 0, json({ ok: total === 0, achados: res }))
}

// ---------- conferir ----------
const COL_CONCORRENTES = ['slug', 'nome', 'tipo', 'site', 'instagram', 'pagina_meta_id', 'oferta_principal', 'preco', 'pagamento', 'garantia', 'bonus', 'mecanismo', 'provas', 'funil', 'anuncia_meta', 'anuncios_ativos', 'anuncio_mais_antigo_dias', 'fontes', 'confianca', 'coletado_em']
const COL_ANUNCIOS = ['id', 'plataforma', 'fonte', 'concorrente', 'pagina_nome', 'pagina_id', 'url_snapshot', 'data_inicio', 'data_fim', 'ativo', 'dias_no_ar', 'variacoes', 'posicionamentos', 'formato', 'duracao_s', 'texto_principal', 'titulo', 'descricao', 'cta', 'url_destino', 'angulo', 'gancho', 'oferta', 'prova', 'persona', 'observacoes', 'coletado_em']
const DATA = /^\d{4}-\d{2}-\d{2}$/

function secoes(texto) {
  return texto.split('\n').filter((l) => /^## /.test(l)).map((l) => semAcento(l.replace(/^## /, '')))
}
function confereSecoes(nome, texto, exigidas, erros) {
  const tem = secoes(texto)
  let pos = -1
  for (const s of exigidas) {
    const i = tem.findIndex((t, k) => k > pos && t.startsWith(semAcento(s)))
    if (i === -1) erros.push(`${nome}: falta a secao "## ${s}" (ou esta fora de ordem)`)
    else pos = i
  }
  const l = texto.split('\n')
  if (!/^# /.test(l[0] || '')) erros.push(`${nome}: a primeira linha precisa ser "# <titulo>"`)
  if (!texto.split('\n').slice(0, 5).some((x) => /^Gerado por [a-z-]+:[a-z-]+ em \d{4}-\d{2}-\d{2}/.test(x))) erros.push(`${nome}: falta a linha "Gerado por <plugin>:<skill> em AAAA-MM-DD." no topo`)
}
function trecho(texto, titulo) {
  const linhas = texto.split('\n')
  const i = linhas.findIndex((l) => /^## /.test(l) && semAcento(l.slice(3)).startsWith(semAcento(titulo)))
  if (i === -1) return ''
  const fim = linhas.findIndex((l, k) => k > i && /^## /.test(l))
  return linhas.slice(i + 1, fim === -1 ? undefined : fim).join('\n')
}
function confereCsv(nome, caminho, colunas, erros) {
  if (!existsSync(caminho)) { erros.push(`${nome}: arquivo nao existe`); return [] }
  const linhas = lerCsv(readFileSync(caminho, 'utf8'))
  if (!linhas.length) { erros.push(`${nome}: vazio`); return [] }
  const cab = linhas[0]
  if (cab.join(',') !== colunas.join(',')) erros.push(`${nome}: cabecalho diferente do contrato. Esperado: ${colunas.join(',')}`)
  const corpo = linhas.slice(1)
  corpo.forEach((l, i) => { if (l.length !== colunas.length) erros.push(`${nome}: linha ${i + 2} tem ${l.length} campos, o contrato pede ${colunas.length} (virgula fora de aspas?)`) })
  return corpo.map((l) => Object.fromEntries(colunas.map((c, k) => [c, l[k] ?? ''])))
}
function caixa(v) { return semAcento(v) }

// Link que identifica o autor de um comentario (YouTube &lc=, #comment-, reply, pagina individual de avaliacao)
const URL_DE_COMENTARIO = /[?&](lc|comment|comment_id|commentid|reply|reply_comment_id)=|#(comment|reply|review)|\/comments\/[a-z0-9]+\/[^/?#]+\/[a-z0-9]+\/?(\?|#|$)|\/(user|u|usuario|perfil)\/[^/]+/i
function arquivosDe(pasta, filtro) {
  const out = []
  if (!existsSync(pasta)) return out
  for (const n of readdirSync(pasta)) {
    const f = join(pasta, n)
    if (statSync(f).isDirectory()) out.push(...arquivosDe(f, filtro))
    else if (filtro(f)) out.push(f)
  }
  return out
}
// Dado pessoal nas coletas e nas copias de fontes/ (menos fontes/aluno/, que o aluno limpa antes de colar)
function lgpdColeta(p, erros, avisos) {
  for (const f of arquivosDe(join(p, 'coleta'), (x) => x.endsWith('.yaml'))) {
    const txt = readFileSync(f, 'utf8').split('\n').map((l) => (/^\s*(instagram|site|url|site_ou_perfil|pagina_nome|pagina_id):/.test(l) ? '' : l)).join('\n')
    achadosLgpd(txt).filter((a) => !f.includes(`${sep}anuncios${sep}`) || a.tipo !== '@ de perfil').forEach((a) => erros.push(`${relative(p, f)} linha ${a.linha}: possivel dado pessoal (${a.tipo}: "${a.trecho}"). Tire da coleta.`))
  }
  for (const f of arquivosDe(join(p, 'fontes'), (x) => /\.(txt|md|json)$/.test(x) && !x.includes(`${sep}fontes${sep}aluno${sep}`))) {
    const n = achadosLgpd(readFileSync(f, 'utf8')).filter((a) => a.tipo !== '@ de perfil').length
    if (n) avisos.push(`${relative(p, f)}: ${n} possivel(is) dado(s) pessoal(is) na copia de fonte. Nao use esse trecho; apague a copia se ela trouxer comentarios de pessoas.`)
  }
}

function conferirPesquisa(raiz, erros, avisos) {
  const p = join(raiz, 'pesquisa')
  lgpdColeta(p, erros, avisos)
  // concorrentes.csv
  const conc = confereCsv('concorrentes.csv', join(p, 'concorrentes.csv'), COL_CONCORRENTES, erros)
  if (conc.length && (conc.length < 5 || conc.length > 10)) erros.push(`concorrentes.csv: ${conc.length} concorrentes; o contrato pede de 5 a 10`)
  const slugs = new Set()
  conc.forEach((c, i) => {
    const n = i + 2
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(c.slug)) erros.push(`concorrentes.csv linha ${n}: slug "${c.slug}" fora do kebab-case`)
    if (slugs.has(c.slug)) erros.push(`concorrentes.csv linha ${n}: slug repetido`)
    slugs.add(c.slug)
    if (!['direto', 'indireto'].includes(c.tipo)) erros.push(`concorrentes.csv linha ${n}: tipo "${c.tipo}" (use direto ou indireto)`)
    if (!['pagina', 'ponte_whatsapp', 'formulario', 'loja', 'ligacao', 'desconhecido'].includes(c.funil)) erros.push(`concorrentes.csv linha ${n}: funil "${c.funil}" fora do contrato`)
    if (!['sim', 'nao', 'desconhecido'].includes(c.anuncia_meta)) erros.push(`concorrentes.csv linha ${n}: anuncia_meta "${c.anuncia_meta}"`)
    if (!['alta', 'media', 'baixa'].includes(c.confianca)) erros.push(`concorrentes.csv linha ${n}: confianca "${c.confianca}"`)
    if (c.preco && !/^\d+\.\d{2}$/.test(c.preco)) erros.push(`concorrentes.csv linha ${n}: preco "${c.preco}" (reais com ponto e duas casas, ex.: 397.00)`)
    if (!/https?:\/\//.test(c.fontes)) erros.push(`concorrentes.csv linha ${n}: sem fonte com link`)
    if (!DATA.test(c.coletado_em)) erros.push(`concorrentes.csv linha ${n}: coletado_em fora de AAAA-MM-DD`)
    if (c.instagram && !/^@[A-Za-z0-9_.]+$/.test(c.instagram)) erros.push(`concorrentes.csv linha ${n}: instagram precisa ser @perfil da empresa ou vazio`)
  })
  if (conc.length && !conc.some((c) => c.tipo === 'indireto')) avisos.push('concorrentes.csv: nenhum concorrente indireto. O cliente tambem compara com alternativas (app, escola, conteudo gratis).')

  // voz-do-cliente.md
  const vozF = join(p, 'voz-do-cliente.md')
  if (!existsSync(vozF)) erros.push('voz-do-cliente.md: arquivo nao existe')
  else {
    const voz = readFileSync(vozF, 'utf8')
    confereSecoes('voz-do-cliente.md', voz, ['Como foi coletado', 'Citações', 'Códigos'], erros)
    const cit = trecho(voz, 'Citações').split('\n').filter((l) => /^\d+\.\s+"/.test(l))
    if (cit.length < 30) erros.push(`voz-do-cliente.md: ${cit.length} citacoes; o contrato pede 30 ou mais`)
    const tipos = {}
    cit.forEach((l) => {
      const num = l.match(/^(\d+)\./)[1]
      if (!/https?:\/\//.test(l)) erros.push(`voz-do-cliente.md: citacao ${num} sem link`)
      if (!/\d{4}-\d{2}-\d{2}/.test(l)) erros.push(`voz-do-cliente.md: citacao ${num} sem data AAAA-MM-DD`)
      const t = (l.match(/\((instagram|youtube|tiktok|reclame_aqui|google_avaliacoes|site|forum|outro)\b/) || [])[1]
      if (!t) erros.push(`voz-do-cliente.md: citacao ${num} sem tipo de fonte logo depois do texto, ex.: (reclame_aqui, ...)`)
      else tipos[t] = (tipos[t] || 0) + 1
    })
    const nTipos = Object.keys(tipos).length
    if (cit.length && nTipos < 3) erros.push(`voz-do-cliente.md: citacoes de so ${nTipos} tipo(s) de fonte; o metodo pede 3 ou mais`)
    for (const [t, n] of Object.entries(tipos)) if (cit.length && n / cit.length > 0.5) avisos.push(`voz-do-cliente.md: ${Math.round((100 * n) / cit.length)}% das citacoes vem de ${t}. O metodo recomenda no maximo 50% por tipo.`)
    const cod = trecho(voz, 'Códigos')
    for (const c of ['Dores', 'Desejos', 'Objeções', 'Gatilhos', 'Linguagem']) {
      const re = new RegExp('^### ' + c, 'mi')
      if (!re.test(cod.normalize('NFC'))) erros.push(`voz-do-cliente.md: falta "### ${c}" em Codigos`)
    }
    const refs = [...cod.matchAll(/#(\d+)/g)].map((m) => Number(m[1]))
    if (!refs.length) erros.push('voz-do-cliente.md: os codigos nao citam numero de citacao (#3, #7)')
    const max = cit.length
    refs.filter((r) => r > max || r < 1).forEach((r) => erros.push(`voz-do-cliente.md: codigo cita #${r}, que nao existe`))
    achadosLgpd(voz).forEach((a) => erros.push(`voz-do-cliente.md linha ${a.linha}: possivel dado pessoal (${a.tipo}: "${a.trecho}"). Tire antes de seguir.`))
    cit.forEach((l) => {
      const num = l.match(/^(\d+)\./)[1]
      for (const u of l.match(/https?:\/\/[^\s)]+/g) || []) if (URL_DE_COMENTARIO.test(u)) erros.push(`voz-do-cliente.md: citacao ${num} tem link que aponta para o comentario de uma pessoa (${u.slice(0, 80)}). Tire o parametro de comentario e deixe o link do topico, do video ou da pagina.`)
    })
  }

  // mercado.md
  const merF = join(p, 'mercado.md')
  if (!existsSync(merF)) erros.push('mercado.md: arquivo nao existe')
  else {
    const mer = readFileSync(merF, 'utf8')
    confereSecoes('mercado.md', mer, ['Resumo', 'Tamanho e demanda', 'Concorrentes', 'Preço e condições', 'Lacunas de posicionamento', 'Hipóteses de ângulo', 'Fontes'], erros)
    const hip = trecho(mer, 'Hipóteses de ângulo')
    const nConf = (hip.match(/Confiança:\s*(alta|media|média|baixa)/gi) || []).length
    const nEvid = (hip.match(/Evidência:/gi) || []).length
    const nDesc = (hip.match(/Descarta se:/gi) || []).length
    const nCons = (hip.match(/Consci[eê]ncia do p[uú]blico:\s*(n[aã]o sabe do problema|sabe do problema|compara solu[cç][oõ]es|compara marcas|pronto para comprar)/gi) || []).length
    if (nDesc < 5 || nCons < 5) erros.push(`mercado.md: cada uma das 5 hipoteses precisa de "Descarta se:" e "Consciência do público:" com um dos cinco niveis (achei ${nDesc} e ${nCons})`)
    if (!/mediana/i.test(trecho(mer, 'Preço e condições'))) erros.push('mercado.md: a secao Preço e condições precisa do minimo, da mediana e do maximo dos concorrentes diretos')
    if (nConf < 5 || nEvid < 5) erros.push(`mercado.md: Hipoteses de angulo pede 5 hipoteses, cada uma com "Evidência:" e "Confiança: alta|media|baixa" (achei ${nEvid} evidencias e ${nConf} confiancas)`)
    if (!/https?:\/\//.test(trecho(mer, 'Fontes'))) erros.push('mercado.md: a secao Fontes nao tem link')
    achadosLgpd(mer).filter((a) => a.tipo !== '@ de perfil').forEach((a) => erros.push(`mercado.md linha ${a.linha}: possivel dado pessoal (${a.tipo})`))
  }
  return conc
}

function conferirEstrategia(raiz, erros) {
  const f = join(raiz, 'negocio', 'estrategia.md')
  if (!existsSync(f)) { erros.push('estrategia.md: arquivo nao existe'); return }
  const t = readFileSync(f, 'utf8')
  confereSecoes('estrategia.md', t, ['Resumo', 'Tipo de negócio e por quê', 'Posicionamento', 'Ângulos priorizados', 'Oferta para o primeiro teste', 'O que não prometer', 'Fontes'], erros)
  const ang = trecho(t, 'Ângulos priorizados')
  for (const a of ['a01', 'a02', 'a03', 'a04', 'a05']) if (!new RegExp('\\b' + a + '\\b').test(ang)) erros.push(`estrategia.md: falta o angulo ${a}`)
  if ((ang.match(/Confiança:\s*(alta|media|média|baixa)/gi) || []).length < 5) erros.push('estrategia.md: cada angulo precisa de "Confiança: alta|media|baixa"')
  if (!/#\d+|mercado\.md/.test(ang)) erros.push('estrategia.md: os angulos precisam citar a evidencia (#n de voz-do-cliente.md ou linha de mercado.md)')
}

function diasEntre(a, b) { return Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 86400000) }

function conferirAnuncios(raiz, erros, avisos) {
  const p = join(raiz, 'pesquisa')
  const slugs = new Set(existsSync(join(p, 'concorrentes.csv')) ? lerCsv(readFileSync(join(p, 'concorrentes.csv'), 'utf8')).slice(1).map((l) => l[0]) : [])
  const an = confereCsv('anuncios.csv', join(p, 'anuncios.csv'), COL_ANUNCIOS, erros)
  an.forEach((a, i) => {
    const n = i + 2
    if (!['meta', 'google', 'tiktok'].includes(a.plataforma)) erros.push(`anuncios.csv linha ${n}: plataforma "${a.plataforma}"`)
    if (!['ads_library_search', 'chrome', 'google_transparency', 'tiktok_creative_center', 'apify'].includes(a.fonte)) erros.push(`anuncios.csv linha ${n}: fonte "${a.fonte}"`)
    if (slugs.size && !slugs.has(a.concorrente)) erros.push(`anuncios.csv linha ${n}: concorrente "${a.concorrente}" nao esta em concorrentes.csv`)
    if (!['sim', 'nao'].includes(a.ativo)) erros.push(`anuncios.csv linha ${n}: ativo "${a.ativo}"`)
    if (!['imagem', 'video', 'carrossel', 'colecao', 'texto', 'outro'].includes(a.formato)) erros.push(`anuncios.csv linha ${n}: formato "${a.formato}"`)
    if (!DATA.test(a.coletado_em)) erros.push(`anuncios.csv linha ${n}: coletado_em fora de AAAA-MM-DD`)
    if (a.data_inicio && DATA.test(a.data_inicio)) {
      const fim = a.data_fim && DATA.test(a.data_fim) ? a.data_fim : a.coletado_em
      if (DATA.test(fim)) {
        const d = diasEntre(a.data_inicio, fim)
        if (String(d) !== a.dias_no_ar && Math.abs(d - Number(a.dias_no_ar)) > 1) erros.push(`anuncios.csv linha ${n}: dias_no_ar ${a.dias_no_ar}, a conta da ${d}`)
      }
    } else erros.push(`anuncios.csv linha ${n}: data_inicio fora de AAAA-MM-DD`)
    if (a.ativo === 'sim' && a.data_fim) erros.push(`anuncios.csv linha ${n}: anuncio ativo nao tem data_fim`)
    if (!/^https?:\/\//.test(a.url_snapshot)) erros.push(`anuncios.csv linha ${n}: url_snapshot sem link`)
    if (/[?&](utm_|fbclid|gclid)/.test(a.url_destino)) erros.push(`anuncios.csv linha ${n}: url_destino com parametro de rastreio; tire`)
    achadosLgpd([a.texto_principal, a.titulo, a.descricao, a.observacoes].join(' ')).filter((x) => x.tipo !== '@ de perfil').forEach((x) => erros.push(`anuncios.csv linha ${n}: possivel dado pessoal (${x.tipo})`))
  })
  if (an.length && an.length < 10) avisos.push(`anuncios.csv: so ${an.length} anuncios. Com menos de 10 os padroes ficam fracos; considere /negocio:anuncios-apify.`)
  const mdF = join(p, 'anuncios.md')
  if (!existsSync(mdF)) erros.push('anuncios.md: arquivo nao existe')
  else {
    const md = readFileSync(mdF, 'utf8')
    confereSecoes('anuncios.md', md, ['Resumo', 'Ressalva sobre gasto não exibido', 'Por concorrente', 'Padrões por taxonomia', 'Anúncios mais longevos'], erros)
    const r = semAcento(trecho(md, 'Ressalva sobre gasto'))
    if (!/gasto/.test(r) || !/alcance/.test(r)) erros.push('anuncios.md: a ressalva precisa dizer que a biblioteca nao mostra gasto nem alcance')
    // Sem coleta (referencia.md da skill, secao 7): CSV so com o cabecalho e a secao "## Sem coleta" com o motivo.
    const semColeta = secoes(md).some((t) => t.startsWith('sem coleta'))
    const coletas = arquivosDe(join(p, 'coleta', 'anuncios'), (n) => n.endsWith('.yaml'))
    if (semColeta && an.length) erros.push(`anuncios.md: tem a secao "## Sem coleta", mas anuncios.csv tem ${an.length} anuncios. Tire a secao ou refaca a consolidacao.`)
    if (semColeta && !semAcento(trecho(md, 'Sem coleta')).replace(/\s/g, '')) erros.push('anuncios.md: a secao "## Sem coleta" precisa dizer o motivo e como coletar depois')
    if (!an.length && !semColeta && !coletas.length) erros.push('anuncios.csv sem nenhum anuncio e sem coleta em pesquisa/coleta/anuncios/. Se nao deu para coletar (sem Chrome, sem Meta Ads MCP e sem Apify), escreva a secao "## Sem coleta" em anuncios.md com o motivo (referencia.md da skill, secao 7).')
    if (!an.length) avisos.push(semColeta
      ? 'anuncios.csv sem anuncios (etapa sem coleta). Os proximos passos ficam sem os anuncios dos concorrentes. Para coletar: conecte o Chrome (/negocio:comecar chrome) ou digite /negocio:anuncios-apify, e depois /negocio:anuncios-concorrentes.'
      : 'anuncios.csv sem anuncios: nenhum concorrente tem anuncio ativo nas fontes consultadas.')
  }
}

// ---------- ficha (contratos 4.11 e 4.11.1, regra 9) ----------
// Leitura linha a linha, sem biblioteca de YAML: acha chave repetida no mesmo bloco (com o numero da linha),
// tab no recuo, @ ou dois-pontos fora de aspas, versao, os blocos do contrato e o campo anuncios.conta_anuncios.
const BLOCOS_FICHA = ['versao', 'preenchida_por', 'preenchida_em', 'caso_ficticio', 'negocio', 'ofertas', 'local', 'publico', 'diferenciais', 'provas', 'concorrentes_conhecidos', 'vendas', 'lancamento', 'recompra_por_ano', 'anuncios', 'verba', 'objetivo']
const BLOCOS_FICHA_OBRIGATORIOS = ['versao', 'negocio', 'ofertas', 'local', 'publico', 'vendas', 'lancamento', 'recompra_por_ano', 'anuncios', 'verba', 'objetivo']
function semComentario(v) {
  let aspas = null
  for (let i = 0; i < v.length; i++) {
    const c = v[i]
    if (aspas) { if (c === aspas) aspas = null }
    else if (c === '"' || c === "'") aspas = c
    else if (c === '#' && (i === 0 || /\s/.test(v[i - 1]))) return v.slice(0, i).trimEnd()
  }
  return v.trimEnd()
}
function lerFicha(texto) {
  const erros = [], avisos = []
  const pilha = [] // { col, chaves: Map(nome -> linha), caminho, ultima }
  const valores = {} // caminho -> { valor, linha }
  const topo = new Map()
  texto.split('\n').forEach((bruta, i) => {
    const n = i + 1
    const l = bruta.replace(/\r$/, '')
    if (!l.trim() || /^\s*#/.test(l)) return
    if (/^\s*\t/.test(l)) { erros.push(`linha ${n}: o recuo usa tab. Troque o tab por espaços (dois espaços por nível).`); return }
    const m = l.match(/^(\s*)(- +)?([A-Za-z_][A-Za-z0-9_]*)\s*:(\s+(.*))?$/)
    if (!m) {
      if (/^\s*- /.test(l)) return // item de lista sem chave (texto solto)
      if (/^\S/.test(l)) erros.push(`linha ${n}: não entendi a linha "${l.trim().slice(0, 60)}". Cada linha precisa de um nome, dois-pontos e a resposta.`)
      return
    }
    const recuo = m[1].length
    const item = Boolean(m[2])
    const col = item ? recuo + m[2].length : recuo
    const chave = m[3]
    const valor = semComentario(m[5] || '')
    if (item) {
      while (pilha.length && pilha[pilha.length - 1].col >= col) pilha.pop()
      const pai = pilha.length ? pilha[pilha.length - 1] : null
      pilha.push({ col, chaves: new Map(), caminho: (pai && pai.ultima ? pai.caminho + pai.ultima : '') + '[].', ultima: null })
    } else {
      while (pilha.length && pilha[pilha.length - 1].col > col) pilha.pop()
      const topoPilha = pilha.length ? pilha[pilha.length - 1] : null
      if (!topoPilha || topoPilha.col < col) {
        const pai = topoPilha
        if (pai && !pai.ultima) { erros.push(`linha ${n}: recuo fora do lugar em "${chave}". Confira os espaços no começo da linha.`); return }
        pilha.push({ col, chaves: new Map(), caminho: pai ? `${pai.caminho}${pai.ultima}.` : '', ultima: null })
      }
    }
    const atual = pilha[pilha.length - 1]
    if (atual.col !== col) { erros.push(`linha ${n}: recuo fora do lugar em "${chave}". Confira os espaços no começo da linha.`); return }
    const nome = `${atual.caminho}${chave}`
    if (atual.chaves.has(chave)) erros.push(`linha ${n}: "${nome}" aparece duas vezes no mesmo bloco (a primeira está na linha ${atual.chaves.get(chave)}). Deixe só uma: passe para a primeira o que estiver preenchido na repetida e apague a repetida.`)
    else atual.chaves.set(chave, n)
    atual.ultima = chave
    if (col === 0 && !topo.has(chave)) topo.set(chave, n)
    if (!(nome in valores)) valores[nome] = { valor, linha: n }
    if (/^[@`]/.test(valor)) erros.push(`linha ${n}: a resposta de "${chave}" começa com ${valor[0]}. Coloque a resposta entre aspas: ${chave}: "${valor}"`)
    else if (!/^["'[{|>]/.test(valor) && /:\s/.test(valor)) erros.push(`linha ${n}: a resposta de "${chave}" tem dois-pontos no meio. Coloque a resposta entre aspas: ${chave}: "${valor}"`)
  })
  return { erros, avisos, topo, valores }
}
function conferirFicha(raiz, erros, avisos) {
  const f = join(raiz, 'negocio', 'ficha.yaml')
  if (!existsSync(f)) { erros.push('ficha.yaml: arquivo não existe. Digite /negocio:comecar para criar a ficha.'); return }
  const r = lerFicha(readFileSync(f, 'utf8'))
  r.erros.forEach((x) => erros.push(`ficha.yaml ${x}`))
  const versao = r.valores.versao
  if (!versao) erros.push('ficha.yaml: falta a linha "versao: 1" no topo. Copie do modelo e não mude.')
  else if (versao.valor !== '1') erros.push(`ficha.yaml linha ${versao.linha}: versao ${versao.valor || '(vazia)'}. Este plugin só lê a versao 1; escreva "versao: 1".`)
  for (const b of BLOCOS_FICHA_OBRIGATORIOS) if (!r.topo.has(b)) erros.push(`ficha.yaml: falta o bloco "${b}:". Copie o bloco do modelo (skills/diagnostico/templates/ficha.yaml) e preencha.`)
  for (const [b, n] of r.topo) if (!BLOCOS_FICHA.includes(b)) avisos.push(`ficha.yaml linha ${n}: o bloco "${b}" não faz parte da ficha e vai ser ignorado.`)
  const conta = r.valores['anuncios.conta_anuncios']
  if (r.topo.has('anuncios') && !conta) erros.push('ficha.yaml: falta o campo "conta_anuncios:" dentro do bloco "anuncios:". Acrescente a linha, mesmo em branco.')
  else if (conta && conta.valor) {
    const v = conta.valor.replace(/^["']|["']$/g, '')
    if (!/^act_\d+$/.test(v)) erros.push(`ficha.yaml linha ${conta.linha}: conta_anuncios "${v}". Escreva act_ seguido só de números (aparece no Gerenciador de Anúncios), ou deixe em branco.`)
  }
}

function conferirBrief(raiz, erros, avisos) {
  const f = join(raiz, 'negocio', 'brief.yaml')
  if (!existsSync(f)) { erros.push('brief.yaml: arquivo nao existe'); return }
  const t = readFileSync(f, 'utf8')
  if (!/^versao:\s*1\s*$/m.test(t)) erros.push('brief.yaml: falta "versao: 1"')
  for (const k of ['gerado_por', 'gerado_em', 'fonte', 'negocio', 'ofertas', 'local', 'publico', 'historico', 'verba', 'objetivo', 'unit_economics', 'prontidao', 'pendencias']) if (!new RegExp('^' + k + ':', 'm').test(t)) erros.push(`brief.yaml: falta o bloco "${k}:"`)
  const tipo = (t.match(/^\s{2}tipo_negocio:\s*(\S*)/m) || [])[1]
  const PERFIS = ['infoproduto', 'servico-local-whatsapp', 'ecommerce', 'negocio-local-loja', 'b2b-lead', 'lancamento', 'null', '~', '']
  if (tipo === undefined) erros.push('brief.yaml: falta negocio.tipo_negocio')
  else if (!PERFIS.includes(tipo)) erros.push(`brief.yaml: tipo_negocio "${tipo}" fora dos seis perfis`)
  if (!/^\s{2}tipo_negocio_motivo:\s*\S/m.test(t)) erros.push('brief.yaml: falta negocio.tipo_negocio_motivo (a frase que o aluno le)')
  if (!/ficha_sha256:\s*"?[0-9a-f]{64}"?/.test(t)) avisos.push('brief.yaml: fonte.ficha_sha256 sem um sha256 valido; o piloto vai refazer o diagnostico')
  const num = (k) => { const m = t.match(new RegExp('^\\s{2}' + k + ':\\s*([0-9.]+)', 'm')); return m ? Number(m[1]) : null }
  const cx = num('cpa_break_even_caixa'), be = num('cpa_break_even'), te = num('cpa_teto'), od = num('orcamento_diario_max')
  const verba = (t.match(/^\s{2}mensal_atual:\s*([0-9.]+)/m) || [])[1]
  if (cx !== null) {
    const c = Math.round(cx * 100)
    if (be !== null && Math.abs(Math.round((c * FATOR) / 10000) - Math.round(be * 100)) > 1) erros.push(`brief.yaml: cpa_break_even ${be} nao bate com ${cx} x 0,8785`)
    if (te !== null && Math.abs(Math.round((c * 70) / 100) - Math.round(te * 100)) > 1) erros.push(`brief.yaml: cpa_teto ${te} nao bate com 70% de ${cx} (cpa_teto e dinheiro do bolso, contratos 1.2)`)
    if (/^\s{2}(cpa_teto_gerenciador|custo_conversa_teto|custo_conversa_break_even):/m.test(t)) erros.push('brief.yaml: cpa_teto_gerenciador e custo_conversa_* sao derivados e nao vao no brief (contratos 1.2); tire a linha')
  } else if (!/cpa_break_even_caixa:\s*(null|~)/.test(t)) erros.push('brief.yaml: falta unit_economics.cpa_break_even_caixa')
  if (od !== null && verba) {
    const esp = Math.round((Math.round(Number(verba) * 100) * FATOR) / 10000 / 30)
    if (Math.abs(esp - Math.round(od * 100)) > 1) erros.push(`brief.yaml: orcamento_diario_max ${od} nao bate com verba ${verba} x 0,8785 / 30`)
  }
  for (const m of t.matchAll(/^\s+margem_contribuicao:\s*([0-9.]+)/gm)) if (Number(m[1]) <= 0 || Number(m[1]) >= 1) erros.push(`brief.yaml: margem_contribuicao ${m[1]} fora de 0 a 1`)
  const tf = (t.match(/taxa_fechamento_percentual:\s*([0-9.]+)/) || [])[1]
  if (tf !== undefined && !(Number(tf) > 0 && Number(tf) <= 100)) erros.push(`brief.yaml: perfil_extra.servico.taxa_fechamento_percentual ${tf} fora de 0 a 100 (2 de 10 vira 20)`)
  if (/^\s{2}atende_no_local:\s*true/m.test(t) && !/^\s{2}raio_km:\s*\d+/m.test(t)) erros.push('brief.yaml: local.atende_no_local e true, mas local.raio_km esta vazio. Pergunte o raio ao aluno.')
  if (/^\s{2}tipo_negocio:\s*(servico-local-whatsapp|negocio-local-loja)\s*$/m.test(t) && !/^\s{2}atende_no_local:\s*(true|false)/m.test(t)) {
    const pend = t.slice(t.search(/^pendencias:/m))
    if (!/regi[aã]o|raio/i.test(pend)) erros.push('brief.yaml: local.atende_no_local esta vazio neste tipo de negocio e nao ha pendencia sobre a regiao. Pergunte ao aluno se atende numa regiao, ou registre a pendencia.')
    else avisos.push('brief.yaml: local.atende_no_local ainda vazio; a pendencia da regiao precisa de resposta antes do plano de campanha.')
  }
  conferirResponsavelTecnico(t, erros, avisos)
}

// negocio.responsavel_tecnico (contratos 4.1): obrigatorio nos conselhos de saude, na OAB e em imoveis (CRECI); sem ele, a pendencia.
const REGULADO_COM_RT = ['cfm', 'cfo', 'cfp', 'cfn', 'coffito', 'cfbm', 'cfmv', 'cff', 'saude_outros', 'oab', 'imoveis']
const CONSELHOS = ['crm', 'cro', 'crp', 'crn', 'crefito', 'crbm', 'crmv', 'crf', 'oab', 'creci', 'outro']
const vazioYaml = (v) => v === undefined || v === null || /^(null|~|""|'')?$/.test(String(v).trim())
function conferirResponsavelTecnico(t, erros, avisos) {
  const linhas = t.split('\n')
  const regulado = []
  const iReg = linhas.findIndex((l) => /^\s{2}regulado:/.test(l))
  if (iReg !== -1) {
    const lista = (linhas[iReg].match(/^\s{2}regulado:\s*\[([^\]]*)\]/) || [])[1]
    if (lista !== undefined) lista.split(',').map((x) => x.trim().replace(/^["']|["']$/g, '')).filter(Boolean).forEach((x) => regulado.push(x))
    else for (let k = iReg + 1; k < linhas.length && /^\s{4}- /.test(linhas[k]); k++) regulado.push(linhas[k].replace(/^\s{4}- /, '').replace(/\s+#.*$/, '').trim())
  }
  const iRt = linhas.findIndex((l) => /^\s{2}responsavel_tecnico:/.test(l))
  let rt = null
  if (iRt !== -1) {
    const resto = linhas[iRt].replace(/^\s{2}responsavel_tecnico:/, '').replace(/\s+#.*$/, '').trim()
    const campos = {}
    if (/^\{.*\}$/.test(resto)) {
      for (const par of resto.slice(1, -1).split(',')) { const [k, ...v] = par.split(':'); if (k && k.trim()) campos[k.trim()] = v.join(':').trim() }
    } else if (vazioYaml(resto)) {
      for (let k = iRt + 1; k < linhas.length && /^\s{4}\S/.test(linhas[k]); k++) {
        const m = linhas[k].match(/^\s{4}([a-z_]+):\s*(.*?)\s*(#.*)?$/)
        if (m) campos[m[1]] = m[2]
      }
    }
    const limpo = Object.fromEntries(Object.entries(campos).map(([k, v]) => [k, vazioYaml(v) ? null : String(v).replace(/^["']|["']$/g, '')]))
    if (Object.values(limpo).some((v) => v !== null)) rt = limpo
  } else avisos.push('brief.yaml: falta a linha negocio.responsavel_tecnico (use null quando o nicho nao pede)')
  if (rt) {
    if (rt.conselho !== null && rt.conselho !== undefined && !CONSELHOS.includes(String(rt.conselho).toLowerCase())) erros.push(`brief.yaml: responsavel_tecnico.conselho "${rt.conselho}" fora da lista (${CONSELHOS.join(', ')})`)
    if (rt.uf && !/^[A-Z]{2}$/.test(rt.uf)) erros.push(`brief.yaml: responsavel_tecnico.uf "${rt.uf}" precisa ser a sigla do estado em duas letras maiusculas`)
  }
  const pede = regulado.filter((r) => REGULADO_COM_RT.includes(r))
  if (!pede.length) return
  const falta = !rt ? ['nome', 'conselho', 'numero', 'uf'] : ['nome', 'conselho', 'numero', 'uf'].filter((k) => !rt[k])
  if (!falta.length) return
  const iPend = t.search(/^pendencias:/m)
  const pend = iPend === -1 ? '' : t.slice(iPend)
  const temPendencia = /respons[aá]vel t[eé]cnico|registro (no|do) conselho|n[uú]mero do (registro|CR[A-Z]*|OAB)|\b(CRM|CRO|CRP|CRN|CREFITO|CRBM|CRMV|CRF|OAB|CRECI)\b/i.test(pend)
  if (!temPendencia) erros.push(`brief.yaml: negocio.regulado tem ${pede.join(', ')}, que pede o responsavel tecnico, e faltam ${falta.join(', ')} em negocio.responsavel_tecnico sem pendencia. Pergunte ao aluno quem assina o anuncio (nome, conselho, numero e UF do registro) ou registre a pendencia.`)
  else avisos.push(`brief.yaml: responsavel tecnico incompleto (${falta.join(', ')}); a copy so sai aprovada depois da resposta do aluno.`)
}

function conferirTeto(raiz, erros) {
  const f = join(raiz, 'config', 'teto.json')
  if (!existsSync(f)) { erros.push('teto.json: arquivo nao existe'); return }
  let j
  try { j = JSON.parse(readFileSync(f, 'utf8')) } catch { erros.push('teto.json: nao abre como JSON'); return }
  if (j.versao !== 1) erros.push('teto.json: versao precisa ser 1')
  if (j.unidade !== 'centavos') erros.push('teto.json: unidade precisa ser "centavos"')
  for (const k of ['orcamento_diario_max', 'orcamento_total_max', 'cpa_teto', 'cpa_break_even']) if (!Number.isInteger(j[k])) erros.push(`teto.json: ${k} precisa ser inteiro em centavos`)
  if (!['treino', 'real'].includes(j.tipo_conta)) erros.push('teto.json: tipo_conta precisa ser treino ou real')
  if ((j.tipo_conta === 'treino' && j.prefixo !== 'TREINO-') || (j.tipo_conta === 'real' && j.prefixo !== 'AI-')) erros.push('teto.json: prefixo nao combina com tipo_conta (TREINO- com treino, AI- com real)')
  if (j.conta !== null && !/^act_\d+$/.test(String(j.conta))) erros.push('teto.json: conta precisa ser act_<numeros> ou null')
  if (j.confirmado_por_humano !== true) erros.push('teto.json: confirmado_por_humano nao e true; o aluno ainda nao disse "sim"')
  if (j.caso_ficticio !== undefined && typeof j.caso_ficticio !== 'boolean') erros.push('teto.json: caso_ficticio precisa ser true ou false')
  // Copias do brief (contratos 4.2): cpa_teto e cpa_break_even em centavos, ate 1 centavo de diferenca; caso_ficticio igual
  const fb = join(raiz, 'negocio', 'brief.yaml')
  if (!existsSync(fb)) { erros.push('teto.json: nao achei negocio/brief.yaml para conferir cpa_teto, cpa_break_even e caso_ficticio. O teto sai do diagnostico; rode /negocio:diagnostico.'); return }
  const b = readFileSync(fb, 'utf8')
  const ue = b.slice(Math.max(0, b.search(/^unit_economics:/m)))
  const doBrief = (k) => { const m = ue.match(new RegExp('^\\s{2}' + k + ':\\s*([0-9.]+)', 'm')); return m ? Math.round(Number(m[1]) * 100) : null }
  for (const k of ['cpa_teto', 'cpa_break_even']) {
    const v = doBrief(k)
    if (v === null) erros.push(`teto.json: o brief nao tem unit_economics.${k}; sem as contas do diagnostico, o teto nao sai`)
    else if (Number.isInteger(j[k]) && Math.abs(j[k] - v) > 1) erros.push(`teto.json: ${k} ${j[k]} (${reais(j[k])}) nao bate com o brief: unit_economics.${k} ${(v / 100).toFixed(2)} vira ${v} centavos. Copie do brief, vezes 100.`)
  }
  const ficB = /^caso_ficticio:\s*true\s*$/m.test(b)
  if (j.caso_ficticio === undefined && ficB) erros.push('teto.json: falta "caso_ficticio": true; o brief e de caso ficticio')
  else if (j.caso_ficticio !== undefined && j.caso_ficticio !== ficB) erros.push(`teto.json: caso_ficticio ${j.caso_ficticio} nao bate com o brief (${ficB}). Copie do brief.`)
}

function cmdConferir(o) {
  const cwd = pastaProjeto(o)
  let raiz
  if (o.raiz) raiz = resolve(cwd, o.raiz)
  else { const r = raizCliente(cwd); if (!r.ok) sair(1, json(r)); raiz = join(cwd, r.raiz) }
  const alvo = o._[0]
  const erros = [], avisos = []
  if (alvo === 'brief') { conferirBrief(raiz, erros, avisos) }
  else if (alvo === 'ficha') conferirFicha(raiz, erros, avisos)
  else if (alvo === 'teto') conferirTeto(raiz, erros)
  else if (alvo === 'pesquisa') conferirPesquisa(raiz, erros, avisos)
  else if (alvo === 'estrategia') conferirEstrategia(raiz, erros)
  else if (alvo === 'anuncios') conferirAnuncios(raiz, erros, avisos)
  else sair(2, 'Uso: conferir ficha|brief|teto|pesquisa|estrategia|anuncios [--raiz fabrica]')
  sair(erros.length ? 1 : 0, json({ ok: erros.length === 0, alvo, raiz: relative(cwd, raiz) || '.', erros, avisos }))
}

// ---------- custo (contratos 4.10) ----------
// Servico pago (apify, higgsfield): grava so cotacao recusada (--aprovado nao) e gasto. A aprovacao nunca sai daqui:
// ela e gravada pelo hook aprovacao-apify.mjs a partir da resposta do aluno no AskUserQuestion.
function cmdCusto(o) {
  const cwd = pastaProjeto(o)
  const r = raizCliente(cwd)
  if (!r.ok) sair(1, json(r))
  if (!o.skill) sair(1, json({ ok: false, erro: 'Falta --skill <plugin>:<skill>' }))
  const servico = o.servico || 'claude'
  if (!['claude', 'apify', 'higgsfield'].includes(servico)) sair(1, json({ ok: false, erro: 'servico precisa ser claude, apify ou higgsfield' }))
  const tipo = o.tipo || (servico === 'claude' ? 'estimativa' : null)
  if (!['estimativa', 'cotacao', 'gasto'].includes(tipo)) sair(1, json({ ok: false, erro: 'tipo precisa ser estimativa, cotacao ou gasto' }))
  const intOuNull = (v) => (v === undefined || v === true || v === '' || v === 'null' ? null : Number.isFinite(Number(v)) ? Math.round(Number(v)) : null)
  const numOuNull = (v) => (v === undefined || v === true || v === '' || v === 'null' ? null : Number.isFinite(Number(v)) ? Number(v) : null)
  const linha = { versao: 1, ts: agoraIso(), skill: o.skill, etapa: o.etapa && o.etapa !== true ? o.etapa : null, servico, tipo }
  const f = join(cwd, r.raiz, 'logs', 'custos.jsonl')
  if (servico === 'claude') {
    Object.assign(linha, {
      agente: o.agente || null, modelo: o.modelo || null, chamadas: intOuNull(o.chamadas) ?? 1,
      tokens_entrada: intOuNull(o['tokens-entrada']), tokens_saida: intOuNull(o['tokens-saida']), tokens_total: intOuNull(o.tokens),
      valor: numOuNull(o.valor), moeda: 'USD', fonte_estimativa: ['resultado_do_agente', 'contagem_aproximada', 'desconhecida'].includes(o.fonte) ? o.fonte : 'desconhecida'
    })
  } else {
    if (o.aprovado === 'sim' || o.aprovado === true) sair(1, json({ ok: false, erro: 'Este script nao grava aprovacao. A aprovacao sai so da resposta do aluno na pergunta da cotacao (hook aprovacao-apify). Para cotar o Apify, use: fabrica.mjs cotacao-apify.' }))
    if (tipo === 'cotacao' && o.aprovado !== 'nao') sair(1, json({ ok: false, erro: 'Para cotar o Apify, use fabrica.mjs cotacao-apify. Aqui so se grava a cotacao recusada (--aprovado nao).' }))
    const lote = o.lote && o.lote !== true ? String(o.lote) : null
    if (tipo === 'gasto') {
      if (!lote) sair(1, json({ ok: false, erro: 'Gasto sem --lote. Use o lote da cotacao aprovada (contratos 4.10).' }))
      const agora = Date.now()
      const custos = lerJsonl(f)
      const aprovada = custos.some((j) => j.servico === servico && j.tipo === 'cotacao' && j.lote === lote && j.aprovado_pelo_aluno === true && j.aprovado_por && agora - Date.parse(j.ts) <= 3 * 3600000)
      if (!aprovada) sair(1, json({ ok: false, erro: `Gasto de ${servico} sem cotacao aprovada pelo aluno no lote ${lote} nas ultimas 3 horas. Isso e erro da skill (contratos 4.10).` }))
      if (custos.some((j) => j.servico === servico && j.tipo === 'gasto' && j.lote === lote)) sair(1, json({ ok: false, erro: `O lote ${lote} ja tem gasto registrado.` }))
    }
    Object.assign(linha, { creditos: intOuNull(o.creditos), valor: numOuNull(o.valor), moeda: o.moeda || null, quantidade: intOuNull(o.quantidade), aprovado_pelo_aluno: tipo === 'cotacao' ? false : null, aprovado_por: tipo === 'cotacao' ? 'aluno:recusou' : null, teto_lote: intOuNull(o['teto-lote']), lote, run_id: o['run-id'] && o['run-id'] !== true ? o['run-id'] : null })
  }
  mkdirSync(join(cwd, r.raiz, 'logs'), { recursive: true })
  appendFileSync(f, JSON.stringify(linha) + '\n')
  sair(0, json({ ok: true, arquivo: `${r.raiz}/logs/custos.jsonl`, linha }))
}

// ---------- cotacao-apify (contratos 4.10) ----------
// Grava a cotacao como PENDENTE e devolve a pergunta exata para o AskUserQuestion. Nunca aprova.
// Uso: node fabrica.mjs cotacao-apify --pedido -   (JSON na entrada padrao)
// pedido: {"actor":"apify/facebook-ads-scraper","urls":["https://www.facebook.com/ads/library/?..."],"quantidade":200,"valor":1.50}
function cmdCotacaoApify(o) {
  const cwd = pastaProjeto(o)
  const r = raizCliente(cwd)
  if (!r.ok) sair(1, json(r))
  let p
  try { p = JSON.parse(readFileSync(o.pedido === '-' || o.pedido === undefined || o.pedido === true ? 0 : o.pedido, 'utf8')) } catch { sair(1, json({ ok: false, erro: 'Pedido ilegivel. Mande o JSON {actor, urls, quantidade, valor} pela entrada padrao.' })) }
  const q = Number(p && p.quantidade), valor = Math.round(Number(p && p.valor) * 100)
  if (!p || typeof p.actor !== 'string' || !Array.isArray(p.urls) || !p.urls.length || p.urls.some((u) => typeof u !== 'string' || !/^https:\/\//.test(u))) sair(1, json({ ok: false, erro: 'O pedido precisa de actor e de uma lista urls com enderecos https.' }))
  if (!Number.isInteger(q) || q < 1 || q > 300) sair(1, json({ ok: false, erro: 'quantidade precisa ser inteiro de 1 a 300.' }))
  if (!Number.isInteger(valor) || valor <= 0) sair(1, json({ ok: false, erro: 'valor precisa ser o custo estimado em dolares, maior que zero.' }))
  let teto
  try { teto = JSON.parse(readFileSync(join(cwd, r.raiz, 'config', 'teto.json'), 'utf8')) } catch { sair(1, json({ ok: false, erro: 'Sem config/teto.json. Digite /negocio:diagnostico teto.' })) }
  const ex = teto.apify && teto.apify.usd_centavos_max_execucao, mesMax = teto.apify && teto.apify.usd_centavos_max_mes
  if (teto.confirmado_por_humano !== true || !Number.isInteger(ex) || ex <= 0 || !Number.isInteger(mesMax) || mesMax <= 0) sair(1, json({ ok: false, erro: 'O Apify esta desligado ou o teto nao foi confirmado. Digite /negocio:diagnostico teto.' }))
  const f = join(cwd, r.raiz, 'logs', 'custos.jsonl')
  const custos = lerJsonl(f)
  const agora = agoraIso(), mes = agora.slice(0, 7), hoje = agora.slice(0, 10)
  const gastoMes = custos.filter((c) => c.servico === 'apify' && c.tipo === 'gasto' && String(c.ts || '').slice(0, 7) === mes).reduce((s, c) => s + Math.round(Number(c.valor || 0) * 100), 0)
  if (valor > ex || gastoMes + valor > mesMax) sair(1, json({ ok: false, cabe_na_execucao: valor <= ex, cabe_no_mes: gastoMes + valor <= mesMax, valor_usd: valor / 100, teto_execucao_usd: ex / 100, restante_mes_usd: Math.max(0, mesMax - gastoMes) / 100, erro: 'A cotacao passa do teto. Reduza a quantidade e cote de novo. Nao pergunte ao aluno.' }))
  const n = custos.filter((c) => c.servico === 'apify' && c.tipo === 'cotacao' && String(c.lote || '').startsWith(hoje + '-')).map((c) => Number(String(c.lote).split('-').pop()) || 0).reduce((m, x) => Math.max(m, x), 0) + 1
  const lote = `${hoje}-${n}`
  const hash = hashPedidoApify(p.actor, p.urls, q)
  const linha = { versao: 1, ts: agora, skill: 'negocio:anuncios-apify', etapa: null, servico: 'apify', tipo: 'cotacao', creditos: null, valor: valor / 100, moeda: 'USD', quantidade: q, aprovado_pelo_aluno: false, aprovado_por: null, teto_lote: null, lote, hash_lote: hash, run_id: null }
  mkdirSync(join(cwd, r.raiz, 'logs'), { recursive: true })
  appendFileSync(f, JSON.stringify(linha) + '\n')
  const pergunta = `Rodar a coleta ${lote} (${hash.slice(0, 8)}) de até ${q} anúncios por até US$ ${(valor / 100).toFixed(2)}?`
  if (!PERGUNTA_APIFY.test(pergunta)) sair(2, json({ ok: false, erro: 'Falha interna ao montar a pergunta.' }))
  sair(0, json({ ok: true, lote, hash8: hash.slice(0, 8), quantidade: q, valor_usd: valor / 100, teto_execucao_usd: ex / 100, restante_mes_depois_usd: (mesMax - gastoMes - valor) / 100, pergunta, opcoes: [SIM_APIFY, 'Não'], aprovador: APROVADOR }))
}

// ---------- main ----------
const [cmd, ...resto] = process.argv.slice(2)
const o = args(resto)
try {
  if (cmd === 'raiz') cmdRaiz(o)
  else if (cmd === 'iniciar') cmdIniciar(o)
  else if (cmd === 'contas') cmdContas(o)
  else if (cmd === 'comparar-teto') cmdCompararTeto(o)
  else if (cmd === 'sha256') cmdSha(o)
  else if (cmd === 'conferir') cmdConferir(o)
  else if (cmd === 'custo') cmdCusto(o)
  else if (cmd === 'cotacao-apify') cmdCotacaoApify(o)
  else if (cmd === 'lgpd') cmdLgpd(o)
  else sair(2, 'Uso: node fabrica.mjs raiz|iniciar [--exemplo]|contas --preco P --margem-percentual M [--verba V] [--tipo-negocio T]|comparar-teto --diario C --total C ...|sha256 <arquivo>|conferir <alvo>|custo --skill S ...|cotacao-apify --pedido -|lgpd <arquivo>')
} catch (e) {
  sair(2, json({ ok: false, erro: 'Falha inesperada no script: ' + (e && e.message ? e.message : String(e)) }))
}

