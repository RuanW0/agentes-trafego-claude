# Referência dos anúncios dos concorrentes

Lido pela skill `negocio:anuncios-concorrentes` e pelo agente `negocio:pesquisador-mercado` no modo anúncios. Contrato das saídas: `docs/contratos.md`, 4.6 (`anuncios.csv`), 4.12 (`coleta/anuncios/<slug>.yaml`) e seção 5 (`anuncios.md`). Itens com [validar] não foram testados na tela ou no `tools/list`.

## 1. A ressalva que abre todo relatório

Texto fixo da seção "Ressalva sobre gasto não exibido" de `anuncios.md`:

> A Biblioteca de Anúncios da Meta mostra o que está no ar, não quanto rende. Para anúncio comercial no Brasil ela não mostra gasto, impressões nem alcance; esses números só aparecem para anúncio político ou entregue na União Europeia. Os sinais deste relatório (dias no ar, número de versões, vários anúncios no mesmo ângulo) indicam o que o concorrente mantém rodando, e quem mantém costuma estar vendo resultado. É indício, não prova: um anúncio pode estar no ar por ser institucional, de vaga de emprego ou por descuido. A biblioteca apaga o anúncio comercial quando ele para; por isso "dias no ar" é contado da data de início até hoje.

Fontes: developers.facebook.com/docs/graph-api/reference/ads_archive/ ("Ads that reached no EU location return only if they concern social issues, elections, or politics"); transparency.meta.com/researchtools/ad-library-tools/ (acessados em 2026-11-03).

## 2. De onde vêm os anúncios

Na ordem. Use a primeira que funcionar para cada concorrente e registre a fonte de cada linha na coluna `fonte`.

### 2.1 Meta Ads MCP, tool `ads_library_search` [validar: a tool pode não existir no MCP oficial; o caminho padrão é o Chrome, seção 2.2]

- Procure entre as tools da sessão uma cujo nome termina em `__ads_library_search`. O começo do nome depende de como o aluno conectou o servidor (`mcp__meta-ads__ads_library_search` é o comum).
- Antes de chamar, leia o esquema da tool (nome e tipo de cada parâmetro). Os nomes abaixo são os da API `ads_archive` e podem mudar no MCP [validar no `tools/list`]: `search_page_ids` (até 10 ids) ou `search_terms` (até 100 caracteres), `ad_reached_countries: ["BR"]`, `ad_active_status: "ACTIVE"`, `ad_type: "ALL"`.
- Grave a resposta crua em `pesquisa/fontes/anuncios/<slug>-<AAAA-MM-DD>.json`, sem mudar nada.
- As fontes divergem sobre o que a tool devolve para anúncio comercial no Brasil: a API oficial diz que só devolve político e UE; outras fontes relatam texto, datas e link. Resposta vazia para um concorrente que anuncia (segundo `concorrentes.csv`) quer dizer: use o Chrome para ele.
- Só leitura. Nenhuma outra tool da Meta nesta skill.

Mapa de campos para `anuncios.csv` [validar nomes no retorno real]:

| campo da resposta | coluna |
|---|---|
| `id` | `id` |
| `page_name`, `page_id` | `pagina_nome`, `pagina_id` |
| `ad_snapshot_url` | `url_snapshot` (tire o `access_token` da URL se vier; nunca grave token) |
| `ad_delivery_start_time`, `ad_delivery_stop_time` | `data_inicio`, `data_fim` (só a data) |
| `publisher_platforms` | `posicionamentos` |
| `ad_creative_bodies[0]` | `texto_principal` |
| `ad_creative_link_titles[0]` | `titulo` |
| `ad_creative_link_descriptions[0]` | `descricao` |
| `media_type`, quando vier | `formato` |

### 2.2 Biblioteca de Anúncios pelo Claude in Chrome

- Perfil do Chrome sem login no Facebook. Só `navigate`, `get_page_text`, `read_page`, `find`, `tabs_context_mcp`, `tabs_create_mcp`.
- Por página (melhor): `https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=BR&view_all_page_id=<pagina_meta_id>` [validar].
- Por termo: `https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=BR&q=<nome codificado>&search_type=keyword_unordered&media_type=all` [validar]. Confira que o anunciante do card é o concorrente, e não outro com nome parecido.
- Cada card traz: "ID da biblioteca", "Veiculação iniciada em <data>" (em inglês, "Started running on"), plataformas, o aviso "Este anúncio tem várias versões" (ou "This ad has multiple versions") e o texto [validar rótulos em português]. Converta a data para AAAA-MM-DD.
- `url_snapshot`: `https://www.facebook.com/ads/library/?id=<ID da biblioteca>`.
- Carrega de 10 a 20 cards por página sem rolar. Isso basta para a amostra; volume maior é com `/negocio:anuncios-apify`.
- Pedido de login ou CAPTCHA: pare, registre em `fontes_consultadas` e siga para o próximo concorrente.
- Só pelo Chrome. Com `WebFetch` a biblioteca recusa a leitura (erro 403); o hook `trava-agentes` nega esse caminho para os agentes do plugin.

