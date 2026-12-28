// Diz em que pasta as skills leem e gravam (docs/contratos.md, 2.2, 8.1 e 9.2).
// Uso:
//   node raiz.mjs                  fabrica/ ou fabrica/clientes/<slug>/ do cliente ativo, no projeto atual
//   node raiz.mjs exemplo          exemplo-ingles-destravado/fabrica/ (copia o caso fictício do plugin se faltar)
//   node raiz.mjs cliente <slug>   fabrica/clientes/<slug>/, sem trocar o cliente ativo e sem gravar nada
//                                  (só para skill que não escreve na Meta, como relatorio). Sai 1 quando a pasta não existe.
// Imprime JSON: { "ok", "modo", "raiz", "slug", "copiado", "erro" }.
import { cpSync, existsSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { raizCliente } from './comum.mjs'

const projeto = process.cwd()
const modo = ['exemplo', 'cliente'].includes(process.argv[2]) ? process.argv[2] : 'normal'
const saida = (o, codigo = 0) => { console.log(JSON.stringify(o)); process.exit(codigo) }

if (modo === 'exemplo') {
  const destino = join(projeto, 'exemplo-ingles-destravado', 'fabrica')
  let copiado = false
  if (!existsSync(destino)) {
    const origem = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'exemplos', 'ingles-destravado', 'fabrica')
    // Relatório e insights prontos ficam no plugin como gabarito; o aluno gera os dele.
    const pular = /[\\/]trafego[\\/](relatorios|insights)[\\/]./
    cpSync(origem, destino, { recursive: true, filter: f => !pular.test(f) })
    const dados = resolve(origem, '..', 'dados')
    if (existsSync(dados)) cpSync(dados, join(projeto, 'exemplo-ingles-destravado', 'dados'), { recursive: true })
    copiado = true
  }
  saida({ ok: true, modo, raiz: 'exemplo-ingles-destravado/fabrica', slug: 'ingles-destravado', copiado, erro: null })
}

if (modo === 'cliente') {
  const slug = String(process.argv[3] || '')
  const falha = erro => saida({ ok: false, modo, raiz: null, slug: slug || null, copiado: false, erro }, 1)
  if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) falha('Use: node raiz.mjs cliente <slug>, com o slug do cliente em kebab-case (ex.: ingles-destravado).')
  const pasta = join(projeto, 'fabrica', 'clientes', slug)
  if (!existsSync(join(projeto, 'fabrica', 'clientes'))) falha('Não achei a pasta fabrica/clientes/ neste projeto. O argumento cliente <slug> vale só no modo agência.')
  if (!existsSync(pasta) || !statSync(pasta).isDirectory()) falha(`Não achei a pasta fabrica/clientes/${slug}/. Confira o nome do cliente com /agencia:carteira.`)
  saida({ ok: true, modo, raiz: `fabrica/clientes/${slug}`, slug, copiado: false, erro: null })
}

try {
  const { raiz, slug } = raizCliente(projeto)
  const relativa = raiz.slice(projeto.length + 1) || raiz
  saida({ ok: true, modo, raiz: relativa, slug, copiado: false, erro: null })
} catch (e) {
  saida({ ok: false, modo, raiz: null, slug: null, copiado: false, erro: e.message }, 1)
}
