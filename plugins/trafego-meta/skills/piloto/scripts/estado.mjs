// Estado do piloto automático (docs/contratos.md, 4.14). Só módulos nativos do Node.
// Uso (sempre com a raiz do cliente, que scripts/raiz.mjs devolve):
//   node estado.mjs conferir <raiz>                      o que está em dia e o que precisa rodar
//   node estado.mjs iniciar  <raiz> [--ficticio]         cria logs/piloto.json se faltar e grava retomado_em;
//                            caso_ficticio vem da ficha (ou do brief) e cliente de negocio.slug do brief, sem depender da flag
//   node estado.mjs marcar   <raiz> <etapa> <status> [--resumo "..."] [--pergunta "..."] [--erro "..."]
//   node estado.mjs refazer  <raiz> <etapa|tudo>         volta a etapa e as que dependem dela para pendente
//   node estado.mjs perfil   <raiz> <tipo_negocio|auto> <pasta-dos-perfis> <versao-do-plugin>
//                            auto: tipo da oferta em unit_economics.oferta_base; se for null, negocio.tipo_negocio
//   node estado.mjs custos   <raiz> [--desde <ISO>]      soma logs/custos.jsonl por modelo
//   node estado.mjs sha      <raiz> <arquivo>... [--sem-montadas]   sha256 pela regra 4.14.3
//                            --sem-montadas: em criativos/vereditos-midia.csv, ignora também as linhas de origem montada;
//                            em criativos/politica.md, as linhas da tabela dessas imagens e a linha "Imagens montadas:"
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { agoraIso, escreverCsv, hashPlano, lerCsv, sha256 } from '../../../scripts/comum.mjs'

// As 11 etapas da tabela 4.14.1 do contrato, na ordem. Pasta termina com "/"; arquivo ou pasta opcional termina com "?".
const ETAPAS = [
  { id: 'diagnostico', skill: 'negocio:diagnostico', agentes: ['negocio:estrategista'],
    entradas: ['negocio/ficha.yaml'], saidas: ['negocio/brief.yaml', 'negocio/diagnostico.md', 'config/teto.json'] },
  { id: 'perfil', skill: 'trafego-meta:piloto', agentes: [],
    entradas: ['negocio/brief.yaml'], saidas: ['trafego/perfil.yaml'] },
  { id: 'pesquisa-mercado', skill: 'negocio:pesquisa-mercado', agentes: ['negocio:pesquisador-mercado', 'negocio:estrategista'],
    entradas: ['negocio/brief.yaml'], saidas: ['pesquisa/mercado.md', 'pesquisa/concorrentes.csv', 'pesquisa/voz-do-cliente.md', 'negocio/estrategia.md'] },
  { id: 'anuncios-concorrentes', skill: 'negocio:anuncios-concorrentes', agentes: ['negocio:pesquisador-mercado'],
    entradas: ['pesquisa/concorrentes.csv'], saidas: ['pesquisa/anuncios.csv', 'pesquisa/anuncios.md'] },
  { id: 'analise-criativos', skill: 'criativos:analise-criativos', agentes: ['criativos:diretor-criativo'],
    entradas: ['pesquisa/anuncios.csv', 'pesquisa/concorrentes.csv'], saidas: ['criativos/analise.md'] },
  { id: 'conceitos', skill: 'criativos:conceitos', agentes: ['criativos:diretor-criativo'],
    entradas: ['criativos/analise.md', 'negocio/estrategia.md', 'pesquisa/mercado.md', 'pesquisa/voz-do-cliente.md', 'negocio/brief.yaml', 'trafego/perfil.yaml'],
    saidas: ['criativos/conceitos.md'] },
  { id: 'copy-anuncios', skill: 'criativos:copy-anuncios', agentes: ['criativos:copywriter'],
    entradas: ['criativos/conceitos.md', 'pesquisa/voz-do-cliente.md', 'negocio/brief.yaml', 'trafego/perfil.yaml'],
    saidas: ['criativos/copy.csv', 'criativos/conversa.md?'] },
  { id: 'roteiros', skill: 'criativos:roteiros', agentes: ['criativos:copywriter'],
    entradas: ['criativos/conceitos.md', 'pesquisa/voz-do-cliente.md', 'negocio/brief.yaml', 'trafego/perfil.yaml'], saidas: ['criativos/roteiros/'] },
  { id: 'revisar-politica', skill: 'criativos:revisar-politica', agentes: ['criativos:revisor-compliance'],
    entradas: ['criativos/copy.csv', 'criativos/roteiros/', 'criativos/conversa.md?', 'negocio/brief.yaml', 'trafego/perfil.yaml'],
    saidas: ['criativos/politica.md', 'criativos/vereditos-midia.csv'] },
  // Etapa 10: criativos:producao, depois criativos:montar-imagens (imagens montadas a partir do anúncio validado
  // do concorrente, grátis) e criativos:revisar-politica montadas (revisão das imagens prontas).
  { id: 'producao', skill: 'criativos:producao', agentes: ['criativos:diretor-criativo', 'criativos:revisor-compliance'],
    skills: ['criativos:producao', 'criativos:montar-imagens', 'criativos:revisar-politica'],
    entradas: ['criativos/conceitos.md', 'criativos/copy.csv', 'criativos/roteiros/', 'criativos/politica.md', 'criativos/vereditos-midia.csv', 'negocio/brief.yaml',
      'pesquisa/anuncios.csv?', 'criativos/marca/?', 'criativos/fotos/?'],
    saidas: ['criativos/producao.md', 'criativos/briefing/?', 'criativos/midia/fonte/?', 'criativos/midia/?'] },
  { id: 'planejar-campanha', skill: 'trafego-meta:planejar-campanha', agentes: ['trafego-meta:media-buyer'],
    entradas: ['negocio/brief.yaml', 'negocio/estrategia.md', 'criativos/conceitos.md', 'criativos/copy.csv', 'criativos/politica.md',
      'criativos/vereditos-midia.csv', 'criativos/conversa.md?', 'criativos/midia/', 'trafego/perfil.yaml', 'config/teto.json', 'trafego/auditoria.md?'],
    saidas: ['trafego/plano.json', 'trafego/plano.md'] }
]
const semOpcional = rel => rel.replace(/\?$/, '')

