// Funcoes comuns aos hooks do plugin negocio. So modulos nativos do Node. Nunca le nem imprime token.
import { readFileSync, existsSync, statSync, realpathSync, lstatSync, readlinkSync } from 'node:fs'
import { join, resolve, relative, isAbsolute, dirname, basename } from 'node:path'
import { homedir } from 'node:os'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'

export const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/
export const MODOS_SEM_HUMANO = ['bypassPermissions', 'dontAsk', 'auto']
export const PLUGIN_ROOT = resolve(process.env.CLAUDE_PLUGIN_ROOT || join(dirname(fileURLToPath(import.meta.url)), '..', '..'))

export function decidir (decisao, motivo, evento = 'PreToolUse') {
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: evento, permissionDecision: decisao, permissionDecisionReason: motivo } }))
  process.exit(0)
}
export const negar = (m) => decidir('deny', m)
export const perguntar = (m) => decidir('ask', m)
export const seguir = () => process.exit(0)

// Le a entrada do hook. Entrada ilegivel ou que nao e objeto: nega (falha fechada).
export function lerEntrada (motivo = 'Não consegui ler o pedido. Nada foi feito.') {
  let e
  try { e = JSON.parse(readFileSync(0, 'utf8')) } catch { negar(motivo) }
  if (!e || typeof e !== 'object' || Array.isArray(e)) negar(motivo)
  if (e.tool_input !== undefined && (e.tool_input === null || typeof e.tool_input !== 'object' || Array.isArray(e.tool_input))) negar(motivo)
  return e
}

export const projeto = (e) => resolve(process.env.CLAUDE_PROJECT_DIR || e.cwd || process.cwd())
// Subagente (contratos 6.2): so a entrada com agent_id. agent_type sem agent_id vem da sessao principal aberta
// com --agent e nao conta como subagente.
export const deSubagente = (e) => Boolean(e.agent_id)

// Raiz do cliente: fabrica/ ou fabrica/clientes/<slug>/ (contratos 2.2). Slug validado.
export function raizCliente (base) {
  const fab = join(base, 'fabrica')
  const clientes = join(fab, 'clientes')
  if (existsSync(clientes) && statSync(clientes).isDirectory()) {
    let ativo
    try { ativo = JSON.parse(readFileSync(join(fab, 'config', 'cliente-ativo.json'), 'utf8')) } catch { return { ok: false, motivo: 'Modo agência sem cliente ativo. Digite /agencia:multi-cliente.' } }
    if (!ativo || ativo.versao !== 1 || !SLUG.test(String(ativo.slug || ''))) return { ok: false, motivo: 'O cliente ativo em fabrica/config/cliente-ativo.json não tem versao 1 e um slug válido. Digite /agencia:multi-cliente.' }
    return { ok: true, agencia: true, slug: ativo.slug, raiz: join(clientes, ativo.slug), rel: `fabrica/clientes/${ativo.slug}` }
  }
  return { ok: true, agencia: false, slug: null, raiz: fab, rel: 'fabrica' }
}

// Caminho relativo ao projeto, com barras normais; null se sair do projeto.
export function relProjeto (base, alvo) {
  if (typeof alvo !== 'string' || !alvo) return null
  const abs = isAbsolute(alvo) ? resolve(alvo) : resolve(base, alvo)
  const rel = relative(base, abs).split('\\').join('/')
  if (rel.startsWith('..') || isAbsolute(rel)) return null
  return rel
}
// Caminho real de um alvo que pode ainda nao existir: resolve atalhos (symlink) da pasta-mae que ja existe e,
// se o proprio arquivo for um atalho, para onde ele aponta. /tmp/x vira /private/tmp/x no macOS. Sem acesso: devolve o
// caminho absoluto como veio.
export function caminhoReal (abs, prof = 0) {
  const alvo = resolve(abs)
  if (prof > 20) return alvo
  try { return realpathSync(alvo) } catch { /* ainda nao existe, ou atalho quebrado */ }
  try {
    if (lstatSync(alvo).isSymbolicLink()) return caminhoReal(resolve(dirname(alvo), readlinkSync(alvo)), prof + 1)
  } catch { /* nao existe */ }
  const pai = dirname(alvo)
  if (pai === alvo) return alvo
  return join(caminhoReal(pai, prof + 1), basename(alvo))
}
// Caminho real relativo ao projeto real, com barras normais; null se sair do projeto.
export function relReal (base, alvo) {
  if (typeof alvo !== 'string' || !alvo) return null
  const b = caminhoReal(base)
  const abs = caminhoReal(isAbsolute(alvo) ? alvo : resolve(base, alvo))
  const rel = relative(b, abs).split('\\').join('/')
  if (rel.startsWith('..') || isAbsolute(rel)) return null
  return rel
}
export function dentroDe (pasta, alvoAbs) {
  const rel = relative(resolve(pasta), resolve(alvoAbs))
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel))
}

