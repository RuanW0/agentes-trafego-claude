#!/usr/bin/env node
// Cria, troca, migra e arquiva clientes em fabrica/clientes/<slug>/.
// Nunca apaga a pasta de um cliente. Nunca toca em teto.json de outro cliente.
// Nunca escreve em logs/acoes.jsonl (só move o arquivo inteiro na migração).
//
// Uso:
//   node clientes.mjs novo --slug pilates-alameda --nome "Pilates Alameda" [--ficticio]
//   node clientes.mjs trocar --slug ingles-destravado
//   node clientes.mjs migrar --slug ingles-destravado            mostra o que vai mover
//   node clientes.mjs migrar --slug ingles-destravado --aplicar  move de verdade
//   node clientes.mjs arquivar --slug clinica-vertice
//   node clientes.mjs conferi --slug ingles-destravado --ids 120200000000000000,120200000000000001
//                                                                 registra que você conferiu no Gerenciador
//   node clientes.mjs exemplo                                     copia o caso fictício para ./fabrica
//   opção comum: --raiz <pasta> (padrão ./fabrica)
//
// Contratos: docs/contratos.md 2.1, 2.2, 4.3, 4.16 e 9.2.

import {
  readFileSync, writeFileSync, mkdirSync, readdirSync, cpSync, rmSync, statSync, renameSync
} from 'node:fs'
import { join, dirname, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { lerArgumentos, existe, ehPasta, lerTexto, lerJson, lerYamlArquivo, sha256, hojeLocal, agoraIso, SLUG } from '../../../scripts/lib.mjs'

const AQUI = dirname(fileURLToPath(import.meta.url))
const { pos, opc } = lerArgumentos(process.argv.slice(2))
const comando = pos[0]
const raiz = typeof opc.raiz === 'string' ? opc.raiz : 'fabrica'
const slug = typeof opc.slug === 'string' ? opc.slug : null

const PASTAS_CLIENTE = [
  'negocio',
  'pesquisa/coleta/mercado',
  'pesquisa/coleta/anuncios',
  'pesquisa/fontes',
  'criativos/roteiros',
  'criativos/midia',
  'trafego/insights',
  'trafego/relatorios',
  'config',
  'logs',
  'comercial'
]

function sair (msg, codigo = 1) {
  process.stdout.write(msg + '\n')
  process.exit(codigo)
}

function exigirSlug () {
  if (!slug) sair('Falta --slug. Ex.: --slug pilates-alameda')
  if (!SLUG.test(slug)) sair(`"${slug}" não serve como slug: use só letras minúsculas, números e hífen, sem acento (ex.: clinica-vertice).`)
}

function gravarAtivo (s) {
  const arq = join(raiz, 'config/cliente-ativo.json')
  mkdirSync(dirname(arq), { recursive: true })
  writeFileSync(arq, JSON.stringify({ versao: 1, slug: s, trocado_em: agoraIso() }) + '\n', 'utf8')
  return arq
}

function novoClienteYaml (destino, nome, ficticio) {
  const modelo = lerTexto(join(AQUI, '../templates/cliente.yaml'))
  if (modelo === null) sair('Não achei o modelo templates/cliente.yaml do plugin.')
  const texto = modelo
    .replaceAll('{{slug}}', slug)
    .replaceAll('{{nome}}', JSON.stringify(nome))
    .replaceAll('{{criado_em}}', hojeLocal())
    .replaceAll('{{caso_ficticio}}', ficticio ? 'true' : 'false')
    .replaceAll('{{status}}', 'onboarding')
  writeFileSync(destino, texto, 'utf8')
}

function dadosSoltosNaRaiz () {
  const soltos = []
  for (const n of ['negocio', 'pesquisa', 'criativos', 'trafego', 'logs']) if (ehPasta(join(raiz, n))) soltos.push(n + '/')
  if (ehPasta(join(raiz, 'config'))) {
    for (const f of readdirSync(join(raiz, 'config'))) if (f !== 'cliente-ativo.json') soltos.push('config/' + f)
  }
  return soltos
}

function novo () {
  exigirSlug()
  const nome = typeof opc.nome === 'string' ? opc.nome : null
  if (!nome) sair('Falta --nome. Ex.: --nome "Pilates Alameda"')
  const soltos = dadosSoltosNaRaiz()
  if (soltos.length && !ehPasta(join(raiz, 'clientes'))) {
    sair(`A pasta ${raiz}/ já tem os dados de um negócio (${soltos.join(', ')}). Antes de criar outro cliente, migre esse para fabrica/clientes/<slug>/ com: migrar --slug <slug-desse-negocio>`)
  }
  const pasta = join(raiz, 'clientes', slug)
  if (existe(pasta)) sair(`Já existe ${pasta}/. Para usar esse cliente: trocar --slug ${slug}`)
  for (const p of PASTAS_CLIENTE) mkdirSync(join(pasta, p), { recursive: true })
  novoClienteYaml(join(pasta, 'cliente.yaml'), nome, opc.ficticio === true)
  const ativo = gravarAtivo(slug)
  sair([
    `Cliente criado: ${pasta}/`,
    `Ficha do cliente: ainda não existe; rode /negocio:comecar com este cliente ativo para copiar o modelo em ${join(pasta, 'negocio/ficha.yaml')}.`,
    `Cliente ativo agora: ${slug} (${ativo})`
  ].join('\n'), 0)
}

function trocar () {
  exigirSlug()
  const pasta = join(raiz, 'clientes', slug)
  if (!ehPasta(pasta)) {
    const lista = ehPasta(join(raiz, 'clientes')) ? readdirSync(join(raiz, 'clientes')).filter(n => !n.startsWith('.') && !n.startsWith('_')) : []
    sair(`Não achei ${pasta}/. Clientes que existem: ${lista.join(', ') || 'nenhum'}.`)
  }
  const cy = lerTexto(join(pasta, 'cliente.yaml')) ?? ''
  const encerrado = /^status:\s*encerrado/m.test(cy)
  const avisos = []
  const ativo = gravarAtivo(slug)
  if (encerrado) avisos.push('Aviso: este cliente está com status encerrado.')
  sair([`Cliente ativo agora: ${slug} (${ativo})`, ...avisos].join('\n'), 0)
}

function listarArquivos (base) {
  const lista = []
  const andar = d => {
    for (const n of readdirSync(d)) {
      const p = join(d, n)
      if (statSync(p).isDirectory()) andar(p)
      else lista.push(p)
    }
  }
  if (ehPasta(base)) andar(base)
  else if (existe(base)) lista.push(base)
  return lista
}

function migrar () {
  exigirSlug()
  const soltos = dadosSoltosNaRaiz()
  const tetoSolto = lerJson(join(raiz, 'config/teto.json'))
  const briefSolto = lerYamlArquivo(join(raiz, 'negocio/brief.yaml'))
  const doTeto = tetoSolto.ok && typeof tetoSolto.valor.cliente === 'string' ? tetoSolto.valor.cliente : null
  const doBrief = briefSolto.ok && typeof briefSolto.valor?.negocio?.slug === 'string' ? briefSolto.valor.negocio.slug : null
  const esperado = doTeto ?? doBrief
  if (esperado && esperado !== slug) {
    sair(`O teto e o brief deste negócio são de "${esperado}". Use --slug ${esperado} para não precisar refazer o teto. Nada foi movido.`)
  }
  if (!soltos.length) sair(`Nada para migrar: ${raiz}/ não tem negocio/, pesquisa/, criativos/, trafego/, logs/ nem arquivos em config/ além de cliente-ativo.json.`, 0)
  const destino = join(raiz, 'clientes', slug)
  const conflitos = soltos.filter(s => existe(join(destino, s.replace(/\/$/, ''))))
  if (conflitos.length) sair(`Parei: ${destino}/ já tem ${conflitos.join(', ')}. Nada foi movido. Escolha outro slug ou resolva à mão.`)

  const origens = soltos.map(s => join(raiz, s.replace(/\/$/, '')))
  const arquivos = origens.flatMap(listarArquivos)
  if (!opc.aplicar) {
    const linhas = [
      `Simulação: nada foi movido.`,
      `Vou mover ${arquivos.length} arquivos de ${raiz}/ para ${destino}/:`,
      ...soltos.map(s => `- ${raiz}/${s} -> ${destino}/${s}`),
      `Depois: crio ${destino}/cliente.yaml (se faltar) e marco ${slug} como cliente ativo.`,
      `Durante a migração o guarda da Meta não acha o teto e nega toda escrita. Isso é esperado.`
    ]
    sair(linhas.join('\n'), 0)
  }

  // copiar, conferir, e só então remover a origem
  mkdirSync(destino, { recursive: true })
  const conferencia = []
  for (const o of origens) {
    const d = join(destino, relative(raiz, o))
    mkdirSync(dirname(d), { recursive: true })
    cpSync(o, d, { recursive: true, errorOnExist: true, force: false })
  }
  for (const a of arquivos) {
    const d = join(destino, relative(raiz, a))
    const ok = existe(d) && sha256(readFileSync(a)) === sha256(readFileSync(d))
    conferencia.push({ a, ok })
  }
  const falhas = conferencia.filter(c => !c.ok)
  if (falhas.length) {
    sair(`Parei antes de apagar a origem: ${falhas.length} arquivos não conferiram na cópia (${falhas.slice(0, 5).map(f => f.a).join(', ')}). Os originais continuam em ${raiz}/. A cópia parcial está em ${destino}/.`)
  }
  for (const o of origens) rmSync(o, { recursive: true, force: false })
  for (const p of PASTAS_CLIENTE) mkdirSync(join(destino, p), { recursive: true })
  if (!existe(join(destino, 'cliente.yaml'))) {
    const nome = typeof opc.nome === 'string' ? opc.nome : slug
    novoClienteYaml(join(destino, 'cliente.yaml'), nome, opc.ficticio === true)
    // um negócio que já rodava não está mais em onboarding
    const cy = readFileSync(join(destino, 'cliente.yaml'), 'utf8').replace(/^status: onboarding/m, 'status: ativo')
    writeFileSync(join(destino, 'cliente.yaml') + '.tmp', cy, 'utf8')
    renameSync(join(destino, 'cliente.yaml') + '.tmp', join(destino, 'cliente.yaml'))
  }
  gravarAtivo(slug)
  sair(`Migrado: ${arquivos.length} arquivos conferidos por sha256 em ${destino}/. Cliente ativo agora: ${slug}.`, 0)
}

function arquivar () {
  exigirSlug()
  const arq = join(raiz, 'clientes', slug, 'cliente.yaml')
  const t = lerTexto(arq)
  if (t === null) sair(`Não achei ${arq}.`)
  if (!/^status:/m.test(t)) sair(`${arq} não tem a linha status:. Nada mudou.`)
  writeFileSync(arq, t.replace(/^status:.*$/m, 'status: encerrado      # onboarding, treino, ativo, pausado, encerrado'), 'utf8')
  sair(`Cliente ${slug} marcado como encerrado. Nada foi apagado; ele sai da rotina diária e do ciclo.`, 0)
}

function conferi () {
  exigirSlug()
  const ids = typeof opc.ids === 'string' ? opc.ids.split(',').map(x => x.trim()).filter(Boolean) : []
  if (!ids.length || ids.some(x => !/^[0-9]+$/.test(x))) sair('Falta --ids com os ids da Meta separados por vírgula (só números). Nada mudou.')
  const arq = join(raiz, 'clientes', slug, 'cliente.yaml')
  const t = lerTexto(arq)
  if (t === null) sair(`Não achei ${arq}. Nada mudou.`)
  const linha = t.match(/^alertas_conferidos:\s*\[([^\]]*)\].*$/m)
  const antes = linha ? linha[1].split(',').map(x => x.trim().replace(/^"|"$/g, '')).filter(Boolean) : []
  const todos = [...new Set([...antes, ...ids])]
  const nova = `alertas_conferidos: [${todos.map(x => `"${x}"`).join(', ')}]   # ids que você conferiu no Gerenciador`
  const texto = linha ? t.replace(linha[0], nova) : t.replace(/\n?$/, '\n') + nova + '\n'
  writeFileSync(arq + '.tmp', texto, 'utf8')
  renameSync(arq + '.tmp', arq)
  sair(`Registrado em ${arq}: ${ids.length} objeto(s) conferido(s) no Gerenciador. O alerta desses ids sai da fila e não volta sozinho: se um deles mudar de novo, confira no Gerenciador.`, 0)
}

