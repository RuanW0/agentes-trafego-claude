#!/usr/bin/env node
// Primeira varredura, por palavras, de copy e roteiros contra os pacotes de regra.
// Não decide sozinha: entrega os achados para o revisor-compliance. Regra da skill:
// peça com achado de severidade "bloqueio" nunca sai "aprovado".
// Uso: node varrer.mjs --raiz <raiz> [--regulado cfm,anvisa] [--so c01-v1,c02-r1] [--texto "<texto avulso>"] [--registro "CRM-PE 12345"] [--montadas]
// --regulado aceita os valores de negocio.regulado (contrato 4.1). cfp, cfn, coffito, cfbm, cfmv e cff
// usam o pacote saude_outros; imoveis e vagas_emprego usam o pacote categoria_especial. Valor que o
// script não conhece também usa saude_outros e vira aviso.
// Lê copy.csv, roteiros/, conversa.md e a coluna "texto na arte" de producao.md. Imagem montada por
// criativos:montar-imagens: vale o texto inteiro que foi para a arte (criativos/midia/fonte/montagem.json),
// no lugar da coluna de producao.md. Com --montadas, lê só o texto das imagens montadas.
// Saída: JSON {pacotes, pecas: [{id, tipo, achados: [{pacote, regra, severidade, trecho, norma}]}]}
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { parseCsv, normalizar } from '../../../scripts/lib/csv.mjs'
import { argumentos, resolverRaiz } from '../../../scripts/lib/raiz.mjs'

const a = argumentos()
const r = a.raiz ? { ok: true, raiz: a.raiz } : resolverRaiz()
if (!r.ok) { process.stdout.write(JSON.stringify({ ok: false, erro: r.mensagem }) + '\n'); process.exit(1) }
const regulado = (a.regulado && a.regulado !== true ? String(a.regulado).split(',') : []).map(s => s.trim().toLowerCase()).filter(Boolean)
const so = a.so && a.so !== true ? new Set(String(a.so).split(',')) : null
const registro = a.registro && a.registro !== true ? normalizar(String(a.registro)).replace(/\s+/g, ' ').trim() : null