// Agentes do plugin negocio. Nome curto so conta como do plugin se o aluno nao tiver agente proprio com esse nome.
const PAPEIS = ['pesquisador-mercado', 'estrategista']
export function papelNegocio (e, base) {
  const t = typeof e.agent_type === 'string' ? e.agent_type : ''
  if (!t) return null
  const m = t.match(/^(negocio:)?([a-z0-9-]+)$/)
  if (!m || !PAPEIS.includes(m[2])) return null
  if (m[1]) return m[2]
  const doAluno = [join(base, '.claude', 'agents', `${m[2]}.md`), join(homedir(), '.claude', 'agents', `${m[2]}.md`)]
  return doAluno.some((f) => existsSync(f)) ? null : m[2]
}

// Varre objetos e textos JSON aninhados (ate 6 niveis) e chama visitar(chave, valor, caminho).
export function varrer (o, visitar, prof = 0, caminho = '') {
  if (prof > 6 || o === null || o === undefined) return
  if (typeof o === 'string') {
    if (/^\s*[{[]/.test(o)) { try { varrer(JSON.parse(o), visitar, prof + 1, caminho) } catch { /* texto comum */ } }
    return
  }
  if (typeof o !== 'object') return
  for (const [k, v] of Object.entries(o)) {
    const c = caminho ? `${caminho}.${k}` : k
    visitar(k, v, c)
    if (v && (typeof v === 'object' || typeof v === 'string')) varrer(v, visitar, prof + 1, c)
  }
}

// URL de saida de um agente que le conteudo de terceiros (contra exfiltracao).
export function urlSuspeita (bruta) {
  if (typeof bruta !== 'string' || !bruta.trim()) return 'endereço vazio'
  let s = bruta.trim()
  if (s === 'back' || s === 'forward') return null
  if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = 'https://' + s
  let u
  try { u = new URL(s) } catch { return 'endereço que não abre como URL' }
  if (!['http:', 'https:'].includes(u.protocol)) return `esquema ${u.protocol} (só http e https)`
  const h = u.hostname.toLowerCase().replace(/^\[|\]$/g, '')
  if (!h || h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local') || h.endsWith('.internal') || /^\d+\.\d+\.\d+\.\d+$/.test(h) || h.includes(':') || /^\d+$/.test(h)) return `endereço local ou IP (${h})`
  if (u.username || u.password) return 'endereço com usuário ou senha'
  if ((u.search.length + u.hash.length) > 200) return 'endereço com parâmetros longos demais (mais de 200 caracteres depois do ? ou #)'
  return null
}

// Paginas logadas que o plugin nunca abre no Chrome (viram print ou CSV que o aluno salva).
const LOGADAS = [/^business\.facebook\.com$/, /^adsmanager\.facebook\.com$/, /^(www\.|m\.)?facebook\.com\/(adsmanager|ads\/manager|events_manager|business|settings|messages|billing)/,
  /^(www\.)?instagram\.com\/(accounts|direct)/, /^mail\.google\.com$/, /^accounts\.google\.com$/, /^ads\.google\.com$/, /^analytics\.google\.com$/, /^business\.google\.com$/,
  /^web\.whatsapp\.com$/, /^business\.whatsapp\.com$/, /^outlook\.(live|office)\.com$/, /^ads\.tiktok\.com$/, /^business\.tiktok\.com$/, /^console\.apify\.com$/,
  /^app\.(cakto|hotmart|kiwify|eduzz)\./, /^(app|dashboard)\.kiwify\.com/]
export function paginaLogada (bruta) {
  let s = String(bruta || '').trim()
  if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = 'https://' + s
  let u
  try { u = new URL(s) } catch { return false }
  const alvo = u.hostname.toLowerCase() + u.pathname.toLowerCase()
  return LOGADAS.some((re) => re.test(u.hostname.toLowerCase()) || re.test(alvo))
}

export const sha256 = (txt) => createHash('sha256').update(txt).digest('hex')

export function lerJsonl (f) {
  if (!existsSync(f)) return []
  return readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l) } catch { return null } }).filter(Boolean)
}

// Hash do pedido ao Apify: actor, URLs de partida (ordenadas) e quantidade. Igual em fabrica.mjs e no guarda.
export function hashPedidoApify (actor, urls, quantidade) {
  const a = String(actor || '').trim().toLowerCase().replace('~', '/')
  const u = [...new Set((urls || []).map((x) => String(x).trim()))].sort()
  return sha256(JSON.stringify({ actor: a, urls: u, quantidade: Number(quantidade) }))
}
export const SIM_APIFY = 'Sim, rodar esta coleta'
export const PERGUNTA_APIFY = /Rodar a coleta (\d{4}-\d{2}-\d{2}-\d+) \(([0-9a-f]{8})\) de até (\d+) anúncios por até US\$ (\d+\.\d{2})\?/
export const APROVADOR = 'aluno:AskUserQuestion'
export const reais = (c) => 'R$ ' + (c / 100).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.')
export const dolares = (c) => 'US$ ' + (c / 100).toFixed(2)
