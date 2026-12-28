# Referência: proposta comercial

Abra esta página para escolher preço, escopo, SLA e as cláusulas, e para conferir o que a proposta não pode dizer. Os números de mercado vêm dos relatórios `pesquisa/08-mercado-brasileiro-trafego-pago.md` e `pesquisa/12-escala-oferta-e-economia-da-operacao.md`, de 2026-11-03. Revise esta página a cada trimestre.

## Preço de referência

Fonte principal: tabela de Gabriel Preuss (publicada em 15/07/2026, atualizada em 20/10/2026), que compila WiseData, Tuche, Rocket Mídia e Reddit, e blogs de agências (Agência10x, hbamarketing). São fontes de mercado, sem amostra: use como faixa, não como verdade. Confiança média.

| perfil | fee mensal por conta | verba mínima sugerida |
|---|---|---|
| freelancer júnior | R$ 500 a 1.500 | R$ 1.000 a 3.000 |
| freelancer pleno | R$ 1.500 a 3.000 | R$ 2.000 a 5.000 |
| freelancer sênior | R$ 4.000 a 8.000 ou mais | R$ 5.000 a 15.000 |
| agência de entrada | R$ 1.000 a 2.500 | R$ 2.000 a 5.000 |
| agência média | R$ 2.500 a 10.000 | R$ 5.000 a 20.000 |
| agência especializada | R$ 10.000 a 20.000 ou mais | R$ 20.000 ou mais |

| modelo | faixa | observação |
|---|---|---|
| fee fixo | tabela acima | o mais simples de explicar |
| percentual da verba | 10% a 30% da verba | teto prático de 30% |
| híbrido | R$ 2.000 a 5.000 mais 20% da verba, ou mais 2% a 3% das vendas | o mais recomendado pelas fontes |
| performance pura | R$ 50 por lead, R$ 100 por reunião, 10% das vendas | rara em operação séria; não recomendamos |
| implantação simples | R$ 8.000 a 20.000 de setup mais R$ 200 a 800 por mês | blogs de fornecedores, confiança baixa |
| implantação com 3 ou mais integrações | R$ 30.000 a 80.000 de setup mais R$ 800 a 3.000 por mês | blogs de fornecedores, confiança baixa |

Referência do curso para operação com agentes: R$ 3.000 a 8.000 por mês por conta (módulo M14), dentro da faixa de agência média. Heurística sem amostra.

Tendência de 2025 e 2026: contrato mês a mês, sem fidelidade longa.

Como sugerir um valor: escolha a linha da tabela pela verba mínima sugerida (verba de R$ 9.000 cabe em freelancer pleno ou agência de entrada). Confira que o fee total fica até 25% da verba paga à Meta e diga ao cliente quanto isso é da mídia líquida (verba x 0,8785). No caso fictício, fee de R$ 1.800 ou híbrido de R$ 1.200 mais 10% (R$ 2.100, 23% da verba e 27% da mídia líquida). Se o aluno escolher um valor acima de 25%, respeite a escolha, diga a porcentagem a ele e mostre a conta de quanto o cliente precisa vender (seção "Quanto precisa vender").

## Quanto precisa vender

A proposta mostra se o negócio do cliente aguenta mídia e gestão juntas. A conta sai de `conta-equipe.mjs --so-viabilidade`, com o brief do cliente:

- vendas por mês para empatar no caixa = (verba mensal + gestão) / `cpa_break_even_caixa`, arredondado para cima;
- custo real por venda que fecha a conta = verba mensal / essas vendas.

No caso fictício, com R$ 9.000 de verba e R$ 2.900 de gestão: 44 vendas por mês, custo real por venda de até R$ 204,55, perto do teto de R$ 191,35 do diagnóstico. Sem brief (prospecção), a conta fica para depois do diagnóstico e a proposta diz isso.

## Escopo por tipo de negócio

O tipo vem de `negocio.tipo_negocio` do brief. Escreva o escopo em palavras do cliente, com `tipo_negocio_motivo`.

| tipo de negócio | o que a operação entrega | o que o cliente precisa ter |
|---|---|---|
| infoproduto | campanha de vendas no checkout (Cakto, Hotmart, Kiwify), evento de compra, teste de 3 conceitos de criativo por rodada; conferência do rastreio do Pix: só pagamento aprovado conta como compra na Meta (Cakto, Hotmart ou Kiwify com API de Conversões e `event_id` único), porque Pix gerado não é venda | página de venda, checkout com Pixel ou API de Conversões |
| servico-local-whatsapp | campanha de mensagens ou leads para o WhatsApp, raio em volta do endereço, revisão de compliance do nicho | WhatsApp Business com alguém respondendo em até 15 minutos no horário comercial; o relatório mostra conversas iniciadas e os agendamentos que o cliente informar |
| ecommerce | catálogo e Advantage+, criativos por produto | catálogo de produtos, Pixel na loja |
| negocio-local-loja | visita e mensagem, raio geográfico | endereço no perfil, horário de atendimento |
| b2b-lead | formulário e qualificação do lead | quem liga para o lead, critério de lead bom |
| lancamento | captação de lista e aquecimento antes da abertura do carrinho | datas do lançamento, página de captação |