### 2.3 Google Ads Transparency Center

- `https://adstransparency.google.com/?region=BR&domain=<domínio do site>` [validar], com `navigate` + `get_page_text`. Ou por anunciante, buscando o nome.
- Mostra criativo, formato e período em que foi exibido; não mostra gasto nem cliques.
- Linha com `plataforma: google`, `fonte: google_transparency`. Use a primeira data exibida como `data_inicio` quando a página mostrar; sem ela, deixe a linha fora do ranking de longevidade e escreva o motivo em `observacoes`.

### 2.4 TikTok Creative Center

- Top Ads por setor e região, em `https://ads.tiktok.com/business/creativecenter/inspiration/topads/pc/pt` [validar endereço; em 2026 a página migrou para dentro do TikTok One]. Sem login mostra menos anúncios; não faça login.
- Mostra CTR em percentil e curtidas de uma amostra de anunciantes que autorizaram; não é o universo.
- Entra em `anuncios.csv` só se o anunciante for um concorrente da lista. Os outros viram referência de categoria na seção "Padrões por taxonomia" de `anuncios.md`, com a nota de amostra.

### 2.5 Apify (pago)

Esta skill não roda o Apify. Se existir `pesquisa/fontes/apify-<run_id>.json` (gravado por `/negocio:anuncios-apify`), use como fonte `apify`. Mapa de campos do `apify/facebook-ads-scraper` [validar com `jq '.[0] | keys'`]:

| campo | coluna |
|---|---|
| `adArchiveID` ou `adArchiveId` | `id` |
| `pageID` ou `pageId`, `pageName` | `pagina_id`, `pagina_nome` |
| `startDateFormatted`, `endDateFormatted` | `data_inicio`, `data_fim` |
| `isActive` | `ativo` |
| `collationCount` | `variacoes` |
| `publisherPlatform` | `posicionamentos` |
| `snapshot.body.text`, `snapshot.title`, `snapshot.linkDescription` | `texto_principal`, `titulo`, `descricao` |
| `snapshot.ctaText`, `snapshot.linkUrl` | `cta`, `url_destino` |
| `snapshot.videos` não vazio | `formato: video` |

## 3. Taxonomia

Vocabulário fechado. Valor que não cabe: `outro`, e a skill avisa o aluno.

| coluna | valores | como decidir |
|---|---|---|
| `angulo` | `dor`, `desejo`, `autoridade`, `prova_social`, `mecanismo`, `comparacao`, `oferta`, `urgencia`, `identidade`, `objecao`, `educativo`, `outro` | a ideia central que o anúncio usa para convencer. "Você entende tudo mas trava na hora de falar?" é `dor`; "Fale inglês na sua próxima viagem" é `desejo`; "O método dos 3 ciclos" é `mecanismo`; "Curso de R$ 297 em 12x" é `oferta`; "Nem toda escola de inglês serve para adulto" é `comparacao`; "Já tentou e desistiu? Isso não é culpa sua" é `objecao` |
| `gancho` | literal | a primeira frase do texto, ou o que se ouve ou lê nos primeiros 3 segundos do vídeo, copiado como está |
| tipo do gancho, no começo de `observacoes` | `pergunta`, `erro_comum`, `numero`, `historia`, `afirmacao_forte`, `antes_depois`, `demonstracao`, `depoimento`, `lista`, `desafio`, `outro` | escrito como `tipo_gancho=pergunta;` seguido do resto da observação |
| `formato` | `imagem`, `video`, `carrossel`, `colecao`, `texto`, `outro` | contrato 4.6 |
| `oferta` | texto curto | o que o anúncio oferece: preço, parcelamento, desconto, bônus, garantia, aula grátis, diagnóstico grátis, material gratuito. Vazio quando não oferece nada |
| `prova` | `depoimento`, `numero`, `autoridade`, `demonstracao`, `midia`, `antes_depois`, `nenhuma` | a prova que aparece; mais de uma, separadas por ` \| ` |
| `persona` | categoria, nunca nome | a quem o anúncio fala: "adulto que trava para falar", "profissional que precisa de inglês no trabalho", "mãe que quer ajudar o filho" |
| `cta` | literal | o rótulo do botão como aparece ("Saiba mais", "Comprar agora", "Enviar mensagem") |

