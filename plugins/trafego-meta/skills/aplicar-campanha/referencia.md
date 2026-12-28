# Referência: aplicar campanha

## Ids que a skill acrescenta

O `payload` do plano já vem completo, menos os ids que só existem depois de criar. O guarda aceita só estes campos a mais, cada um com a sua regra (`extraOk` em `scripts/guarda-meta.mjs`, contrato 8.2):

| objeto | campo acrescentado | regra do guarda | de onde vem |
|---|---|---|---|
| conjunto | `campaign_id` (ou `ad_set_id`/`adset_id` quando a tool pede) | só dígitos | id da campanha `pai_ref`, em `logs/objetos.jsonl` |
| criativo, imagem | `object_story_spec.link_data.image_hash` | hexadecimal | linha `tipo: midia` do arquivo em `midia` |
| criativo, vídeo | `object_story_spec.video_data.video_id` e `image_url` da capa | `video_id` só dígitos; `image_url` só com endereço `https://` da Meta (`fbcdn.net`) [validar] | idem |
| criativo | `image_url` ou `thumbnail_url` na raiz | só em `ads_create_creative`, só `fbcdn.net` | idem |
| anúncio | `adset_id` e `creative: { creative_id }` | `adset_id` só dígitos; `creative` exatamente `{ "creative_id": "<só dígitos>" }` | ids do `pai_ref` e do `criativo_ref` |
| qualquer um | `account_id` ou `ad_account_id` | igual à `conta` do teto | `conta` do teto, quando a tool pede |

Qualquer outro campo, ou um destes fora da regra (texto no lugar de id, link de outro site, criativo inteiro dentro do anúncio), o guarda nega com `fora_do_plano`. Se a tool pedir um campo fora da lista, pare e peça um novo plano com esse campo no `payload`.

## Mídia

A documentação do Meta Ads MCP (lida em 2026-11-03) não lista tool de upload, e o servidor hospedado não lê arquivo do seu computador [validar no `tools/list`]. Caminho da versão 0.1:

1. Procure uma tool com `upload` no nome, ou uma de criação de imagem ou vídeo da conta. Se houver, use e registre o id.
2. Sem ela, peça ao aluno, passo a passo:
   1. Abra o Gerenciador de Anúncios no navegador.
   2. No menu, procure "Biblioteca de mídia" (ou "Imagens e vídeos") da conta `<act>` [validar nome do menu].
   3. Clique em "Carregar" e escolha o arquivo `criativos/midia/<arquivo>` da pasta do projeto.
   4. Volte aqui e escreva "subi".
3. Leia com `ads_get_ad_images` (imagem: `hash`) ou `ads_get_ad_videos` (vídeo: `id`), ache pelo nome do arquivo e mostre ao aluno para confirmar.
4. Registre com `registrar-objeto.mjs ... --tipo midia --origem aluno_no_gerenciador`. Se aparecer uma tool de upload no MCP, o guarda vai negar como `tool_desconhecida` até ela entrar na lista de `scripts/tools-meta.json` e numa regra do guarda: nesse caso, siga pelo Gerenciador.

Imagem por URL (`image_url`) só vale com endereço da própria Meta (`fbcdn.net`), como o que `ads_get_ad_images` devolve [validar].

## Erros comuns da API

| erro | o que quer dizer | o que fazer |
|---|---|---|
| 17, 613, 80004 | muitas chamadas | esperar 5 minutos e digitar o comando de novo |
| 4841018 | mais de uma edição no mesmo objeto em 30 s | esperar 30 s |
| 100 com nome de campo | campo que a tool não aceita | novo plano com o nome certo (`/trafego-meta:planejar-campanha`) |
| 200 ou 10 | falta permissão de gerenciar anúncios na conexão | `/trafego-meta:conectar-meta`, reconectar com gerenciamento |
| `is_ads_mcp_enabled: false` | conta fora do beta | plano B de `conectar-meta`: criar à mão no Gerenciador, seguindo o `plano.md` |
| Página sem WhatsApp ligado | anúncio de conversa não cria | ligar o WhatsApp Business na Página e refazer o plano |

Sem transação: se uma chamada falha no meio, o que já foi criado fica, pausado. A retomada pula o que tem linha em `logs/objetos.jsonl` e o que já existe na conta com o mesmo nome.

## Retomada

- Digitar `/trafego-meta:aplicar-campanha` de novo com o mesmo plano: a skill confere tudo, pede a confirmação outra vez e cria só o que falta.
- Plano novo (hash novo): cria tudo de novo com os nomes novos. Os objetos do plano antigo continuam pausados na conta; para pausar o que estiver ativo, `/trafego-meta:parar-tudo`.

## O que o guarda confere em cada criação

Regras de docs/contratos.md, seções 6, 8.5 e 8.7: não veio de subagente; não está num modo sem humano (`bypassPermissions`, `auto`, `dontAsk`); nenhum valor `ACTIVE` em nenhum nível; status `PAUSED` (criativo sem status); orçamento e `spend_cap` inteiros e dentro do teto; conta igual à do teto; plano com hash válido e checks ok; nome no padrão com o prefixo; objeto com esse nome e essa tool no plano; entrada igual ao `payload`, com só os ids da tabela acima a mais. Passou em tudo: o guarda pede o Yes do aluno (`ask`), com o cliente (o slug do cliente ativo ou, num negócio só, `teto.cliente`), a conta do teto, o nome, a verba e os 8 primeiros caracteres do hash (contrato 8.5).

## Quem nega o quê

Os hooks dos quatro plugins rodam juntos em cada chamada da Meta, e cada regra tem um dono só (contrato 6.1). A negação diz de onde veio pelo começo do motivo:

| motivo começa por | quem negou | o que a skill faz |
|---|---|---|
| "Canário do guarda" (e `regra: canario` em `logs/acoes.jsonl`) | guarda de dinheiro, no pedido de teste do passo 8 | segue: é a prova de que o guarda está rodando |
| "Agência:" | guarda do plugin `agencia` (cliente ativo ausente, teto de outro cliente, conta de exemplo; contrato 9.1) | para e mostra o motivo ao aluno como está |
| outro texto | o guarda de dinheiro (regra em `logs/acoes.jsonl`) ou outro hook do aluno | para e mostra o motivo ao aluno como está |

Só o guarda de dinheiro grava em `logs/acoes.jsonl`. Se a última linha do log não é desta chamada, quem negou foi outro hook.

## Proteções da própria Meta

Valem mesmo com os hooks desligados ou com outro programa ligado à conta. Quem põe é o aluno, no Gerenciador [validar cada caminho]:

| proteção | onde | valor |
|---|---|---|
| limite de gastos da conta | Configurações de pagamento > Limite de gastos da conta | a verba mensal do brief (`verba.mensal_atual`) |
| limite de gasto da campanha (`spend_cap`) | vem no plano quando o MCP aceita; senão, na campanha, em "Limite de gastos da campanha" | `orcamento_total_max` do teto |
| regra automática | Gerenciador > Regras > Criar regra | pausar anúncio com gasto em 7 dias acima de `cpa_break_even` e 0 resultados |
| regras do servidor do Ads MCP | a Meta anunciou em 16/07/2026 regras por conta para o que o MCP pode fazer [validar onde configurar] | só leitura e criação pausada, sem ativar |

O teto do plugin vale por objeto: dois planos ativos ao mesmo tempo somam. Por isso o passo 9 soma o que a fábrica já tem ligado.
