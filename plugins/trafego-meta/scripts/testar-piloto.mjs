// Testes sem modelo do plano e do piloto com as imagens montadas (criativos:montar-imagens), sem conta da Meta.
// 1. gravar-plano.mjs aceita um plano só com a imagem aprovada, com os vídeos ainda sem arquivo, e lista
//    os vídeos em midia_que_falta; sem nenhuma mídia aprovada, os checks falham.
// 2. estado.mjs: a etapa producao chama três skills; as linhas de origem montada de vereditos-midia.csv não
//    deixam a revisão com a saída editada nem a produção fora de dia, mas o plano vê a imagem aprovada;
//    criativos/midia/fonte/ não conta como arquivo de mídia; refazer producao leva planejar-campanha junto.
// 1b. Um anúncio de imagem por conceito, mais o vídeo quando o arquivo existe; nome repetido no mesmo tipo falha.
// 1c. Sem o anúncio de imagem de um conceito com imagem aprovada, o check imagem_por_conceito falha.
// 1d. Vídeo que começa em 4x5: a imagem do mesmo gancho põe o 9x16 primeiro e o nome não repete.
// 3. estado.mjs perfil com o mesmo tipo e os mesmos parâmetros não regrava o perfil (nada fica fora de dia).
// 4. A linha da imagem montada e a linha "Imagens montadas:" que a etapa 10 grava em criativos/politica.md não contam
//    como edição do aluno; mudar o Resumo, mesmo só o número, conta.
// 5. visual_distinto_por_anuncio: duas imagens montadas do mesmo conjunto com o mesmo layout e o mesmo tratamento
//    (montagem.json) reprovam; tratamentos diferentes passam; montagem sem tratamento conta como tratamento único.
// Chamado no fim de testar-guarda.mjs. Uso: node testar-piloto.mjs   Sai 0 quando todos passam.
import { spawnSync } from 'node:child_process'
import { cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { escreverCsv, lerCsv } from './comum.mjs'

const aqui = dirname(fileURLToPath(import.meta.url))
const exemplo = resolve(aqui, '..', 'exemplos', 'ingles-destravado', 'fabrica')
const ESTADO = resolve(aqui, '..', 'skills', 'piloto', 'scripts', 'estado.mjs')
let falhas = 0; let total = 0
const resultado = (ok, texto) => { total++; if (!ok) falhas++; console.log(`${ok ? 'PASSOU' : 'FALHOU'} ${texto}`) }
const node = args => spawnSync(process.execPath, args, { encoding: 'utf8' })
const json = r => { try { return JSON.parse(r.stdout) } catch { return {} } }
const pastas = []
function projeto () {
  const d = mkdtempSync(join(tmpdir(), 'piloto-montadas-'))
  pastas.push(d)
  cpSync(exemplo, join(d, 'fabrica'), { recursive: true })
  return join(d, 'fabrica')
}
// vereditos-midia.csv com a coluna origem e a imagem do c03 montada (veredito à escolha)
function marcarMontada (raiz, veredito = 'aprovado') {
  const f = join(raiz, 'criativos', 'vereditos-midia.csv')
  const { cabecalho, registros } = lerCsv(readFileSync(f, 'utf8'))
  const cab = cabecalho.includes('origem') ? cabecalho : [...cabecalho, 'origem']
  for (const r of registros) {
    r.origem = r.origem || (r.tipo === 'roteiro' ? 'gravacao' : '')
    if (r.arquivo_midia === 'c03-4x5-1.png') Object.assign(r, { origem: 'montada', veredito })
  }
  writeFileSync(f, escreverCsv(cab, registros))
}

try {
  // 1. Plano só com a imagem montada e aprovada; vídeos sem arquivo
  {
    const raiz = projeto()
    marcarMontada(raiz)
    for (const v of ['c01-4x5-1.mp4', 'c01-9x16-1.mp4', 'c02-4x5-1.mp4', 'c02-9x16-1.mp4']) rmSync(join(raiz, 'criativos', 'midia', v), { force: true })
    mkdirSync(join(raiz, 'criativos', 'midia', 'fonte'), { recursive: true })
    writeFileSync(join(raiz, 'criativos', 'midia', 'fonte', 'c03-4x5-1.html'), '<!doctype html>')
    const p = join(raiz, 'trafego', 'plano.json')
    const plano = JSON.parse(readFileSync(p, 'utf8'))
    plano.objetos = plano.objetos.filter(o => !['cria-1', 'cria-2', 'anun-1', 'anun-2'].includes(o.ref))
    writeFileSync(p, JSON.stringify(plano, null, 2))
    const g = node([join(aqui, 'gravar-plano.mjs'), raiz])
    const j = json(g)
    resultado(g.status === 0 && j.checks?.every(c => c.ok), `plano_so_com_imagem_montada: gravar-plano sai 0 com ${j.checks?.filter(c => c.ok).length} de ${j.checks?.length} checks ok`)
    const falta = (j.midia_que_falta || []).map(x => x.arquivo)
    resultado(falta.includes('criativos/midia/c01-9x16-1.mp4') && !falta.some(x => x.includes('fonte')) && !falta.includes('criativos/midia/c03-4x5-1.png'), `video_sem_arquivo_vai_para_midia_que_falta: ${falta.length} arquivos, sem a imagem montada e sem a pasta fonte`)
    // sem nenhuma mídia aprovada: a imagem volta a pendente e o check falha
    marcarMontada(raiz, 'pendente')
    const g2 = node([join(aqui, 'gravar-plano.mjs'), raiz])
    resultado(g2.status === 1 && json(g2).checks?.find(c => c.id === 'midia_aprovada')?.ok === false, 'sem_midia_aprovada_continua_parando: midia_aprovada falha com a imagem pendente')
  }

  // 1b. Um anúncio por conceito com a imagem aprovada, mais o vídeo quando o arquivo existe; nome repetido falha
  {
    const raiz = projeto()
    const g = node([join(aqui, 'gravar-plano.mjs'), raiz])
    const j = json(g)
    const plano = JSON.parse(readFileSync(join(raiz, 'trafego', 'plano.json'), 'utf8'))
    const ads = plano.objetos.filter(o => o.tipo === 'ad')
    const conceitosComImagem = new Set(ads.filter(o => o.midia.every(m => /\.png$/.test(m))).map(o => o.conceito))
    resultado(g.status === 0 && j.checks?.every(c => c.ok) && ['c01', 'c02', 'c03'].every(c => conceitosComImagem.has(c)) && ads.some(o => o.midia.some(m => /\.mp4$/.test(m))), `um_anuncio_de_imagem_por_conceito_e_video_quando_existe: ${ads.length} anúncios`)
    // anúncio de imagem com o mesmo nome do anúncio de vídeo do mesmo conceito e gancho: o check de nomes falha
    const img = plano.objetos.find(o => o.ref === 'anun-4'); const vid = plano.objetos.find(o => o.ref === 'anun-1')
    img.nome = img.payload.name = vid.nome
    writeFileSync(join(raiz, 'trafego', 'plano.json'), JSON.stringify(plano, null, 2))
    const g2 = node([join(aqui, 'gravar-plano.mjs'), raiz])
    const nomes = json(g2).checks?.find(c => c.id === 'prefixo_e_nomenclatura')
    resultado(g2.status === 1 && nomes?.ok === false && /nome repetido/.test(nomes.detalhe), `nome_repetido_no_mesmo_tipo_falha: ${nomes?.detalhe}`)
  }

  // 1c. Plano sem o anúncio de imagem de um conceito com imagem aprovada (o e2e com 1 anúncio só) falha
  {
    const raiz = projeto()
    const p = join(raiz, 'trafego', 'plano.json')
    const plano = JSON.parse(readFileSync(p, 'utf8'))
    plano.objetos = plano.objetos.filter(o => !['cria-4', 'anun-4', 'cria-5', 'anun-5'].includes(o.ref))
    writeFileSync(p, JSON.stringify(plano, null, 2))
    const g = node([join(aqui, 'gravar-plano.mjs'), raiz])
    const c = json(g).checks?.find(x => x.id === 'imagem_por_conceito')
    resultado(g.status === 1 && c?.ok === false && /c01/.test(c.detalhe) && /c02/.test(c.detalhe) && !/c03/.test(c.detalhe), `sem_anuncio_de_imagem_do_conceito_falha: ${c?.detalhe}`)
  }

  // 1d. Vídeo que começa em 4x5 (perfil b2b-lead): a imagem do mesmo gancho põe o 9x16 primeiro e o nome não repete
  {
    const raiz = projeto()
    const p = join(raiz, 'trafego', 'plano.json')
    const plano = JSON.parse(readFileSync(p, 'utf8'))
    const trocar = (ref, midia, de, para) => { const o = plano.objetos.find(x => x.ref === ref); o.midia = midia; o.nome = o.payload.name = o.nome.replace(de, para) }
    for (const r of ['cria-1', 'anun-1']) trocar(r, ['criativos/midia/c01-4x5-1.mp4', 'criativos/midia/c01-9x16-1.mp4'], '_9x16_v1', '_4x5_v1')
    writeFileSync(p, JSON.stringify(plano, null, 2))
    const g = node([join(aqui, 'gravar-plano.mjs'), raiz])
    const nomes = json(g).checks?.find(c => c.id === 'prefixo_e_nomenclatura')
    resultado(g.status === 1 && /9x16 quando o vídeo começa em 4x5/.test(nomes?.detalhe || ''), `colisao_4x5_explica_como_desempatar: ${nomes?.detalhe}`)
    for (const r of ['cria-4', 'anun-4']) trocar(r, ['criativos/midia/c01-9x16-7.png', 'criativos/midia/c01-4x5-7.png'], '_4x5_v1', '_9x16_v1')
    writeFileSync(p, JSON.stringify(plano, null, 2))
    const g2 = node([join(aqui, 'gravar-plano.mjs'), raiz])
    resultado(g2.status === 0 && json(g2).checks?.every(c => c.ok), 'imagem_com_9x16_primeiro_desempata_o_nome')
  }

  // 2. estado.mjs com a etapa producao montando e revisando imagens
  {
    const raiz = projeto()
    const c = json(node([ESTADO, 'conferir', raiz]))
    const prod = (c.etapas || []).find(e => e.id === 'producao')
    resultado(c.etapas?.length === 11 && JSON.stringify(prod?.skills) === JSON.stringify(['criativos:producao', 'criativos:montar-imagens', 'criativos:revisar-politica']), 'piloto_onze_etapas_e_producao_com_tres_skills')
    for (const e of ['copy-anuncios', 'revisar-politica', 'producao', 'planejar-campanha']) node([ESTADO, 'marcar', raiz, e, 'feita'])
    marcarMontada(raiz, 'aprovado')
    mkdirSync(join(raiz, 'criativos', 'midia', 'fonte'), { recursive: true })
    writeFileSync(join(raiz, 'criativos', 'midia', 'fonte', 'montagem.json'), '{"versao":1,"pecas":[]}')
    // c03-9x16-1.png ainda pendente quando o plano foi feito (no caso de treino ela já está aprovada)
    {
      const f = join(raiz, 'criativos', 'vereditos-midia.csv')
      const { cabecalho, registros } = lerCsv(readFileSync(f, 'utf8'))
      registros.find(r => r.arquivo_midia === 'c03-9x16-1.png').veredito = 'pendente'
      writeFileSync(f, escreverCsv(cabecalho, registros))
    }
    // a coluna origem nova muda o arquivo; registra a revisão e a produção de novo, como o piloto faz depois da etapa 10
    for (const e of ['revisar-politica', 'producao', 'planejar-campanha']) node([ESTADO, 'marcar', raiz, e, 'feita'])
    marcarMontada(raiz, 'pendente')
    marcarMontada(raiz, 'aprovado')
    const f = join(raiz, 'criativos', 'vereditos-midia.csv')
    const { cabecalho, registros } = lerCsv(readFileSync(f, 'utf8'))
    registros.find(r => r.arquivo_midia === 'c03-9x16-1.png').origem = 'montada'
    registros.find(r => r.arquivo_midia === 'c03-9x16-1.png').veredito = 'aprovado'
    writeFileSync(f, escreverCsv(cabecalho, registros))
    const c2 = json(node([ESTADO, 'conferir', raiz]))
    const por = id => c2.etapas.find(e => e.id === id)
    resultado(por('revisar-politica').saidas_editadas.length === 0 && por('producao').situacao === 'em_dia', 'montada_aprovada_nao_edita_a_revisao_nem_tira_a_producao_de_dia')
    resultado(por('planejar-campanha').situacao === 'precisa_rodar' && por('planejar-campanha').entradas_que_mudaram.includes('criativos/vereditos-midia.csv'), 'montada_aprovada_deixa_o_plano_fora_de_dia')
    const shas = json(node([ESTADO, 'sha', raiz, 'criativos/vereditos-midia.csv'])).arquivos?.[0]?.sha256
    const semMont = json(node([ESTADO, 'sha', raiz, 'criativos/vereditos-midia.csv', '--sem-montadas'])).arquivos?.[0]?.sha256
    resultado(shas && semMont && shas !== semMont, 'sha_sem_montadas_ignora_as_linhas_de_origem_montada')
    const plano = JSON.parse(readFileSync(join(raiz, 'logs', 'piloto.json'), 'utf8')).etapas.find(e => e.id === 'planejar-campanha')
    resultado(!plano.entradas.some(x => x.arquivo.startsWith('criativos/midia/fonte')) && existsSync(join(raiz, 'criativos', 'midia', 'fonte', 'montagem.json')), 'pasta_fonte_nao_conta_como_midia_do_plano')
    const r = json(node([ESTADO, 'refazer', raiz, 'producao']))
    resultado(JSON.stringify(r.voltaram_para_pendente) === JSON.stringify(['producao', 'planejar-campanha']), 'refazer_producao_leva_o_plano_junto')
  }

  // 3. Perfil regravado no dia seguinte, com o mesmo tipo e os mesmos parâmetros, não tira nada de dia
  {
    const raiz = projeto()
    const PERFIS = resolve(aqui, '..', 'perfis')
    const fp = join(raiz, 'trafego', 'perfil.yaml')
    // o perfil do caso foi gravado em outro dia: o gerado_em antigo simula "rodar de novo amanhã"
    writeFileSync(fp, readFileSync(fp, 'utf8').replace(/^gerado_em: .*$/m, 'gerado_em: 2020-01-01'))
    for (const e of ['perfil', 'conceitos', 'copy-anuncios', 'roteiros', 'revisar-politica', 'producao', 'planejar-campanha']) node([ESTADO, 'marcar', raiz, e, 'feita'])
    const antes = readFileSync(fp, 'utf8')
    // a cópia do trafego-meta não leva a pesquisa toda: compara só o que muda com o perfil regravado
    const situacoes = () => (json(node([ESTADO, 'conferir', raiz])).etapas || []).map(e => `${e.id}:${e.situacao}`)
    const s0 = situacoes()
    const p = json(node([ESTADO, 'perfil', raiz, 'auto', PERFIS, '0.1.0']))
    const s1 = situacoes()
    const mudaram = s1.filter(x => !s0.includes(x))
    resultado(p.ok && p.regravado === false && readFileSync(fp, 'utf8') === antes && s0.length === 11 && !mudaram.length && s1.includes('conceitos:em_dia') && s1.includes('planejar-campanha:em_dia'), `perfil_igual_nao_regrava_nem_tira_de_dia: regravado ${p.regravado}, mudaram: ${mudaram.join(', ') || 'nenhuma'}`)
    // tipo diferente regrava e deixa fora de dia o que lê o perfil
    const fb = join(raiz, 'negocio', 'brief.yaml')
    writeFileSync(fb, readFileSync(fb, 'utf8').replace(/^ {2}oferta_base: curso$/m, '  oferta_base: mentoria'))
    const p2 = json(node([ESTADO, 'perfil', raiz, 'auto', PERFIS, '0.1.0']))
    const c2 = json(node([ESTADO, 'conferir', raiz]))
    const conc = (c2.etapas || []).find(e => e.id === 'conceitos')
    resultado(p2.regravado === true && /tipo_negocio: servico-local-whatsapp/.test(readFileSync(fp, 'utf8')) && conc?.situacao === 'precisa_rodar' && conc.entradas_que_mudaram.includes('trafego/perfil.yaml'), 'perfil_de_outro_tipo_regrava_e_refaz_o_que_depende')
  }

  // 4. A linha da imagem montada que a etapa 10 acrescenta em politica.md não conta como edição do aluno
  {
    const raiz = projeto()
    marcarMontada(raiz, 'pendente')
    const fpol = join(raiz, 'criativos', 'politica.md')
    // politica.md como a etapa 9 deixa: sem a linha da imagem montada e sem a linha "Imagens montadas:"
    const semImagem = readFileSync(fpol, 'utf8').replace(/\n\nImagens montadas: .*/, '').split('\n').filter(l => !l.startsWith('| c03-4x5-1.png |')).join('\n')
    writeFileSync(fpol, semImagem)
    for (const e of ['revisar-politica', 'producao']) node([ESTADO, 'marcar', raiz, e, 'feita'])
    // etapa 10: revisar-politica montadas aprova a imagem e acrescenta a linha na tabela, sem mexer no resto
    marcarMontada(raiz, 'aprovado')
    writeFileSync(fpol, semImagem.replace(/^(\| c01-r1 \|.*)$/m, '$1\n| c03-4x5-1.png | aprovado | | | |')
      .replace(/^(Resumo: .*)$/m, '$1\n\nImagens montadas: 1 revisada: 1 aprovada, 0 para ajustar, 0 bloqueadas.'))
    const c = json(node([ESTADO, 'conferir', raiz]))
    const por = id => (c.etapas || []).find(e => e.id === id)
    resultado(por('revisar-politica')?.saidas_editadas.length === 0 && por('producao')?.situacao === 'em_dia', `linha_montada_em_politica_nao_e_edicao_do_aluno: saidas_editadas ${JSON.stringify(por('revisar-politica')?.saidas_editadas)}, producao ${por('producao')?.situacao}`)
    // edição do aluno só no resumo também aparece (a exceção vale só para as linhas das imagens montadas)
    const comLinha = readFileSync(fpol, 'utf8')
    writeFileSync(fpol, comLinha.replace(/^Resumo: .*$/m, 'Resumo: 99 peças revisadas.'))
    const cr = json(node([ESTADO, 'conferir', raiz]))
    resultado((cr.etapas || []).find(e => e.id === 'revisar-politica')?.saidas_editadas.includes('criativos/politica.md'), 'edicao_do_resumo_de_politica_avisa')
    // só o número do Resumo também conta: a etapa 10 nunca mexe nele
    writeFileSync(fpol, comLinha.replace(/^Resumo: (\d+)/m, (m, n) => `Resumo: ${Number(n) + 1}`))
    const cn = json(node([ESTADO, 'conferir', raiz]))
    resultado((cn.etapas || []).find(e => e.id === 'revisar-politica')?.saidas_editadas.includes('criativos/politica.md'), 'edicao_so_do_numero_do_resumo_avisa')
    // a etapa 10 de novo: troca a contagem das imagens montadas; continua sem aviso
    writeFileSync(fpol, comLinha.replace(/^Imagens montadas: .*$/m, 'Imagens montadas: 1 revisada: 0 aprovadas, 1 para ajustar, 0 bloqueadas.').replace('| c03-4x5-1.png | aprovado | | | |', '| c03-4x5-1.png | ajustar | Meta: x | | arte=Outro texto |'))
    const cm = json(node([ESTADO, 'conferir', raiz]))
    resultado((cm.etapas || []).find(e => e.id === 'revisar-politica')?.saidas_editadas.length === 0, 'contagem_das_montadas_em_politica_nao_e_edicao_do_aluno')
    writeFileSync(fpol, comLinha)
    // edição de verdade do aluno em politica.md continua aparecendo
    writeFileSync(fpol, readFileSync(fpol, 'utf8').replace(/^Melhorias de criativo da Meta: .*$/m, 'Melhorias de criativo da Meta: pode ligar.'))
    const c2 = json(node([ESTADO, 'conferir', raiz]))
    const rev = (c2.etapas || []).find(e => e.id === 'revisar-politica')
    resultado(rev?.saidas_editadas.includes('criativos/politica.md') && (c2.etapas || []).find(e => e.id === 'producao')?.situacao === 'precisa_rodar', 'edicao_real_de_politica_continua_avisando')
  }
  // 5. Duas imagens montadas no mesmo conjunto com o mesmo layout e o mesmo tratamento: o check falha
  {
    const raiz = projeto()
    const fm = join(raiz, 'criativos', 'midia', 'fonte', 'montagem.json')
    mkdirSync(dirname(fm), { recursive: true })
    const montagem = pecas => writeFileSync(fm, JSON.stringify({ versao: 1, pecas }, null, 2))
    const peca = (arquivo, layout, tratamento) => ({ arquivo, conceito: arquivo.slice(0, 3), origem: 'montada', layout, ...(tratamento ? { tratamento } : {}) })
    const checar = () => { const g = node([join(aqui, 'gravar-plano.mjs'), raiz]); return { status: g.status, c: json(g).checks?.find(x => x.id === 'visual_distinto_por_anuncio') } }
    montagem([peca('c01-4x5-7.png', 'lista-oferta', 'escuro'), peca('c01-9x16-7.png', 'lista-oferta', 'escuro'), peca('c02-4x5-7.png', 'lista-oferta', 'escuro'), peca('c02-9x16-7.png', 'lista-oferta', 'escuro'), peca('c03-4x5-1.png', 'prova-numero', 'claro')])
    const r1 = checar()
    resultado(r1.status === 1 && r1.c?.ok === false && /anun-5 \(c02-4x5-7\.png\) tem o mesmo layout \(lista-oferta\) e o mesmo tratamento \(escuro\) de anun-4/.test(r1.c.detalhe) && (r1.c.detalhe.match(/anun-5 \(/g) || []).length === 1, `mesmo_layout_e_tratamento_no_conjunto_falha: ${r1.c?.detalhe}`)
    montagem([peca('c01-4x5-7.png', 'lista-oferta', 'escuro'), peca('c01-9x16-7.png', 'lista-oferta', 'escuro'), peca('c02-4x5-7.png', 'lista-oferta', 'destaque'), peca('c02-9x16-7.png', 'lista-oferta', 'destaque'), peca('c03-4x5-1.png', 'prova-numero', 'escuro')])
    const r2 = checar()
    resultado(r2.status === 0 && r2.c?.ok === true, 'mesmo_layout_com_outro_tratamento_passa (e o 4x5 e o 9x16 do mesmo anúncio não contam como repetição)')
    montagem([peca('c01-4x5-7.png', 'lista-oferta'), peca('c02-4x5-7.png', 'lista-oferta'), peca('c03-4x5-1.png', 'prova-numero')])
    const r3 = checar()
    resultado(r3.status === 1 && /sem tratamento/.test(r3.c?.detalhe || ''), 'montagem_antiga_sem_tratamento_conta_como_tratamento_unico')
  }
  // 6. Categoria especial vem do nicho do brief (negocio.regulado), sem perfil por nicho
  {
    const raiz = projeto()
    const fb = join(raiz, 'negocio', 'brief.yaml')
    const briefOriginal = readFileSync(fb, 'utf8')
    const regulado = valor => writeFileSync(fb, briefOriginal.replace(/^ {2}regulado: \[\]$/m, `  regulado:${valor}`))
    const p = join(raiz, 'trafego', 'plano.json')
    const planoOriginal = readFileSync(p, 'utf8')
    const mexer = f => { const pl = JSON.parse(planoOriginal); f(pl.objetos); writeFileSync(p, JSON.stringify(pl, null, 2)) }
    const campanha = cats => o => { for (const x of o.filter(y => y.tipo === 'campaign')) x.payload.special_ad_categories = cats }
    const checar = () => { const g = node([join(aqui, 'gravar-plano.mjs'), raiz]); return { status: g.status, c: json(g).checks?.find(x => x.id === 'categoria_especial') } }
    const r0 = checar()
    resultado(r0.status === 0 && r0.c?.ok === true && /sem categoria especial/.test(r0.c.detalhe), `nicho_sem_regulado_segue_com_none: ${r0.c?.detalhe}`)
    regulado(' [imoveis]')
    mexer(() => {})
    const r1 = checar()
    resultado(r1.status === 1 && r1.c?.ok === false && /HOUSING/.test(r1.c.detalhe), `imobiliaria_com_none_falha: ${r1.c?.detalhe}`)
    mexer(campanha(['HOUSING']))
    const r2 = checar()
    resultado(r2.status === 0 && r2.c?.ok === true, `imobiliaria_com_housing_passa: ${r2.c?.detalhe}`)
    mexer(o => { campanha(['HOUSING'])(o); const a = o.find(y => y.tipo === 'adset'); a.payload.targeting.genders = [1]; a.payload.targeting.age_min = 25 })
    const r3 = checar()
    resultado(r3.status === 1 && /gênero/.test(r3.c?.detalhe || '') && /idade mínima 18/.test(r3.c?.detalhe || ''), 'categoria_especial_nao_escolhe_genero_nem_idade')
    mexer(o => { campanha(['HOUSING'])(o); const a = o.find(y => y.tipo === 'adset'); a.payload.targeting.geo_locations = { custom_locations: [{ address_string: 'Rua X, Recife', radius: 10, distance_unit: 'kilometer' }] } })
    const r4 = checar()
    resultado(r4.status === 1 && /raio de 10/.test(r4.c?.detalhe || ''), 'categoria_especial_pede_raio_minimo')
    regulado('\n    - vagas_emprego  # recrutamento')
    mexer(campanha(['HOUSING']))
    const r5 = checar()
    resultado(r5.status === 1 && /EMPLOYMENT/.test(r5.c?.detalhe || ''), 'lista_em_bloco_tambem_vale (vagas pede EMPLOYMENT)')
    regulado(' [financeiro, imoveis]')
    mexer(campanha(['CREDIT', 'HOUSING']))
    const r6 = checar()
    resultado(r6.status === 0 && r6.c?.ok === true, 'dois_nichos_duas_categorias_e_nome_antigo_de_credito_aceito')
  }
} finally {
  for (const d of pastas) rmSync(d, { recursive: true, force: true })
}

console.log(falhas ? `${falhas} de ${total} casos do piloto falharam.` : `Todos os ${total} casos do piloto passaram.`)
process.exit(falhas ? 1 : 0)
