// Colunas de criativos/copy.csv (contrato 4.7). Lido por conferir.mjs, copy-csv.mjs e pelos testes.
// modelo_de: id em pesquisa/anuncios.csv do anúncio validado que serviu de estrutura à variação
// (o que está há mais tempo no ar no mesmo ângulo ou tipo de gancho), ou "estrategia:aNN" quando
// não havia anúncio coletado que servisse. copy.csv de antes da coluna (15 colunas) ainda é aceito.

export const COLUNAS_COPY = ['id', 'conceito', 'oferta', 'modelo_de', 'texto_principal', 'titulo', 'descricao', 'cta', 'headline_pagina', 'url_destino', 'chars_texto_principal', 'chars_titulo', 'chars_descricao', 'veredito', 'motivo_veredito', 'texto_substituto']
export const COLUNAS_COPY_ANTIGAS = COLUNAS_COPY.filter(c => c !== 'modelo_de')

// Valor de modelo_de: id do anúncio (dígitos, letras, hífen e sublinhado) ou estrategia:a01.
export const REGEX_MODELO_DE = /^(estrategia:a\d{2}|[A-Za-z0-9_-]{3,60})$/

// Cabeçalho que junta o atual e o de antes: usado pelo mesclar quando só um dos dois arquivos tem modelo_de.
export function cabecalhoCopy(a, b) {
  const junta = new Set([...a, ...b])
  const conhecidas = [COLUNAS_COPY.join(','), COLUNAS_COPY_ANTIGAS.join(',')]
  const ok = [a, b].every(c => conhecidas.includes(c.join(',')))
  return ok ? COLUNAS_COPY.filter(c => junta.has(c)) : null
}
