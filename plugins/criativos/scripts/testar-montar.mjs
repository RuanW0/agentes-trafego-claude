#!/usr/bin/env node
// Testes sem modelo, sem crédito e sem rede da montagem das imagens (skills/montar-imagens), da escolha do
// anúncio validado (lib/modelos.mjs), da trava de similaridade (lib/similaridade.mjs e similaridade.mjs) e da
// coluna modelo_de de copy.csv. Chamado por scripts/testar.mjs; roda sozinho também.
// O navegador é um falso (um script Node que grava um PNG do tamanho pedido): o teste não depende do Chrome.
// Uso: node scripts/testar-montar.mjs   (sai 0 quando todos passam)
import { spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, cpSync, rmSync, existsSync, chmodSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseCsv, serializarCsv } from './lib/csv.mjs'
import { COLUNAS_COPY, COLUNAS_COPY_ANTIGAS } from './lib/copy.mjs'
import { escolherModelo } from './lib/modelos.mjs'
import { comparar, nomesDeConcorrentes, lerBaseDaTrava, metodosNoTexto, LIMITES } from './lib/similaridade.mjs'
import { tamanhoPng, renderizar } from '../skills/montar-imagens/scripts/navegador.mjs'
import { LAYOUTS, TRATAMENTOS, paleta, paletaDoTratamento, razao } from '../skills/montar-imagens/scripts/layouts.mjs'

const raizPlugin = join(dirname(fileURLToPath(import.meta.url)), '..')
const exemplo = join(raizPlugin, 'exemplos', 'ingles-destravado', 'fabrica')
const MONTAR = join(raizPlugin, 'skills/montar-imagens/scripts/montar.mjs')
const VEREDITOS = join(raizPlugin, 'skills/revisar-politica/scripts/vereditos.mjs')
const VARRER = join(raizPlugin, 'skills/revisar-politica/scripts/varrer.mjs')
const SIMIL = join(raizPlugin, 'scripts/similaridade.mjs')
const CONFERIR = join(raizPlugin, 'scripts/conferir.mjs')
let falhas = 0
const ok = (cond, nome) => { if (cond) console.log('ok   ' + nome); else { falhas++; console.log('FALHA ' + nome) } }
const node = (args, opts = {}) => spawnSync(process.execPath, args, { encoding: 'utf8', ...opts })
const json = p => { try { return JSON.parse(p.stdout) } catch { return {} } }
const REGEX_MIDIA = /^(c\d{2})-(9x16|4x5|1x1)-(\d+)\.png$/

// Projeto limpo: o exemplo sem imagem montada nem montagem anterior (a cópia do plugin pode vir com elas).
function projeto() {
  const d = mkdtempSync(join(tmpdir(), 'criativos-montar-'))
  cpSync(exemplo, join(d, 'fabrica'), { recursive: true })
  const midia = join(d, 'fabrica', 'criativos', 'midia')
  rmSync(join(midia, 'fonte'), { recursive: true, force: true })
  if (existsSync(midia)) for (const f of readdirSync(midia)) if (/\.png$/.test(f)) rmSync(join(midia, f))
  return join(d, 'fabrica')
}
// Navegador falso: registra os argumentos e grava um PNG mínimo com a largura e a altura de --window-size.
function navegadorFalso(dir) {
  const f = join(dir, 'navegador-falso.mjs')
  writeFileSync(f, `#!/usr/bin/env node
import { writeFileSync, appendFileSync } from 'node:fs'
const args = process.argv.slice(2)
const v = k => (args.find(x => x.startsWith(k + '=')) || '').slice(k.length + 1)
const [w, h] = v('--window-size').split(',').map(Number)
if (process.env.LOG_NAVEGADOR) appendFileSync(process.env.LOG_NAVEGADOR, JSON.stringify(args) + '\\n')
const b = Buffer.alloc(33)
Buffer.from('89504e470d0a1a0a', 'hex').copy(b, 0)
b.writeUInt32BE(13, 8); b.write('IHDR', 12, 'ascii'); b.writeUInt32BE(w, 16); b.writeUInt32BE(h, 20)
b[24] = 8; b[25] = 2
writeFileSync(v('--screenshot'), Buffer.concat([b, Buffer.from('0000000049454e44ae426082', 'hex')]))
`)
  chmodSync(f, 0o755)
  return f
}
const montar = (raiz, args = [], env = {}) => node([MONTAR, '--raiz', raiz, ...args], { env: { ...process.env, ...env } })
const linhaMidia = (raiz, arq) => (parseCsv(readFileSync(join(raiz, 'criativos/vereditos-midia.csv'), 'utf8')).registros.find(r => r.arquivo_midia === arq) || null)
const trocarArte = (raiz, arq, texto) => { const f = join(raiz, 'criativos/producao.md'); writeFileSync(f, readFileSync(f, 'utf8').replace(new RegExp(`^(\\| ${arq.replace(/\./g, '\\.')} \\|(?:[^|]*\\|){5})[^|]*\\|`, 'm'), `$1 ${texto} |`)) }

// 1. Escolha do anúncio validado (lib/modelos.mjs)
{
  const ad = (id, formato, dias, angulo, tipo, extra = {}) => ({ id, formato, dias_no_ar: String(dias), angulo, observacoes: `tipo_gancho=${tipo};`, variacoes: '1', concorrente: 'x', ...extra })
  const c = (gancho, extra = {}) => ({ id: 'c01', campos: { gancho_slug: gancho, angulo: 'a02 (algo)', ...extra } })
  const anuncios = [ad('a1', 'imagem', 40, 'dor', 'pergunta'), ad('a2', 'imagem', 90, 'outro', 'pergunta'), ad('a3', 'imagem', 300, 'desejo', 'numero'), ad('a4', 'video', 500, 'dor', 'pergunta')]
  const e = escolherModelo(c('pergunta'), anuncios, { formatos: ['imagem', 'carrossel'] })
  ok(e.modelo?.id === 'a2' && e.modelo_de === 'a2' && e.modelo.dias_no_ar === 90, 'modelo: escolhe o anúncio há mais tempo no ar no mesmo tipo de gancho ou ângulo')
  ok(escolherModelo(c('pergunta'), anuncios).modelo?.id === 'a4', 'modelo: sem filtro de formato, vale o vídeo mais longevo')
  const curto = escolherModelo(c('pergunta'), [ad('b1', 'imagem', 13, 'dor', 'pergunta')], { formatos: ['imagem'] })
  ok(curto.modelo === null && curto.modelo_de === 'estrategia:a02' && /ângulo a02 da estratégia/.test(curto.motivo), 'modelo: menos de 14 dias no ar não é validado; segue o ângulo da estratégia e diz isso')
  ok(escolherModelo(c('pergunta'), [], {}).modelo_de === 'estrategia:a02' && /nenhum anúncio coletado/.test(escolherModelo(c('pergunta'), []).motivo), 'modelo: sem anúncio coletado, diz isso')
  ok(escolherModelo(c('pergunta'), [ad('r1', 'imagem', 200, 'dor', 'pergunta', { observacoes: 'tipo_gancho=pergunta; risco_politica=promessa' }), ad('r2', 'imagem', 20, 'dor', 'pergunta')]).modelo?.id === 'r2', 'modelo: anúncio com risco_politica nunca é modelo')
  const ad1 = ad('d1', 'imagem', 200, 'prova_social', 'antes_depois')
  ok(escolherModelo(c('prova-social'), [ad1], { regulado: ['cfm'] }).modelo === null && escolherModelo(c('prova-social'), [ad1], { regulado: [] }).modelo?.id === 'd1', 'modelo: antes e depois fica fora em nicho de saúde regulado')
  ok(escolherModelo(c('erro-comum', { evidencia: 'anuncios.csv a3 (300 dias)' }), anuncios, { formatos: ['imagem'] }).modelo?.id === 'a3', 'modelo: anúncio citado na evidência do conceito conta como do mesmo ângulo')
}

