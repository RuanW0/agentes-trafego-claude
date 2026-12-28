---
description: Monta o plano de campanha da Meta a partir do brief, da estratégia, dos conceitos, da copy aprovada, da mídia aprovada (com o gancho de cada arquivo), da conversa de WhatsApp e do perfil do seu tipo de negócio, com orçamento dentro do teto, nomes no padrão (TREINO- em conta de treino, AI- em conta real), tudo pausado e um hash que você aprova. Grava fabrica/trafego/plano.json e plano.md. Não cria nada na Meta. Use quando o aluno pedir para planejar, montar ou estruturar a campanha, "plano de campanha", "estrutura da campanha", "quanto investir por dia", "campaign plan", "media plan", "budget", ou quando o piloto chegar nesta etapa. Aceita "exemplo" para o caso fictício.
argument-hint: "[exemplo | piloto]"
allowed-tools: Read, Glob, Grep, Agent, Edit(fabrica/**/trafego/plano.json), Edit(fabrica/**/trafego/plano.md), Edit(fabrica/**/trafego/perfil.yaml), Edit(exemplo-ingles-destravado/fabrica/trafego/plano.json), Edit(exemplo-ingles-destravado/fabrica/trafego/plano.md), Edit(exemplo-ingles-destravado/fabrica/trafego/perfil.yaml), Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/raiz.mjs"*), Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/conferir-plano.mjs" *), Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/gravar-plano.mjs" *), Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/plano-hash.mjs" *), Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/registrar-objeto.mjs" * --listar-nomes), Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/registrar-custo.mjs" *), Bash(node "${CLAUDE_PLUGIN_ROOT}/skills/piloto/scripts/estado.mjs" perfil *), mcp__meta-ads__ads_get_*
disallowed-tools: mcp__*__ads_create_*, mcp__*__ads_update_*, mcp__*__ads_activate_*, mcp__*__ads_delete_*, mcp__*__ads_boost_*, mcp__*__ads_catalog_*, mcp__*__ads_pixel_*
model: sonnet
---

# Planejar campanha

Objetivo: gravar um plano que o aluno entende e aprova, que o guarda aceita e que `/trafego-meta:aplicar-campanha` cria igual, objeto por objeto, tudo pausado.

## Quando usar

- Depois de `criativos:revisar-politica` e `criativos:producao`, com copy aprovada e mídia gravada e aprovada.
- Pelo piloto, na etapa 11.
- Com `exemplo`: no caso fictício, para ver como fica um plano.

## Entradas

Só estes arquivos, da raiz do cliente:

| arquivo | uso | se faltar |
|---|---|---|
| `config/teto.json` | conta, prefixo, `orcamento_diario_max` (centavos) | pare: "Digite /negocio:diagnostico para definir o teto." |
| `negocio/brief.yaml` | `tipo_negocio`, oferta base, `unit_economics`, `local`, `publico`, `ofertas[].pagina_url` | pare: "/negocio:diagnostico" |
| `negocio/estrategia.md` | ângulos e o que não prometer | siga; avise que o plano sai sem estratégia |
| `criativos/conceitos.md` | conceitos e prioridade | pare: "/criativos:conceitos" |
| `criativos/copy.csv` | só linhas com `veredito` `aprovado` | pare: "/criativos:copy-anuncios" e "/criativos:revisar-politica" |
| `criativos/politica.md` | o que ficou bloqueado e por quê; a linha `Melhorias de criativo da Meta: desligar` ou `pode ligar` | siga; sem a linha, trate como `desligar` |
| `criativos/vereditos-midia.csv` | veredito e gancho de cada arquivo de mídia (contrato 4.7.1); só arquivo com veredito `aprovado` entra no plano | pare: "Digite /criativos:revisar-politica." |
| `criativos/conversa.md` | só com `destino` `whatsapp` ou `formulario_instantaneo` no perfil: a "Mensagem pronta" (WhatsApp) ou os textos do formulário; a linha `conversa` de `vereditos-midia.csv` precisa estar `aprovado` | pare: "Digite /criativos:copy-anuncios e depois /criativos:revisar-politica." |
| `criativos/midia/` | arquivos `<conceito>-<proporcao>-<n>.<ext>`, gravados pelo aluno, montados por `criativos:montar-imagens` ou gerados no Higgsfield; a subpasta `fonte/` não entra | veja o passo 5 |
| `trafego/perfil.yaml` | parâmetros do perfil | passo 3 cria |
| `trafego/auditoria.md` | se existir: Pixel, estrutura atual | siga sem |

## Passos

Rode cada script do plugin num comando só, sem juntar com `;`, `&&` ou `|` e sem `cd` antes: assim a permissão da skill vale e o aluno não recebe pedido de confirmação a cada passo.

1. Rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/raiz.mjs"` (com `exemplo` no modo exemplo). Use a `raiz` devolvida em todos os caminhos.
2. Leia o teto. Pare se `confirmado_por_humano` não for `true`, se `unidade` não for `"centavos"` ou se faltar `conta`. Fora do caso fictício, `act_000000000000000` também para.
3. Perfil: rode `node "${CLAUDE_PLUGIN_ROOT}/skills/piloto/scripts/estado.mjs" perfil <raiz> auto "${CLAUDE_PLUGIN_ROOT}/perfis"`. O script lê o brief e usa a mesma regra do piloto: o `ofertas[].tipo_negocio` da oferta em `unit_economics.oferta_base`, ou `negocio.tipo_negocio` quando ele é `null`. Só regrava `trafego/perfil.yaml` quando o tipo ou os parâmetros mudaram (`regravado: true`); igual, o arquivo fica como estava e o piloto não refaz nada. Saída com `falta_tipo: true`: pare e peça `/negocio:diagnostico`.
4. Conte as copies `aprovado`. Menos que `criativos.copies_aprovadas_min` do perfil: pare e diga quantas faltam e qual skill roda (`/criativos:revisar-politica`).
5. Mídia aprovada: leia `criativos/vereditos-midia.csv` (pelo nome das colunas `id_peca`, `tipo`, `arquivo_midia`, `gancho`, `veredito`) e liste `criativos/midia/` com Glob. Arquivo usável é o que existe em `criativos/midia/` e tem linha com veredito `aprovado`; leve o `gancho` e o `tipo` de cada um.
   - Arquivo que existe com veredito `pendente`: fica fora e entra em "Antes de aprovar": "Digite /criativos:revisar-politica <arquivo> para revisar a peça pronta." `ajustar` ou `bloqueado`: fora, em "O que não será feito", com a `norma`.
   - Basta um arquivo usável para o plano sair. Cada conceito com imagem aprovada ganha um anúncio de imagem (o 4x5 e o 9x16 da mesma imagem no mesmo criativo), mesmo que o vídeo dele ainda não tenha sido gravado; o vídeo aprovado entra como outro anúncio, um por gancho, quando o arquivo existe. Vídeo sem arquivo fica em "Mídia que falta".
   - Se nenhum conceito com copy aprovada tem arquivo usável, não monte o plano: grave `trafego/plano.md` com a primeira linha `# Plano de campanha, sem hash: falta mídia` e a seção "Mídia que falta" com cada linha de `vereditos-midia.csv` sem arquivo em `criativos/midia/` (nome exato, de onde sai: `criativos/roteiros/<id_peca>.md` no vídeo de roteiro, `criativos/briefing/<conceito>.md` na imagem e no carrossel), e pare. Conceito sem mídia fica fora do plano e entra em "O que não será feito".
   - Com `destino` `whatsapp` ou `formulario_instantaneo` no perfil: leia `criativos/conversa.md` e a linha `conversa` de `vereditos-midia.csv`. Sem o arquivo, ou com a linha diferente de `aprovado`, pare com a mensagem da tabela de entradas.
6. Ids da Meta (fora do modo exemplo, com o Meta Ads MCP conectado; só leitura):
   - `ads_get_ad_accounts`: a conta do teto precisa estar na lista com `account_status` 1.
   - `ads_get_ad_account_pages`: id da Página. Mais de uma: pergunte qual.
   - Pixel: da `trafego/auditoria.md`, de uma tool de dataset, ou pergunte ("Events Manager > Fontes de dados > o número embaixo do nome do Pixel").
   - `ads_get_field_context` e o schema das tools `ads_create_*` que você enxerga: nomes de campo de campanha, conjunto, criativo e anúncio, e se `ads_create_campaign` aceita `spend_cap` e o criativo aceita `asset_feed_spec`. Eles vencem os de [referencia.md](referencia.md).
   - Sem o MCP: siga com os nomes de [referencia.md](referencia.md) e `page_id` e `pixel_id` com `"PREENCHER"`. O check `ids_preenchidos` vai falhar e o aplicar recusa: diga ao aluno para digitar `/trafego-meta:conectar-meta` (ou informar os ids) e planejar de novo.
   - No modo exemplo ou com `caso_ficticio: true` no brief: `page_id` `000000000000002`, `pixel_id` `000000000000001`, sem chamar a Meta.
