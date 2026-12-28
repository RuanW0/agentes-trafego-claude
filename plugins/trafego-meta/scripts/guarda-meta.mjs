// Guarda de dinheiro do plugin trafego-meta.
// Roda como hook PreToolUse em toda tool do Meta Ads MCP (hooks/hooks.json, matcher ^mcp__.+__ads_).
// Regras: docs/contratos.md, seções 6 e 8.5. Único dono das regras de escrita na Meta (contratos 6.1).
// Tool de servidor com "higgsfield" no nome: sai calado, sem log (é do guarda de créditos do criativos, contratos 6.2).
// Leitura conhecida: sai calado, sem log. Escrita: nega, pede confirmação ("ask") ou, só para pausa de objeto
// da fábrica, sai calado (segue o fluxo normal de permissão, que não aprova nada sozinho).
// Toda dúvida vira "deny". Erro do próprio script também bloqueia (onFailure: block no hook).
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { LEITURA_META, REGEX_NOME, agoraIso, canonico, hashPlano, lerJson, raizCliente } from './comum.mjs'

// Criações que a fábrica faz, sempre a partir do plano.
const CRIACOES = ['ads_create_campaign', 'ads_create_ad_set', 'ads_create_creative', 'ads_create_ad']
const MODOS_SEM_HUMANO = ['bypassPermissions', 'auto', 'dontAsk']
const CAMPOS_STATUS = ['status', 'configured_status', 'effective_status']
const CAMPOS_CONTA = ['account_id', 'ad_account_id', 'act_id']
const CAMPOS_ID = ['entity_id', 'id', 'object_id']
const TIPOS_ENTIDADE = ['campaign', 'adset', 'ad_set', 'ad']
// Público personalizado e semelhante (contratos 8.5): envolve dado pessoal e está fora da 0.1.
const PUBLICO = /custom_audience|audience_users|lookalike/

// Servidor do Higgsfield (contratos 6.2), sem diferenciar maiúscula: pelo mcp_server.name, que o Claude Code
// entrega ao hook; sem ele (versão antiga), pelo trecho entre mcp__ e __ do nome da tool.
function servidorHiggsfield (ev) {
  const nome = typeof ev?.mcp_server?.name === 'string' && ev.mcp_server.name
    ? ev.mcp_server.name
    : (String(ev?.tool_name || '').match(/^mcp__(.+?)__/) || [])[1] || ''
  return /higgsfield/i.test(nome)
}

let evento = null
let raiz = null
let cliente = null

function coletar (valor, nomes, achados = []) {
  if (Array.isArray(valor)) valor.forEach(v => coletar(v, nomes, achados))
  else if (valor && typeof valor === 'object') {
    for (const [k, v] of Object.entries(valor)) {
      if (nomes.includes(k) && (v === null || typeof v !== 'object')) achados.push(v)
      else coletar(v, nomes, achados)
    }
  }
  return achados
}

