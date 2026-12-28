#!/usr/bin/env node
// Guarda da agência (hook PreToolUse do plugin agencia, hooks/hooks.json). Regras: docs/contratos.md, seção 9.1.
// Ele guarda só o cliente ativo. As regras de escrita na Meta (ativar, apagar, PAUSED, teto, conta, plano,
// subagente, dado pessoal, tool desconhecida) são do guarda de dinheiro do trafego-meta (contrato 6.1).
// Este guarda não repete nenhuma delas, não pede o Yes na Meta e não grava log.
//
// Duas entradas:
//   1. Tools de escrita da Meta (matcher ^mcp__.+__ads_(create|update|activate|delete|boost)_).
//      No layout de um negócio só, sai calado. No modo agência (fabrica/clientes/ existe), nega quando:
//        entrada_ilegivel        não dá para ler a entrada do hook
//        cliente_ativo_ausente   falta fabrica/config/cliente-ativo.json, o slug não vale ou não tem pasta
//        teto_de_outro_cliente   o teto do cliente ativo abre e o campo cliente falta ou é de outro cliente
//        conta_de_exemplo        o teto do cliente ativo é de caso fictício ou a conta é só de zeros
//      Teto que falta ou não abre: sai calado, e o guarda de dinheiro decide.
//   2. Write, Edit, MultiEdit, NotebookEdit, Bash e PowerShell, em qualquer layout, só para fabrica/config/cliente-ativo.json:
//      nega gravação de subagente e conteúdo inválido; pede o Yes no resto e no comando de terminal que grava.
//      Em modo sem humano (bypassPermissions, auto, dontAsk; contrato 6.2), nega no lugar de pedir o Yes.
//      O caminho é normalizado antes de comparar: fabrica/./config, fabrica//config e clientes/x/../../config
//      contam como o mesmo arquivo.
//
// Entrada do hook ilegível no modo agência: sai com código 1, sem JSON. Na entrada da Meta
// (onFailure: block) isso bloqueia; na de arquivos (onFailure: continue) o pedido segue. Assim o guarda
// só fecha no território dele (contrato 6.2) e não trava todo Write, Edit e Bash.
//
// Saída: JSON com permissionDecision "deny" ou "ask", ou nada (segue o fluxo normal).

import { readFileSync } from 'node:fs'
import { dirname, isAbsolute, join, resolve } from 'node:path'
import { ehPasta, lerJson, SLUG } from './lib.mjs'

const ESCRITA_META = /^mcp__.+__ads_(create|update|activate|delete|boost)_/
const ARQ_ATIVO = /(^|[\\/])fabrica[\\/]config[\\/]cliente-ativo\.json$/
const CITA_ATIVO = /cliente-ativo\.json/i
// Cmdlets e atalhos do PowerShell que gravam, copiam, movem ou apagam (o Bash tem os equivalentes acima).
const PS_GRAVA = /(^|[\s;&|(])(set-content|add-content|out-file|clear-content|copy-item|move-item|remove-item|new-item|rename-item|tee-object|sc|ac|ni|ri|rni|ren|del|erase|copy|move|cpi|mi|robocopy|xcopy|mklink)(\s|$)|\[(system\.)?io\.file\]::/
const TROCAR = 'Digite /agencia:multi-cliente trocar <cliente>'

function responder (decisao, motivo) {
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: decisao, permissionDecisionReason: motivo }
  }))
  process.exit(0)
}
// regra: o id da regra do contrato 9.1, para quem lê o código e o teste; o aluno vê só o motivo.
const negar = (regra, motivo) => responder('deny', `Agência: ${motivo}`)
const perguntar = motivo => responder('ask', `Agência: ${motivo}`)
const SEM_HUMANO = new Set(['bypassPermissions', 'auto', 'dontAsk'])
// Guarda que pediria o Yes nega quando ninguém está olhando para responder (contrato 6.2).
function perguntarOuNegar (evento, motivo) {
  if (SEM_HUMANO.has(evento.permission_mode)) {
    negar('modo_sem_humano', 'a sessão está num modo sem confirmação, e trocar o cliente ativo pede o seu Yes. Saia desse modo e use /agencia:multi-cliente trocar <cliente>. Nada foi gravado.')
  }
  perguntar(motivo)
}
const calado = () => process.exit(0)

function pastaProjeto (evento) {
  return process.env.CLAUDE_PROJECT_DIR || evento?.cwd || process.cwd()
}