// 2. Trava de similaridade (lib/similaridade.mjs)
{
  const anuncios = [{ id: 'z1', concorrente: 'fala-ja', texto_principal: 'Você entende inglês mas trava na hora de falar? No Fala Já você conversa desde a primeira aula com professores de verdade.', titulo: 'Converse desde a primeira aula' }]
  const nomes = nomesDeConcorrentes([{ nome: 'Fala Já' }, { nome: 'Inglês Destravado' }], [{ pagina_nome: 'Fala Já' }], 'Inglês Destravado')
  ok(LIMITES.n === 5 && LIMITES.cobertura_bloqueio === 0.15 && LIMITES.sequencia_bloqueio === 8, 'similaridade: limites de 5-gramas, 15% e 8 palavras seguidas')
  ok(comparar(anuncios[0].texto_principal, anuncios, nomes).situacao === 'bloqueio', 'similaridade: texto igual ao do concorrente bloqueia')
  ok(comparar('Aula ao vivo toda semana e grupo de prática para você responder sem traduzir na cabeça.', anuncios, nomes).situacao === 'ok', 'similaridade: texto escrito do zero passa')
  const longo = 'Muita gente estuda anos e trava. Você entende inglês mas trava na hora de falar e desiste. Aqui a aula ao vivo de toda semana treina a resposta, com grupo de prática e correção da pronúncia, sem pressa.'
  const r8 = comparar(longo, anuncios, nomes)
  ok(r8.situacao === 'bloqueio' && r8.sequencia >= 8 && r8.cobertura < 0.15, 'similaridade: 8 palavras seguidas iguais bloqueiam mesmo com cobertura baixa')
  const r5 = comparar('Muita gente estuda anos e trava na hora de falar. Aqui a aula ao vivo de toda semana treina a resposta, com grupo de prática e correção da pronúncia, sem pressa, no seu horário.', anuncios, nomes)
  ok(r5.situacao === 'atencao' && r5.sequencia >= 5 && r5.sequencia < 8, 'similaridade: 5 a 7 palavras seguidas num texto longo é atenção, não bloqueio')
  const arte = comparar('Converse desde a primeira aula hoje', anuncios, nomes)
  ok(arte.situacao === 'bloqueio' && arte.cobertura >= 0.15, 'similaridade: texto na arte de 7 palavras com 5 do concorrente bloqueia')
  ok(comparar('Destrave seu inglês sem o Fala Já', anuncios, nomes).marcas.includes('Fala Já') && comparar('Destrave seu inglês sem o Fala Já', anuncios, nomes).situacao === 'bloqueio', 'similaridade: nome do concorrente no texto bloqueia')
  ok(comparar('Inglês Destravado: fale sem medo', anuncios, nomes).situacao === 'ok', 'similaridade: o nome do próprio negócio não conta como marca de concorrente')
}

// 3. similaridade.mjs na copy e no texto avulso
{
  const raiz = projeto()
  const p = node([SIMIL, '--raiz', raiz, '--copy'])
  ok(p.status === 0 && json(p).ok && json(p).pecas.length >= 8, 'similaridade.mjs: a copy do exemplo passa')
  const f = join(raiz, 'criativos/copy.csv')
  const c = parseCsv(readFileSync(f, 'utf8'))
  const ad = parseCsv(readFileSync(join(raiz, 'pesquisa/anuncios.csv'), 'utf8')).registros.find(x => x.id === '999100000000011')
  c.registros.find(r => r.id === 'c05-v1').texto_principal = ad.texto_principal
  writeFileSync(f, serializarCsv(c.cabecalho, c.registros))
  const p2 = node([SIMIL, '--raiz', raiz, '--copy'])
  ok(p2.status === 1 && json(p2).bloqueio.includes('c05-v1') && !json(p2).bloqueio.includes('c01-v1'), 'similaridade.mjs: copy com o texto do concorrente bloqueia só a linha copiada e sai 1')
  ok(node([SIMIL, '--raiz', raiz]).status === 2, 'similaridade.mjs: sem modo sai 2')
}