function exemplo () {
  const origem = join(AQUI, '../../../exemplos/ingles-destravado/fabrica')
  if (!ehPasta(origem)) sair(`Não achei o exemplo em ${origem}.`)
  if (existe(raiz)) sair(`Já existe ${raiz}/ nesta pasta. Para não misturar o exemplo com o seu trabalho, abra o Claude Code numa pasta vazia e rode de novo.`)
  cpSync(origem, raiz, { recursive: true, errorOnExist: true, force: false })
  sair([
    `Exemplo copiado para ${raiz}/ (caso fictício: Inglês Destravado e Clínica Vértice).`,
    'Cliente ativo: ingles-destravado.',
    'O teto do exemplo é de caso fictício: o guarda da agência nega qualquer escrita na Meta com ele ativo.',
    'Experimente: /agencia:rotina-diaria, /agencia:ciclo e /agencia:proposta ingles-destravado.'
  ].join('\n'), 0)
}

const comandos = { novo, trocar, migrar, arquivar, conferi, exemplo }
if (!comandos[comando]) sair('Comandos: novo, trocar, migrar, arquivar, conferi, exemplo. Veja o topo deste arquivo.')
// Pasta do pacote do ZIP (tem INSTALAR.txt e o catálogo): a versão nova apaga essa pasta, e a carteira iria junto.
// Sobe pelas pastas acima: uma pasta criada dentro do pacote (fabrica-trafego-ia/minha-agencia) some junto.
function dentroDoPacote () {
  for (let pasta = process.cwd(); ; pasta = dirname(pasta)) {
    if (existe(join(pasta, 'INSTALAR.txt')) && existe(join(pasta, '.claude-plugin', 'marketplace.json'))) return true
    if (dirname(pasta) === pasta) return false
  }
}
if (['novo', 'exemplo', 'migrar'].includes(comando) && dentroDoPacote()) {
  sair('Esta pasta é a do pacote da Fábrica, ou fica dentro dela (a que tem INSTALAR.txt e plugins). Ela é apagada quando sai versão nova, e os seus clientes iriam junto. Digite /exit, crie a pasta da sua agência direto em Documentos, ao lado de fabrica-trafego-ia (por exemplo Documentos/minha-agencia), entre nela e abra o Claude Code de novo (INSTALAR.txt, passo 4, ou README, passo 6). Nada foi criado.')
}
try {
  comandos[comando]()
} catch (e) {
  sair(`Erro: ${e.message}. Nada além do que foi listado acima foi alterado.`)
}
