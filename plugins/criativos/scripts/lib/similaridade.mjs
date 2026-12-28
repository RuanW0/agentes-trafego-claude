// Trava de similaridade: o texto do aluno (copy e texto na arte) contra o texto dos anúncios dos
// concorrentes (pesquisa/anuncios.csv). Copiar a estrutura é a regra; copiar o texto, o nome ou a marca
// derruba o anúncio por propriedade intelectual e pode restringir a conta.
//
// Medida: sobreposição de 5-gramas de palavras (shingles, Broder 1997), em minúsculas, sem acento e sem
// pontuação. cobertura = 5-gramas do texto do aluno que aparecem no anúncio / 5-gramas do texto do aluno.
// É a parte do texto do aluno que veio do concorrente; o tamanho do anúncio não dilui a conta.
//
// Limites e por quê:
// - bloqueio com cobertura >= 0,15. Dois textos escritos de forma independente no mesmo nicho quase não
//   dividem 5-gramas: as frases feitas do mercado ("toque em saiba mais", "7 dias de garantia") têm 3 a 5
//   palavras e dão 1 ou 2 5-gramas, o que num texto de 40 palavras fica abaixo de 6%. 15% já é uma frase
//   de 10 palavras copiada num texto de 40. Num texto na arte de 7 palavras (3 5-gramas), um 5-grama em
//   comum dá 33%: 5 das 7 palavras são do concorrente, e bloqueia.
// - bloqueio com 8 palavras seguidas iguais, qualquer que seja o tamanho do texto: é uma frase inteira.
// - bloqueio com o nome do concorrente em qualquer forma: o nome inteiro (concorrentes.csv, pagina_nome de
//   anuncios.csv, concorrentes_conhecidos do brief e da ficha), o slug, a forma curta sem as palavras de
//   rótulo ("Método Fluência Real" > "Fluência Real", "Fala Já Cursos" > "Fala Já") e o nome do método dele
//   ("método Fala Primeiro", "Método dos 3 Ciclos"), achado no mecanismo de concorrentes.csv e no texto dos
//   anúncios. Forma curta feita só de palavras curtas e comuns ("Aula Já") dá atenção, não bloqueio.
// - atenção com 5 a 7 palavras seguidas iguais, ou texto curto (3 ou 4 palavras) que aparece inteiro no
//   anúncio. A revisão olha; não para a cadeia.
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { normalizar, parseCsv } from './csv.mjs'

export const LIMITES = { n: 5, cobertura_bloqueio: 0.15, sequencia_bloqueio: 8, sequencia_atencao: 5, curto_min: 3 }

export const tokens = t => normalizar(t).replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean)

export function ngramas(toks, n = LIMITES.n) {
  const s = new Set()
  for (let i = 0; i + n <= toks.length; i++) s.add(toks.slice(i, i + n).join(' '))
  return s
}

// Maior sequência de palavras iguais e seguidas nos dois textos: { tamanho, inicio } (início no texto a).
export function maiorSequencia(a, b) {
  let melhor = 0; let fim = 0
  let ant = new Array(b.length + 1).fill(0)
  for (let i = 1; i <= a.length; i++) {
    const cur = new Array(b.length + 1).fill(0)
    for (let j = 1; j <= b.length; j++) {
      if (a[i - 1] === b[j - 1]) {
        cur[j] = ant[j - 1] + 1
        if (cur[j] > melhor) { melhor = cur[j]; fim = i }
      }
    }
    ant = cur
  }
  return { tamanho: melhor, inicio: fim - melhor }
}

// Palavras de rótulo que caem do começo ou do fim do nome para achar a forma curta da marca.
const ROTULO_INICIO = new Set(['metodo', 'escola', 'curso', 'cursos', 'academia', 'instituto', 'clinica', 'consultorio', 'studio', 'estudio', 'espaco', 'grupo', 'canal', 'app', 'aplicativo', 'plataforma', 'programa', 'projeto', 'centro', 'o', 'a', 'os', 'as'])
const ROTULO_FIM = new Set(['cursos', 'curso', 'online', 'oficial', 'professores', 'school', 'academy', 'app', 'idiomas', 'brasil', 'br', 'ltda', 'me', 'eireli', 'clinica', 'escola'])
const LIGA = new Set(['de', 'do', 'da', 'dos', 'das', 'e', 'o', 'a', 'em', 'na', 'no'])

