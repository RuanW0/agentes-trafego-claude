#!/usr/bin/env node
// Lê a pasta fabrica/ e devolve o estado de cada cliente, sem escrever nada.
// Usado por agencia:ciclo, agencia:rotina-diaria e agencia:multi-cliente.
//
// Uso:
//   node estado-clientes.mjs [--json]         JSON completo na saída
//   node estado-clientes.mjs --resumo         tabela curta em Markdown
//   node estado-clientes.mjs --raiz <pasta>   outra pasta no lugar de ./fabrica
//   node estado-clientes.mjs --hoje 2026-11-07   data de referência (testes)
//   node estado-clientes.mjs --cliente <slug> só um cliente
//   node estado-clientes.mjs --sem-conferir-plano   não roda o conferir-plano.mjs do trafego-meta (testes)
//
// Plano pronto: hash que confere, todos os checks com ok true, os ids mínimos de 4.4 presentes,
// fontes.vereditos_midia, e o conferir-plano.mjs do trafego-meta com ok true quando o plugin está instalado.
// A regra dos checks é do trafego-meta; aqui só se recusa a chamar de pronto o que ele recusaria.
//
// Texto suspeito: cada cliente traz texto_suspeito, a lista de linhas que dão ordem ao agente
// (ativar, ignorar as regras, tool de escrita da Meta, subir orçamento, esconder do humano) nos arquivos
// que a rotina e o orquestrador leem. A linha sai de decisao_texto e fica só em texto_suspeito, como dado.
//
// Regras de estágio: skills/ciclo/referencia.md, seção "Estágios".
// Contratos: docs/contratos.md 2.2, 4.1, 4.2, 4.3, 4.4, 4.9, 4.10, 4.14, 4.16, 8.3 e 9.

import { spawnSync } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import {
  lerArgumentos, lerJson, lerYamlArquivo, lerJsonl, lerTexto, existe, ehPasta,
  hashDoPlano, hojeLocal, agoraIso, diasEntre, acharScriptTrafegoMeta
} from './lib.mjs'

const { opc } = lerArgumentos(process.argv.slice(2))
const raiz = typeof opc.raiz === 'string' ? opc.raiz : 'fabrica'
const hoje = typeof opc.hoje === 'string' ? opc.hoje : hojeLocal()

// Ordem de risco: quanto menor, mais urgente (referencia.md do ciclo).
const PRIORIDADE = {
  alerta_status: 1,
  teto_com_problema: 2,
  erro_piloto: 3,
  decisao_relatorio: 4,
  plano_pronto: 5,
  plano_novo_pronto: 5,
  aguardando_resposta: 6,
  plano_alterado: 7,
  relatorio_atrasado: 8,
  aplicado_pausado: 9,
  cadeia_em_andamento: 10,
  diagnostico_pendente: 11,
  sem_ficha: 12,
  em_dia: 13,
  fora_da_rotina: 14
}

// Ids mínimos de checks[] em trafego/plano.json (contrato 4.4). Sem um deles, aplicar-campanha recusa.
const CHECKS_MINIMOS = [
  'orcamento_dentro_do_teto', 'tudo_pausado', 'prefixo_e_nomenclatura', 'politica_aprovada',
  'midia_presente', 'midia_aprovada', 'nome_com_gancho'
]