Sempre no escopo: diagnóstico e contas de break-even, pesquisa de mercado e de concorrentes com fontes públicas, conceitos, roteiros e copy, revisão de política, plano com hash, criação pausada, relatório diário e semanal, rotina de leitura.

Sempre fora do escopo, a não ser que o aluno inclua: gravação de vídeo (o roteiro é entregue; quem grava é o cliente ou um parceiro), atendimento dos leads, página de venda, CRM, Google Ads.

## SLA que o plugin sustenta

| item | o que prometer | de onde vem |
|---|---|---|
| relatório diário | antes das 8h em dia útil, com a rotina agendada às 7h | `agencia:rotina-diaria` |
| relatório semanal | toda segunda-feira | `trafego-meta:relatorio` semanal |
| criação | tudo nasce pausado; nada vai ao ar sem o ok do cliente e o clique de quem opera | `trafego-meta:aplicar-campanha` e o guarda |
| teto | a verba diária nunca passa do teto combinado e assinado | `config/teto.json` e o guarda |
| registro | toda ação de escrita na Meta fica registrada com data e hora | `logs/acoes.jsonl` |
| alerta de anomalia em até 1 hora | só se a rotina rodar de hora em hora; por padrão, não prometa | rotina diária |
| primeira resposta ao lead | é do cliente ou do atendimento contratado; não está no plugin | fora do escopo |

## Prova em 30 dias

Proponha processo e medida, não número de resultado.

| semana | o que acontece | como medir |
|---|---|---|
| 0 | diagnóstico, auditoria da conta (somente leitura), contas de break-even e teto; reputação do cliente: nota e principais reclamações no Reclame Aqui e comentários negativos nos anúncios atuais | nota de prontidão, prioridades da auditoria, CPA de break-even; risco alto de reputação entra na proposta como premissa |
| 1 e 2 | correções de rastreamento e de estrutura que a auditoria apontou; pesquisa e primeiros criativos | Pixel e API de Conversões funcionando; plano aprovado |
| 3 e 4 | primeiro teste com 3 conceitos, criado pausado e ativado pelo cliente | CPA real com o imposto da Meta e caixa do período contra a semana 0 |

Meça pelo caixa e pelo MER (receita total dividida pela verba total), nunca só pelo ROAS que a Meta mostra.

## A conta da equipe

Pitch honesto, do relatório 12: "2 a 4 pessoas mais agentes fazem a execução que pediria 10 a 20 pessoas". As pessoas ficam com estratégia, relação com o cliente, criativo e gravação, atendimento e as aprovações de dinheiro.

Como ler os três cenários do `conta-equipe.mjs`:

- enxuto: a operação no mínimo contra a equipe no mínimo. É o caso comum para uma agência pequena.
- cheio: os dois no máximo.
- pior caso: a operação no máximo (4 pessoas caras, API e geração no teto) contra a equipe mais barata. Mostre sempre. Se nesse cenário a operação passar de 100% da equipe, diga com todas as letras: a vantagem depende das premissas.

A carteira de cada cenário cabe nas pessoas daquele cenário: no máximo `carteira.contas_por_pessoa_max` contas por pessoa que continua (17 no modelo, do relatório 12: 3 pessoas para 30 a 50 contas).

O que não some e entra no texto: as pessoas que continuam, revisão humana, retrabalho de agente e o preço do Haiku 5.5 acima de 100 mil tokens de prompt (cinco vezes mais caro).

Lição de Klarna e Duolingo, para usar quando o cliente perguntar "e se tirar todo mundo?":

- Klarna anunciou em fevereiro de 2024 que o assistente de IA fazia o trabalho de 700 atendentes. Em maio de 2025 o CEO disse à Fortune que custo pesou demais na avaliação, que a qualidade caiu, e voltou a contratar para sempre ter um humano disponível (fortune.com, 09/05/2025).
- Duolingo publicou em abril de 2025 um memorando "AI-first" sobre parar de usar contratados onde a IA faz o trabalho; houve reação pública e o CEO disse depois ter sido mal interpretado (fontes de imprensa citadas no relatório 12, confiança média).
- O que deu errado nos dois foi avaliar só por custo e tirar o humano do contato com o cliente. A proposta mantém humano em todo ponto de dinheiro e no contato com o cliente.

## Cláusulas

Aprovação humana (sempre, com estas palavras ou equivalentes):

> Cinco decisões são sempre de uma pessoa: ativar anúncio, mudar orçamento, aprovar o criativo final, usar públicos com dados pessoais e falar com o cliente. Os agentes preparam, propõem e registram; a aprovação é humana, no terminal ou no Gerenciador de Anúncios.

LGPD:

> A pesquisa de mercado usa só dado público e não identifica pessoas. Públicos com dados pessoais (lista de clientes) só entram com base legal registrada pelo cliente, que é o controlador desses dados. Pixel e API de Conversões seguem o consentimento de cookies da página do cliente.

