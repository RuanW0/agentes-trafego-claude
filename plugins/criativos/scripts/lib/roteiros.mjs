// Lê a tabela do gancho de criativos/roteiros/<conceito>-r<n>.md (contrato 5.1).
// | n | slug | fala | texto na tela | primeiro quadro | arquivo |
export function ganchosDoRoteiro(texto) {
  const sec = String(texto || '').split(/^## /m).find(x => x.toLowerCase().startsWith('gancho 0 a 3 s')) || ''
  const out = []
  for (const l of sec.split('\n')) {
    if (!/^\|\s*\d+\s*\|/.test(l)) continue
    const c = l.split(/(?<!\\)\|/).slice(1, -1).map(x => x.trim())
    out.push({ n: Number(c[0]), slug: c[1], fala: c[2], tela: c[3], quadro: c[4], arquivos: (c[5] || '').split(',').map(x => x.trim().replace(/^criativos\/midia\//, '')).filter(Boolean) })
  }
  return out
}