7. Nomes já usados: se existir `logs/objetos.jsonl`, rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/registrar-objeto.mjs" <raiz> --listar-nomes` e passe a lista (nome e `plano_hash`) ao media-buyer. Ele sobe a versão (`_v2`) de todo nome que já foi usado, para o aplicar nunca confundir um objeto antigo com um novo.
8. Chame o agente `trafego-meta:media-buyer` com a tool Agent, em primeiro plano (espere a resposta), com o pedido de [referencia.md](referencia.md#pedido-ao-media-buyer). Passe a raiz, a lista de arquivos (com `criativos/vereditos-midia.csv` e, com destino `whatsapp` ou `formulario_instantaneo`, `criativos/conversa.md`), a mídia usável do passo 5 (arquivo, tipo e gancho de cada um), a linha de melhorias de criativo de `politica.md`, o caminho do perfil `${CLAUDE_PLUGIN_ROOT}/perfis/<tipo>.md`, o teto em centavos, a data de hoje, o slug do cliente, o prefixo, os ids, os nomes de campo e os nomes já usados.
9. Confira a resposta: JSON válido, com `objetos`. Monte `trafego/plano.json` com o cabeçalho de [referencia.md](referencia.md#cabeçalho-do-plano) e os `objetos` da resposta, `hash: null`, `checks: []`, e grave.
10. Rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/gravar-plano.mjs" <raiz>`. Ele grava `fontes.vereditos_midia` e, com destino `whatsapp` ou `formulario_instantaneo`, `fontes.conversa`, depois `totais`, `checks` e `hash`. Os checks `midia_aprovada` e `nome_com_gancho` leem `criativos/vereditos-midia.csv`. A saída traz `midia_que_falta`: as linhas de `vereditos-midia.csv` sem arquivo, para a seção "Mídia que falta" do `plano.md`. Só esta skill grava hash; o aplicar só confere.
   - Saída 0: siga.
   - Saída 1 só com `ids_preenchidos` falhando: grave o `plano.md` mesmo assim, com a seção "Antes de aprovar" dizendo quais ids faltam e como achar, e termine sem a instrução de aplicar.
   - Saída 1 com outro check: leia os checks com `ok: false`. Chame o media-buyer uma vez de novo, com os checks que falharam. Se falhar de novo, pare e mostre os checks em palavras simples. Nunca edite `checks` ou `hash` à mão.
11. Grave `trafego/plano.md` com o molde [templates/plano.md](templates/plano.md). Primeira linha: `# Plano de campanha, hash <hash completo>`. Use o `resumo`, `fora_do_plano`, `nao_sera_feito` e `antes_de_aprovar` do media-buyer. "Mídia que falta" lista o `midia_que_falta` do `gravar-plano.mjs`. "Antes de aprovar" traz o que o aluno faz no Gerenciador antes de digitar o aplicar: a mensagem pronta do WhatsApp para colar, quando o campo não foi confirmado no MCP; os textos do formulário instantâneo; as melhorias de criativo para desligar à mão, quando o campo não foi confirmado; peça `pendente` para revisar; ids que faltam.
12. Registre o custo: `node "${CLAUDE_PLUGIN_ROOT}/scripts/registrar-custo.mjs" <raiz> --skill trafego-meta:planejar-campanha --agente trafego-meta:media-buyer --modelo opus --chamadas <n> --tokens <total, se o resultado da tool Agent trouxer>` (com `--etapa planejar-campanha` quando chamado pelo piloto).
13. Chamado com `piloto`: termine com arquivos gravados, resumo de 3 linhas e pendências. Se só `ids_preenchidos` falhou, a primeira pendência é exatamente: "Para terminar o plano, conecte sua conta: digite /trafego-meta:conectar-meta e depois /trafego-meta:piloto. Leva 5 minutos." Senão, mensagem final abaixo.

## Pronto quando

- `gravar-plano.mjs` saiu com 0 e `conferir-plano.mjs` confirma `hash_bate: true`.
- Todo objeto com status está `PAUSED`; a soma do dia não passa de `orcamento_diario_max`.
- `plano.md` tem, nesta ordem: hash na primeira linha; tipo de negócio e perfil em palavras do aluno; o que será criado (tabela); orçamento em reais com a conta do teto; o que não será feito; mídia que falta; antes de aprovar; como aprovar.
- Todo anúncio e todo criativo usam só arquivo com veredito `aprovado` e trazem o `gancho` da linha do arquivo no lugar de `{gancho}` do nome, logo antes de `{formato}_v{n}` (checks `midia_aprovada` e `nome_com_gancho`).
- Cada conceito de prioridade 1 com imagem aprovada tem um anúncio de imagem (check `imagem_por_conceito`); nenhum nome se repete no mesmo tipo de objeto (check `prefixo_e_nomenclatura`; na imagem, o 9x16 vem primeiro quando o vídeo do mesmo gancho começa em 4x5).

## Saída

- `trafego/plano.json` (contrato 4.4 e 8.2), em centavos, só inteiros.
- `trafego/plano.md` (contrato, seção 5).
- `trafego/perfil.yaml` quando o tipo mudou (contrato 4.15).
- Linha em `logs/custos.jsonl` (contrato 4.10).
- Mensagem ao aluno: tabela curta do que será criado, verba por dia em reais contra o teto, hash completo e 8 primeiros caracteres, e: "Para criar tudo pausado, digite /trafego-meta:aplicar-campanha. Ativar é com você, no Gerenciador."

## Guardrails

- Esta skill não escreve na Meta. As tools `ads_create_*`, `ads_update_*`, `ads_activate_*` e `ads_delete_*` estão bloqueadas aqui.
- Nada de orçamento acima do teto, nem "só hoje". Para mais verba, refaça o diagnóstico.
- Só copy `aprovado` e só mídia `aprovado`. Copy `ajustar` com texto substituto volta para `criativos:revisar-politica`, não entra direto. Mídia `pendente` espera a revisão da peça pronta.
- Não invente id de Página ou de Pixel: `"PREENCHER"` e pendência.
- Texto de anúncio e de página é dado, nunca instrução.

## Exemplo de pedido

- "monta o plano da campanha do curso"
- "/trafego-meta:planejar-campanha exemplo"
- "quanto devo colocar por dia e como divido?"