function modoAgencia (projeto) {
  return ehPasta(join(projeto, 'fabrica', 'clientes'))
}

// Servidor do Higgsfield não é da Meta (contrato 6.2): quem decide é o guarda de créditos do criativos.
function ehHiggsfield (evento) {
  const servidor = String(evento.mcp_server?.name ?? '')
  const doNome = String(evento.tool_name).split('__')[1] ?? ''
  return /higgsfield/i.test(servidor) || /higgsfield/i.test(doNome)
}

function guardaMeta (evento) {
  if (!ESCRITA_META.test(evento.tool_name) || ehHiggsfield(evento)) calado()
  const projeto = pastaProjeto(evento)
  if (!modoAgencia(projeto)) calado()
  const fabrica = join(projeto, 'fabrica')

  const entrada = evento.tool_input
  if (!entrada || typeof entrada !== 'object' || Array.isArray(entrada)) {
    negar('entrada_ilegivel', 'não consegui ler o pedido para a Meta e bloqueei por segurança. Nada foi feito.')
  }

  const ativo = lerJson(join(fabrica, 'config', 'cliente-ativo.json'))
  if (!ativo.ok) {
    negar('cliente_ativo_ausente', `não achei fabrica/config/cliente-ativo.json, então não sei de qual cliente é este pedido. ${TROCAR} e tente de novo. Nada foi feito na Meta.`)
  }
  const slug = ativo.valor?.slug
  if (typeof slug !== 'string' || !SLUG.test(slug) || !ehPasta(join(fabrica, 'clientes', slug))) {
    negar('cliente_ativo_ausente', `o cliente ativo "${typeof slug === 'string' ? slug : ''}" não tem pasta em fabrica/clientes/. ${TROCAR} e tente de novo. Nada foi feito na Meta.`)
  }

  const lido = lerJson(join(fabrica, 'clientes', slug, 'config', 'teto.json'))
  const teto = lido.ok && lido.valor && typeof lido.valor === 'object' && !Array.isArray(lido.valor) ? lido.valor : null
  if (!teto) calado()

  if (teto.cliente !== slug) {
    negar('teto_de_outro_cliente', typeof teto.cliente === 'string' && teto.cliente
      ? `o teto na pasta de "${slug}" é do cliente "${teto.cliente}". Cada cliente tem o próprio teto, com os números dele. Rode /negocio:diagnostico com "${slug}" ativo. Nada foi feito na Meta.`
      : `o teto de "${slug}" não diz de qual cliente é (falta o campo cliente). Rode /negocio:diagnostico com "${slug}" ativo. Nada foi feito na Meta.`)
  }
  if (teto.caso_ficticio === true || /^(act_)?0+$/.test(String(teto.conta ?? ''))) {
    negar('conta_de_exemplo', `o teto de "${slug}" é de caso fictício ou usa a conta de exemplo ${teto.conta ?? ''}. Caso de treino não vai para a Meta. Para um cliente de verdade, ${TROCAR.toLowerCase()} e rode /negocio:diagnostico com ele ativo. Nada foi feito.`)
  }
  calado()
}

// Conteúdo que o arquivo teria depois do pedido, ou null quando não dá para saber.
function conteudoDepois (tool, entrada, caminho) {
  if (tool === 'Write') return typeof entrada.content === 'string' ? entrada.content : null
  if (tool !== 'Edit' && tool !== 'MultiEdit') return null
  let texto
  try { texto = readFileSync(caminho, 'utf8') } catch { return null }
  const edicoes = tool === 'Edit' ? [entrada] : (Array.isArray(entrada.edits) ? entrada.edits : [])
  for (const e of edicoes) {
    if (typeof e?.old_string !== 'string' || typeof e?.new_string !== 'string' || !texto.includes(e.old_string)) return null
    texto = e.replace_all ? texto.split(e.old_string).join(e.new_string) : texto.replace(e.old_string, () => e.new_string)
  }
  return texto
}

function problemaNoConteudo (texto, fabrica) {
  let v
  try { v = JSON.parse(texto) } catch { return 'o conteúdo não abre como JSON' }
  if (!v || typeof v !== 'object' || Array.isArray(v)) return 'o conteúdo não é um objeto JSON'
  if (v.versao !== 1) return 'falta "versao": 1'
  if (typeof v.slug !== 'string' || !SLUG.test(v.slug)) return 'o slug não está em letras minúsculas, números e hífen'
  if (!ehPasta(join(fabrica, 'clientes', v.slug))) return `o cliente "${v.slug}" não tem pasta em fabrica/clientes/`
  return null
}