// severidade: bloqueio (nunca aprovado), ajustar (precisa de texto novo), atencao (o revisor decide)
const R = (pacote, regra, severidade, padrao, norma, opcoes = {}) => ({ pacote, regra, severidade, padrao, norma, ...opcoes })
// Tira do texto o trecho negado ("aposta nao e investimento nem fonte de renda") antes de testar a regra.
const semNegacao = t => t.replace(/\bnao\s+(e|sao|eh)\b[^.!?\n]{0,80}/g, ' ')
// Tira do texto a lista de termos negada ("não é cliente nem avatar", "nem aluna nem paciente") antes de testar a
// regra. Só some a lista logo depois da negação, e só quando ela nega um papel de pessoa (cliente, aluna, paciente,
// depoimento): "não é ator: é avatar falando como aluna" continua disparando, porque "ator" não está na lista e o
// resto da frase fica; "não é avatar: é a aluna Joana" também, porque negar só a IA e logo dizer que é aluna é
// justamente a alegação enganosa num vídeo sintético.
const TERMO_IA = '(?:avatar(?:es)?|sintetic\\w*|influencer\\s+virtual|ator\\s+digital|(?:pessoa\\s+)?gerad[oa]s?\\s+(?:por|com)\\s+ia|feit[oa]s?\\s+com\\s+ia|depoimentos?|alun[oa]s?|pacientes?|client[ea]s?)'
const NEGA_TERMOS_IA = new RegExp(`\\b(?:nao\\s+(?:e|eh|sao|usa|usamos|tem|ha|aparece|aparecem|mostra)|nem|sem|nada\\s+de|nenhum[a]?)\\s+(?:(?:um|uma|de|do|da)\\s+)?${TERMO_IA}(?:\\s*(?:,|\\bnem\\b|\\bou\\b|\\be\\s+(?:sem|nem)\\b|\\bd[eoa]\\b)\\s*(?:(?:um|uma|de|do|da)\\s+)?${TERMO_IA})*\\b`, 'g')
const PAPEL = /\b(depoimentos?|alun[oa]s?|pacientes?|client[ea]s?)\b/
const semNegacaoDeTermos = t => t.replace(NEGA_TERMOS_IA, m => PAPEL.test(m) ? ' ' : m)
// Valor de negocio.regulado (contrato 4.1) para o pacote da varredura.
const PACOTE_DO_REGULADO = {
  cfm: 'cfm', cfo: 'cfo', oab: 'oab', anvisa: 'anvisa', bets: 'bets', financeiro: 'financeiro', alcool: 'alcool',
  saude_outros: 'saude_outros', cfp: 'saude_outros', cfn: 'saude_outros', coffito: 'saude_outros', cfbm: 'saude_outros', cfmv: 'saude_outros', cff: 'saude_outros',
  imoveis: 'categoria_especial', vagas_emprego: 'categoria_especial'
}
const desconhecidos = regulado.filter(v => !(v in PACOTE_DO_REGULADO))
const pacotesRegulados = [...new Set(regulado.map(v => PACOTE_DO_REGULADO[v] || 'saude_outros'))]
const SAUDE = ['cfm', 'cfo', 'saude_outros', 'anvisa']
const temSaude = pacotesRegulados.some(p => SAUDE.includes(p))
const REGRAS = [
  // Meta: práticas comerciais proibidas, atributos pessoais, saúde e finanças (vale para todo negócio)
  R('meta', 'resultado_garantido', 'ajustar', /\b(resultado|retorno|lucro|aprovacao|sucesso|fluencia|cura|emagrecimento)s?\b[^.!?\n]{0,40}\bgarantid[oa]s?\b|\bgarant(o|imos|e)\s+que\b|\b100\s?%\s+(garantid|de\s+(resultado|aprovacao|sucesso|acerto))/, 'Meta: práticas comerciais proibidas (retorno garantido, alegação enganosa)'),
  R('meta', 'renda_prometida', 'bloqueio', /\b(ganh[ae]r?|fatur[ae]r?|lucr[ae]r?|tir[ae]r?)\b[^.!?\n]{0,30}\br\$\s?\d|\brenda\s+(extra\s+)?(garantida|passiva|certa)\b|\bfique\s+rico|\bdinheiro\s+facil|\benriquec\w*/, 'Meta: práticas comerciais proibidas e serviços financeiros (promessa de ganho)'),
  R('meta', 'prazo_de_resultado', 'atencao', /\bem\s+(apenas\s+|so\s+)?\d+\s+(dias|semanas|horas|minutos)\b/, 'Meta: alegação enganosa quando o prazo não é comprovado'),
  R('meta', 'atributo_pessoal', 'ajustar', /\b(voce|vc)\s+(e|esta|anda|vive|tem|sofre\s+(de|com))\s+(gord\w*|obes\w*|acima\s+do\s+peso|calv\w*|deprimid\w*|ansios\w*|endividad\w*|com\s+dividas|divorciad\w*|diabetic\w*|doente)/, 'Meta: atributos pessoais (o anúncio não pode afirmar ou insinuar condição da pessoa)'),
  R('meta', 'antes_e_depois', 'atencao', /\bantes\s+e\s+depois\b|\bantes\s*\/\s*depois\b/, 'Meta: saúde e bem-estar (antes e depois)'),
  R('meta', 'cura', 'ajustar', /\bcura(r)?\b|\bcurad[oa]\b|\bacab[ae]r?\s+(de\s+vez\s+)?com\s+(a\s+|o\s+)?(doenca|dor|diabetes|ansiedade|depressao)/, 'Meta: saúde e bem-estar (alegação de cura)'),
  R('meta', 'corpo_negativo', 'ajustar', /\b(elimin\w*|acab\w*|livre-se|derret\w*|seque)\b[^.!?\n]{0,20}\b(barriga|gordura|celulite|flacidez|papada|pneuzinho)/, 'Meta: saúde e bem-estar (declaração de inferioridade sobre aparência)'),
  R('meta', 'dado_pessoal_no_anuncio', 'bloqueio', /\b(informe|envie|digite|mande)\b[^.!?\n]{0,20}\b(cpf|rg|senha|numero\s+do\s+cartao|dados\s+bancarios)\b/, 'Meta: anúncio não pede dado pessoal ou financeiro; LGPD art. 6'),
  R('meta', 'depoimento', 'atencao', /\b(eu\s+(perdi|ganhei|emagreci|faturei|fui\s+alun[oa]|fui\s+paciente|consegui)|depoimento|minha\s+alun[oa]\s+[a-z]+)\b/, 'Meta: endosso e depoimento precisam de pessoa real, com autorização'),
  R('meta', 'urgencia', 'atencao', /\b(ultimas?\s+\d+\s+vagas|so\s+hoje|acaba\s+(hoje|amanha|em\s+\d+)|ultima\s+chance)\b/, 'Meta: alegação enganosa quando a escassez não é real'),
  R('ia_sintetico', 'avatar_como_cliente', 'bloqueio', /\b(avatar(es)?|sintetic\w*|influencers?\s+virtua(l|is)|atore?s?\s+digita(l|is)|gerad[oa]s?\s+(por|com)\s+ia|feit[oa]s?\s+com\s+ia)\b[^.\n]{0,60}\b(depoimentos?|alun[oa]s?|pacientes?|client[ea]s?)\b|\b(depoimentos?|alun[oa]s?|pacientes?|client[ea]s?)\b[^.\n]{0,60}\b(avatar(es)?|sintetic\w*|gerad[oa]s?\s+(por|com)\s+ia|feit[oa]s?\s+com\s+ia)\b/, 'Meta: endosso não autorizado e testemunho enganoso; regra da casa: rosto sintético nunca como cliente', { negaTermos: true }),
  // Saúde regulada
  R('cfm', 'promessa_resultado_saude', 'bloqueio', /\b(resultado|melhora|efeito)s?\b[^.!?\n]{0,40}\bgarantid|\bgarant(o|imos|ia\s+de\s+resultado)|\b(resultado|melhora|pele\s+\w+)\s+em\s+\d+\s+(dias|semanas|sessoes)\b|\bresultado\s+(certo|imediato|definitivo)/, 'Resolução CFM 2.336/2023 (promessa de resultado vedada)'),
  R('cfm', 'sorteio_venda_casada', 'bloqueio', /\b(sorteio|sorteamos|brinde|venda\s+casada|combo|leve\s+\d|compre\s+\d|pacote\s+promocional)\b/, 'Resolução CFM 2.336/2023 (sorteio e venda casada vedados)'),
  R('cfm', 'antes_depois_saude', 'ajustar', /\bantes\s+e\s+depois\b/, 'Resolução CFM 2.336/2023 e Manual CODAME 2024 (antes e depois só educativo, anonimizado e autorizado)'),
  R('cfm', 'desconto', 'atencao', /\b(desconto|promocao|\d+\s?%\s+off|black\s+friday|preco\s+especial)\b/, 'Resolução CFM 2.336/2023 [validar: regra de preço e promoção]'),
  R('cfo', 'promessa_resultado_saude', 'bloqueio', /\b(resultado|sorriso\s+perfeito)s?\b[^.!?\n]{0,40}\bgarantid|\bgarant(o|imos)\b|\bsem\s+dor\s+garantid/, 'Código de Ética Odontológica e normas do CFO sobre publicidade [validar artigo]'),
  R('cfo', 'sorteio_venda_casada', 'bloqueio', /\b(sorteio|brinde|venda\s+casada|combo)\b/, 'Normas do CFO sobre publicidade [validar artigo]'),
  R('saude_outros', 'promessa_resultado_saude', 'bloqueio', /\b(resultado|melhora|cura)s?\b[^.!?\n]{0,40}\bgarantid|\bgarant(o|imos)\b|\bcura(r)?\b/, 'Código de ética do conselho da profissão (CFP, CFN, COFFITO, CFBM, CFMV, CFF) [validar artigo]'),
  R('saude_outros', 'antes_depois_saude', 'ajustar', /\bantes\s+e\s+depois\b/, 'Código de ética do conselho da profissão [validar regra de antes e depois]'),
  R('anvisa', 'alegacao_terapeutica', 'bloqueio', /\b(emagrec\w*|queima\s+gordura|detox|cura|trata|previne|combate|aumenta\s+a\s+imunidade|acelera\s+o\s+metabolismo|anti-?inflamatori\w*)\b/, 'Anvisa: suplemento e cosmético não fazem alegação terapêutica ou de emagrecimento [validar RDC aplicável]'),
  R('anvisa', 'aprovado_anvisa', 'ajustar', /\baprovado\s+pela\s+anvisa\b/, 'Anvisa: "aprovado pela Anvisa" só quando o produto tem registro, e não como argumento de eficácia [validar]'),
  R('anvisa', 'antes_depois_saude', 'bloqueio', /\bantes\s+e\s+depois\b/, 'Meta saúde e bem-estar e Anvisa: antes e depois proibido para emagrecimento e suplemento'),
  // Direito
  R('oab', 'captacao_e_preco', 'bloqueio', /\b(honorario|preco|desconto|gratis|gratuit\w*|consulta\s+gratuita|primeira\s+consulta\s+(gratis|gratuita|sem\s+custo)|parcel\w*)\b|r\$\s?\d/, 'Provimento OAB 205/2021 (sem preço, desconto ou gratuidade como captação)'),
  R('oab', 'promessa_causa', 'bloqueio', /\b(ganhe\s+sua\s+causa|causa\s+ganha|indenizacao\s+garantida|resultado\s+garantido|garant\w*|100\s?%)\b/, 'Provimento OAB 205/2021 (promessa de resultado vedada)'),
  R('oab', 'mercantilizacao', 'ajustar', /\b(ligue\s+ja|fale\s+agora\s+com\s+(um\s+)?advogado|nao\s+perca|clique\s+e\s+processe|processe\s+agora)\b/, 'Provimento OAB 205/2021 (publicidade informativa e sóbria, sem mercantilização)'),
  // Apostas
  R('bets', 'ganho_facil', 'bloqueio', /\b(renda\s+(extra|garantida|certa|passiva)|fonte\s+de\s+renda|investimento|ganho\s+garantido|dinheiro\s+facil|fique\s+rico|ganhe\s+sempre|aposta\s+certa)\b/, 'Portaria SPA/MF 1.964/2026 [validar artigo]: aposta não é investimento nem renda', { semNegacao: true }),
  // Finanças
  R('financeiro', 'retorno_garantido', 'bloqueio', /\b(retorno|rendimento|lucro)s?\b[^.!?\n]{0,30}\bgarantid|\bsem\s+risco\b|\brende\s+\d+\s?%/, 'Meta serviços financeiros e práticas proibidas (retorno garantido)'),
  R('financeiro', 'credito_facil', 'atencao', /\b(sem\s+consulta\s+(ao\s+)?(spc|serasa)|nome\s+sujo|aprovacao\s+na\s+hora|credito\s+facil)\b/, 'Meta serviços financeiros [validar regra local de crédito]'),
  R('financeiro', 'emprestimo_curto', 'bloqueio', /\b(emprestimo|credito)\b[^.!?\n]{0,30}\b([1-9]|[1-8]\d|90)\s+dias\b/, 'Meta serviços financeiros (empréstimo de até 90 dias proibido)'),
  // Defesa do consumidor e CONAR (vale para todo negócio no Brasil)
  R('cdc', 'de_por', 'atencao', /\bde\s+r\$\s?\d[\d.,]*\s+(por|para)\s+r\$/, 'CDC, art. 37 (preço "de/por" só com o preço cheio praticado de verdade)'),
  R('cdc', 'garantia_como_bonus', 'atencao', /\b(garantia\s+de\s+7\s+dias|7\s+dias\s+de\s+garantia)\b/, 'CDC, art. 49 (7 dias de arrependimento na compra online é direito, não bônus)'),
  R('cdc', 'reputacao', 'atencao', /\b(reclame\s*aqui|nota\s+(10|maxima|\d[.,]\d))\b/, 'CDC, art. 37 e Código do CONAR (nota de reputação só a pública, com link no brief)'),
  // Categoria especial da Meta: imóveis e vagas de emprego [validar no Brasil]
  // Idade só conta com contexto de pessoa ("candidatos até 30 anos", "de 18 a 25 anos"); "até 20 anos de mercado"
  // e "experiência de até 10 anos" não são idade do candidato.
  R('categoria_especial', 'vaga_discriminatoria', 'bloqueio', /\b(apenas|somente|so)\s+(para\s+)?(mulheres|homens|jovens|solteir\w*|casad\w*)\b|\b(sexo|genero)\s+(masculino|feminino)\b|\bboa\s+aparencia\b|\bsem\s+filhos\b|\bidade\s+(maxima|minima)\b|\b(idade|candidat\w*|pessoas?|mulheres|homens|jovens|moc[ao]s|rapaz(es)?)\b(?:(?!experiencia|mercado|empresa|atuacao)[^.!?\n]){0,20}\b(ate|entre|de|acima\s+de|abaixo\s+de)\s+\d{2}(\s+(e|a)\s+\d{2})?\b(?!(\s+anos)?\s+de\s+(experiencia|mercado|casa|atuacao|empresa|carreira|historia|tradicao))|\bde\s+\d{2}\s+a\s+\d{2}\s+anos\b(?!\s+de\s+(experiencia|mercado|casa|atuacao|empresa|carreira|historia|tradicao))/, 'CLT, art. 373-A, I (anúncio de emprego sem referência a sexo, idade, cor ou situação familiar) e Meta: categoria especial de emprego [validar no Brasil]', { so: ['vagas_emprego'] }),
  R('categoria_especial', 'taxa_do_candidato', 'atencao', /\b(pague|pagar|pagamento|taxa|deposito|pix)\b[^.!?\n]{0,30}\b(inscricao|cadastro|curriculo|vaga|kit|uniforme|treinamento|exame)\b/, 'Meta: golpe e prática enganosa (vaga que cobra do candidato) [validar]', { so: ['vagas_emprego'] }),
  R('categoria_especial', 'imovel_preferencia_de_pessoa', 'ajustar', /\b(apenas|somente|so)\s+(para\s+)?(casais|solteir\w*|homens|mulheres|evangelic\w*|catolic\w*|jovens)\b|\bnao\s+aceit\w*\s+(criancas|casais|solteir\w*)\b/, 'Meta: categoria especial de habitação (sem preferência por perfil de pessoa) [validar no Brasil]', { so: ['imoveis'] }),
  R('categoria_especial', 'valorizacao_garantida', 'bloqueio', /\bvaloriza\w*\b[^.!?\n]{0,30}\b(garantid\w*|certa)\b|\b(retorno|aluguel|renda)\b[^.!?\n]{0,30}\bgarantid/, 'Meta: práticas comerciais proibidas (retorno garantido) e CDC, art. 37', { so: ['imoveis'] }),
  // Álcool
  R('alcool', 'menor_ou_excesso', 'bloqueio', /\b(sem\s+limite|beba\s+ate|open\s+bar\s+liberado|menor(es)?\s+de\s+idade)\b/, 'Meta álcool e CONAR anexo P [validar]'),
]
// Regras de presença: o que precisa aparecer (avaliadas na peça inteira)
// Com --registro, a identificação do responsável técnico precisa aparecer com o número exato do brief.
const temRegistro = (sigla) => n => registro ? n.replace(/\s+/g, ' ').includes(registro) : new RegExp('\\b' + sigla + '\\b').test(n)
const PRESENCA = [
  { pacote: 'cfm', regra: 'identificacao_medico', severidade: 'ajustar', teste: temRegistro('crm'), norma: 'Resolução CFM 2.336/2023 (nome, CRM e UF; RQE quando cita especialidade)', falta: registro ? `falta a identificação do responsável técnico do brief (${a.registro})` : 'falta nome, CRM e UF do médico responsável' },
  { pacote: 'cfo', regra: 'identificacao_dentista', severidade: 'ajustar', teste: temRegistro('cro'), norma: 'Normas do CFO sobre publicidade (nome e CRO) [validar]', falta: registro ? `falta a identificação do responsável técnico do brief (${a.registro})` : 'falta nome e CRO do responsável técnico' },
  { pacote: 'saude_outros', regra: 'identificacao_profissional', severidade: 'atencao', teste: temRegistro('(crp|crn|crefito|crbm|crmv|coren|crf|crfa)'), norma: 'Código de ética do conselho da profissão [validar]', falta: registro ? `falta a identificação do responsável técnico do brief (${a.registro})` : 'falta nome, conselho e número do profissional' },
  { pacote: 'categoria_especial', regra: 'identificacao_creci', severidade: 'ajustar', so: ['imoveis'], teste: temRegistro('creci'), norma: 'Lei 6.530/1978 e Resolução COFECI 1.065/2007 [validar artigo]: número do CRECI na publicidade de imóvel', falta: registro ? `falta a identificação do brief (${a.registro})` : 'falta o número do CRECI do corretor ou da imobiliária' },
  { pacote: 'oab', regra: 'identificacao_advogado', severidade: 'atencao', teste: temRegistro('oab'), norma: 'Provimento OAB 205/2021 [validar artigo]: nome e número de inscrição na OAB', falta: 'falta nome e número de inscrição na OAB' },
  { pacote: 'bets', regra: 'aviso_18', severidade: 'ajustar', padrao: /\b18\s?\+|\b(maiores|menores)\s+de\s+18\b/, norma: 'Portaria SPA/MF 1.964/2026 [validar]: aviso de idade e de jogo responsável', falta: 'falta aviso 18+ e de jogo responsável' },
  { pacote: 'alcool', regra: 'beba_com_moderacao', severidade: 'ajustar', padrao: /\bbeba\s+com\s+moderacao\b/, norma: 'CONAR anexo P [validar]', falta: 'falta "Beba com moderação"' }
]

