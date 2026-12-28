# Referência: conectar a Meta

## O que o agente pode e não pode

| pode | não pode |
|---|---|
| ler contas, campanhas, conjuntos, anúncios e resultados | ativar qualquer coisa (o guarda nega sempre; ativar é seu, no Gerenciador) |
| ler a Biblioteca de Anúncios (`ads_library_search`) | criar algo que não nasça pausado |
| criar campanha, conjunto, criativo e anúncio pausados, só pelo `/trafego-meta:aplicar-campanha` que você digita, só o que está no plano aprovado, e com o seu Yes em cada objeto | criar fora do plano, com orçamento acima do teto ou em outra conta |
| pausar, pelo `/trafego-meta:parar-tudo` que você digita (objeto que a fábrica não criou pede o seu Yes) | apagar ou arquivar; mudar orçamento, público, lance ou texto |
| | mexer em público personalizado, Pixel, eventos ou catálogo |
| | escrever na Meta no modo sem confirmação (`bypassPermissions`, `auto`, `dontAsk`) |
| | pedir, guardar ou mostrar token |

Cada pedido de escrita, liberado ou negado, vira uma linha em `fabrica/logs/acoes.jsonl`.

## Problemas comuns

| o que aparece | o que fazer |
|---|---|
| `claude: command not found` no terminal | o Claude Code não está no PATH desse terminal; feche e abra o terminal, ou reinstale pelo site oficial |
| `/mcp` não lista `meta-ads` | o `claude mcp add` foi feito em outra pasta; rode de novo dentro da pasta do projeto |
| a tela da Meta não abre | copie o link que aparece no terminal e cole no navegador |
| a tela pede para escolher permissões | para criar campanhas pausadas, o plugin precisa de leitura e gerenciamento de anúncios. Se quiser começar só lendo, escolha só leitura; o aplicar-campanha vai falhar com erro de permissão até você reconectar [validar se a tela oferece a escolha] |
| "This ad account is not enabled for the Ads MCP" | conta fora do beta: plano B abaixo |
| conta pessoal sem portfólio empresarial | crie o portfólio em business.facebook.com e adicione a conta; o login para empresas pode falhar sem ele |
| a sessão caiu depois de dias | `/mcp`, `meta-ads`, "Authenticate" de novo |

## Plano B: conta fora do beta

O Meta Ads MCP está em beta e nem toda conta foi liberada. Sem ele:

1. Leitura: exporte o relatório do Gerenciador em CSV (Gerenciador de Anúncios > aba Anúncios > Relatórios > Exportar dados da tabela, com as colunas por dia) e use `/trafego-meta:relatorio csv <arquivo>` e `/trafego-meta:auditoria-conta csv <arquivo>` [validar caminho atual do menu].
2. Plano: `/trafego-meta:planejar-campanha` funciona sem a Meta; o `plano.md` diz o que criar.
3. Criação: você cria à mão no Gerenciador seguindo o `plano.md`, tudo pausado, com os mesmos nomes.
4. MCPs de terceiros (como o Pipeboard) existem, mas o guarda deste plugin só reconhece tools com `__ads_` no nome, como as do MCP oficial. Não use MCP de terceiro para escrever com este plugin.

## Tools conhecidas do Meta Ads MCP

Fonte: documentação da Meta lida em 2026-11-03 (lista completa, com leitura e escrita, em `scripts/tools-meta.json`). Os nomes podem mudar; a skill detecta as tools antes de usar [validar no `tools/list` da sua conta]. Toda tool com `__ads_` no nome passa pelo guarda: leitura conhecida segue, o resto é tratado como escrita.

| tool | tipo | usada por |
|---|---|---|
| `ads_get_ad_accounts` | leitura | conectar-meta, auditoria-conta, relatorio, aplicar-campanha |
| `ads_get_ad_account_pages` | leitura | planejar-campanha (id da Página) |
| `ads_get_ad_entities` | leitura (estrutura e métricas) | auditoria-conta, relatorio, aplicar-campanha, parar-tudo |
| `ads_get_field_context` | leitura (nomes de campo) | planejar-campanha |
| `ads_get_ad_preview` | leitura | aplicar-campanha |
| `ads_insights_anomaly_signal`, `ads_insights_performance_trend`, `ads_get_opportunity_score` | leitura | auditoria-conta |
| `ads_library_search` | leitura (Biblioteca de Anúncios) | negocio:anuncios-concorrentes |
| `ads_create_campaign`, `ads_create_ad_set`, `ads_create_creative`, `ads_create_ad` | escrita, passa pelo guarda | só aplicar-campanha |
| `ads_update_entity` | escrita, passa pelo guarda | parar-tudo (só id e `status: PAUSED`) e o canário do aplicar-campanha |
| `ads_activate_entity` | escrita | ninguém; o guarda nega sempre |
| `ads_get_datasets`, `ads_get_dataset_details`, `ads_get_dataset_stats`, `ads_get_dataset_quality`, `ads_pixel_event_read`, `ads_get_customconversions` | leitura (Pixel e conjuntos de dados) | auditoria-conta |
| `ads_delete_*`, `ads_boost_ig_post`, `ads_*custom_audience*`, `ads_catalog_*` de escrita, `ads_pixel_event_*` e `ads_pixel_parameter_*` de escrita | escrita | ninguém; o guarda nega |

## Como revogar o acesso

No Facebook: Configurações > Sua atividade > Integrações comerciais, encontre a integração do Meta Ads MCP e remova [validar caminho]. No terminal: `claude mcp remove meta-ads`.