// true se algum valor string, em qualquer nível, é ACTIVE (sem diferenciar maiúscula).
// String que parece JSON é aberta e varrida também.
function temActive (valor, nivel = 0) {
  if (nivel > 20) return true
  if (typeof valor === 'string') {
    const s = valor.trim()
    if (s.toUpperCase() === 'ACTIVE') return true
    if (/^[[{]/.test(s)) { try { return temActive(JSON.parse(s), nivel + 1) } catch { return false } }
    return false
  }
  if (Array.isArray(valor)) return valor.some(v => temActive(v, nivel + 1))
  if (valor && typeof valor === 'object') return Object.values(valor).some(v => temActive(v, nivel + 1))
  return false
}

// Dado pessoal no log (LGPD): e-mail e telefone (10 a 13 dígitos, com ou sem +, espaço, ponto, hífen ou
// parênteses) viram "<removido>" em qualquer texto, inclusive JSON dentro de texto. Id da Meta tem 15 dígitos
// ou mais e conta vem como act_<dígitos>, por isso não casam.
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+/g
const TELEFONE = /(?<![\w@])\+?(?:\d[\s().-]{0,2}){9,12}\d(?![\w@])/g
const DATA = /^\d{4}-\d{2}-\d{2}/ // data e hora (2026-11-04 00:00) não é telefone
const semDadoPessoal = s => s.replace(EMAIL, '<removido>').replace(TELEFONE, t => DATA.test(t) ? t : '<removido>')

function limpar (valor) {
  if (typeof valor === 'string') return `<removido: string de ${valor.length} caracteres>`
  return limparObjeto(valor)
}
function limparObjeto (valor) {
  if (typeof valor === 'string') return semDadoPessoal(valor)
  if (Array.isArray(valor)) return valor.map(limparObjeto)
  if (!valor || typeof valor !== 'object') return valor
  const saida = {}
  for (const [k, v] of Object.entries(valor)) {
    const chave = semDadoPessoal(k)
    if (/token|secret|senha|password|authorization|cookie/i.test(k)) saida[chave] = '<removido>'
    else if (/^(users|schema|data|members)$/.test(k) && Array.isArray(v)) saida[chave] = `<removido: ${v.length} itens>`
    else saida[chave] = limparObjeto(v)
  }
  return saida
}

function registrar (decisao, regra, motivo) {
  if (!raiz) return
  const entrada = evento?.tool_input ?? null
  const linha = {
    versao: 1,
    ts: agoraIso(),
    sessao: evento?.session_id ?? null,
    tool_use_id: evento?.tool_use_id ?? null,
    tool: evento?.tool_name ?? null,
    servidor: evento?.mcp_server?.name ?? null,
    origem_servidor: evento?.mcp_server?.source ?? null,
    modo_permissao: evento?.permission_mode ?? null,
    agent_type: evento?.agent_type ?? null,
    cliente,
    conta: entrada && typeof entrada === 'object' ? coletar(entrada, CAMPOS_CONTA)[0] ?? null : null,
    decisao,
    regra,
    motivo,
    // Público personalizado ou semelhante: a entrada inteira sai do log, porque é lista de pessoas (contratos 8.5).
    entrada: PUBLICO.test(String(evento?.tool_name ?? '')) ? '<removido: público personalizado>' : limpar(entrada)
  }
  mkdirSync(join(raiz, 'logs'), { recursive: true })
  appendFileSync(join(raiz, 'logs', 'acoes.jsonl'), JSON.stringify(linha) + '\n')
}

function decidir (decisao, regra, motivo) {
  try { registrar(decisao, regra, motivo) } catch { /* decide do mesmo jeito */ }
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: decisao, permissionDecisionReason: motivo }
  }))
  process.exit(0)
}
const negar = (regra, motivo) => decidir('deny', regra, motivo)
const perguntar = (regra, motivo) => decidir('ask', regra, motivo)

function inteiroNaoNegativo (v) {
  return (typeof v === 'number' && Number.isInteger(v) && v >= 0) || (typeof v === 'string' && /^[0-9]+$/.test(v))
}

function reais (centavos) {
  const v = (Number(centavos) / 100).toFixed(2)
  const [inteiro, dec] = v.split('.')
  return 'R$ ' + inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + dec
}

function conta (v) {
  const s = String(v)
  return s.startsWith('act_') ? s : 'act_' + s
}

const soDigitos = v => typeof v === 'string' ? /^[0-9]{1,30}$/.test(v) : Number.isSafeInteger(v) && v >= 0
const hexa = v => typeof v === 'string' && /^[0-9a-f]{8,64}$/i.test(v)
function urlDaMeta (v) {
  try { const u = new URL(v); return u.protocol === 'https:' && (u.hostname === 'fbcdn.net' || u.hostname.endsWith('.fbcdn.net')) } catch { return false }
}

// Campos que aplicar-campanha acrescenta ao payload do plano, cada um com a sua regra (contrato 8.2).
// Devolve true quando o campo extra é aceito naquele caminho.
function extraOk (tool, caminho, chave, valor) {
  if (caminho === '') {
    if (['campaign_id', 'adset_id', 'ad_set_id', 'creative_id', 'video_id', 'id', 'parent_id'].includes(chave)) return soDigitos(valor)
    if (CAMPOS_CONTA.includes(chave)) return true // conferido pela regra conta_errada
    if (chave === 'image_hash') return hexa(valor)
    if (chave === 'creative') {
      return tool.endsWith('__ads_create_ad') && valor && typeof valor === 'object' && !Array.isArray(valor) &&
        Object.keys(valor).length === 1 && typeof valor.creative_id === 'string' && /^[0-9]{1,30}$/.test(valor.creative_id)
    }
    if (chave === 'image_url' || chave === 'thumbnail_url') return tool.endsWith('__ads_create_creative') && urlDaMeta(valor)
    return false
  }
  if (caminho === 'object_story_spec.link_data' && chave === 'image_hash') return hexa(valor)
  if (caminho === 'object_story_spec.video_data' && chave === 'video_id') return soDigitos(valor)
  if (caminho === 'object_story_spec.video_data' && chave === 'image_url') return tool.endsWith('__ads_create_creative') && urlDaMeta(valor)
  return false
}