// Seções ou colunas mínimas por arquivo (docs/contratos.md, seções 4 e 5).
const EXIGE = {
  'negocio/brief.yaml': [/^versao: 1\s*$/m, /^\s+tipo_negocio:/m, /^unit_economics:/m],
  'negocio/diagnostico.md': [/Contas/, /prontid/i],
  'negocio/estrategia.md': [/Posicionamento/, /a01/],
  'config/teto.json': [],
  'trafego/perfil.yaml': [/^versao: 1\s*$/m, /^tipo_negocio: [a-z0-9-]+$/m, /^criativos:/m],
  'pesquisa/mercado.md': [/Concorrentes/, /Fontes/],
  'pesquisa/voz-do-cliente.md': [/Cita/, /dores/i],
  'pesquisa/anuncios.md': [/Ressalva/i],
  'criativos/analise.md': [/Matriz/i],
  'criativos/conceitos.md': [/^## c01/m],
  'criativos/politica.md': [/veredito/i],
  'trafego/plano.md': [/^# .*[0-9a-f]{64}/]
}
const COLUNAS = {
  'pesquisa/concorrentes.csv': ['slug', 'nome', 'tipo', 'fontes'],
  'pesquisa/anuncios.csv': ['id', 'plataforma', 'concorrente', 'data_inicio'],
  'criativos/copy.csv': ['id', 'conceito', 'texto_principal', 'veredito'],
  'criativos/vereditos-midia.csv': ['id_peca', 'tipo', 'arquivo_midia', 'gancho', 'veredito']
}
// CSV que pode sair só com o cabeçalho (a revisão grava vereditos-midia.csv antes de a produção listar as imagens).
// anuncios.csv também: a etapa 4 não para (contrato 4.14.1) e o negocio:anuncios-concorrentes aceita a coleta sem anúncio
// (fabrica.mjs conferir anuncios). As duas regras precisam dizer o mesmo.
const CSV_PODE_VAZIO = ['criativos/vereditos-midia.csv', 'pesquisa/anuncios.csv']
const COLUNAS_VEREDITO = ['veredito', 'motivo_veredito', 'texto_substituto']
// Plano pronto a não ser pelos ids da Página e do Pixel ("PREENCHER"): falta só conectar a Meta.
const FALTAM_IDS = 'faltam_ids'

// Leitura mínima de brief.yaml (contrato 4.1), sem dependência de npm: só os campos que o piloto usa.
function bloco (texto, chave) {
  const linhas = texto.split('\n')
  const i = linhas.findIndex(l => l.startsWith(chave + ':'))
  if (i < 0) return ''
  const fim = linhas.findIndex((l, j) => j > i && /^\S/.test(l))
  return linhas.slice(i + 1, fim < 0 ? undefined : fim).join('\n')
}
function valor (texto, re) {
  const m = texto.match(re)
  if (!m) return null
  const v = m[1].trim().replace(/^["']|["']$/g, '')
  return v === 'null' || v === '~' || v === '' ? null : v
}
function lerBrief () {
  const texto = readFileSync(arq('negocio/brief.yaml'), 'utf8')
  const tipoNegocio = valor(bloco(texto, 'negocio'), /^ {2}tipo_negocio:[ \t]*(.*)$/m)
  const ofertaBase = valor(bloco(texto, 'unit_economics'), /^ {2}oferta_base:[ \t]*(.*)$/m)
  const ofertas = bloco(texto, 'ofertas').split(/^ {2}- /m).slice(1).map(t => ({
    id: valor('    ' + t, /^ {4}id:[ \t]*(.*)$/m),
    tipo_negocio: valor(t, /^ {4}tipo_negocio:[ \t]*(.*)$/m)
  }))
  const fichaSha = valor(bloco(texto, 'fonte'), /^ {2}ficha_sha256:[ \t]*(.*)$/m)
  const daBase = ofertas.find(o => o.id === ofertaBase)
  const slug = valor(bloco(texto, 'negocio'), /^ {2}slug:[ \t]*(.*)$/m)
  const ficticio = valor(texto, /^caso_ficticio:[ \t]*([^#\n]*)/m)
  return { tipoNegocio, ofertaBase, tipoDoPlano: daBase?.tipo_negocio ?? tipoNegocio, fichaSha, slug, casoFicticio: ficticio === null ? null : ficticio === 'true' }
}
// caso_ficticio da ficha (contrato 4.11): true, false ou null quando falta.
function ficticioDaFicha () {
  try {
    const v = valor(readFileSync(arq('negocio/ficha.yaml'), 'utf8'), /^caso_ficticio:[ \t]*([^#\n]*)/m)
    return v === null ? null : v === 'true'
  } catch { return null }
}
// Cliente e caso fictício lidos dos arquivos, sem depender de o modelo passar --ficticio.
// Ordem: brief (depois do diagnóstico), ficha, teto. A flag --ficticio só acrescenta.
function identificar (j) {
  let brief = null
  try { brief = lerBrief() } catch { /* sem brief ainda */ }
  let doTeto = null
  try { doTeto = JSON.parse(readFileSync(arq('config/teto.json'), 'utf8')).cliente ?? null } catch { /* sem teto ainda */ }
  j.cliente = brief?.slug ?? j.cliente ?? doTeto ?? null
  const ficticio = brief?.casoFicticio ?? ficticioDaFicha()
  j.caso_ficticio = resto.includes('--ficticio') || (ficticio ?? j.caso_ficticio ?? false)
  return j
}

const [comando, raiz, ...resto] = process.argv.slice(2)
const opt = nome => { const i = resto.indexOf('--' + nome); return i > -1 ? resto[i + 1] : null }
const sair = (obj, codigo = 0) => { console.log(JSON.stringify(obj, null, 2)); process.exit(codigo) }
if (!comando || !raiz) sair({ ok: false, erro: 'Uso: node estado.mjs <conferir|iniciar|marcar|refazer|perfil|custos|sha> <raiz> ...' }, 2)

const arq = rel => join(raiz, rel)
const caminhoPiloto = arq('logs/piloto.json')

// Lista os arquivos de uma entrada: pasta termina com "/", opcional termina com "?". Só arquivos: a subpasta
// criativos/midia/fonte/ (HTML das imagens montadas) é outra entrada, e não conta dentro de criativos/midia/.
function expandir (rel) {
  const opcional = rel.endsWith('?')
  const r = opcional ? rel.slice(0, -1) : rel
  if (r.endsWith('/')) {
    const pasta = arq(r)
    if (!existsSync(pasta)) return []
    return readdirSync(pasta).filter(n => !n.startsWith('.') && statSync(join(pasta, n)).isFile()).sort().map(n => r + n)
  }
  return opcional && !existsSync(arq(r)) ? [] : [r]
}

// Regra 4.14.3, com as imagens montadas: as linhas de origem montada de criativos/vereditos-midia.csv e as
// linhas dessas imagens na tabela de criativos/politica.md são gravadas e revisadas na etapa producao. Elas não
// contam na saída de revisar-politica nem na entrada de producao (senão a etapa 10 mudaria a própria entrada e a 9
// pareceria editada); contam na entrada de planejar-campanha, que precisa ver a imagem aprovada.
const SEM_MONTADAS = new Set(['revisar-politica:saida', 'producao:entrada'])
// Arquivos de origem montada em criativos/vereditos-midia.csv (as imagens de criativos:montar-imagens).
function arquivosMontados () {
  try {
    const { registros } = lerCsv(readFileSync(arq('criativos/vereditos-midia.csv'), 'utf8'))
    return new Set(registros.filter(r => r.origem === 'montada').map(r => r.arquivo_midia))
  } catch { return new Set() }
}
function shaArquivo (rel, { semMontadas = false, comResumoMontadas = true } = {}) {
  const p = arq(rel)
  if (!existsSync(p)) return null
  if (rel.startsWith('criativos/midia/')) return sha256(`${rel.split('/').pop()}:${statSync(p).size}`)
  if (rel === 'trafego/plano.json') { try { return JSON.parse(readFileSync(p, 'utf8')).hash ?? null } catch { return null } }
  if (rel === 'criativos/copy.csv') {
    const { cabecalho, registros } = lerCsv(readFileSync(p, 'utf8'))
    const cab = cabecalho.filter(c => !COLUNAS_VEREDITO.includes(c))
    return sha256(escreverCsv(cab, registros))
  }
  // Regra 4.14.3: na saída da revisão e na entrada da produção, criativos/politica.md sem as linhas da tabela das
  // imagens montadas (origem montada em vereditos-midia.csv) e sem a linha "Imagens montadas:" (com a linha em branco
  // de antes). A etapa 10 revisa as imagens prontas e grava só isso (vereditos.mjs --revisao-montadas, que não mexe
  // no resto do arquivo, nem no "Resumo:" da etapa 9): é saída dela, não edição do aluno.
  if (rel === 'criativos/politica.md' && semMontadas) {
    const montadas = arquivosMontados()
    const celula = l => (l.split(/(?<!\\)\|/)[1] || '').trim()
    const linhas = readFileSync(p, 'utf8').split('\n').filter(l => !(l.startsWith('|') && montadas.has(celula(l))))
    if (comResumoMontadas) {
      const i = linhas.findIndex(l => l.startsWith('Imagens montadas:'))
      if (i >= 0) linhas.splice(i > 0 && linhas[i - 1] === '' ? i - 1 : i, i > 0 && linhas[i - 1] === '' ? 2 : 1)
    }
    return sha256(linhas.join('\n'))
  }
  // Regra 4.14.3: sem as linhas com veredito pendente, que a etapa producao acrescenta.
  if (rel === 'criativos/vereditos-midia.csv') {
    const { cabecalho, registros } = lerCsv(readFileSync(p, 'utf8'))
    return sha256(escreverCsv(cabecalho, registros.filter(r => r.veredito !== 'pendente' && !(semMontadas && r.origem === 'montada'))))
  }
  return sha256(readFileSync(p))
}

// Devolve null quando o arquivo passa no contrato, ou o problema em PT-BR.
function problema (rel) {
  const p = arq(rel)
  if (!existsSync(p)) return 'não existe'
  const texto = readFileSync(p, 'utf8')
  if (rel.endsWith('.json')) {
    let j
    try { j = JSON.parse(texto) } catch { return 'não abre como JSON' }
    if (j.versao !== 1) return `versao ${j.versao} desconhecida`
    if (rel === 'config/teto.json' && (j.unidade !== 'centavos' || j.confirmado_por_humano !== true)) return 'teto sem centavos ou sem confirmação sua'
    if (rel === 'trafego/plano.json') {
      if (hashPlano(j) !== j.hash) return 'hash não bate com o conteúdo'
      const falhos = Array.isArray(j.checks) ? j.checks.filter(c => !c.ok).map(c => c.id) : ['checks']
      if (falhos.length === 1 && falhos[0] === 'ids_preenchidos') return FALTAM_IDS
      if (!Array.isArray(j.checks) || falhos.length) return 'tem check com problema'
    }
    return null
  }
  if (rel.endsWith('.csv')) {
    const { cabecalho, registros } = lerCsv(texto)
    const falta = (COLUNAS[rel] || []).filter(c => !cabecalho.includes(c))
    if (falta.length) return `faltam as colunas ${falta.join(', ')}`
    if (!registros.length && !CSV_PODE_VAZIO.includes(rel)) return 'sem linhas'
    return null
  }
  if (rel.endsWith('.md')) {
    const linhas = texto.split('\n')
    if (!linhas[0].startsWith('# ')) return 'não começa com "# título"'
    if (!linhas.slice(0, 4).some(l => /^Gerado por [a-z-]+:[a-z-]+/.test(l))) return 'falta a linha "Gerado por"'
  }
  for (const re of EXIGE[rel] || []) if (!re.test(texto)) return `falta ${re.source.replace(/[\\^$]/g, '')}`
  return null
}

function problemaSaida (rel) {
  const opcional = rel.endsWith('?')
  if (opcional) {
    const r = semOpcional(rel)
    if (r.endsWith('/') ? !expandir(rel).length : !existsSync(arq(r))) return null
    return r.endsWith('/') ? null : problema(r)
  }
  if (rel.endsWith('/')) {
    const lista = expandir(rel)
    if (!lista.length) return 'pasta vazia ou ausente'
    if (rel === 'criativos/roteiros/' && !lista.some(f => /c[0-9]{2}-r[0-9]+\.md$/.test(f))) return 'sem roteiro no formato c01-r1.md'
    return null
  }
  return problema(rel)
}

function etapaNova (e, i) {
  return { ordem: i + 1, id: e.id, skill: e.skill, agentes: e.agentes, status: 'pendente',
    entradas: [], saidas: [], iniciada_em: null, concluida_em: null, resumo: null, pergunta: null, erro: null }
}
// logs/piloto.json de uma versão com menos etapas (antes da etapa producao): acrescenta a etapa que falta como
// pendente, põe tudo na ordem de ETAPAS e renumera. Plano pronto com etapa nova volta para em_andamento.
let etapasAcrescentadas = []
function completarEtapas (j) {
  if (!Array.isArray(j.etapas)) j.etapas = []
  const porId = new Map(j.etapas.map(e => [e.id, e]))
  etapasAcrescentadas = ETAPAS.filter(e => !porId.has(e.id)).map(e => e.id)
  const extras = j.etapas.filter(e => !ETAPAS.some(d => d.id === e.id))
  // skill e agentes vêm sempre da tabela atual (a etapa producao passou a chamar também o revisor-compliance)
  j.etapas = ETAPAS.map((d, i) => Object.assign(porId.get(d.id) ?? etapaNova(d, i), { ordem: i + 1, skill: d.skill, agentes: d.agentes })).concat(extras)
  if (etapasAcrescentadas.length && j.status === 'plano_pronto') { j.status = 'em_andamento'; j.etapa_atual = null }
  return j
}
function lerPiloto () {
  if (!existsSync(caminhoPiloto)) return null
  const j = JSON.parse(readFileSync(caminhoPiloto, 'utf8'))
  if (j.versao !== 1) throw new Error(`logs/piloto.json com versao ${j.versao} desconhecida`)
  return completarEtapas(j)
}
function gravarPiloto (j) {
  j.atualizado_em = agoraIso()
  mkdirSync(arq('logs'), { recursive: true })
  writeFileSync(caminhoPiloto, JSON.stringify(j, null, 2) + '\n')
}
function novoPiloto () {
  return identificar({
    versao: 1, gerado_por: 'trafego-meta:piloto', caso_ficticio: false, cliente: null,
    iniciado_em: agoraIso(), atualizado_em: agoraIso(), status: 'em_andamento', etapa_atual: null,
    ficha_sha256: shaArquivo('negocio/ficha.yaml'), tipo_negocio: null, plano_hash: null,
    etapas: ETAPAS.map(etapaNova)
  })
}

function dependentes (id) {
  const fila = [id]; const todos = new Set([id])
  while (fila.length) {
    const idAtual = fila.shift()
    const atual = ETAPAS.find(e => e.id === idAtual)
    const saidas = atual.saidas.map(semOpcional)
    for (const e of ETAPAS) {
      if (todos.has(e.id)) continue
      if (e.entradas.some(x => saidas.includes(semOpcional(x)))) { todos.add(e.id); fila.push(e.id) }
    }
  }
  return ETAPAS.map(e => e.id).filter(id => todos.has(id))
}

function shasDe (lista, etapa = null, lado = null) {
  const semMontadas = SEM_MONTADAS.has(`${etapa}:${lado}`)
  return lista.flatMap(expandir).map(a => ({ arquivo: a, sha256: shaArquivo(a, { semMontadas }) })).filter(x => x.sha256)
}
// sha256 gravado que ainda vale para o arquivo: o da regra atual ou, em criativos/politica.md sem as montadas, o dos
// bytes inteiros ou o da regra de antes da linha "Imagens montadas:" (logs/piloto.json gravado antes de cada regra não
// fica fora de dia por isso).
function mesmoSha (gravado, x, etapa, lado) {
  if (gravado === x.sha256) return true
  // regra anterior: sem as linhas das montadas, mas com a linha "Imagens montadas:" (que ela não conhecia)
  return x.arquivo === 'criativos/politica.md' && SEM_MONTADAS.has(`${etapa}:${lado}`) &&
    (gravado === shaArquivo(x.arquivo) || gravado === shaArquivo(x.arquivo, { semMontadas: true, comResumoMontadas: false }))
}

if (comando === 'sha') {
  const semMontadas = resto.includes('--sem-montadas')
  sair({ ok: true, arquivos: resto.filter(a => a !== '--sem-montadas').map(a => ({ arquivo: a, sha256: shaArquivo(a, { semMontadas }) })) })
}

// Versão do plugin para o perfil.yaml: a do .claude-plugin/plugin.json, para não ficar presa num número fixo nas skills.
function versaoDoPlugin () {
  try { return JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../../../.claude-plugin/plugin.json'), 'utf8')).version || 'desconhecida' } catch { return 'desconhecida' }
}

if (comando === 'perfil') {
  let [tipo, pasta, versaoPlugin] = resto
  if (tipo === 'auto') {
    try { tipo = lerBrief().tipoDoPlano } catch { sair({ ok: false, erro: 'Não consegui ler negocio/brief.yaml. Digite /negocio:diagnostico.' }, 1) }
    if (!tipo) sair({ ok: false, erro: 'O brief não diz o tipo de negócio (tipo_negocio é null).', falta_tipo: true }, 1)
  }
  const fonte = join(pasta || '', `${tipo}.md`)
  if (!tipo || !/^[a-z0-9-]+$/.test(tipo) || !existsSync(fonte)) sair({ ok: false, erro: `Não achei o perfil "${tipo}" em ${pasta}.` }, 1)
  const md = readFileSync(fonte, 'utf8')
  const bloco = md.match(/## Parâmetros\s*\n+```yaml\n([\s\S]*?)```/)
  if (!bloco) sair({ ok: false, erro: `O perfil ${tipo}.md não tem o bloco de parâmetros.` }, 1)
  const hoje = agoraIso().slice(0, 10)
  const yaml = `versao: 1\ngerado_por: trafego-meta:piloto\ngerado_em: ${hoje}\ntipo_negocio: ${tipo}\nversao_plugin: ${versaoPlugin || versaoDoPlugin()}\nfonte: perfis/${tipo}.md\n${bloco[1]}`
  // Mesmo tipo e mesmos parâmetros: não regrava. Regravar só mudaria gerado_em (e a versão do plugin), o sha256
  // do arquivo mudaria e as etapas que leem o perfil (6 a 11) ficariam fora de dia sem nada ter mudado.
  const atual = existsSync(arq('trafego/perfil.yaml')) ? readFileSync(arq('trafego/perfil.yaml'), 'utf8') : null
  const essencia = t => String(t).replace(/^(gerado_em|versao_plugin):.*\n/gm, '')
  if (atual !== null && essencia(atual) === essencia(yaml)) sair({ ok: true, arquivo: 'trafego/perfil.yaml', tipo_negocio: tipo, regravado: false, motivo: 'mesmo tipo e mesmos parâmetros; o arquivo ficou como estava' })
  mkdirSync(arq('trafego'), { recursive: true })
  writeFileSync(arq('trafego/perfil.yaml'), yaml)
  sair({ ok: true, arquivo: 'trafego/perfil.yaml', tipo_negocio: tipo, regravado: true })
}

if (comando === 'custos') {
  const desde = opt('desde')
  const p = arq('logs/custos.jsonl')
  const linhas = existsSync(p) ? readFileSync(p, 'utf8').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l) } catch { return null } }).filter(Boolean) : []
  const porModelo = {}
  let pagos = 0
  for (const l of linhas) {
    if (desde && String(l.ts) < desde) continue
    if (l.servico === 'claude') {
      const m = l.modelo || 'desconhecido'
      porModelo[m] ??= { chamadas: 0, tokens_total: 0, sem_contagem: 0, valor_usd: 0 }
      porModelo[m].chamadas += l.chamadas || 0
      if (Number.isInteger(l.tokens_total)) porModelo[m].tokens_total += l.tokens_total; else porModelo[m].sem_contagem++
      if (typeof l.valor === 'number') porModelo[m].valor_usd += l.valor
    } else if (l.tipo === 'gasto') pagos++
  }
  sair({ ok: true, desde, por_modelo: porModelo, gastos_pagos: pagos })
}

let piloto
try { piloto = lerPiloto() } catch (e) { sair({ ok: false, erro: e.message }, 1) }

if (comando === 'iniciar') {
  const criado = !piloto
  piloto = piloto ? identificar(piloto) : novoPiloto()
  piloto.retomado_em = agoraIso()
  gravarPiloto(piloto)
  sair({ ok: true, criado, status: piloto.status, cliente: piloto.cliente, caso_ficticio: piloto.caso_ficticio, iniciado_em: piloto.iniciado_em, retomado_em: piloto.retomado_em, etapas_acrescentadas: etapasAcrescentadas })
}

if (comando === 'conferir') {
  const fichaAgora = shaArquivo('negocio/ficha.yaml')
  const resultado = ETAPAS.map(e => {
    const reg = piloto?.etapas.find(x => x.id === e.id)
    const problemas = e.saidas.map(s => [s, problemaSaida(s)]).filter(([, p]) => p).map(([s, p]) => `${s}: ${p}`)
    const entradas = shasDe(e.entradas, e.id, 'entrada')
    const faltaEntrada = e.entradas.filter(x => !x.endsWith('?')).flatMap(x => x.endsWith('/') ? (expandir(x).length ? [] : [x]) : (existsSync(arq(x)) ? [] : [x]))
    const mudou = reg && reg.entradas.length
      ? entradas.filter(x => !mesmoSha(reg.entradas.find(r => r.arquivo === x.arquivo)?.sha256, x, e.id, 'entrada')).map(x => x.arquivo)
        .concat(reg.entradas.filter(r => !entradas.find(x => x.arquivo === r.arquivo)).map(r => r.arquivo))
      : []
    const editadas = reg && reg.saidas.length
      ? shasDe(e.saidas, e.id, 'saida').filter(x => { const r = reg.saidas.find(s => s.arquivo === x.arquivo); return r && !mesmoSha(r.sha256, x, e.id, 'saida') }).map(x => x.arquivo)
      : []
    const statusReg = reg?.status ?? 'pendente'
    const faltamIds = problemas.length === 1 && problemas[0].endsWith(FALTAM_IDS)
    let fichaDoBriefMudou = false
    if (e.id === 'diagnostico' && fichaAgora) {
      try { const sha = lerBrief().fichaSha; fichaDoBriefMudou = !!sha && sha !== fichaAgora } catch { /* sem brief: precisa_rodar pelos problemas */ }
    }
    let situacao
    if (faltamIds) situacao = 'precisa_rodar'
    else if (fichaDoBriefMudou) situacao = 'precisa_rodar'
    else if (problemas.length) situacao = problemas.some(p => p.includes('não existe') || p.includes('ausente')) ? 'precisa_rodar' : 'saida_invalida'
    else if (statusReg === 'pendente' && (reg?.iniciada_em || reg?.concluida_em)) situacao = 'precisa_rodar'
    else if (statusReg === 'em_andamento' || statusReg === 'erro' || statusReg === 'aguardando_aluno') situacao = 'precisa_rodar'
    else if (mudou.length) situacao = 'precisa_rodar'
    else situacao = 'em_dia'
    return { id: e.id, skill: e.skill, skills: e.skills || [e.skill], status_registrado: statusReg, situacao, problemas, faltam_ids: faltamIds, ficha_mudou: fichaDoBriefMudou, entradas_que_faltam: faltaEntrada, entradas_que_mudaram: mudou, saidas_editadas: editadas }
  })
  const primeira = resultado.find(r => r.situacao !== 'em_dia') || null
  const fichaMudou = !!(piloto && piloto.ficha_sha256 && fichaAgora !== piloto.ficha_sha256) || resultado.some(r => r.ficha_mudou)
  sair({ ok: true, existe_piloto: !!piloto, etapas_acrescentadas: etapasAcrescentadas, ficha_existe: !!fichaAgora, ficha_mudou: fichaMudou, retomado_em: piloto?.retomado_em ?? null, iniciado_em: piloto?.iniciado_em ?? null, proxima_etapa: primeira?.id ?? null, etapas: resultado })
}

if (comando === 'refazer') {
  if (!piloto) sair({ ok: false, erro: 'Ainda não existe logs/piloto.json.' }, 1)
  const alvo = resto[0]
  const ids = alvo === 'tudo' ? ETAPAS.map(e => e.id) : ETAPAS.some(e => e.id === alvo) ? dependentes(alvo) : null
  if (!ids) sair({ ok: false, erro: `Etapa "${alvo}" não existe. Etapas: ${ETAPAS.map(e => e.id).join(', ')}` }, 1)
  for (const e of piloto.etapas) if (ids.includes(e.id)) Object.assign(e, { status: 'pendente', entradas: [], saidas: [], resumo: null, pergunta: null, erro: null })
  piloto.status = 'em_andamento'; piloto.etapa_atual = null; piloto.plano_hash = null
  gravarPiloto(piloto)
  sair({ ok: true, voltaram_para_pendente: ids })
}

if (comando === 'marcar') {
  const [id, status] = resto
  const validos = ['pendente', 'em_andamento', 'feita', 'pulada', 'aguardando_aluno', 'erro']
  if (!piloto) { piloto = novoPiloto() }
  const etapa = piloto.etapas.find(e => e.id === id)
  const def = ETAPAS.find(e => e.id === id)
  if (!etapa || !validos.includes(status)) sair({ ok: false, erro: `Use uma etapa de ${ETAPAS.map(e => e.id).join(', ')} e um status de ${validos.join(', ')}.` }, 1)
  etapa.status = status
  if (opt('resumo')) etapa.resumo = opt('resumo')
  etapa.pergunta = status === 'aguardando_aluno' ? opt('pergunta') : null
  etapa.erro = status === 'erro' ? opt('erro') : null
  if (status === 'em_andamento') { etapa.iniciada_em = agoraIso(); piloto.status = 'em_andamento'; piloto.etapa_atual = id }
  if (status === 'aguardando_aluno') { piloto.status = 'aguardando_aluno'; piloto.etapa_atual = id }
  if (status === 'erro') { piloto.status = 'erro'; piloto.etapa_atual = id }
  if (status === 'feita' || status === 'pulada') {
    const invalidas = def.saidas.map(s => [s, problemaSaida(s)]).filter(([, p]) => p)
    if (invalidas.length === 1 && invalidas[0][1] === FALTAM_IDS) {
      sair({ ok: false, problema: FALTAM_IDS, erro: `O plano está pronto, menos os ids da Página e do Pixel. Marque ${id} como aguardando_aluno e peça para conectar a Meta.` }, 1)
    }
    if (invalidas.length) sair({ ok: false, erro: `Não dá para marcar ${id} como ${status}: ${invalidas.map(([s, p]) => `${s} ${p}`).join('; ')}` }, 1)
    etapa.entradas = shasDe(def.entradas, def.id, 'entrada')
    etapa.saidas = shasDe(def.saidas, def.id, 'saida')
    etapa.concluida_em = agoraIso()
    piloto.etapa_atual = null
    piloto.status = 'em_andamento'
    if (id === 'diagnostico') { piloto.ficha_sha256 = shaArquivo('negocio/ficha.yaml'); identificar(piloto) }
    if (id === 'perfil') { try { piloto.tipo_negocio = readFileSync(arq('trafego/perfil.yaml'), 'utf8').match(/^tipo_negocio: ([a-z0-9-]+)/m)[1] } catch { /* segue */ } }
    if (id === 'planejar-campanha') { piloto.status = 'plano_pronto'; piloto.plano_hash = shaArquivo('trafego/plano.json') }
  }
  gravarPiloto(piloto)
  sair({ ok: true, etapa: id, status, status_piloto: piloto.status })
}

sair({ ok: false, erro: `Comando "${comando}" desconhecido.` }, 2)