function formaCurta(t) {
  let i = 0; let f = t.length
  while (i < f && ROTULO_INICIO.has(t[i])) i++
  while (f > i && ROTULO_FIM.has(t[f - 1])) f--
  while (i < f && LIGA.has(t[i])) i++
  while (f > i && LIGA.has(t[f - 1])) f--
  return [i, f]
}
// Nome do método no texto original: "método Fala Primeiro", "Método dos 3 Ciclos". Palavras que começam
// com maiúscula ou número depois de "método" (e de "do", "da", "dos", "das", "de").
export function metodosNoTexto(texto) {
  const out = []
  const re = /\b(?:[Mm][ée]todo|M[ÉE]TODO)\s+(?:(?:d[oa]s?|de|D[OA]S?|DE)\s+)?((?:[\p{Lu}\d][\p{L}\d]*)(?:\s+(?:[\p{Lu}\d][\p{L}\d]*))*)/gu
  for (const m of String(texto || '').matchAll(re)) out.push(m[1].trim())
  return out
}
const forte = t => t.length >= 3 || t.some(p => p.length >= 5 || /\d/.test(p))

// Nomes de concorrente que não podem aparecer no texto do aluno: [{tokens, original, nivel: bloqueio|atencao, de}].
// Nome inteiro de uma palavra só entra com 5 letras ou mais, para não pegar palavra comum; forma curta de uma
// palavra só não entra (seria palavra comum, como "Conversa"). O nome e o método do próprio negócio saem da lista.
// extra: { conhecidos: [nomes do brief e da ficha], proprios: [outros nomes do aluno: oferta, método] }
export function nomesDeConcorrentes(concorrentes = [], anuncios = [], proprio = '', extra = {}) {
  const meus = [proprio, ...(extra.proprios || [])].map(x => tokens(x)).filter(t => t.length)
  const doAluno = t => meus.some(m => m.join(' ') === t.join(' ') || contem(m, t))
  const nomes = new Map()
  const por = (t, original, nivel, de) => {
    const k = t.join(' ')
    if (!k || doAluno(t)) return
    const ja = nomes.get(k)
    if (!ja || (ja.nivel === 'atencao' && nivel === 'bloqueio')) nomes.set(k, { tokens: t, original: String(original).trim(), nivel, de })
  }
  const inteiros = [
    ...concorrentes.map(c => [c.nome, 'concorrentes.csv']),
    ...anuncios.map(x => [x.pagina_nome, 'anuncios.csv']),
    ...(extra.conhecidos || []).map(n => [n, 'concorrentes_conhecidos'])
  ]
  for (const [n, de] of inteiros) {
    const t = tokens(n)
    if (!t.length || (t.length === 1 && t[0].length < 5)) continue
    por(t, n, 'bloqueio', de)
    const [i, f] = formaCurta(t)
    const c = t.slice(i, f)
    const orig = String(n).trim().split(/\s+/)
    if (c.length >= 2 && c.length < t.length) por(c, orig.length === t.length ? orig.slice(i, f).join(' ') : c.join(' '), forte(c) ? 'bloqueio' : 'atencao', `forma curta de ${String(n).trim()}`)
  }
  for (const c of concorrentes) {
    const t = tokens(String(c.slug || '').replace(/[-_]+/g, ' '))
    if (t.length >= 2 || (t.length === 1 && t[0].length >= 5)) por(t, c.slug, forte(t) || t.length === 1 ? 'bloqueio' : 'atencao', 'slug em concorrentes.csv')
  }
  const textos = [...concorrentes.map(c => c.mecanismo), ...anuncios.flatMap(x => [x.texto_principal, x.titulo, x.descricao, x.gancho])]
  for (const tx of textos) {
    for (const m of metodosNoTexto(tx)) {
      const t = tokens(m)
      if (!t.length) continue
      // método de uma palavra só: bloqueia "método <nome>", não a palavra solta
      if (t.length === 1) por(['metodo', ...t], `método ${m}`, 'bloqueio', 'método do concorrente')
      else por(t, m, forte(t) ? 'bloqueio' : 'atencao', 'método do concorrente')
    }
  }
  return [...nomes.values()]
}