// Compara o payload do plano com a entrada da tool. Devolve o primeiro campo diferente ou null.
function diferenca (tool, plano, entrada, caminho = '') {
  if (plano && typeof plano === 'object' && !Array.isArray(plano)) {
    if (!entrada || typeof entrada !== 'object' || Array.isArray(entrada)) return caminho || '(raiz)'
    for (const k of Object.keys(plano)) {
      const d = diferenca(tool, plano[k], entrada[k], caminho ? `${caminho}.${k}` : k)
      if (d) return d
    }
    for (const k of Object.keys(entrada)) {
      if (!(k in plano) && !extraOk(tool, caminho, k, entrada[k])) return caminho ? `${caminho}.${k}` : k
    }
    return null
  }
  return canonico(plano) === canonico(entrada) ? null : (caminho || '(raiz)')
}

function conferirPlano (tool, entrada, teto) {
  const caminho = join(raiz, 'trafego', 'plano.json')
  let plano
  try { plano = lerJson(caminho) } catch {
    negar('fora_do_plano', 'Não achei um plano aprovado em trafego/plano.json. Criar na Meta só acontece por /trafego-meta:aplicar-campanha, a partir do plano. Nada foi criado.')
  }
  if (plano.versao !== 1 || hashPlano(plano) !== plano.hash) {
    negar('fora_do_plano', 'O plano mudou depois de receber o hash. Rode /trafego-meta:planejar-campanha de novo e aprove o novo hash. Nada foi criado.')
  }
  if (plano.conta !== teto.conta || plano.prefixo !== teto.prefixo) {
    negar('fora_do_plano', 'A conta ou o prefixo do plano não batem com fabrica/config/teto.json. Nada foi criado.')
  }
  if (!Array.isArray(plano.checks) || !plano.checks.length || plano.checks.some(c => c.ok !== true)) {
    negar('fora_do_plano', 'O plano tem conferência com problema (checks). Rode /trafego-meta:planejar-campanha de novo. Nada foi criado.')
  }
  const nome = entrada.name
  if (typeof nome !== 'string' || !nome.startsWith(teto.prefixo) || !REGEX_NOME.test(nome)) {
    negar('fora_do_plano', `O nome "${nome}" não segue o padrão da casa com o prefixo ${teto.prefixo}. Nada foi criado.`)
  }
  const objeto = (plano.objetos || []).find(o => tool.endsWith('__' + o.tool) && o.payload && o.payload.name === nome)
  if (!objeto) {
    negar('fora_do_plano', `"${nome}" não está no plano aprovado. O agente só cria o que está em trafego/plano.json. Nada foi criado.`)
  }
  const campo = diferenca(tool, objeto.payload, entrada)
  if (campo) {
    negar('fora_do_plano', `O pedido para criar "${nome}" está diferente do plano no campo ${campo}. Nada foi criado. Para mudar, refaça o plano.`)
  }
  return { plano, objeto }
}

// Cliente e conta para o texto do pedido de confirmação (contratos 8.5): o slug do cliente ativo
// ou, num negócio só, teto.cliente; a conta do teto. Pausa não precisa de teto: sem ele, diz que não achou.
function lerTetoSemFalhar () {
  if (!raiz) return null
  try { const t = lerJson(join(raiz, 'config', 'teto.json')); return t && typeof t === 'object' ? t : null } catch { return null }
}
function quem (teto) {
  const slug = cliente || (typeof teto?.cliente === 'string' ? teto.cliente : null)
  const c = typeof teto?.conta === 'string' ? teto.conta : null
  return `cliente ${slug ?? 'não identificado'}, conta ${c ?? 'não identificada (falta config/teto.json)'}`
}

// Ids que a fábrica criou, lidos de logs/objetos.jsonl da raiz ativa.
function idsDaFabrica () {
  const ids = new Set()
  if (!raiz) return ids
  const p = join(raiz, 'logs', 'objetos.jsonl')
  if (!existsSync(p)) return ids
  for (const l of readFileSync(p, 'utf8').split('\n')) {
    try { const o = JSON.parse(l); if (o && o.tipo !== 'midia' && o.id) ids.add(String(o.id)) } catch { /* linha ruim é ignorada */ }
  }
  return ids
}

