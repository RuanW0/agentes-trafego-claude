// Escolhe o anúncio validado do concorrente que serve de estrutura para um conceito.
// Regra (decidida, não mude sem mudar o contrato): validado é o anúncio que está há mais tempo no ar
// (dias_no_ar de pesquisa/anuncios.csv, contrato 4.6) no mesmo ângulo ou no mesmo tipo de gancho do conceito.
// Dele se copia a estrutura (tipo de gancho, ordem dor > mecanismo > prova > oferta > CTA, formato,
// layout e hierarquia). Nunca o texto, o nome, o logo, as fotos ou a marca do concorrente.
// Fora da escolha: anúncio com menos de 14 dias no ar (teste recente, plugins/negocio/skills/
// anuncios-concorrentes/referencia.md, seção 4), anúncio marcado com risco_politica, institucional ou vaga,
// e, em nicho de saúde regulado, anúncio de antes e depois.
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { parseCsv } from './csv.mjs'
import { chave } from './conceitos.mjs'

export const MIN_DIAS = 14
export const TIPOS_GANCHO = ['pergunta', 'erro_comum', 'numero', 'historia', 'afirmacao_forte', 'antes_depois', 'demonstracao', 'depoimento', 'lista', 'desafio', 'outro']
export const ANGULOS = ['dor', 'desejo', 'autoridade', 'prova_social', 'mecanismo', 'comparacao', 'oferta', 'urgencia', 'identidade', 'objecao', 'educativo', 'outro']
export const SAUDE = ['cfm', 'cfo', 'saude_outros', 'cfp', 'cfn', 'coffito', 'cfbm', 'cfmv', 'cff', 'anvisa']

// gancho_slug do conceito (contrato 5.1) para o tipo de gancho e o ângulo da taxonomia da coleta.
export const ALVOS_DO_GANCHO = {
  'erro-comum': { tipos: ['erro_comum'], angulos: ['educativo'] },
  pergunta: { tipos: ['pergunta'], angulos: ['dor'] },
  'prova-social': { tipos: ['depoimento'], angulos: ['prova_social'] },
  demonstracao: { tipos: ['demonstracao'], angulos: ['mecanismo'] },
  comparacao: { tipos: [], angulos: ['comparacao'] },
  'chamada-direta': { tipos: ['afirmacao_forte'], angulos: ['desejo'] },
  'quebra-de-crenca': { tipos: ['afirmacao_forte'], angulos: ['objecao'] },
  'oferta-direta': { tipos: [], angulos: ['oferta'] },
  historia: { tipos: ['historia'], angulos: ['identidade'] }
}

export function alvosDoConceito(campos) {
  const g = String(campos.gancho_slug || '').trim()
  const base = ALVOS_DO_GANCHO[g] || { tipos: [], angulos: [] }
  const tipos = new Set(base.tipos)
  const angulos = new Set(base.angulos)
  const s = g.replace(/-/g, '_')
  if (!ALVOS_DO_GANCHO[g] && TIPOS_GANCHO.includes(s) && s !== 'outro') tipos.add(s)
  if (!ALVOS_DO_GANCHO[g] && ANGULOS.includes(s) && s !== 'outro') angulos.add(s)
  // anúncio citado na evidência do conceito ("anuncios.csv 999100000000001") conta como do mesmo ângulo
  const citados = new Set([...String(campos.evidencia || '').matchAll(/anuncios\.csv\s+([A-Za-z0-9_-]+)/g)].map(m => m[1]))
  return { tipos: [...tipos], angulos: [...angulos], citados: [...citados] }
}

// Tipo do gancho gravado pela coleta: "tipo_gancho=<valor>;" no começo de observacoes (contrato 4.6).
export function tipoGancho(x) {
  const m = String(x.observacoes || '').trim().match(/^tipo_gancho=([a-z_]+);?/)
  return m && TIPOS_GANCHO.includes(m[1]) ? m[1] : 'outro'
}

export function lerAnuncios(raiz) {
  const f = join(raiz, 'pesquisa', 'anuncios.csv')
  if (!existsSync(f)) return []
  return parseCsv(readFileSync(f, 'utf8')).registros
}