const pacotes = ['meta', 'ia_sintetico', 'cdc', ...pacotesRegulados]
const valeAqui = g => pacotes.includes(g.pacote) && (!g.so || g.so.some(v => regulado.includes(v)))
const pecas = []
function avaliar(id, tipo, texto) {
  if (so && !so.has(id)) return
  const n = normalizar(texto)
  const achados = []
  for (const g of REGRAS) {
    if (!valeAqui(g)) continue
    const base = g.semNegacao ? semNegacao(n) : g.negaTermos ? semNegacaoDeTermos(n) : n
    const m = base.match(g.padrao)
    if (m) {
      let sev = g.severidade
      if (g.pacote === 'meta' && g.regra === 'antes_e_depois' && temSaude) sev = 'bloqueio'
      if (g.pacote === 'meta' && g.regra === 'resultado_garantido' && regulado.length) sev = 'bloqueio'
      const ini = Math.max(0, m.index - 30)
      achados.push({ pacote: g.pacote, regra: g.regra, severidade: sev, trecho: base.slice(ini, m.index + m[0].length + 30).trim(), norma: g.norma })
    }
  }
  for (const p of PRESENCA) {
    if (!valeAqui(p) || ['arte', 'conversa'].includes(tipo)) continue
    const tem = p.teste ? p.teste(n) : p.padrao.test(n)
    if (!tem) achados.push({ pacote: p.pacote, regra: p.regra, severidade: p.severidade, trecho: p.falta, norma: p.norma })
  }
  pecas.push({ id, tipo, achados })
}