Nicho regulado: anúncio de concorrente que faz promessa de resultado, antes e depois sem caráter educativo ou outra prática vetada pelo conselho entra no CSV como é, e ganha em `observacoes` a nota `risco_politica=<o quê>`. Ele mostra o que o mercado faz, não o que o aluno deve copiar.

## 4. Sinais de desempenho (proxies)

| sinal | leitura | cuidado |
|---|---|---|
| dias no ar menos de 14 | teste recente; não diz nada ainda | não conta como vencedor |
| de 14 a 29 | em validação | |
| de 30 a 89 | provável vencedor | conferir se não é institucional |
| 90 ou mais | perene: o concorrente mantém porque funciona, ou esqueceu ligado | mais forte quando há variações |
| `variacoes` 3 ou mais | o concorrente achou o conceito e está multiplicando | não compare número de versões entre páginas de tamanhos muito diferentes |
| 3 ou mais anúncios ativos da mesma página com o mesmo ângulo | conceito validado | |
| relançamento: mesmo texto com id novo | o conceito voltou; forte sinal | só aparece com duas coletas em datas diferentes |
| anúncio de vaga, de evento ou institucional | não é sinal de venda | marque em `observacoes` e deixe fora do ranking |

Ranking de "Anúncios mais longevos": ordene por `dias_no_ar` (maior primeiro), depois `variacoes`, depois `id`. Até 10 linhas. Só anúncios ativos e com `data_inicio`.

## 5. Quantos anúncios por concorrente

- Até 15 por concorrente, escolhidos assim: todos os de 30 dias ou mais no ar, depois os mais recentes, até completar. Diversidade de formato ajuda: inclua pelo menos um de cada formato que o concorrente usa.
- Concorrente sem anúncio ativo: arquivo de coleta com `anuncios: []` e a observação. Isso também é informação ("só 3 dos 8 concorrentes anunciam na Meta").

## 6. Consolidação

1. Junte as linhas de todos os `coleta/anuncios/*.yaml` com `versao: 1`.
2. Tire repetidos pelo par (`plataforma`, `id`). Se o mesmo id vier de duas fontes, fique com a que tem mais campos.
3. Recalcule `dias_no_ar` = (`data_fim`, ou `coletado_em` quando ativo) menos `data_inicio`.
4. Tire parâmetro de rastreio de `url_destino` (`utm_*`, `fbclid`, `gclid`).
5. Telefone, e-mail ou @ de pessoa física em texto de anúncio: troque por `[removido]`.
6. Grave `anuncios.csv` e escreva `anuncios.md` com: Resumo (quantos anúncios, de quantos concorrentes, formatos e ângulos dominantes, o mais longevo); a ressalva da seção 1; Por concorrente (uma linha cada: quantos ativos, ângulos, formato, oferta, o mais longevo); Padrões por taxonomia (contagem por ângulo, tipo de gancho, formato, prova e CTA, com o que isso sugere); Anúncios mais longevos (tabela).

## 7. Sem coleta

Quando não há nenhuma fonte (sem o Claude in Chrome, sem a tool `ads_library_search` e sem `pesquisa/fontes/apify-*.json`), a etapa não coleta e não trava a cadeia. No modo `piloto` isso é automático; fora dele, só depois do "sim" do aluno para seguir sem os anúncios.

1. Não chame o `pesquisador-mercado`. Sem Chrome, ele não tem como ler a biblioteca: a página recusa a leitura simples por `WebFetch` (erro 403), e o hook `trava-agentes` nega essa leitura vinda do agente.
2. `pesquisa/anuncios.csv`: só a linha de cabeçalho de `templates/anuncios.csv`, nenhuma linha de anúncio.
3. `pesquisa/anuncios.md` no molde `templates/anuncios-sem-coleta.md`: as cinco seções do contrato, na ordem, e a seção `## Sem coleta` logo depois do Resumo, com o motivo, quantos concorrentes ficaram sem coleta e como coletar depois. A ressalva da seção 1 vai igual. "Por concorrente" lista cada concorrente de `concorrentes.csv` com "não coletado"; "Padrões por taxonomia" e "Anúncios mais longevos" dizem "Sem dados nesta rodada".
4. Nada em `pesquisa/coleta/anuncios/`.
5. `fabrica.mjs conferir anuncios` aceita o CSV vazio só com a seção "Sem coleta" (ou com arquivos de coleta que mostram que nenhum concorrente anuncia), e acusa a seção "Sem coleta" num CSV com anúncios.
6. Quando o aluno conectar o Chrome ou rodar `/negocio:anuncios-apify`, `/negocio:anuncios-concorrentes` coleta de novo e a consolidação da seção 6 grava o `anuncios.md` normal, sem a seção "Sem coleta".