Conta e acesso:

> Cada cliente tem a própria conta de anúncios, no Business Manager dele. A agência acessa como parceira. Nenhuma senha ou token do cliente é pedido ou guardado pela agência.

Imposto da Meta:

> Desde 01/01/2026 a Meta repassa 12,15% de impostos (PIS/Cofins e ISS). Conta pré-paga (Pix ou boleto): de cada R$ 100 depositados, R$ 87,85 viram mídia. Conta com cartão: cada R$ 100 de mídia chegam como R$ 113,83 na fatura. Os relatórios mostram o custo real com esse repasse.

Pagamento e contrato:

> O fee é pago até o dia 5 por Pix ou boleto, com nota fiscal de serviço. A mídia é paga pelo cliente direto na conta de anúncios dele (Pix, boleto ou cartão); a agência não intermedia verba. O percentual incide sobre o valor pago à Meta no mês, com o imposto. Contrato mês a mês, com aviso prévio de 30 dias. Conta de anúncios, Página, Pixel, públicos e criativos aprovados são do cliente e ficam com ele no fim do contrato. Reajuste do fee só por nova proposta.

## Nicho regulado

Quando `negocio.regulado` do brief não estiver vazio, acrescente em Escopo:

| código | frase |
|---|---|
| `cfm` | Anúncios seguem a Resolução CFM 2.336/2023: sem promessa de resultado, sem antes e depois fora do uso educativo autorizado, com nome, CRM, UF e RQE visíveis. |
| `cfo` | Anúncios seguem as normas de publicidade e propaganda do Conselho Federal de Odontologia: sem promessa de resultado e sem antes e depois. |
| `oab` | Anúncios seguem o Provimento 205/2021 da OAB: conteúdo informativo, sem captação, sem honorários e sem promessa de resultado. |
| `anvisa` | Anúncios de suplemento, cosmético ou remédio seguem a Anvisa: sem alegação de emagrecimento, cura ou antes e depois. |
| `bets` | Anúncios de apostas seguem as Portarias SPA/MF 1.964/2026 e Interministerial 73/2026: advertência em 10% da peça, CNPJ e autorização visíveis; agência responde junto. |
| `financeiro` | Anúncios financeiros não prometem retorno nem aprovação de crédito e seguem a política de serviços financeiros da Meta. |
| `saude_outros` | Anúncios seguem o código de ética do conselho da profissão: sem promessa de resultado. |
| `alcool` | Anúncios de bebida alcoólica são só para maiores de 18 anos e seguem a política da Meta para álcool. |

## Fontes públicas para citar na proposta

O cliente não tem acesso aos relatórios do curso. Na proposta, cite a fonte pública, com link e data:

| dado | fonte |
|---|---|
| faixas de fee e de verba | Gabriel Preuss, tabela de preços 2026, atualizada em 20/10/2026: https://gabrielpreuss.com.br/quanto-custa-agencia-trafego-pago-tabela-precos-2026/ |
| custo de um gestor pleno PJ | Contabilidade Conforme, 2026: https://blog.contabilidadeconforme.com.br/post/gestor-de-trafego-salario-2026 |
| salário CLT de gestor de tráfego | Glassdoor, junho de 2026: https://www.glassdoor.com.br/Sal%C3%A1rios/gestor-trafego-sal%C3%A1rio-SRCH_KO0,14.htm |
| preço da assinatura Claude | https://claude.com/pricing, lido em 2026-11-03 |
| imposto da Meta | comunicado oficial da Meta, set/2025: https://www.reformatributaria.com/wp-content/uploads/2025/09/Comunicado-oficial-Meta.pdf |
| Stape e Supabase | https://stape.io/pricing e https://supabase.com/pricing, lidos em 2026-11-03 |

## O que a proposta nunca diz

| pedido ou frase | por quê | o que entra no lugar |
|---|---|---|
| "garantimos ROAS de X", "garantimos CPA de R$ Y", "garantimos vendas" | resultado depende de oferta, página, mercado e leilão; promessa vira cobrança e, em nicho regulado, infração | "Medimos CPA real e caixa toda semana contra a semana 0 e decidimos com você o que fazer" |
| "a operação roda sem nenhum humano", "100% automática" | não é verdade: cinco decisões são humanas; é o discurso que deu errado na Klarna | "2 a 4 pessoas mais agentes fazem a execução que pediria 10 a 20" |
| "vamos cortar sua equipe" | discurso de corte afasta o cliente e o time dele | "sua equipe sai da execução repetitiva e fica com estratégia e atendimento" |
| "parceiro oficial da Meta" ou da Anthropic | não existe essa parceria | nada |
| benchmark de CPC ou CPL de blog como meta | sem amostra | "usamos o histórico da sua conta" |
| número de case de fornecedor (CTR +45%) como prova | auto-reportado, sem estudo independente | a auditoria da semana 0 da conta do cliente |
| "relatório interno", "[validar ...]", `<campo do modelo>` | o cliente não abre relatório do curso; marcador não é texto de proposta | a fonte pública da tabela acima, ou tirar a frase |