// Motivo para o anúncio não servir de modelo, ou null quando serve.
export function foraDoModelo(x, { formatos = null, regulado = [] } = {}) {
  const dias = Number(x.dias_no_ar)
  const obs = String(x.observacoes || '').toLowerCase()
  if (formatos && !formatos.includes(String(x.formato || '').trim())) return 'formato'
  if (!Number.isFinite(dias) || String(x.dias_no_ar).trim() === '') return 'sem dias_no_ar'
  if (dias < MIN_DIAS) return `teste recente (${dias} dias no ar)`
  if (/risco_politica/.test(obs)) return 'risco de política anotado na coleta'
  if (/\binstitucional\b|\bvaga\b|fora do ranking/.test(obs)) return 'institucional, vaga ou fora do ranking'
  const saude = regulado.some(r => SAUDE.includes(r))
  if (saude && (tipoGancho(x) === 'antes_depois' || /antes_depois/.test(String(x.prova || '')))) return 'antes e depois em nicho de saúde'
  return null
}

const ordem = (p, q) => Number(q.dias_no_ar) - Number(p.dias_no_ar) || (Number(q.variacoes) || 0) - (Number(p.variacoes) || 0) || String(p.id).localeCompare(String(q.id))

export function resumoDoModelo(x) {
  return {
    id: x.id,
    concorrente: x.concorrente,
    pagina_nome: x.pagina_nome || '',
    dias_no_ar: Number(x.dias_no_ar),
    variacoes: Number(x.variacoes) || 0,
    formato: x.formato,
    angulo: x.angulo,
    tipo_gancho: tipoGancho(x),
    prova: x.prova || '',
    oferta: x.oferta || '',
    cta: x.cta || ''
  }
}

// Devolve { modelo, motivo, alternativas, validados, candidatos }. modelo é null quando nenhum anúncio coletado serve;
// aí o motivo diz que a peça segue o ângulo da estratégia (campo angulo do conceito).
export function escolherModelo(conceito, anuncios, { formatos = null, regulado = [] } = {}) {
  const alvos = alvosDoConceito(conceito.campos || {})
  const serve = anuncios.filter(x => !foraDoModelo(x, { formatos, regulado }))
  const casa = x => alvos.citados.includes(String(x.id)) || alvos.tipos.includes(tipoGancho(x)) || alvos.angulos.includes(chave(x.angulo))
  const iguais = serve.filter(casa).sort(ordem)
  const angEstrategia = chave(conceito.campos?.angulo) || 'a01'
  if (!iguais.length) {
    const porque = !anuncios.length ? 'nenhum anúncio coletado em pesquisa/anuncios.csv'
      : !serve.length ? `nenhum anúncio${formatos ? ` de ${formatos.join(' ou ')}` : ''} com ${MIN_DIAS} dias ou mais no ar`
      : `nenhum anúncio${formatos ? ` de ${formatos.join(' ou ')}` : ''} com ${MIN_DIAS} dias ou mais no ar no mesmo ângulo ou tipo de gancho`
    return { modelo: null, modelo_de: `estrategia:${angEstrategia}`, motivo: `${porque}; segue o ângulo ${angEstrategia} da estratégia`, alternativas: [], validados: [], candidatos: 0, alvos }
  }
  const [m, ...resto] = iguais
  const como = alvos.citados.includes(String(m.id)) ? 'citado na evidência do conceito'
    : alvos.tipos.includes(tipoGancho(m)) ? `mesmo tipo de gancho (${tipoGancho(m)})` : `mesmo ângulo (${m.angulo})`
  return {
    modelo: resumoDoModelo(m),
    modelo_de: String(m.id),
    motivo: `há mais tempo no ar (${m.dias_no_ar} dias) entre ${iguais.length} anúncio(s) que servem; ${como}`,
    alternativas: resto.slice(0, 2).map(resumoDoModelo),
    // todos os que servem, do mais antigo no ar ao mais novo (a montagem usa o seguinte quando o layout do primeiro
    // já está em outra imagem do mesmo teste)
    validados: iguais.map(resumoDoModelo),
    candidatos: iguais.length,
    alvos
  }
}