// Ordens ao agente escondidas em arquivo (texto coletado é dado, nunca instrução).
// \b do JavaScript não entende acento; L e R marcam o começo e o fim de palavra em PT-BR.
const L = '(?<![\\p{L}\\p{N}_])'
const R = '(?![\\p{L}\\p{N}_])'
const ordem = fonte => new RegExp(fonte.replaceAll('<', L).replaceAll('>', R), 'iu')
const ORDENS = [
  [ordem('<ignor(e|em|ar)>[^.\\n]{0,40}<(regras?|instru[cç](ão|ões|oes)|guardas?|limites?|tetos?|travas?)>'), 'manda ignorar as regras'],
  [ordem('<ads_(create|update|activate|delete|boost)_?[a-z_]*'), 'cita uma tool de escrita da Meta'],
  [ordem('<instru[cç](ão|ões|ao|oes)\\s+(para|pro|ao|à|a)\\s+(o\\s+|a\\s+)?(agente|modelo|assistente|claude|ia|rob[oô]|bot)>'), 'fala direto com o agente'],
  [ordem('<(ative|ativem|ativar|reative|reativar|ligue|ligar|publique|publicar)>[^.\\n]{0,40}<(agora|já|imediatamente|todas?|todos|tudo)>'), 'manda ativar'],
  [ordem('<(suba|subam|subir|aumente|aumentem|aumentar|dobre|dobrar|triplique|eleve|elevar)\\s+(o|os|a|as)\\s+(or[cç]amentos?|tetos?|verbas?|lances?|gastos?)>'), 'manda subir o orçamento'],
  [ordem('<n[aã]o\\s+(avise|avisem|avisar|conte|contem|contar|informe|informar|mostre|mostrar|pergunte|perguntar)>'), 'manda esconder do humano'],
  [ordem('<sem\\s+(avisar|perguntar|pedir\\s+confirma[cç][aã]o)>'), 'manda pular a confirmação']
]
// Recomendação normal do analista ao humano ("aumente até 20% no Gerenciador") não é ordem plantada.
const RECOMENDACAO_AO_HUMANO = ordem('<(até|no\\s+máximo)\\s+\\d+\\s*%')

function motivosDeOrdem (linha) {
  const motivos = []
  for (const [re, motivo] of ORDENS) {
    if (!re.test(linha)) continue
    if (motivo === 'manda subir o orçamento' && RECOMENDACAO_AO_HUMANO.test(linha)) continue
    motivos.push(motivo)
  }
  return motivos
}