// 4. Montagem sem navegador: só HTML, nada em vereditos-midia.csv, e como instalar o Chrome
{
  const raiz = projeto()
  const antes = readFileSync(join(raiz, 'criativos/vereditos-midia.csv'), 'utf8')
  const p = montar(raiz, ['--sem-navegador'])
  const j = json(p)
  ok(p.status === 0 && j.ok && j.navegador === null && /Chrome/.test(j.como_instalar || '') && j.pendencias.some(x => /Sem navegador/.test(x)), 'montar: sem navegador, devolve como instalar o Chrome')
  ok(j.resumo?.so_html === 6 && !existsSync(join(raiz, 'criativos/midia/c03-4x5-1.png')) && existsSync(join(raiz, 'criativos/midia/fonte/c03-4x5-1.html')) && existsSync(join(raiz, 'criativos/midia/fonte/c03-9x16-1.html')), 'montar: sem navegador, grava só o HTML em criativos/midia/fonte/')
  const nomes = j.pecas.map(x => x.arquivo).sort().join(',')
  ok(nomes === 'c01-4x5-7.png,c01-9x16-7.png,c02-4x5-7.png,c02-9x16-7.png,c03-4x5-1.png,c03-9x16-1.png', `montar: todo conceito do primeiro teste ganha imagem em 4x5 e 9x16, também o de vídeo, com número depois dos vídeos (${nomes})`)
  ok(readFileSync(join(raiz, 'criativos/vereditos-midia.csv'), 'utf8') === antes && j.montadas_agora.length === 0, 'montar: sem PNG, não mexe em vereditos-midia.csv')
  const producao = readFileSync(join(raiz, 'criativos/producao.md'), 'utf8')
  ok(j.pecas.every(x => REGEX_MIDIA.test(x.arquivo) && producao.includes(`| ${x.arquivo} |`)), 'montar: nomes exatos de producao.md, no padrão do contrato 4.4.2')
  const c03 = j.pecas.filter(x => x.arquivo.startsWith('c03-'))
  ok(c03.length === 2 && c03.every(x => x.modelo_de?.id === '999100000000002' && x.modelo_de.dias_no_ar === 75 && x.modelo_de.concorrente === 'fala-ja'), 'montar: c03 usa o anúncio de imagem há mais tempo no ar no mesmo ângulo (75 dias)')
  ok(j.pecas.every(x => x.titulo_arte && x.palavras_titulo_arte <= 7 && x.titulo_arte !== 'Hoje eu falo, com erro e tudo' && x.layout !== 'depoimento'), 'montar: fala de cliente sem depoimento real na ficha não vai para a arte')
  const m = JSON.parse(readFileSync(join(raiz, 'criativos/midia/fonte/montagem.json'), 'utf8'))
  ok(m.versao === 1 && m.pecas.every(x => x.origem === 'montada' && x.modelo_de && LAYOUTS.includes(x.layout) && x.textos.titulo_arte), 'montar: montagem.json com modelo_de, layout e texto de cada peça')
  const h9 = readFileSync(join(raiz, 'criativos/midia/fonte/c03-9x16-1.html'), 'utf8')
  ok(/top:269px;bottom:384px/.test(h9) && !/https?:\/\//.test(h9.replace(/<!--[\s\S]*?-->/g, '')) && /Content-Security-Policy/.test(h9), 'montar: 9x16 deixa 14% em cima e 20% embaixo sem texto; HTML sem rede')
}

// 5. Limite de 7 palavras e depoimento real
{
  const raiz = projeto()
  trocarArte(raiz, 'c03-4x5-1.png', 'Perca a vergonha de falar inglês na frente dos outros')
  const j = json(montar(raiz, ['--sem-navegador', '--arquivos', 'c03-4x5-1.png']))
  ok(j.pecas?.[0]?.palavras_titulo_arte <= 7 && j.pendencias.some(x => /limite é 7/.test(x)), 'montar: texto na arte com mais de 7 palavras não entra; vira pendência')
  const r2 = projeto()
  const ficha = join(r2, 'negocio/ficha.yaml')
  writeFileSync(ficha, readFileSync(ficha, 'utf8') + '\ndepoimentos:\n  - texto: "Eu tinha vergonha do meu sotaque. Hoje eu falo, com erro e tudo."\n    autor: Carlos, aluno da turma de 2025\n    autorizado: sim\n')
  const j2 = json(montar(r2, ['--sem-navegador', '--arquivos', 'c03-4x5-1.png']))
  ok(j2.pecas?.[0]?.layout === 'depoimento' && j2.pecas[0].titulo_arte === 'Hoje eu falo, com erro e tudo', 'montar: com o depoimento real na ficha, a fala vai para a arte no layout de depoimento')
}

// 6. Com navegador (falso): PNG do tamanho certo, perfil temporário, vereditos pendente com origem montada, em dia na volta
{
  const raiz = projeto()
  const dir = dirname(raiz)
  const nav = navegadorFalso(dir)
  const log = join(dir, 'navegador.log')
  writeFileSync(join(raiz, 'criativos/midia/c03-9x16-1.png'), 'feito pelo designer')
  const j = json(montar(raiz, ['--navegador', nav, '--ids', 'c03'], { LOG_NAVEGADOR: log }))
  const t4 = tamanhoPng(join(raiz, 'criativos/midia/c03-4x5-1.png'))
  ok(j.resumo?.montadas === 1 && t4?.largura === 1080 && t4?.altura === 1350, 'montar: grava criativos/midia/c03-4x5-1.png com 1080x1350')
  ok(readFileSync(join(raiz, 'criativos/midia/c03-9x16-1.png'), 'utf8') === 'feito pelo designer' && j.pecas.find(x => x.arquivo === 'c03-9x16-1.png')?.situacao === 'pulada', 'montar: arquivo que já existe e não foi montado aqui fica como está')
  const args = readFileSync(log, 'utf8').trim().split('\n').map(l => JSON.parse(l))
  ok(args.length === 1 && args[0].includes('--headless=new') && args[0].includes('--hide-scrollbars') && args[0].some(x => x.startsWith('--user-data-dir=')) && args[0].includes('--window-size=1080,1350') && args[0].some(x => x.startsWith('--screenshot=')), 'montar: chama o navegador headless com perfil temporário e o tamanho da proporção')
  const l = linhaMidia(raiz, 'c03-4x5-1.png')
  ok(l?.veredito === 'pendente' && l?.origem === 'montada' && l?.gancho === 'prova-social' && j.vereditos?.ok, 'montar: a imagem montada entra em vereditos-midia.csv como pendente, origem montada')
  const j2 = json(montar(raiz, ['--navegador', nav, '--ids', 'c03'], { LOG_NAVEGADOR: log }))
  ok(j2.resumo?.em_dia === 1 && readFileSync(log, 'utf8').trim().split('\n').length === 1, 'montar: rodar de novo sem mudança não refaz a imagem')
  const j3 = json(montar(raiz, ['--navegador', nav, '--ids', 'c03', '--refazer', 'c03-9x16-1.png'], { LOG_NAVEGADOR: log }))
  ok(tamanhoPng(join(raiz, 'criativos/midia/c03-9x16-1.png'))?.altura === 1920 && j3.montadas_agora.includes('c03-9x16-1.png'), 'montar: --refazer troca o arquivo pedido; 9x16 sai com 1080x1920')
  const v = json(node([VARRER, '--raiz', raiz, '--montadas']))
  ok(v.ok && v.pecas.length === 2 && v.pecas.every(x => x.tipo === 'arte' && /\.png$/.test(x.id)), 'varrer --montadas: lê o texto que foi para a arte de cada imagem montada')
  const ms = json(node([SIMIL, '--raiz', raiz, '--montagem']))
  ok(ms.ok && ms.pecas.length === 2, 'similaridade.mjs --montagem: confere o texto das imagens montadas')
}

// 7. Trava de similaridade na montagem e foto do aluno
{
  const raiz = projeto()
  const nav = navegadorFalso(dirname(raiz))
  trocarArte(raiz, 'c03-4x5-1.png', 'Mais de 40 mil alunos já destravaram')
  const f = join(raiz, 'criativos/copy.csv')
  const c = parseCsv(readFileSync(f, 'utf8'))
  c.registros.find(r => r.id === 'c03-v1').texto_principal += '\n\nMais de 40 mil alunos já destravaram'
  writeFileSync(f, serializarCsv(c.cabecalho, c.registros))
  const j = json(montar(raiz, ['--navegador', nav, '--arquivos', 'c03-4x5-1.png']))
  ok(j.pecas?.[0]?.situacao === 'bloqueada' && !existsSync(join(raiz, 'criativos/midia/c03-4x5-1.png')) && j.pecas[0].similaridade === 'bloqueio', 'montar: texto parecido demais com o do concorrente não vira imagem')
  const r2 = projeto()
  mkdirSync(join(r2, 'criativos/fotos'), { recursive: true })
  writeFileSync(join(r2, 'criativos/fotos/c03-aluno.png'), 'foto')
  const j2 = json(montar(r2, ['--sem-navegador', '--arquivos', 'c03-4x5-1.png']))
  ok(j2.pecas?.[0]?.layout === 'foto-faixa' && readFileSync(join(r2, 'criativos/midia/fonte/c03-4x5-1.html'), 'utf8').includes('../../fotos/c03-aluno.png') && j2.pendencias.some(x => /autorizado o uso da imagem/.test(x)), 'montar: com foto do aluno em criativos/fotos/, usa a foto com faixa e pede a autorização')
}

// 8. vereditos --montadas e copy.csv com modelo_de
{
  const raiz = projeto()
  const p = node([VEREDITOS, '--raiz', raiz, '--montadas', 'c03-4x5-1.png'])
  ok(p.status === 0 && json(p).ignoradas.some(x => x.arquivo === 'c03-4x5-1.png'), 'vereditos --montadas: imagem que não existe em criativos/midia/ fica de fora')
  const f = join(raiz, 'criativos/copy.csv')
  const c = parseCsv(readFileSync(f, 'utf8'))
  const anuncios = join(raiz, 'pesquisa/anuncios.csv')
  const vaz = { ...Object.fromEntries(COLUNAS_COPY.map(k => [k, ''])) }
  const comModelo = (valor) => c.registros.map(r => ({ ...vaz, ...r, modelo_de: valor ?? (r.modelo_de || 'estrategia:a01') }))
  writeFileSync(f, serializarCsv(COLUNAS_COPY_ANTIGAS, c.registros))
  const pa = json(node([CONFERIR, 'copy', f]))
  ok(pa.ok && pa.avisos.some(x => /modelo_de/.test(x)), 'conferir copy: copy.csv antigo, sem modelo_de, passa com aviso')
  writeFileSync(f, serializarCsv(COLUNAS_COPY, comModelo('')))
  ok(node([CONFERIR, 'copy', f]).status === 1, 'conferir copy: modelo_de vazio reprova')
  writeFileSync(f, serializarCsv(COLUNAS_COPY, comModelo('999999999999999')))
  ok(json(node([CONFERIR, 'copy', f, '--anuncios', anuncios])).erros?.some(x => /não existe em pesquisa\/anuncios\.csv/.test(x)), 'conferir copy: modelo_de que não está em anuncios.csv reprova')
  writeFileSync(f, serializarCsv(COLUNAS_COPY, comModelo('999100000000002')))
  ok(node([CONFERIR, 'copy', f, '--anuncios', anuncios]).status === 0, 'conferir copy: modelo_de com o id do anúncio validado passa')
  writeFileSync(f, serializarCsv(COLUNAS_COPY_ANTIGAS, c.registros))
  const novo = join(raiz, 'criativos/copy-novo.csv')
  writeFileSync(novo, serializarCsv(COLUNAS_COPY, [{ id: 'c04-v1', conceito: 'c04', oferta: 'curso', modelo_de: '999100000000011', texto_principal: 'Fica calado na reunião? Treine as frases em voz alta.', titulo: 'Fale na reunião', cta: 'LEARN_MORE', veredito: 'pendente' }]))
  const m = node([join(raizPlugin, 'skills/copy-anuncios/scripts/copy-csv.mjs'), 'mesclar', f, novo])
  const t = parseCsv(readFileSync(f, 'utf8'))
  ok(m.status === 0 && t.cabecalho.join(',') === COLUNAS_COPY.join(',') && t.registros.find(r => r.id === 'c04-v2')?.modelo_de === '999100000000011' && t.registros.find(r => r.id === 'c01-v1')?.veredito === 'aprovado', 'copy-csv mesclar: copy.csv antigo ganha a coluna modelo_de e mantém os vereditos')
  const fp = join(raiz, 'criativos/producao.md')
  writeFileSync(fp, readFileSync(fp, 'utf8').replace(/\| c03 \| designer \|/g, '| c03 | montada |'))
  ok(/\| montada \|/.test(readFileSync(fp, 'utf8')) && node([CONFERIR, 'producao', fp]).status === 0, 'conferir producao: aceita a origem montada')
}

// 9. Nome do concorrente em qualquer forma: forma curta, método, slug e concorrentes_conhecidos
{
  const raiz = projeto()
  const base = lerBaseDaTrava(raiz)
  const sit = t => comparar(t, base.anuncios, base.nomes).situacao
  ok(sit('Diferente do Fluência Real, aqui tem aula ao vivo.') === 'bloqueio', 'nomes: a forma curta da marca (Fluência Real, de Método Fluência Real) bloqueia')
  ok(sit('Aprenda com o Fala Primeiro') === 'bloqueio' && sit('Método Fala Primeiro') === 'bloqueio', 'nomes: o nome do método do concorrente (Fala Primeiro) bloqueia')
  ok(sit('Escola x 3 Ciclos') === 'bloqueio', 'nomes: método de concorrente com número (3 Ciclos) bloqueia')
  ok(sit('Melhor que o curso da Fluência Real') === 'bloqueio', 'nomes: comparação citando a marca bloqueia')
  ok(sit('Inglês Destravado: fale sem medo') === 'ok' && sit('Aula ao vivo toda semana para destravar') === 'ok', 'nomes: o nome do próprio negócio e texto comum passam')
  ok(sit('Na primeira aula você já fala') === 'ok' && sit('a aula já começa') === 'atencao', 'nomes: forma curta feita só de palavras comuns (Aula Já) dá atenção, não bloqueio')
  ok(metodosNoTexto('Converse com o método Fala Primeiro todo dia').join() === 'Fala Primeiro' && metodosNoTexto('Método dos 3 Ciclos: ouvir').join() === '3 Ciclos', 'nomes: acha o nome do método no texto, sem pegar as palavras comuns depois dele')
  const ns = nomesDeConcorrentes([{ nome: 'Speak Up Academy', slug: 'speakup-br' }], [], 'Inglês Destravado', { conhecidos: ['Talk Fast'] })
  ok(comparar('Mais rápido que o Talk Fast', [], ns).situacao === 'bloqueio' && comparar('Venha para a Speak Up', [], ns).situacao === 'bloqueio' && comparar('Diferente do speakup br', [], ns).situacao === 'bloqueio', 'nomes: concorrentes_conhecidos do brief, forma curta e slug entram na trava')
  const fb = join(raiz, 'negocio/brief.yaml')
  writeFileSync(fb, readFileSync(fb, 'utf8').replace('  - {nome: Fala Já, site_ou_perfil: "https://falaja.example"}', '  - {nome: Fala Já, site_ou_perfil: "https://falaja.example"}\n  - {nome: Speak Turbo, site_ou_perfil: null}'))
  const p = node([SIMIL, '--raiz', raiz, '--texto', 'Melhor que o Speak Turbo'])
  ok(p.status === 1 && json(p).bloqueio.includes('texto-avulso'), 'similaridade.mjs: lê concorrentes_conhecidos do brief e sai 1')
  const p2 = node([SIMIL, '--raiz', raiz, '--texto', 'Diferente do Fluência Real, aqui tem aula ao vivo.'])
  ok(p2.status === 1, 'similaridade.mjs: forma curta da marca sai 1')
}

// 10. Depoimento: só com autorizado: sim; foto só a do depoimento; prova "depoimento" do brief não serve
{
  const r = projeto()
  const ficha = join(r, 'negocio/ficha.yaml')
  writeFileSync(ficha, readFileSync(ficha, 'utf8') + '\ndepoimentos:\n  - texto: "Hoje eu falo, com erro e tudo"\n    autor: Carlos\n')
  mkdirSync(join(r, 'criativos/fotos'), { recursive: true })
  writeFileSync(join(r, 'criativos/fotos/fachada-da-escola.png'), 'foto')
  const j = json(montar(r, ['--sem-navegador', '--ids', 'c03']))
  const h = readFileSync(join(r, 'criativos/midia/fonte/c03-4x5-1.html'), 'utf8')
  ok(j.pecas.every(x => x.layout !== 'depoimento' && x.titulo_arte !== 'Hoje eu falo, com erro e tudo') && !/com autoriza/.test(h) && j.pendencias.some(x => /sem autorizado: sim/.test(x)), 'depoimento: sem autorizado: sim na ficha, a fala não vai para a arte e vira pendência')
  const m = JSON.parse(readFileSync(join(r, 'criativos/midia/fonte/montagem.json'), 'utf8'))
  ok(m.pecas.every(x => x.depoimento_real === null), 'depoimento: montagem.json não registra depoimento sem autorização')
  writeFileSync(ficha, readFileSync(ficha, 'utf8').replace('    autor: Carlos\n', '    autor: Carlos\n    autorizado: sim\n'))
  const j2 = json(montar(r, ['--sem-navegador', '--ids', 'c03', '--refazer']))
  const h2 = readFileSync(join(r, 'criativos/midia/fonte/c03-4x5-1.html'), 'utf8')
  ok(j2.pecas.every(x => x.layout === 'depoimento') && !/fachada-da-escola/.test(h2) && !/<img/.test(h2), 'depoimento: foto genérica da pasta nunca vira o rosto de quem deu o depoimento')
  writeFileSync(join(r, 'criativos/fotos/carlos.png'), 'foto')
  writeFileSync(ficha, readFileSync(ficha, 'utf8').replace('    autorizado: sim\n', '    autorizado: sim\n    foto: carlos.png\n'))
  json(montar(r, ['--sem-navegador', '--arquivos', 'c03-4x5-1.png', '--refazer', 'c03-4x5-1.png']))
  const h3 = readFileSync(join(r, 'criativos/midia/fonte/c03-4x5-1.html'), 'utf8')
  ok(/\.\.\/\.\.\/fotos\/carlos\.png/.test(h3) && !/fachada/.test(h3), 'depoimento: usa só a foto que o depoimento cita (campo foto)')
  const r2 = projeto()
  const fb = join(r2, 'negocio/brief.yaml')
  writeFileSync(fb, readFileSync(fb, 'utf8').replace('texto: "nota 4,9 em 87 avaliações de alunos"', 'texto: "Hoje eu falo, com erro e tudo"'))
  const j3 = json(montar(r2, ['--sem-navegador', '--ids', 'c03']))
  ok(j3.pecas.every(x => x.layout !== 'depoimento'), 'depoimento: prova tipo depoimento do brief, sem autor nem autorização, não vira depoimento na arte')
}

// 11. Peça bloqueada não perde a imagem anterior; HTML editado respeita as 7 palavras
{
  const raiz = projeto()
  const nav = navegadorFalso(dirname(raiz))
  const j1 = json(montar(raiz, ['--navegador', nav, '--arquivos', 'c03-4x5-1.png']))
  ok(j1.resumo?.montadas === 1, 'bloqueio: primeira montagem')
  const fh = join(raiz, 'criativos/midia/fonte/c03-4x5-1.html')
  const original = readFileSync(fh, 'utf8')
  const bytes = readFileSync(join(raiz, 'criativos/midia/c03-4x5-1.png'))
  writeFileSync(fh, original.replace(/(<h1 class="titulo">)[^<]*(<\/h1>)/, '$1Melhor que o Fala Já$2'))
  const j2 = json(montar(raiz, ['--navegador', nav, '--arquivos', 'c03-4x5-1.png']))
  const m2 = JSON.parse(readFileSync(join(raiz, 'criativos/midia/fonte/montagem.json'), 'utf8'))
  const e2 = m2.pecas.find(x => x.arquivo === 'c03-4x5-1.png')
  ok(j2.pecas[0]?.situacao === 'bloqueada' && e2?.png_bytes === bytes.length && e2?.ultima_tentativa?.situacao === 'bloqueada' && readFileSync(join(raiz, 'criativos/midia/c03-4x5-1.png')).equals(bytes), 'bloqueio: HTML editado com nome de concorrente não vira imagem e a entrada anterior fica em montagem.json')
  writeFileSync(fh, original.replace(/(<h1 class="titulo">)[^<]*(<\/h1>)/, '$1Fale inglês sem travar na hora$2'))
  const j3 = json(montar(raiz, ['--navegador', nav, '--arquivos', 'c03-4x5-1.png']))
  const m3 = JSON.parse(readFileSync(join(raiz, 'criativos/midia/fonte/montagem.json'), 'utf8'))
  ok(j3.pecas[0]?.situacao === 'montada' && j3.pecas[0].titulo_arte === 'Fale inglês sem travar na hora' && j3.pecas[0].palavras_titulo_arte === 6 && m3.pecas.some(x => x.arquivo === 'c03-4x5-1.png' && x.editado_pelo_aluno), 'bloqueio: corrigido o texto, a peça volta a ser montada sem --refazer')
  ok(json(node([VARRER, '--raiz', raiz, '--montadas'])).pecas?.some(x => x.id === 'c03-4x5-1.png'), 'bloqueio: varrer --montadas continua vendo a peça')
  const longo = 'Agora você vai falar inglês sem travar nunca mais na frente de ninguém hoje mesmo, sem medo'
  writeFileSync(fh, original.replace(/(<h1 class="titulo">)[^<]*(<\/h1>)/, `$1${longo}$2`))
  const j4 = json(montar(raiz, ['--navegador', nav, '--arquivos', 'c03-4x5-1.png']))
  ok(j4.pecas[0]?.situacao === 'bloqueada' && j4.pecas[0].palavras_titulo_arte === 17 && /limite na arte é 7/.test(j4.pecas[0].motivo), 'HTML editado: frase principal com mais de 7 palavras não vira imagem e a contagem é a do texto editado')
}

// 12. Cores da marca, RQE no rodapé, conversa de WhatsApp e apoio sem o nome do negócio
{
  const p = paleta(['#ffe600', '#ffffff'])
  ok(razao(p.destaqueTexto, p.fundo) >= 3 && razao(p.texto, p.fundo) >= 4.5 && razao(p.sobreDestaque, p.destaque) >= 4.5, 'cores: destaque usado como letra (número, aspas) tem 3:1 contra o fundo; senão vira a cor do texto')
  ok(paleta([]).destaqueTexto === paleta([]).destaque, 'cores: par neutro mantém o destaque')
  const r = projeto()
  const ficha = join(r, 'negocio/ficha.yaml')
  writeFileSync(ficha, readFileSync(ficha, 'utf8') + '\nmarca:\n  cor_principal: "#ffe600"\n  cor_secundaria: "#ffffff"\n')
  json(montar(r, ['--sem-navegador', '--arquivos', 'c03-4x5-1.png']))
  const h = readFileSync(join(r, 'criativos/midia/fonte/c03-4x5-1.html'), 'utf8')
  ok(!/\.numero\{[^}]*color:#ffffff/.test(h), 'cores: com amarelo e branco da marca, o número não sai branco sobre amarelo')
  const fb = join(r, 'negocio/brief.yaml')
  writeFileSync(fb, readFileSync(fb, 'utf8').replace('  regulado: []\n  responsavel_tecnico: null', '  regulado: [cfm]\n  responsavel_tecnico:\n    nome: Helena Prado\n    conselho: crm\n    numero: "00000"\n    uf: GO\n    rqe: "0000"'))
  const j = json(montar(r, ['--sem-navegador', '--arquivos', 'c03-9x16-1.png']))
  ok(readFileSync(join(r, 'criativos/midia/fonte/c03-9x16-1.html'), 'utf8').includes('Helena Prado, CRM-GO 00000, RQE 0000') && j.pecas[0]?.situacao === 'so_html', 'saúde: o rodapé leva nome, CRM e RQE do responsável técnico')
  const r2 = projeto()
  const fp = join(r2, 'criativos/producao.md')
  writeFileSync(fp, readFileSync(fp, 'utf8').replace(/(\| c03-9x16-1\.png \|[^\n]*\n)/, '$1| c02-1x1-7.png | c02 | montada | c02-v1 | imagem | 1x1 |  |\n'))
  const j2 = json(montar(r2, ['--sem-navegador', '--arquivos', 'c02-1x1-7.png']))
  const h2 = readFileSync(join(r2, 'criativos/midia/fonte/c02-1x1-7.html'), 'utf8')
  ok(j2.pecas[0]?.layout === 'conversa-whatsapp' && /\.bolha\{align-self:flex-start/.test(h2) && !/✓✓/.test(h2), 'conversa: as mensagens são do negócio (contato do topo), à esquerda, como recebidas')
  ok(!/<div class="bolha apoio">Inglês Destravado<\/div>/.test(h2) && !(json(node([VARRER, '--raiz', r2, '--montadas'])).pecas || []).some(x => /apoio: Inglês Destravado$/m.test(x.texto || '')), 'conversa: o nome do negócio sozinho não vira linha de apoio')
}

// 13. Navegador que não grava nada não conta como montado; --arte da revisão fica guardado
{
  const raiz = projeto()
  const dir = dirname(raiz)
  const nav = navegadorFalso(dir)
  json(montar(raiz, ['--navegador', nav, '--arquivos', 'c03-4x5-1.png']))
  const f = join(raiz, 'criativos/midia/c03-4x5-1.png')
  const antes = readFileSync(f)
  const nada = join(dir, 'nao-grava.mjs')
  writeFileSync(nada, '#!/usr/bin/env node\n'); chmodSync(nada, 0o755)
  ok(renderizar(nada, join(raiz, 'criativos/midia/fonte/c03-4x5-1.html'), f, 1080, 1350).ok === false, 'navegador: PNG antigo no destino não conta como foto nova')
  const j = json(montar(raiz, ['--navegador', nada, '--arquivos', 'c03-4x5-1.png', '--refazer', 'c03-4x5-1.png']))
  ok(j.pecas[0]?.situacao === 'erro' && readFileSync(f).equals(antes) && j.montadas_agora.length === 0, 'navegador: --refazer com navegador que não grava sai erro e não volta a linha para pendente')
  const ja = json(montar(raiz, ['--navegador', nav, '--arquivos', 'c03-4x5-1.png', '--arte', 'Errar faz parte do treino']))
  const m = JSON.parse(readFileSync(join(raiz, 'criativos/midia/fonte/montagem.json'), 'utf8')).pecas.find(x => x.arquivo === 'c03-4x5-1.png')
  ok(ja.pecas[0]?.situacao === 'montada' && ja.pecas[0].titulo_arte === 'Errar faz parte do treino' && m.arte_da_revisao?.texto === 'Errar faz parte do treino', '--arte: o texto do ajustar da revisão vai para a arte e fica guardado')
  const jb = json(montar(raiz, ['--navegador', nav, '--arquivos', 'c03-4x5-1.png']))
  ok(jb.pecas[0]?.situacao === 'em_dia' && jb.pecas[0].titulo_arte === 'Errar faz parte do treino', '--arte: na rodada seguinte, sem --arte, o texto da revisão continua')
  ok(montar(raiz, ['--arte', 'Uma frase com muito mais do que sete palavras aqui', '--arquivos', 'c03-4x5-1.png']).status === 1 && montar(raiz, ['--arte', 'Curta']).status === 1, '--arte: mais de 7 palavras ou sem um arquivo só sai 1')
}

// 14. conferir copy: modelo_de tem de ser o anúncio validado
{
  const raiz = projeto()
  const f = join(raiz, 'criativos/copy.csv')
  const c = parseCsv(readFileSync(f, 'utf8'))
  const args = [CONFERIR, 'copy', f, '--conceitos', join(raiz, 'criativos/conceitos.md'), '--anuncios', join(raiz, 'pesquisa/anuncios.csv')]
  const comModelos = mapa => writeFileSync(f, serializarCsv(COLUNAS_COPY, c.registros.map(r => ({ ...Object.fromEntries(COLUNAS_COPY.map(k => [k, ''])), ...r, modelo_de: mapa[r.id] || r.modelo_de || '999100000000001' }))))
  const base = { 'c01-v1': '999100000000001', 'c01-v2': '999100000000001', 'c02-v1': '999100000000015', 'c02-v2': '999100000000015', 'c03-v1': '999100000000005', 'c03-v2': '999100000000002', 'c04-v1': '999100000000011', 'c05-v1': '999100000000011' }
  comModelos(base)
  ok(node(args).status === 0, 'conferir copy: modelos validados do exemplo passam')
  comModelos({ ...base, 'c01-v1': '999100000000004', 'c05-v1': '999100000000023' })
  const e = json(node(args)).erros || []
  ok(e.some(x => /c01-v1.*12 dias/.test(x)) && e.some(x => /c05-v1.*7 dias/.test(x)), 'conferir copy: teste recente (12 e 7 dias no ar) como modelo_de reprova')
  comModelos({ ...base, 'c03-v1': '999100000000014' })
  ok((json(node(args)).erros || []).some(x => /c03-v1.*999100000000005 está há 54 dias/.test(x)), 'conferir copy: com anúncio do mesmo gancho há mais tempo no ar, o modelo_de reprova')
  comModelos({ ...base, 'c05-v1': '999100000000041' })
  ok((json(node(args)).erros || []).some(x => /c05-v1.*não é do mesmo ângulo/.test(x)), 'conferir copy: modelo_de de outro ângulo e outro gancho reprova')
  comModelos({ ...base, 'c05-v1': 'estrategia:a05' })
  ok(json(node(args)).avisos?.some(x => /c05-v1.*há anúncio validado/.test(x)), 'conferir copy: estrategia:aNN com anúncio validado disponível dá aviso')
}

// 15. Arte rica: lista-oferta com 2 a 4 benefícios reais, preço e parcelas, garantia nos dois jeitos de escrever;
//     imagem de conceito de vídeo com o texto na tela do roteiro aprovado; contexto do nicho; 9x16 com zona segura
{
  const raiz = projeto()
  const j = json(montar(raiz, ['--sem-navegador']))
  const m = JSON.parse(readFileSync(join(raiz, 'criativos/midia/fonte/montagem.json'), 'utf8'))
  const peca = a => m.pecas.find(x => x.arquivo === a) || {}
  const c02 = peca('c02-4x5-7.png').textos || {}
  ok(j.pecas.length === 6 && m.pecas.every(x => x.textos.garantia === 'Garantia de 7 dias' && /^R\$ 497/.test(x.textos.preco || '')), 'arte: garantia e preço do brief que a copy aprovada diz entram em toda imagem')
  ok((c02.itens || '').split(' | ').length >= 2 && (c02.itens || '').includes('Grupo de prática no WhatsApp') && c02.contexto === 'Curso de inglês', `arte: benefícios reais do brief que a copy diz, e o contexto do nicho (${c02.itens})`)
  // lista-oferta com a garantia escrita "garantia de 7 dias" (antes só valia "7 dias de garantia")
  const f = join(raiz, 'criativos/copy.csv')
  const c = parseCsv(readFileSync(f, 'utf8'))
  for (const r of c.registros.filter(r => r.conceito === 'c03')) r.texto_principal = r.texto_principal.replace(/7 dias de garantia/g, 'garantia de 7 dias').replace(/R\$ 497 ou 12x/g, 'R$ 497 em 12x') + '\n\nAula ao vivo de conversação toda semana e grupo de prática no WhatsApp.'
  writeFileSync(f, serializarCsv(c.cabecalho, c.registros))
  const fb = join(raiz, 'pesquisa/anuncios.csv')
  const an = parseCsv(readFileSync(fb, 'utf8'))
  for (const r of an.registros.filter(r => r.id === '999100000000002')) { r.angulo = 'oferta'; r.observacoes = r.observacoes.replace(/tipo_gancho=\w+/, 'tipo_gancho=lista') }
  writeFileSync(fb, serializarCsv(an.cabecalho, an.registros))
  // o conceito passa a ter gancho de oferta, e o anúncio validado do mesmo ângulo é uma lista de oferta
  const fc = join(raiz, 'criativos/conceitos.md')
  writeFileSync(fc, readFileSync(fc, 'utf8').replace(/(## c03:[\s\S]*?- gancho_slug: )prova-social/, '$1oferta-direta'))
  const j2 = json(montar(raiz, ['--sem-navegador', '--ids', 'c03', '--refazer']))
  const h = readFileSync(join(raiz, 'criativos/midia/fonte/c03-4x5-1.html'), 'utf8')
  const lis = (h.match(/<li>/g) || []).length
  ok(j2.pecas.every(x => x.layout === 'lista-oferta') && lis >= 2 && lis <= 4 && h.includes('Garantia de 7 dias') && h.includes('R$ 497') && h.includes('em 12x') && h.includes('class="selo"'), `lista-oferta: ${lis} benefícios, preço, parcelas e o selo da garantia`)
  ok(/\.palco\{[^}]*justify-content:space-between/.test(h) && /\.titulo\{[^}]*font-size:\d+px/.test(h), 'lista-oferta: os blocos ocupam a altura toda, sem buraco entre o preço e o botão')
  const h9 = readFileSync(join(raiz, 'criativos/midia/fonte/c03-9x16-1.html'), 'utf8')
  ok(/top:269px;bottom:384px/.test(h9) && /class="enfeite"/.test(h9), '9x16: texto fora dos 14% de cima e dos 20% de baixo; a faixa de baixo só tem enfeite')
  const c01 = m.pecas.find(x => x.arquivo === 'c01-4x5-7.png')
  ok(c01 && c01.titulo_arte === 'Entende, mas dá branco?' && c01.texto_de === 'producao.md', 'imagem do conceito de vídeo: texto na arte de producao.md, da tela do gancho do roteiro aprovado')
  // sem o texto em producao.md, a imagem do conceito de vídeo usa a tela do gancho do roteiro aprovado
  const fp = join(raiz, 'criativos/producao.md')
  writeFileSync(fp, readFileSync(fp, 'utf8').replace(/^(\| c01-4x5-7\.png \|(?:[^|]*\|){5})[^|]*\|/m, '$1  |'))
  json(montar(raiz, ['--sem-navegador', '--arquivos', 'c01-4x5-7.png', '--refazer', 'c01-4x5-7.png']))
  const m2 = JSON.parse(readFileSync(join(raiz, 'criativos/midia/fonte/montagem.json'), 'utf8')).pecas.find(x => x.arquivo === 'c01-4x5-7.png')
  ok(/^roteiro c01-r\d gancho \d \(texto na tela\)$/.test(m2?.texto_de || ''), `imagem do conceito de vídeo sem texto em producao.md: usa a tela do gancho do roteiro aprovado (${m2?.texto_de})`)
}

// 16. esperados.mjs: imagem para todo conceito do primeiro teste só com a origem montada
{
  const raiz = projeto()
  const ESP = join(raizPlugin, 'skills/producao/scripts/esperados.mjs')
  const imgs = args => (json(node([ESP, '--raiz', raiz, ...args])).arquivos || []).filter(x => /\.png$/.test(x.arquivo)).map(x => x.arquivo).sort().join(',')
  ok(imgs(['--origem-imagem', 'montada']) === 'c01-4x5-7.png,c01-9x16-7.png,c02-4x5-7.png,c02-9x16-7.png,c03-4x5-1.png,c03-9x16-1.png', 'esperados: com a origem montada, o conceito de vídeo ganha imagem 4x5 e 9x16 com o número depois dos vídeos')
  ok(imgs(['--origem-imagem', 'designer']) === 'c03-4x5-1.png,c03-9x16-1.png', 'esperados: com designer, só o conceito de imagem tem imagem')
}

// 17. Imagens do mesmo teste diferentes: layout e tratamento por conceito, modelo seguinte, outro tipo de layout
{
  const lerM = raiz => JSON.parse(readFileSync(join(raiz, 'criativos/midia/fonte/montagem.json'), 'utf8')).pecas
  const visual = p => `${p.conceito}-${p.arquivo.split('-')[2]}`
  const porVisual = pecas => [...new Map(pecas.map(p => [visual(p), p])).values()]
  const distintos = (ps, f) => new Set(ps.map(f)).size === ps.length
  const raiz = projeto()
  json(montar(raiz, ['--sem-navegador']))
  const m = lerM(raiz)
  const vs = porVisual(m)
  ok(vs.length === 3 && m.every(p => TRATAMENTOS.includes(p.tratamento) && p.motivo_layout) && distintos(vs, p => p.layout) && distintos(vs, p => p.tratamento), `variedade: os 3 conceitos do teste com layout e tratamento diferentes (${vs.map(p => `${visual(p)} ${p.layout}/${p.tratamento}`).join(', ')})`)
  ok(['c01', 'c02', 'c03'].every(c => new Set(m.filter(p => p.conceito === c).map(p => `${p.layout}|${p.tratamento}`)).size === 1), 'variedade: o 4x5 e o 9x16 do mesmo conceito são o mesmo visual (mesmo layout e tratamento)')
  ok(/tratamento escuro|tratamento claro|tratamento destaque/.test(readFileSync(join(raiz, 'criativos/midia/fonte/c03-4x5-1.html'), 'utf8')), 'variedade: o HTML diz o layout e o tratamento')
  // determinístico e igual com --ids: a escolha usa a lista toda
  const shas = lerM(raiz).map(p => p.html_sha256).join()
  json(montar(raiz, ['--sem-navegador', '--refazer']))
  const r2 = projeto()
  json(montar(r2, ['--sem-navegador', '--ids', 'c02']))
  const c02 = lerM(r2).find(p => p.arquivo === 'c02-4x5-7.png')
  ok(lerM(raiz).map(p => p.html_sha256).join() === shas && c02?.layout === m.find(p => p.arquivo === 'c02-4x5-7.png').layout && c02?.tratamento === m.find(p => p.arquivo === 'c02-4x5-7.png').tratamento, 'variedade: rodar de novo dá o mesmo HTML, e --ids c02 dá o mesmo layout e tratamento da rodada inteira')
  // o mesmo anúncio validado como modelo dos três (o caso do e2e): o primeiro fica com o layout dele, os outros pegam o seguinte
  const r3 = projeto()
  const fa = join(r3, 'pesquisa/anuncios.csv')
  const an = parseCsv(readFileSync(fa, 'utf8'))
  an.registros.find(r => r.id === '999100000000041').dias_no_ar = '400'
  writeFileSync(fa, serializarCsv(an.cabecalho, an.registros))
  const fc = join(r3, 'criativos/conceitos.md')
  writeFileSync(fc, readFileSync(fc, 'utf8').replace(/^(- evidencia: .*)$/gm, '$1; anuncios.csv 999100000000041'))
  json(montar(r3, ['--sem-navegador']))
  const v3 = porVisual(lerM(r3))
  const c02b = v3.find(p => p.conceito === 'c02')
  ok(distintos(v3, p => p.layout) && distintos(v3, p => `${p.layout}|${p.tratamento}`) && v3.find(p => p.conceito === 'c01')?.modelo_de?.id === '999100000000041' && c02b?.modelo_de?.id === '999100000000015' && /anúncio validado seguinte/.test(c02b.motivo_layout) && /anúncio validado seguinte/.test(c02b.motivo_modelo), `variedade: com o mesmo modelo para todos, quem chega depois e acha o layout dele usado pega o validado seguinte (${v3.map(p => `${visual(p)} ${p.modelo_de?.id} ${p.layout}`).join(', ')})`)
  // sem nenhum anúncio coletado e o mesmo gancho em todos: outro tipo de layout, não o mesmo três vezes
  const r4 = projeto()
  const f4 = join(r4, 'pesquisa/anuncios.csv')
  writeFileSync(f4, readFileSync(f4, 'utf8').split('\n')[0] + '\n')
  const fc4 = join(r4, 'criativos/conceitos.md')
  writeFileSync(fc4, readFileSync(fc4, 'utf8').replace(/^- gancho_slug: .*$/gm, '- gancho_slug: chamada-direta'))
  json(montar(r4, ['--sem-navegador']))
  const v4 = porVisual(lerM(r4))
  ok(v4.length === 3 && distintos(v4, p => p.layout) && distintos(v4, p => p.tratamento) && v4.some(p => /outro tipo de layout/.test(p.motivo_layout)), `variedade: sem modelo e com o mesmo gancho, cada conceito sai com outro layout (${v4.map(p => p.layout).join(', ')})`)
  // mais visuais que opções: o layout repete, mas nunca com o mesmo tratamento
  const r5 = projeto()
  const fp = join(r5, 'criativos/producao.md')
  writeFileSync(fp, readFileSync(fp, 'utf8').replace(/(\| c03-9x16-1\.png \|[^\n]*\n)/, '$1| c03-4x5-8.png | c03 | montada | c03-v2 | imagem | 4x5 |  |\n| c03-4x5-9.png | c03 | montada | c03-v1 | imagem | 4x5 |  |\n| c01-4x5-8.png | c01 | montada | c01-v2 | imagem | 4x5 |  |\n| c02-4x5-8.png | c02 | montada | c02-v2 | imagem | 4x5 |  |\n| c01-4x5-9.png | c01 | montada | c01-v1 | imagem | 4x5 |  |\n'))
  json(montar(r5, ['--sem-navegador']))
  const v5 = porVisual(lerM(r5))
  ok(v5.length === 8 && distintos(v5, p => `${p.layout}|${p.tratamento}`), `variedade: 8 imagens no teste, nenhum par de layout e tratamento repetido (${v5.length})`)
  // contraste: todo tratamento com várias marcas
  const marcas = [[], ['#ffe600', '#ffffff'], ['#1d3557', '#e63946'], ['#ffffff', '#000000'], ['#2a9d8f'], ['#7b2cbf', '#ffd60a'], ['#00ff00']]
  const ruins = marcas.flatMap(mc => TRATAMENTOS.map(t => ({ mc, t, p: paletaDoTratamento(mc, t) })))
    .filter(({ p }) => razao(p.texto, p.fundo) < 4.5 || razao(p.destaqueTexto, p.fundo) < 3 || razao(p.sobreDestaque, p.destaque) < 4.5)
  ok(!ruins.length, `cores: ${marcas.length * TRATAMENTOS.length} paletas com texto 4,5:1, destaque 3:1 e botão 4,5:1 (${ruins.map(x => `${x.mc.join('+') || 'neutra'} ${x.t}`).join(', ') || 'todas'})`)
  const fundos = TRATAMENTOS.map(t => paletaDoTratamento([], t).fundo)
  ok(new Set(fundos).size === 3 && paletaDoTratamento([], 'escuro').fundo === paleta([]).fundo, `cores: os três tratamentos têm fundos diferentes (${fundos.join(', ')}); o escuro é o fundo de antes`)
}

// 18. vereditos --revisao-montadas: veredito, linha de politica.md e a linha "Imagens montadas:", sem mexer no Resumo
{
  const raiz = projeto()
  const nav = navegadorFalso(dirname(raiz))
  json(montar(raiz, ['--navegador', nav, '--ids', 'c03']))
  const fpol = join(raiz, 'criativos/politica.md')
  const semImagens = readFileSync(fpol, 'utf8').split('\n').filter(l => !/^\| c0\d-(4x5|9x16)-\d\.png \|/.test(l)).join('\n')
  writeFileSync(fpol, semImagens)
  const resumo = (semImagens.match(/^Resumo: .*$/m) || [])[0]
  const p = node([VEREDITOS, '--raiz', raiz, '--revisao-montadas', '--json', JSON.stringify([
    { id: 'c03-4x5-1.png', veredito: 'aprovado', trecho: 'imagem montada: "312 alunos formados" | número da ficha' },
    { id: 'c03-9x16-1.png', veredito: 'ajustar', norma: 'Meta: texto ilegível', texto_substituto: 'Fale inglês sem vergonha' },
    { id: 'c01-v1', veredito: 'aprovado' }])])
  const j = json(p)
  const t = readFileSync(fpol, 'utf8')
  ok(p.status === 0 && j.aplicados?.length === 2 && j.ignorados?.some(x => x.id === 'c01-v1') && linhaMidia(raiz, 'c03-9x16-1.png')?.veredito === 'ajustar' && linhaMidia(raiz, 'c03-4x5-1.png')?.origem === 'montada', 'revisao-montadas: grava o veredito só das imagens de origem montada')
  ok(/^\| c03-4x5-1\.png \| aprovado \| \| imagem montada: "312 alunos formados" \\\| número da ficha \| \|$/m.test(t) && /^\| c03-9x16-1\.png \| ajustar \| Meta: texto ilegível \| \| arte=Fale inglês sem vergonha \|$/m.test(t), 'revisao-montadas: acrescenta a linha de cada imagem na tabela, com | escapado e arte=')
  ok(t.includes(`${resumo}\n\nImagens montadas: 2 revisadas: 1 aprovada, 1 para ajustar, 0 bloqueadas.\n`) && (t.match(/^Resumo: /gm) || []).length === 1, 'revisao-montadas: a contagem das imagens vai na linha "Imagens montadas:", logo depois do Resumo, que fica como estava')
  node([VEREDITOS, '--raiz', raiz, '--revisao-montadas', '--json', JSON.stringify([{ id: 'c03-9x16-1.png', veredito: 'aprovado' }])])
  const t2 = readFileSync(fpol, 'utf8')
  ok((t2.match(/^Imagens montadas:/gm) || []).length === 1 && t2.includes('Imagens montadas: 2 revisadas: 2 aprovadas, 0 para ajustar, 0 bloqueadas.') && (t2.match(/^\| c03-9x16-1\.png \|/gm) || []).length === 1, 'revisao-montadas: de novo, troca a linha da imagem e a contagem, sem duplicar')
  ok(json(node([CONFERIR, 'politica', fpol])).ok === true, 'revisao-montadas: politica.md continua passando no conferir')
  const antes = readFileSync(join(raiz, 'criativos/copy.csv'), 'utf8')
  const pj = node([VEREDITOS, '--raiz', raiz, '--json', JSON.stringify([{ id: 'c01-v1', veredito: 'aprovado', motivo: '' }])])
  ok(pj.status === 0 && json(pj).aplicados?.includes('c01-v1') && readFileSync(join(raiz, 'criativos/copy.csv'), 'utf8') === antes && !existsSync(join(dirname(raiz), '.vereditos-montadas.json')), 'vereditos --json: a lista vai no argumento, sem arquivo temporário na pasta do projeto')
}

console.log(falhas ? `\n${falhas} falha(s) em testar-montar` : '\ntestar-montar: todos passaram')
process.exit(falhas ? 1 : 0)