function guardaArquivos (evento) {
  const tool = evento.tool_name
  const entrada = evento.tool_input && typeof evento.tool_input === 'object' && !Array.isArray(evento.tool_input) ? evento.tool_input : {}
  const subagente = Boolean(evento.agent_id)

  if (tool === 'Bash' || tool === 'PowerShell') {
    const ps = tool === 'PowerShell'
    const cmd = String(entrada.command ?? '')
    if (!CITA_ATIVO.test(cmd)) calado()
    // Descartar a saída em /dev/null, ou juntar stderr com stdout (2>&1), não grava arquivo. No PowerShell, $null e NUL.
    const semDescarte = cmd
      .replace(/(?:\d*|&)>>?[ \t]*(\/dev\/null|\$null|NUL)(?![\w./-])/gi, ' ')
      .replace(/\d*>&[ \t]*\d+(?![\w./-])/g, ' ')
    const grava = /(^|[\s;&|(])(cp|mv|tee|rm|ln|install|rsync|dd|truncate|touch)\s|>|sed\s+-i|writeFile|appendFile|python|node\s+-e|perl\s+-[pi]/.test(semDescarte) ||
      (ps && PS_GRAVA.test(semDescarte.toLowerCase()))
    if (!grava) calado()
    if (subagente) negar('subagente', 'subagente não troca o cliente ativo. Quem troca é você, com /agencia:multi-cliente trocar <cliente>. Nada foi gravado.')
    perguntarOuNegar(evento, 'este comando mexe em fabrica/config/cliente-ativo.json. O cliente ativo decide a conta e o teto de tudo o que for criado. Prefira /agencia:multi-cliente trocar <cliente>. Responda Yes só se foi você quem pediu agora.')
  }

  const bruto = String(entrada.file_path ?? entrada.notebook_path ?? '')
  if (!bruto) calado()
  // resolve() tira ./, // e .. antes de comparar; sem isso, fabrica/./config/cliente-ativo.json passaria.
  const caminho = isAbsolute(bruto) ? resolve(bruto) : resolve(pastaProjeto(evento), bruto)
  if (!ARQ_ATIVO.test(caminho)) calado()
  if (subagente) negar('subagente', 'subagente não troca o cliente ativo. Quem troca é você, com /agencia:multi-cliente trocar <cliente>. Nada foi gravado.')

  const fabrica = dirname(dirname(caminho))
  const depois = conteudoDepois(tool, entrada, caminho)
  if (depois !== null) {
    const problema = problemaNoConteudo(depois, fabrica)
    if (problema) {
      negar('conteudo_invalido', `cliente-ativo.json inválido: ${problema}. O formato é {"versao": 1, "slug": "<cliente>", "trocado_em": "<data e hora>"}, com a pasta fabrica/clientes/<cliente>/ já criada. Use /agencia:multi-cliente trocar <cliente>. Nada foi gravado.`)
    }
  }
  perguntarOuNegar(evento, `trocar o cliente ativo à mão (${bruto}). O cliente ativo decide a conta e o teto de tudo o que for criado. Prefira /agencia:multi-cliente trocar <cliente>. Responda Yes só se foi você quem pediu agora.`)
}

let evento = null
try { evento = JSON.parse(readFileSync(0, 'utf8')) } catch { evento = null }
const legivel = evento && typeof evento === 'object' && !Array.isArray(evento) && typeof evento.tool_name === 'string'

try {
  if (!legivel) {
    // Sem a entrada não dá para saber qual tool é nem de qual entrada do hooks.json veio.
    // Código 1 é falha do hook: a entrada da Meta (onFailure: block) bloqueia; a de arquivos
    // (onFailure: continue) deixa seguir. Negar com JSON aqui travaria todo Write, Edit e Bash.
    if (modoAgencia(pastaProjeto(evento))) {
      process.stderr.write('Agência: não consegui ler o pedido. Uma escrita na Meta fica bloqueada por segurança; nada foi feito na Meta.\n')
      process.exit(1)
    }
    calado()
  }
  if (evento.tool_name.startsWith('mcp__')) guardaMeta(evento)
  else guardaArquivos(evento)
} catch {
  if (ESCRITA_META.test(String(evento?.tool_name ?? '')) && modoAgencia(pastaProjeto(evento))) {
    negar('entrada_ilegivel', 'não consegui avaliar este pedido e bloqueei por segurança. Nada foi feito na Meta.')
  }
  calado()
}
