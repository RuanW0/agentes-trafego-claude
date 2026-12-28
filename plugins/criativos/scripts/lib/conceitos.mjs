// Lê criativos/conceitos.md no formato do contrato (docs/contratos.md 5).
// Bloco: "## c01: <nome>" seguido de linhas "- campo: valor".

export const CAMPOS_CONCEITO = ['slug', 'angulo', 'persona', 'consciencia', 'objecao', 'mecanismo', 'gancho', 'gancho_slug', 'formato', 'proporcoes', 'ambiente', 'prova', 'oferta', 'evidencia', 'hipotese', 'prioridade']
export const CONSCIENCIA = ['inconsciente', 'problema', 'solucao', 'produto', 'pronto']

export function lerConceitos(texto) {
  const blocos = []
  let atual = null
  const linhas = texto.split('\n')
  linhas.forEach((l, n) => {
    const h = l.match(/^##\s+(c\d{2}):\s*(.+?)\s*$/)
    if (h) {
      atual = { id: h[1], nome: h[2], linha: n + 1, campos: {} }
      blocos.push(atual)
      return
    }
    if (/^##\s/.test(l)) { atual = null; return }
    if (!atual) return
    const c = l.match(/^-\s+([a-z_]+):\s*(.*)$/)
    if (c) atual.campos[c[1]] = c[2].trim()
  })
  return blocos
}

// Primeiro token antes de espaço ou parêntese: "adulto-que-trava (28 a 45)" -> "adulto-que-trava".
export function chave(valor) {
  return String(valor ?? '').trim().split(/[\s(]/)[0].toLowerCase()
}

export function eixos(b) {
  return {
    angulo: chave(b.campos.angulo),
    persona: chave(b.campos.persona),
    formato: chave(b.campos.formato),
    ambiente: chave(b.campos.ambiente)
  }
}

// Dois conceitos são distintos quando diferem em pelo menos 2 dos 4 eixos.
export function testeDePar(blocos) {
  const falhas = []
  for (let i = 0; i < blocos.length; i++) {
    for (let j = i + 1; j < blocos.length; j++) {
      const a = eixos(blocos[i]); const b = eixos(blocos[j])
      const iguais = Object.keys(a).filter(k => a[k] === b[k])
      const diferentes = 4 - iguais.length
      if (diferentes < 2) falhas.push({ par: [blocos[i].id, blocos[j].id], iguais, diferentes })
    }
  }
  return falhas
}
