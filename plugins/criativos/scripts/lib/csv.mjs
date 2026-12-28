// CSV RFC 4180: separador vírgula, aspas duplas, cabeçalho na primeira linha.
// Só módulos nativos. Usado pelos scripts do plugin criativos.

export function parseCsv(texto) {
  if (texto.charCodeAt(0) === 0xfeff) texto = texto.slice(1)
  const linhas = []
  let campo = ''
  let linha = []
  let i = 0
  let emAspas = false
  while (i < texto.length) {
    const c = texto[i]
    if (emAspas) {
      if (c === '"') {
        if (texto[i + 1] === '"') { campo += '"'; i += 2; continue }
        emAspas = false; i++; continue
      }
      campo += c; i++; continue
    }
    if (c === '"') { emAspas = true; i++; continue }
    if (c === ',') { linha.push(campo); campo = ''; i++; continue }
    if (c === '\r') { i++; continue }
    if (c === '\n') { linha.push(campo); linhas.push(linha); linha = []; campo = ''; i++; continue }
    campo += c; i++
  }
  if (emAspas) throw new Error('CSV com aspas abertas no fim do arquivo')
  if (campo !== '' || linha.length) { linha.push(campo); linhas.push(linha) }
  const naoVazias = linhas.filter(l => !(l.length === 1 && l[0] === ''))
  if (!naoVazias.length) return { cabecalho: [], registros: [] }
  const cabecalho = naoVazias[0].map(s => s.trim())
  const registros = naoVazias.slice(1).map((l, n) => {
    const r = {}
    cabecalho.forEach((k, j) => { r[k] = l[j] ?? '' })
    Object.defineProperty(r, '__linha', { value: n + 2, enumerable: false })
    Object.defineProperty(r, '__colunas', { value: l.length, enumerable: false })
    return r
  })
  return { cabecalho, registros }
}

function escapar(v) {
  const s = v === null || v === undefined ? '' : String(v)
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s
}

export function serializarCsv(cabecalho, registros) {
  const out = [cabecalho.map(escapar).join(',')]
  for (const r of registros) out.push(cabecalho.map(k => escapar(r[k])).join(','))
  return out.join('\n') + '\n'
}

// Conta caracteres como a pessoa vê (pontos de código), não bytes.
export function contarChars(s) {
  return [...String(s ?? '')].length
}

// Minúsculas e sem acento, para comparar texto.
export function normalizar(s) {
  return String(s ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
}