// Pausa pura: só um id e status PAUSED (mais o tipo da entidade, se a tool pedir). Devolve o id ou null.
function idDaPausa (entrada) {
  const chaves = Object.keys(entrada)
  const chavesId = chaves.filter(k => CAMPOS_ID.includes(k))
  if (chavesId.length !== 1 || entrada.status !== 'PAUSED') return null
  if (chaves.some(k => !CAMPOS_ID.includes(k) && k !== 'status' && k !== 'entity_type')) return null
  if ('entity_type' in entrada && !TIPOS_ENTIDADE.includes(String(entrada.entity_type).toLowerCase())) return null
  const id = entrada[chavesId[0]]
  return soDigitos(id) ? String(id) : null
}

function avaliar () {
  const tool = String(evento.tool_name || '')
  if (servidorHiggsfield(evento)) process.exit(0)
  if (LEITURA_META.some(re => re.test(tool))) process.exit(0)

  try {
    const r = raizCliente(process.env.CLAUDE_PROJECT_DIR || evento.cwd || process.cwd())
    cliente = r.slug
    // Cliente ativo sem pasta: não cria pasta nova só para gravar o log; as regras abaixo negam o que precisa de teto.
    raiz = existsSync(r.raiz) ? r.raiz : null
  } catch { /* sem raiz: as regras abaixo negam o que precisa de teto */ }

  const bruto = evento.tool_input
  if (!bruto || typeof bruto !== 'object' || Array.isArray(bruto)) {
    negar('entrada_ilegivel', 'O pedido não veio como um objeto de campos (veio vazio ou como texto). Nada foi feito na Meta.')
  }
  const entrada = bruto

  if (tool.endsWith('__ads_update_entity') && entrada._canario_fabrica === true) {
    negar('canario', 'Canário do guarda: o guarda de dinheiro está rodando e bloqueou este pedido de teste. Nada foi enviado à Meta.')
  }
  if (evento.agent_id) {
    negar('subagente', 'Escrita na Meta não sai de subagente. Só o comando /trafego-meta:aplicar-campanha, digitado por você, cria campanhas. Nada foi feito.')
  }
  if (/__ads_activate_/.test(tool)) {
    negar('ativar', 'Ativar anúncio é gesto seu, no Gerenciador de Anúncios. Nada foi ativado.')
  }
  if (/delete/i.test(tool)) {
    negar('apagar', 'Apagar está bloqueado. Para parar o gasto, digite /trafego-meta:parar-tudo, que só pausa. Nada foi apagado.')
  }
  if (PUBLICO.test(tool)) {
    negar('publico_personalizado', 'Público personalizado e público semelhante estão fora da versão 0.1 e envolvem dado pessoal (e-mail, telefone). Crie à mão no Gerenciador, se tiver o consentimento das pessoas. Nada foi feito.')
  }
  if (temActive(entrada)) {
    negar('ativar', 'Ativar anúncio é gesto seu, no Gerenciador de Anúncios. Nada foi ativado.')
  }
  const status = coletar(entrada, CAMPOS_STATUS).map(s => String(s).toUpperCase())
  if (status.some(s => s === 'DELETED' || s === 'ARCHIVED')) {
    negar('apagar', 'Apagar e arquivar estão bloqueados. Para parar o gasto, digite /trafego-meta:parar-tudo, que só pausa. Nada foi mudado.')
  }
  if (/__ads_(catalog|pixel)_/.test(tool)) {
    negar('pixel_ou_catalogo', 'Mexer em Pixel, evento ou catálogo muda a medição do seu negócio e está fora da versão 0.1. Faça no Gerenciador de Eventos, você mesmo. Nada foi mudado.')
  }
  const semHumano = MODOS_SEM_HUMANO.includes(evento.permission_mode)

  if (/__ads_update_/.test(tool)) {
    const id = tool.endsWith('__ads_update_entity') ? idDaPausa(entrada) : null
    if (!id) {
      negar('so_pausar', 'Nesta versão o agente só pausa. Mudar orçamento, público ou texto é com você, no Gerenciador. Nada foi mudado.')
    }
    if (idsDaFabrica().has(id)) {
      registrar('allow', null, null)
      process.exit(0)
    }
    if (semHumano) {
      negar('modo_sem_humano', `O Claude Code está no modo ${evento.permission_mode}, sem ninguém para confirmar, e o objeto ${id} não foi criado pela fábrica. Pause no Gerenciador ou saia desse modo (Shift+Tab). Nada foi mudado.`)
    }
    perguntar('objeto_de_fora', `Pausar o objeto ${id} (${quem(lerTetoSemFalhar())}): este objeto não foi criado pela fábrica (não está em logs/objetos.jsonl). Responda Yes só se você quer pausar ele.`)
  }

  if (semHumano) {
    negar('modo_sem_humano', `O Claude Code está no modo ${evento.permission_mode}, que não pede a sua confirmação. Escrita na Meta só com você presente: aperte Shift+Tab até sair desse modo e digite o comando de novo. Nada foi feito.`)
  }

  const nomeTool = CRIACOES.find(t => tool.endsWith('__' + t))
  if (!nomeTool) {
    negar('tool_desconhecida', 'Esta tool da Meta não está na lista que o plugin conhece. Nada foi feito.')
  }

  let teto
  try {
    if (!raiz) throw new Error('sem raiz')
    teto = lerJson(join(raiz, 'config', 'teto.json'))
  } catch {
    negar('teto_ausente', 'Não achei fabrica/config/teto.json (ou o cliente ativo). Rode /negocio:diagnostico para definir o teto. Nada foi feito na Meta.')
  }
  if (!cliente && typeof teto.cliente === 'string') cliente = teto.cliente
  const tetoOk = teto && teto.versao === 1 && teto.unidade === 'centavos' && teto.confirmado_por_humano === true &&
    Number.isInteger(teto.orcamento_diario_max) && teto.orcamento_diario_max > 0 &&
    Number.isInteger(teto.orcamento_total_max) && teto.orcamento_total_max > 0 &&
    /^act_[0-9]+$/.test(String(teto.conta)) && (teto.prefixo === 'TREINO-' || teto.prefixo === 'AI-')
  if (!tetoOk) {
    negar('teto_ausente', 'O teto em fabrica/config/teto.json está incompleto, não está em centavos ou ainda não foi confirmado por você. Rode /negocio:diagnostico. Nada foi feito na Meta.')
  }

  const contas = coletar(entrada, CAMPOS_CONTA).map(conta)
  if (contas.some(c => c !== teto.conta)) {
    negar('conta_errada', `O pedido aponta para a conta ${contas.find(c => c !== teto.conta)}, mas o teto é da conta ${teto.conta}. Nada foi feito.`)
  }

  for (const v of coletar(entrada, ['daily_budget'])) {
    if (!inteiroNaoNegativo(v)) negar('acima_do_teto', `Orçamento diário "${v}" não é um número inteiro em centavos. Nada foi feito.`)
    if (Number(v) > teto.orcamento_diario_max) {
      negar('acima_do_teto', `Orçamento de ${reais(v)} por dia passa do seu teto de ${reais(teto.orcamento_diario_max)} por dia. Nada foi feito.`)
    }
  }
  for (const v of coletar(entrada, ['lifetime_budget', 'spend_cap'])) {
    if (!inteiroNaoNegativo(v)) negar('acima_do_teto', `Orçamento total "${v}" não é um número inteiro em centavos. Nada foi feito.`)
    if (Number(v) > teto.orcamento_total_max) {
      negar('acima_do_teto', `Orçamento total de ${reais(v)} passa do seu teto de ${reais(teto.orcamento_total_max)}. Nada foi feito.`)
    }
  }

  const semStatusPermitido = nomeTool === 'ads_create_creative'
  if (status.some(s => s !== 'PAUSED') || (!status.length && !semStatusPermitido)) {
    negar('sem_pausado', 'Tudo que o agente cria nasce pausado (status PAUSED). Este pedido não veio pausado. Nada foi criado.')
  }
  const { plano } = conferirPlano(tool, entrada, teto)

  const diario = coletar(entrada, ['daily_budget'])[0]
  const verba = diario !== undefined
    ? `orçamento de ${reais(diario)} por dia (seu teto: ${reais(teto.orcamento_diario_max)})`
    : 'sem orçamento próprio'
  const oQue = { ads_create_campaign: 'a campanha', ads_create_ad_set: 'o conjunto', ads_create_creative: 'o criativo', ads_create_ad: 'o anúncio' }[nomeTool]
  perguntar('confirmar_criacao', `Criar pausado, pelo plano ${String(plano.hash).slice(0, 8)}, para o ${quem(teto)}: ${oQue} "${entrada.name}", ${verba}. Responda Yes só se o cliente, a conta e isso batem com o plano que você aprovou.`)
}

try {
  try { evento = JSON.parse(readFileSync(0, 'utf8')) } catch {
    evento = null
    negar('entrada_ilegivel', 'Não consegui ler o pedido. Nada foi feito na Meta.')
  }
  if (!evento || typeof evento !== 'object' || Array.isArray(evento)) negar('entrada_ilegivel', 'Não consegui ler o pedido. Nada foi feito na Meta.')
  avaliar()
} catch (erro) {
  negar('entrada_ilegivel', 'O guarda não conseguiu avaliar este pedido e bloqueou por segurança. Nada foi feito na Meta.')
}