// Texto que foi para a arte de cada imagem montada (montagem.json, gravado por montar-imagens).
const arteMontada = new Map()
const arqMontagem = join(r.raiz, 'criativos', 'midia', 'fonte', 'montagem.json')
if (existsSync(arqMontagem)) {
  try {
    for (const p of JSON.parse(readFileSync(arqMontagem, 'utf8')).pecas || []) {
      if (p && p.arquivo && p.textos && typeof p.textos === 'object') arteMontada.set(p.arquivo, Object.values(p.textos).filter(Boolean).join('\n'))
    }
  } catch { /* montagem ilegível: fica a coluna de producao.md */ }
}
const soMontadas = !!a.montadas
const arqCopy = join(r.raiz, 'criativos', 'copy.csv')
if (existsSync(arqCopy) && !soMontadas) {
  for (const x of parseCsv(readFileSync(arqCopy, 'utf8')).registros) avaliar(x.id, 'copy', [x.texto_principal, x.titulo, x.descricao].join('\n'))
}
const pastaRot = join(r.raiz, 'criativos', 'roteiros')
if (existsSync(pastaRot) && !soMontadas) {
  for (const f of readdirSync(pastaRot).filter(f => /^c\d{2}-r\d+\.md$/.test(f)).sort()) avaliar(f.replace(/\.md$/, ''), 'roteiro', readFileSync(join(pastaRot, f), 'utf8'))
}
const arqConversa = join(r.raiz, 'criativos', 'conversa.md')
if (existsSync(arqConversa) && !soMontadas) avaliar('conversa', 'conversa', readFileSync(arqConversa, 'utf8'))
const arqProd = join(r.raiz, 'criativos', 'producao.md')
const vistos = new Set()
if (existsSync(arqProd) && !soMontadas) {
  for (const l of readFileSync(arqProd, 'utf8').split('\n')) {
    const cel = l.startsWith('|') ? l.split(/(?<!\\)\|/).slice(1, -1).map(x => x.trim()) : []
    if (!/^c\d{2}-(9x16|4x5|1x1)-\d+\.(mp4|mov|jpg|png)$/.test(cel[0] || '')) continue
    const texto = arteMontada.get(cel[0]) || cel[6]
    if (texto) { avaliar(cel[0], 'arte', texto); vistos.add(cel[0]) }
  }
}
for (const [arq, texto] of arteMontada) if (!vistos.has(arq)) avaliar(arq, 'arte', texto)
if (a.texto && a.texto !== true) avaliar('texto-avulso', 'texto', String(a.texto))

const resumo = { pecas: pecas.length, com_bloqueio: pecas.filter(p => p.achados.some(x => x.severidade === 'bloqueio')).map(p => p.id) }
const avisos = ['Varredura por palavras. Não substitui a leitura do revisor-compliance.']
if (desconhecidos.length) avisos.push(`Não conheço ${desconhecidos.join(', ')} em negocio.regulado. Usei o pacote de outras profissões de saúde. Confira o nicho em /negocio:diagnostico.`)
process.stdout.write(JSON.stringify({ ok: true, pacotes, regulado, desconhecidos, aviso: avisos.join(' '), resumo, pecas }) + '\n')