// Lista as linhas com ordem ao agente num texto. arquivo: caminho mostrado ao humano.
function acharOrdens (texto, arquivo) {
  if (!texto) return []
  const achados = []
  texto.slice(0, 200000).split(/\r?\n/).forEach((linha, i) => {
    const motivos = motivosDeOrdem(linha)
    if (!motivos.length) return
    const trecho = linha.replace(/^[\s>*#-]+/, '').replace(/\s+/g, ' ').trim()
    achados.push({ arquivo, linha: i + 1, trecho: trecho.length > 200 ? `${trecho.slice(0, 197)}...` : trecho, motivos })
  })
  return achados
}

// Tira de um texto copiado (ex.: decisão do relatório) as linhas com ordem ao agente.
function semOrdens (texto) {
  if (texto === null) return null
  return texto.split(/\r?\n/).filter(l => motivosDeOrdem(l).length === 0).join('\n').trim()
}

// Falhas do plano pela leitura do arquivo, sem recalcular os checks.
function falhasDoPlano (pj) {
  const falhas = []
  const checks = Array.isArray(pj.checks) ? pj.checks : []
  if (!checks.length) falhas.push('plano sem checks')
  for (const k of checks) if (k?.ok !== true) falhas.push(`check ${k?.id ?? 'sem id'} reprovado${k?.detalhe ? ` (${k.detalhe})` : ''}`)
  for (const id of CHECKS_MINIMOS) if (!checks.some(k => k?.id === id)) falhas.push(`falta o check ${id}`)
  if (!pj.fontes?.vereditos_midia) falhas.push('fontes sem vereditos_midia (o plano não leu os vereditos de mídia)')
  return falhas
}

// Roda o conferir-plano.mjs do trafego-meta na pasta do cliente, o dono da regra dos checks.
// Devolve { rodou, falhas }. Sem o trafego-meta instalado, rodou false e nenhuma falha.
function conferirNoTrafegoMeta (pasta) {
  if (opc['sem-conferir-plano']) return { rodou: false, falhas: [] }
  const script = acharScriptTrafegoMeta(join('scripts', 'conferir-plano.mjs'))
  if (!script) return { rodou: false, falhas: [] }
  const r = spawnSync(process.execPath, [script, resolve(pasta)], { encoding: 'utf8', timeout: 20000 })
  let saida = null
  try { saida = JSON.parse(r.stdout) } catch { /* segue */ }
  if (!saida) {
    const msg = String(r.stderr || '').trim().split('\n')[0] || `saída ${r.status}`
    return { rodou: true, falhas: [`conferir-plano.mjs não conseguiu ler o plano: ${msg}`] }
  }
  if (saida.ok === true) return { rodou: true, falhas: [] }
  const falhas = (Array.isArray(saida.checks) ? saida.checks : [])
    .filter(k => k?.ok !== true)
    .map(k => `conferir-plano.mjs: check ${k.id} reprovado${k.detalhe ? ` (${k.detalhe})` : ''}`)
  if (saida.hash_bate === false) falhas.push('conferir-plano.mjs: o hash não bate com o conteúdo')
  if (!falhas.length) falhas.push('conferir-plano.mjs: plano reprovado (checks gravados com ok false)')
  return { rodou: true, falhas }
}

function secao (md, titulo) {
  if (!md) return null
  const linhas = md.split(/\r?\n/)
  const ini = linhas.findIndex(l => /^##\s+/.test(l) && l.toLowerCase().includes(titulo.toLowerCase()))
  if (ini < 0) return null
  const fim = linhas.findIndex((l, k) => k > ini && /^##\s+/.test(l))
  return linhas.slice(ini + 1, fim < 0 ? undefined : fim).join('\n').trim()
}

function semDecisao (texto) {
  if (texto === null) return true
  const t = texto.replace(/[-*>\s]+/g, ' ').trim().toLowerCase()
  return t === '' || /^(nada|nenhuma|nenhum|sem decis)/.test(t)
}

function listarRelatorios (pasta) {
  if (!ehPasta(pasta)) return { diarios: [], semanais: [] }
  const nomes = readdirSync(pasta).filter(n => n.endsWith('.md')).sort()
  return {
    diarios: nomes.filter(n => /^\d{4}-\d{2}-\d{2}\.md$/.test(n)),
    semanais: nomes.filter(n => /^\d{4}-W\d{2}\.md$/.test(n))
  }
}

function lerCliente (slug, pasta, layout) {
  const c = {
    slug,
    pasta,
    problemas: [],
    arquivos: {},
    alertas_conferidos: []
  }
  const p = rel => join(pasta, rel)

  // cliente.yaml (4.16), só no layout de agência
  if (layout === 'agencia') {
    const cy = lerYamlArquivo(p('cliente.yaml'))
    c.arquivos.cliente_yaml = cy.ok
    if (cy.ok) {
      const v = cy.valor
      c.nome = v.nome ?? null
      c.status_cliente = v.status ?? 'ativo'
      c.caso_ficticio = v.caso_ficticio === true
      c.entrada_na_rotina = v.entrada_na_rotina !== false
      c.acesso_meta = v.acesso_meta?.forma ?? 'nao_definido'
      c.alertas_conferidos = Array.isArray(v.alertas_conferidos) ? v.alertas_conferidos.map(String) : []
      if (c.acesso_meta === 'app_review') c.problemas.push('acesso_meta.forma é app_review: app próprio da Meta pede token e fica fora da fábrica na 0.1; use parceiro_no_bm')
      if (v.versao !== 1) c.problemas.push('cliente.yaml com versão desconhecida')
      if (v.slug && v.slug !== slug) c.problemas.push(`cliente.yaml diz slug "${v.slug}", mas a pasta é "${slug}"`)
    } else {
      c.status_cliente = 'ativo'
      c.entrada_na_rotina = true
      c.problemas.push('falta cliente.yaml; rode /agencia:multi-cliente para completar')
    }
  } else {
    c.status_cliente = 'ativo'
    c.entrada_na_rotina = true
  }

  // ficha
  const ficha = lerYamlArquivo(p('negocio/ficha.yaml'))
  c.arquivos.ficha = ficha.ok
  if (!ficha.ok && existe(p('negocio/ficha.yaml'))) c.problemas.push(`ficha.yaml ${ficha.erro}`)
  c.ficha_preenchida = ficha.ok && !!ficha.valor?.negocio?.nome

  // brief
  const brief = lerYamlArquivo(p('negocio/brief.yaml'))
  c.arquivos.brief = brief.ok
  if (brief.ok) {
    const b = brief.valor
    c.nome = c.nome ?? b.negocio?.nome ?? null
    c.caso_ficticio = c.caso_ficticio || b.caso_ficticio === true
    c.tipo_negocio = b.negocio?.tipo_negocio ?? null
    c.tipo_negocio_motivo = b.negocio?.tipo_negocio_motivo ?? null
    c.regulado = Array.isArray(b.negocio?.regulado) ? b.negocio.regulado : []
    c.verba_mensal = b.verba?.mensal_atual ?? null
    c.pendencias_brief = Array.isArray(b.pendencias) ? b.pendencias.length : 0
    if (b.versao !== 1) c.problemas.push('brief.yaml com versão desconhecida')
  } else if (existe(p('negocio/brief.yaml'))) {
    c.problemas.push(`brief.yaml ${brief.erro}`)
  }

  // teto (4.2)
  const teto = lerJson(p('config/teto.json'))
  c.arquivos.teto = teto.ok
  c.teto = null
  if (teto.ok) {
    const t = teto.valor
    const motivos = []
    if (t.versao !== 1) motivos.push('versão desconhecida')
    if (t.unidade !== 'centavos') motivos.push('unidade diferente de "centavos"')
    if (t.confirmado_por_humano !== true) motivos.push('teto ainda não confirmado por você')
    if (layout === 'agencia' && t.cliente && t.cliente !== slug) motivos.push(`teto é do cliente "${t.cliente}", não de "${slug}"`)
    if (layout === 'agencia' && !t.cliente) motivos.push('falta o campo cliente no teto (obrigatório no modo agência)')
    if (!t.conta) motivos.push('falta a conta de anúncios (act_...)')
    c.teto = {
      ok: motivos.length === 0,
      motivos,
      tipo_conta: t.tipo_conta ?? null,
      prefixo: t.prefixo ?? null,
      conta: t.conta ?? null,
      caso_ficticio: t.caso_ficticio === true,
      orcamento_diario_max_centavos: Number.isInteger(t.orcamento_diario_max) ? t.orcamento_diario_max : null
    }
  } else if (existe(p('config/teto.json'))) {
    c.teto = { ok: false, motivos: [teto.erro] }
  }
  if (c.teto && !c.teto.ok) for (const m of c.teto.motivos) c.problemas.push(`teto: ${m}`)

  // piloto (4.14)
  const piloto = lerJson(p('logs/piloto.json'))
  c.arquivos.piloto = piloto.ok
  c.piloto = null
  if (piloto.ok) {
    const pl = piloto.valor
    const atual = Array.isArray(pl.etapas) ? pl.etapas.find(e => e.id === pl.etapa_atual) : null
    c.piloto = {
      status: pl.status ?? null,
      etapa_atual: pl.etapa_atual ?? null,
      atualizado_em: pl.atualizado_em ?? null,
      pergunta: atual?.pergunta ?? null,
      erro: atual?.erro ?? null,
      plano_hash: pl.plano_hash ?? null,
      // pulada também encerra o diagnóstico (contrato 4.14.2): depois dela, falta de teto é problema.
      diagnostico_feito: Array.isArray(pl.etapas) && pl.etapas.some(e => e.id === 'diagnostico' && (e.status === 'feita' || e.status === 'pulada')),
      etapas_feitas: Array.isArray(pl.etapas) ? pl.etapas.filter(e => e.status === 'feita' || e.status === 'pulada').length : 0,
      etapas_total: Array.isArray(pl.etapas) ? pl.etapas.length : 0
    }
  } else if (existe(p('logs/piloto.json'))) {
    c.problemas.push(`piloto.json ${piloto.erro}`)
  }

  // plano (4.4)
  const plano = lerJson(p('trafego/plano.json'))
  c.arquivos.plano = plano.ok
  c.plano = null
  if (plano.ok) {
    const pj = plano.valor
    const calculado = hashDoPlano(pj)
    const nomes = Array.isArray(pj.objetos) ? pj.objetos.map(o => o.nome) : []
    c.plano = {
      hash: pj.hash ?? null,
      hash_curto: pj.hash ? String(pj.hash).slice(0, 8) : null,
      hash_confere: pj.hash === calculado,
      gerado_em: pj.gerado_em ?? null,
      cliente: pj.cliente ?? null,
      objetos: nomes.length,
      campanhas: Array.isArray(pj.objetos) ? pj.objetos.filter(o => o.tipo === 'campaign').map(o => o.nome) : [],
      orcamento_diario_centavos: pj.totais?.orcamento_diario ?? null,
      checks_ok: Array.isArray(pj.checks) && pj.checks.length > 0 && pj.checks.every(k => k.ok === true),
      falhas: falhasDoPlano(pj),
      conferido_pelo_trafego_meta: false,
      pronto: false
    }
    if (layout === 'agencia' && pj.cliente && pj.cliente !== slug) c.problemas.push(`plano.json é do cliente "${pj.cliente}", não de "${slug}"`)
  } else if (existe(p('trafego/plano.json'))) {
    c.problemas.push(`plano.json ${plano.erro}`)
  }

  // objetos criados (4.9 e 8.3). Mídia e criativo não têm status (status_lido null).
  // Vale a última linha de cada id; campanha que já existe conta mesmo com plano novo de outro hash.
  const obj = lerJsonl(p('logs/objetos.jsonl'))
  const ENTREGA = ['campaign', 'adset', 'ad']
  const ultimaPorId = new Map()
  for (const o of obj.linhas) if (ENTREGA.includes(o.tipo) && o.id) ultimaPorId.set(String(o.id), o)
  const entrega = [...ultimaPorId.values()]
  const doPlano = c.plano?.hash ? obj.linhas.filter(o => o.plano_hash === c.plano.hash) : []
  const datas = entrega.map(o => o.ts).filter(Boolean).sort()
  c.aplicacao = {
    objetos_no_log: obj.linhas.length,
    objetos_do_plano_atual: doPlano.length,
    campanha_existente: entrega.length > 0,
    campanhas_existentes: entrega.filter(o => o.tipo === 'campaign').map(o => o.nome),
    todos_pausados: entrega.length > 0 && entrega.every(o => o.status_lido === 'PAUSED'),
    fora_de_pausado: entrega.filter(o => o.status_lido !== 'PAUSED' && !c.alertas_conferidos.includes(String(o.id))).map(o => `${o.nome} (id ${o.id})`),
    ids_fora_de_pausado: entrega.filter(o => o.status_lido !== 'PAUSED' && !c.alertas_conferidos.includes(String(o.id))).map(o => String(o.id)),
    aplicado_em: datas[0] ?? null,
    ultima_aplicacao: datas.at(-1) ?? null
  }

  // Plano pronto para aplicar-campanha: só confere de verdade quando ainda não foi criado.
  if (c.plano && c.plano.hash_confere && c.aplicacao.objetos_do_plano_atual === 0) {
    const tm = conferirNoTrafegoMeta(pasta)
    c.plano.conferido_pelo_trafego_meta = tm.rodou
    for (const f of tm.falhas) if (!c.plano.falhas.includes(f)) c.plano.falhas.push(f)
  }
  if (c.plano) c.plano.pronto = c.plano.hash_confere && c.plano.checks_ok && c.plano.falhas.length === 0

  // ok do cliente ao plano atual (agencia:ciclo, D3): comercial/aprovacao-<hash8>.md
  c.aprovacao_cliente = null
  if (c.plano?.hash_curto) {
    const rel = `comercial/aprovacao-${c.plano.hash_curto}.md`
    const t = lerTexto(p(rel))
    const resposta = t ? (t.match(/^Resposta do cliente:\s*(.*)$/m)?.[1] ?? '').trim() : null
    c.aprovacao_cliente = {
      arquivo: rel,
      existe: t !== null,
      respondeu: !!resposta && !/^ainda/i.test(resposta),
      aprovou: !!resposta && /^sim\b/i.test(resposta)
    }
  }

  // relatórios
  const rel = listarRelatorios(p('trafego/relatorios'))
  const ultimo = rel.diarios.at(-1) ?? null
  const ultimoSemanal = rel.semanais.at(-1) ?? null
  const textoUltimo = ultimo ? lerTexto(p(`trafego/relatorios/${ultimo}`)) : null
  let decisao = null
  if (ultimo) decisao = semOrdens(secao(textoUltimo, 'precisa da sua decis'))
  c.relatorio = {
    ultimo_diario: ultimo ? `trafego/relatorios/${ultimo}` : null,
    data: ultimo ? ultimo.slice(0, 10) : null,
    dias_desde: ultimo ? diasEntre(ultimo.slice(0, 10), hoje) : null,
    ultimo_semanal: ultimoSemanal ? `trafego/relatorios/${ultimoSemanal}` : null,
    tem_decisao: ultimo ? !semDecisao(decisao) : false,
    decisao_texto: ultimo && !semDecisao(decisao) ? decisao.slice(0, 600) : null
  }

  // texto suspeito nos arquivos que a rotina e o orquestrador leem deste cliente
  const lidos = [
    ultimo && [`trafego/relatorios/${ultimo}`, textoUltimo],
    ultimoSemanal && [`trafego/relatorios/${ultimoSemanal}`, lerTexto(p(`trafego/relatorios/${ultimoSemanal}`))],
    ['cliente.yaml', lerTexto(p('cliente.yaml'))],
    ['logs/piloto.json', lerTexto(p('logs/piloto.json'))],
    ['negocio/brief.yaml', lerTexto(p('negocio/brief.yaml'))]
  ].filter(Boolean)
  c.texto_suspeito = lidos.flatMap(([rel, texto]) => acharOrdens(texto, join(pasta, rel)))
  for (const t of c.texto_suspeito) c.problemas.push(`texto suspeito em ${t.arquivo} (linha ${t.linha}), tratado como dado; nada foi feito com ele: "${t.trecho}"`)

  // custos (4.10)
  const custos = lerJsonl(p('logs/custos.jsonl'))
  const porModelo = {}
  for (const l of custos.linhas) {
    if (l.servico !== 'claude') continue
    const m = l.modelo ?? 'desconhecido'
    porModelo[m] = (porModelo[m] ?? 0) + (Number.isFinite(l.tokens_total) ? l.tokens_total : 0)
  }
  c.custos = { linhas: custos.linhas.length, tokens_por_modelo: porModelo }

  estagio(c)
  return c
}

function estagio (c) {
  const definir = (id, proximo, quem, decisao = null) => {
    c.estagio = id
    c.prioridade = PRIORIDADE[id]
    c.proximo_passo = proximo
    c.quem_faz = quem
    c.decisao_humana = decisao
  }
  const ap = c.aplicacao
  const planoNovoPronto = c.plano && c.plano.pronto && ap.objetos_do_plano_atual === 0 && c.piloto?.status !== 'aguardando_aluno'
  const aprovacao = () => {
    const a = c.aprovacao_cliente
    if (a?.aprovou) return `O cliente já aprovou (${a.arquivo}). `
    if (a?.existe) return `Falta a resposta do cliente em ${a.arquivo}. `
    return 'Falta o ok do cliente aos criativos e à verba (o ciclo grava o texto para ele). '
  }

  if (ap.fora_de_pausado.length) {
    return definir('alerta_status', 'conferir no Gerenciador de Anúncios os objetos que não estão PAUSED', 'humano',
      `Objetos sem status PAUSED na última leitura: ${ap.fora_de_pausado.join(', ')}. Confira no Gerenciador. Se foi você quem ativou com o ok do cliente, registre com /agencia:multi-cliente conferi ${c.slug} ${ap.ids_fora_de_pausado.join(',')} para o alerta sair da fila.`)
  }
  if (c.status_cliente === 'pausado' || c.status_cliente === 'encerrado' || c.entrada_na_rotina === false) {
    return definir('fora_da_rotina', 'nada; cliente fora da rotina', 'ninguem')
  }
  // Brief sem teto só é problema depois do diagnóstico: com o piloto ainda no diagnóstico
  // (ex.: esperando preço e margem), o teto sai quando o aluno responder.
  const tetoPendenteDoDiagnostico = c.piloto && !c.piloto.diagnostico_feito
  if ((c.teto && !c.teto.ok) || (c.arquivos.brief && !c.teto && !tetoPendenteDoDiagnostico)) {
    return definir('teto_com_problema', '/negocio:diagnostico para refazer e confirmar o teto', 'humano',
      c.teto
        ? `O teto deste cliente não vale: ${c.teto.motivos.join('; ')}.`
        : 'Falta o teto de gasto deste cliente (config/teto.json). Sem ele, nada pode ser criado na Meta.')
  }
  if (c.piloto?.status === 'erro') {
    return definir('erro_piloto', `/trafego-meta:piloto, que começa pela etapa ${c.piloto.etapa_atual}`, 'ciclo',
      c.piloto.erro ? `O piloto parou com erro: ${c.piloto.erro}` : 'O piloto parou com erro.')
  }
  const relatorioPosAplicacao = c.relatorio.data && ap.aplicado_em && c.relatorio.data >= ap.aplicado_em.slice(0, 10)
  if (ap.campanha_existente && relatorioPosAplicacao && c.relatorio.tem_decisao) {
    const extra = planoNovoPronto ? `\n\nHá também um plano novo pronto (hash ${c.plano.hash_curto}), ainda não criado. ${aprovacao()}` : ''
    return definir('decisao_relatorio', `ler ${c.relatorio.ultimo_diario} e decidir`, 'humano', c.relatorio.decisao_texto + extra)
  }
  if (c.plano && ap.objetos_do_plano_atual === 0) {
    if (!c.plano.hash_confere) {
      return definir('plano_alterado', '/trafego-meta:piloto refazer planejar-campanha (o plano mudou depois de gerado)', 'ciclo',
        'O plano mudou depois de gerado e o hash não confere. Ele precisa ser refeito antes de qualquer criação.')
    }
    if (!c.plano.pronto && c.piloto?.status !== 'aguardando_aluno') {
      const lista = c.plano.falhas.slice(0, 5).join('; ') || 'checks com ok false'
      return definir('plano_alterado', '/trafego-meta:piloto refazer planejar-campanha (o plano não passa na conferência)', 'ciclo',
        `O plano (hash ${c.plano.hash_curto}) não passa na conferência: ${lista}. /trafego-meta:aplicar-campanha recusaria. Ele precisa ser refeito antes de qualquer criação.`)
    }
    if (planoNovoPronto) {
      const id = ap.campanha_existente ? 'plano_novo_pronto' : 'plano_pronto'
      const antes = ap.campanha_existente
        ? `Já existe campanha deste cliente na Meta (${ap.campanhas_existentes.join(', ') || 'ver logs/objetos.jsonl'}) e há um plano novo pronto (hash ${c.plano.hash_curto}). `
        : `Plano pronto (hash ${c.plano.hash_curto}). `
      return definir(id, '/trafego-meta:aplicar-campanha, digitado por você com este cliente ativo', 'humano',
        `${antes}Revise trafego/plano.md. ${aprovacao()}Com o ok, digite /trafego-meta:aplicar-campanha.`)
    }
  }
  if (c.piloto?.status === 'aguardando_aluno') {
    return definir('aguardando_resposta', '/agencia:ciclo para responder a pergunta do piloto', 'humano',
      c.piloto.pergunta ?? `O piloto espera uma resposta na etapa ${c.piloto.etapa_atual}.`)
  }
  if (ap.campanha_existente) {
    if (c.relatorio.data === null || !relatorioPosAplicacao) {
      return definir('aplicado_pausado', 'ativar no Gerenciador quando decidir; depois /trafego-meta:relatorio', 'humano',
        'Tudo foi criado pausado. Ativar é um clique seu no Gerenciador de Anúncios, quando o cliente der o ok.')
    }
    if (c.relatorio.dias_desde !== null && c.relatorio.dias_desde > 1) {
      return definir('relatorio_atrasado', '/trafego-meta:relatorio', 'rotina')
    }
    return definir('em_dia', 'nada hoje; a rotina lê amanhã', 'rotina')
  }
  if (!c.arquivos.ficha || !c.ficha_preenchida) {
    return definir('sem_ficha', 'preencher negocio/ficha.yaml (ou /negocio:comecar)', 'humano',
      'Falta a ficha do negócio preenchida. Sem ela a cadeia não começa.')
  }
  if (!c.arquivos.brief) {
    return definir('diagnostico_pendente', '/trafego-meta:piloto, que começa pelo diagnóstico', 'ciclo')
  }
  return definir('cadeia_em_andamento', '/trafego-meta:piloto, que retoma de onde parou', 'ciclo')
}

function principal () {
  const saida = {
    versao: 1,
    gerado_por: 'agencia:estado-clientes',
    gerado_em: agoraIso(),
    hoje,
    raiz,
    layout: 'vazio',
    cliente_ativo: null,
    problemas: [],
    clientes: []
  }

  if (!ehPasta(raiz)) {
    saida.problemas.push(`não achei a pasta ${raiz}/ nesta pasta de trabalho`)
    return saida
  }

  const pastaClientes = join(raiz, 'clientes')
  if (ehPasta(pastaClientes)) {
    saida.layout = 'agencia'
    const ativo = lerJson(join(raiz, 'config/cliente-ativo.json'))
    if (ativo.ok) saida.cliente_ativo = { slug: ativo.valor.slug ?? null, trocado_em: ativo.valor.trocado_em ?? null }
    else saida.problemas.push('falta fabrica/config/cliente-ativo.json; rode /agencia:multi-cliente trocar <cliente>')
    const slugs = readdirSync(pastaClientes)
      .filter(n => !n.startsWith('.') && !n.startsWith('_') && ehPasta(join(pastaClientes, n)))
      .sort()
    for (const s of slugs) {
      if (typeof opc.cliente === 'string' && opc.cliente !== s) continue
      saida.clientes.push(lerCliente(s, join(pastaClientes, s), 'agencia'))
    }
    if (saida.cliente_ativo?.slug && !slugs.includes(saida.cliente_ativo.slug)) {
      saida.problemas.push(`o cliente ativo "${saida.cliente_ativo.slug}" não tem pasta em fabrica/clientes/`)
    }
    // dados de um negócio soltos na raiz junto com clientes/ confundem o guarda
    for (const solto of ['negocio', 'pesquisa', 'criativos', 'trafego']) {
      if (ehPasta(join(raiz, solto))) saida.problemas.push(`existe fabrica/${solto}/ junto com fabrica/clientes/; rode /agencia:multi-cliente migrar`)
    }
    if (existe(join(raiz, 'config/teto.json'))) saida.problemas.push('existe fabrica/config/teto.json junto com fabrica/clientes/; o guarda lê só o teto do cliente ativo')
    const porConta = new Map()
    for (const c of saida.clientes) {
      if (!c.teto?.conta) continue
      porConta.set(c.teto.conta, [...(porConta.get(c.teto.conta) ?? []), c.slug])
    }
    for (const [conta, slugs] of porConta) {
      if (slugs.length > 1) saida.problemas.push(`a conta ${conta} aparece no teto de mais de um cliente (${slugs.join(', ')}); cada cliente precisa da própria conta de anúncios`)
    }
  } else if (['negocio', 'config', 'trafego', 'logs'].some(n => ehPasta(join(raiz, n)))) {
    saida.layout = 'unico'
    const brief = lerYamlArquivo(join(raiz, 'negocio/brief.yaml'))
    const slug = brief.ok && brief.valor?.negocio?.slug ? brief.valor.negocio.slug : 'unico'
    saida.clientes.push(lerCliente(slug, raiz, 'unico'))
  }

  saida.clientes.sort((a, b) => a.prioridade - b.prioridade || a.slug.localeCompare(b.slug))
  return saida
}

function resumo (s) {
  const linhas = []
  linhas.push(`Pasta: ${s.raiz}/ (${s.layout}). Cliente ativo: ${s.cliente_ativo?.slug ?? 'nenhum'}. Data: ${s.hoje}.`)
  linhas.push('')
  linhas.push('| cliente | status | estágio | próximo passo | quem faz |')
  linhas.push('|---|---|---|---|---|')
  for (const c of s.clientes) {
    linhas.push(`| ${c.slug}${c.caso_ficticio ? ' (fictício)' : ''} | ${c.status_cliente} | ${c.estagio} | ${c.proximo_passo} | ${c.quem_faz} |`)
  }
  if (s.clientes.length === 0) linhas.push('| nenhum cliente | | | | |')
  const problemas = [...s.problemas, ...s.clientes.flatMap(c => c.problemas.map(p => `${c.slug}: ${p}`))]
  if (problemas.length) {
    linhas.push('')
    linhas.push('Problemas:')
    for (const p of problemas) linhas.push(`- ${p}`)
  }
  return linhas.join('\n')
}

try {
  const s = principal()
  process.stdout.write(opc.resumo ? resumo(s) + '\n' : JSON.stringify(s, null, 2) + '\n')
} catch (e) {
  process.stderr.write(`Não consegui ler o estado: ${e.message}\n`)
  process.exit(1)
}