// Lê da raiz tudo o que a trava precisa: anúncios, concorrentes, nomes conhecidos e o que é do próprio aluno.
export function lerBaseDaTrava(raiz) {
  const ler = f => (existsSync(join(raiz, f)) ? readFileSync(join(raiz, f), 'utf8') : '')
  const csv = f => { const t = ler(f); try { return t ? parseCsv(t).registros : [] } catch { return [] } }
  const anuncios = csv('pesquisa/anuncios.csv')
  const concorrentes = csv('pesquisa/concorrentes.csv')
  const brief = ler('negocio/brief.yaml')
  const ficha = ler('negocio/ficha.yaml')
  const limpa = v => String(v || '').replace(/\s+#.*$/, '').trim().replace(/^["']|["']$/g, '').trim()
  const proprio = limpa((brief.match(/^ {2}nome:[ \t]*(.+)$/m) || ficha.match(/^ {2}nome:[ \t]*(.+)$/m) || [])[1])
  // concorrentes_conhecidos: no brief, itens {nome: X, ...} ou "- nome: X"; na ficha, lista [X, "@y"] ou itens
  const conhecidos = []
  for (const t of [brief, ficha]) {
    const m = t.match(/^concorrentes_conhecidos:[ \t]*(.*)\n((?:[ \t]+.*\n?|\s*\n)*)/m)
    if (!m) continue
    const inline = m[1].replace(/\s+#.*$/, '').trim()
    if (/^\[.*\]$/.test(inline)) conhecidos.push(...inline.slice(1, -1).split(',').map(limpa).filter(Boolean))
    for (const l of m[2].split('\n')) {
      const n = l.match(/\bnome:\s*("([^"]*)"|'([^']*)'|([^,}\n]*))/)
      if (n) conhecidos.push(limpa(n[2] ?? n[3] ?? n[4]))
      else if (/^ {2}- /.test(l) && !/:/.test(l)) conhecidos.push(limpa(l.replace(/^ {2}- /, '')))
    }
  }
  // nomes do aluno: as ofertas e os métodos dele (fora do bloco de concorrentes)
  const semConc = t => t.replace(/^concorrentes_conhecidos:[\s\S]*?(?=^\S)/m, '')
  const proprios = [...[...brief.matchAll(/^ {4}nome:[ \t]*(.+)$/gm)].map(x => limpa(x[1])), ...metodosNoTexto(semConc(brief)), ...metodosNoTexto(semConc(ficha))].filter(Boolean)
  const nomes = nomesDeConcorrentes(concorrentes, anuncios, proprio, { conhecidos: conhecidos.filter(x => x && !x.startsWith('http')), proprios })
  return { anuncios, concorrentes, proprio, nomes }
}

const contem = (hay, agulha) => {
  for (let i = 0; i + agulha.length <= hay.length; i++) if (agulha.every((t, j) => hay[i + j] === t)) return true
  return false
}
const textoDoAnuncio = x => [x.texto_principal, x.titulo, x.descricao, x.gancho].filter(Boolean).join('\n')

// Compara um texto com todos os anúncios. Devolve a pior comparação:
// { situacao: ok|atencao|bloqueio, cobertura, sequencia, anuncio, concorrente, trecho, marcas, motivos }
export function comparar(texto, anuncios = [], nomes = []) {
  const t = tokens(texto)
  const g = ngramas(t)
  const achados = nomes.filter(n => contem(t, n.tokens))
  const marcas = achados.filter(n => n.nivel !== 'atencao').map(n => n.original)
  const marcasAtencao = achados.filter(n => n.nivel === 'atencao').map(n => n.original)
  let pior = { cobertura: 0, sequencia: 0, anuncio: null, concorrente: null, trecho: '' }
  let piorPeso = -1
  for (const x of anuncios) {
    const a = tokens(textoDoAnuncio(x))
    if (!a.length) continue
    const ga = ngramas(a)
    let comum = 0
    for (const s of g) if (ga.has(s)) comum++
    const cobertura = g.size ? comum / g.size : 0
    const seq = maiorSequencia(t, a)
    const peso = Math.max(cobertura, seq.tamanho / 100)
    if (peso > piorPeso) {
      piorPeso = peso
      pior = { cobertura: Math.round(cobertura * 1000) / 1000, sequencia: seq.tamanho, anuncio: x.id ?? null, concorrente: x.concorrente ?? null, trecho: t.slice(seq.inicio, seq.inicio + seq.tamanho).join(' ') }
    }
  }
  const motivos = []
  let situacao = 'ok'
  if (marcas.length) { situacao = 'bloqueio'; motivos.push(`nome de concorrente no texto: ${marcas.join(', ')}`) }
  if (t.length >= LIMITES.n && pior.cobertura >= LIMITES.cobertura_bloqueio) { situacao = 'bloqueio'; motivos.push(`${Math.round(pior.cobertura * 100)}% dos 5-gramas iguais ao anúncio ${pior.anuncio} (limite ${LIMITES.cobertura_bloqueio * 100}%)`) }
  if (pior.sequencia >= LIMITES.sequencia_bloqueio) { situacao = 'bloqueio'; motivos.push(`${pior.sequencia} palavras seguidas iguais ao anúncio ${pior.anuncio}`) }
  if (situacao === 'ok') {
    if (marcasAtencao.length) { situacao = 'atencao'; motivos.push(`pode ser nome de concorrente: ${marcasAtencao.join(', ')}`) }
    if (pior.sequencia >= LIMITES.sequencia_atencao) { situacao = 'atencao'; motivos.push(`${pior.sequencia} palavras seguidas iguais ao anúncio ${pior.anuncio}`) }
    else if (t.length >= LIMITES.curto_min && t.length < LIMITES.n && pior.sequencia === t.length) { situacao = 'atencao'; motivos.push(`o texto curto aparece inteiro no anúncio ${pior.anuncio}`) }
  }
  return { situacao, ...pior, marcas, marcas_atencao: marcasAtencao, motivos, palavras: t.length }
}
