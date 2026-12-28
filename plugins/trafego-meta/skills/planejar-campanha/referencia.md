# Referência: planejar campanha

Nomes de campo da Marketing API v26.0. O Meta Ads MCP pode usar outros nomes ou outra forma (ex.: tudo dentro de um objeto). Antes de planejar com a conta conectada, confira em `ads_get_field_context` e no schema das tools; o que vier de lá vence esta página [validar cada campo marcado].

## Cabeçalho do plano

```json
{
  "versao": 1,
  "hash": null,
  "gerado_em": "<ISO 8601 com fuso>",
  "gerado_por": "trafego-meta:planejar-campanha",
  "agente": "trafego-meta:media-buyer",
  "caso_ficticio": false,
  "cliente": "<slug>",
  "conta": "<teto.conta>",
  "tipo_conta": "<teto.tipo_conta>",
  "prefixo": "<teto.prefixo>",
  "unidade": "centavos",
  "moeda": "BRL",
  "teto": { "orcamento_diario_max": 0, "orcamento_total_max": 0 },
  "perfil": { "tipo_negocio": "<tipo>", "versao_plugin": "<versão do plugin.json>" },
  "fontes": { "brief": "negocio/brief.yaml", "estrategia": "negocio/estrategia.md", "conceitos": "criativos/conceitos.md", "copy": "criativos/copy.csv", "politica": "criativos/politica.md", "vereditos_midia": "criativos/vereditos-midia.csv", "perfil": "trafego/perfil.yaml" },
  "totais": { "orcamento_diario": 0, "objetos": 0 },
  "objetos": [],
  "checks": []
}
```

`caso_ficticio` copia o do brief. `totais`, `checks` e `hash` são gravados pelo `gravar-plano.mjs`, que também acerta `fontes`: `vereditos_midia` sempre e `conversa` (`criativos/conversa.md`) quando o `destino` do perfil é `whatsapp` ou `formulario_instantaneo` (contrato 4.4).

## Nomes

| objeto | padrão | exemplo |
|---|---|---|
| campanha | `{prefixo}{AAAA-MM-DD}_{cliente}_{objetivo}_v{n}` | `TREINO-2026-11-03_ingles-destravado_vendas_v1` |
| conjunto | `{prefixo}{AAAA-MM-DD}_{cliente}_{publico}_v{n}` | `TREINO-2026-11-03_ingles-destravado_advantage-br_v1` |
| criativo e anúncio | `{prefixo}{AAAA-MM-DD}_{cliente}_{conceito}_{gancho}_{formato}_v{n}` | `TREINO-2026-11-03_ingles-destravado_professora-recife_erro-comum_9x16_v1` |

- `objetivo`: `vendas` (OUTCOME_SALES), `leads` (OUTCOME_LEADS), `trafego` (OUTCOME_TRAFFIC), `engajamento` (OUTCOME_ENGAGEMENT), `alcance` (OUTCOME_AWARENESS).
- `publico`: `advantage-br`, `advantage-<uf>`, `raio-<n>km`.
- `gancho`: a coluna `gancho` da linha do arquivo em `criativos/vereditos-midia.csv` (contrato 4.7.1), não o `gancho_slug` do conceito. No vídeo de roteiro, cada gancho da tabela do roteiro tem o seu slug: `c01-9x16-2.mp4` pode ser `pergunta` num conceito cujo gancho principal é `erro-comum`. O check `nome_com_gancho` confere.
- `formato`: a proporção do primeiro arquivo de `midia` do anúncio (`9x16`, `4x5`, `1x1`). No vídeo, os arquivos vão na ordem de `proporcoes` do conceito; na imagem, o 4x5 vem primeiro. Assim o anúncio de imagem e o de vídeo do mesmo conceito e do mesmo gancho não ficam com o mesmo nome (`..._erro-comum_4x5_v1` e `..._erro-comum_9x16_v1`). Quando o vídeo do mesmo gancho também começa em 4x5 (`proporcoes: [4x5, 1x1, 9x16]`, do perfil `b2b-lead`), a imagem põe o 9x16 primeiro e o nome dela leva `9x16`. O check `prefixo_e_nomenclatura` recusa nome repetido no mesmo tipo de objeto.
- Versão do nome: `_v1`; se o nome já está em `logs/objetos.jsonl` com outro plano, `_v2`, `_v3`.
- Só `[a-z0-9-]` dentro de cada campo, `_` entre campos, sem acento. A data é a do plano.

## UTM

No criativo, campo `url_tags` [validar]:

```
utm_source=facebook&utm_medium=paid_social&utm_campaign={{campaign.name}}&utm_term={{adset.name}}&utm_content={{ad.name}}&sck={{ad.name}}
```

`sck` liga a venda ao anúncio na Cakto e na Hotmart. Kiwify: [validar parâmetro]. O link (`url_destino` da copy) vai sem UTM.

## Campanha

```json
{ "name": "...", "objective": "OUTCOME_SALES", "status": "PAUSED", "special_ad_categories": ["NONE"], "daily_budget": 26355, "bid_strategy": "LOWEST_COST_WITHOUT_CAP", "spend_cap": 790650 }
```

- `spend_cap`: limite de gasto da campanha na Meta, igual a `orcamento_total_max` do teto, em centavos. Vale mesmo se os hooks forem desligados. Mínimo de US$ 100 na conversão [validar campo e mínimo no `tools/list`]. O guarda nega `spend_cap` acima do teto total.

- `special_ad_categories`: sempre explícito. Vem do nicho do brief (`negocio.regulado`), não do perfil: `imoveis` → `HOUSING`, `vagas_emprego` → `EMPLOYMENT`, `financeiro` → `FINANCIAL_PRODUCTS_SERVICES` (o nome antigo `CREDIT` também passa); sem nicho desses, `["NONE"]`. Política e tema social (`ISSUES_ELECTIONS_POLITICS`) ficam fora do plugin [validar os nomes no `tools/list` e se a Meta exige a declaração no Brasil]. Com categoria especial, os conjuntos não escolhem gênero, usam idade 18 a 65 e raio mínimo de 25 km em volta de endereço. A tabela é `CATEGORIA_POR_REGULADO` em `scripts/checks-plano.mjs`, e o check `categoria_especial` confere.
- Orçamento na campanha (Advantage+): conjuntos sem `daily_budget`. Se o MCP não aceitar orçamento na campanha, ponha no conjunto [validar: a doc do MCP cita orçamento só no conjunto].

## Conjunto, por perfil

| perfil | campos |
|---|---|
| `infoproduto` | `optimization_goal: OFFSITE_CONVERSIONS`, `billing_event: IMPRESSIONS`, `promoted_object: { pixel_id, custom_event_type: PURCHASE }`, `targeting: { geo_locations: { countries: [BR] }, targeting_automation: { advantage_audience: 1 } }` |
| `servico-local-whatsapp` | `optimization_goal: CONVERSATIONS`, `destination_type: WHATSAPP`, `promoted_object: { page_id }`, `targeting: { geo_locations: { custom_locations: [{ address_string, radius, distance_unit: kilometer }] } , age_min: 18 }` (online: `countries: [BR]` e `advantage_audience: 1`) [validar] |
| `ecommerce` | como `infoproduto`; catálogo: `promoted_object: { product_set_id }` [validar] |
| `negocio-local-loja` | `optimization_goal: CONVERSATIONS`, `destination_type: WHATSAPP`, raio como em serviço local [validar] |
| `b2b-lead` | `optimization_goal: LEAD_GENERATION`, `destination_type: ON_AD`, `promoted_object: { page_id }` [validar]; o formulário instantâneo pode precisar ser criado no Gerenciador |
| `lancamento` | `optimization_goal: OFFSITE_CONVERSIONS`, `promoted_object: { pixel_id, custom_event_type: LEAD }` |

Raio: `radius` inteiro em km, de 1 a 80 [validar]. Idade: inteiros. Nada de interesse fixo.

## Criativo

Imagem com link:

```json
{
  "name": "...",
  "object_story_spec": {
    "page_id": "<id>",
    "link_data": { "link": "<url_destino>", "message": "<texto_principal>", "name": "<titulo>", "description": "<descricao>", "call_to_action": { "type": "<cta>" } }
  },
  "url_tags": "<utm>"
}
```

- `aplicar-campanha` acrescenta `image_hash` dentro de `link_data` depois de subir a imagem.
- Vídeo: `object_story_spec.video_data` com `message`, `title`, `link_description`, `call_to_action: { type, value: { link } }`; `aplicar-campanha` acrescenta `video_id` e `image_url` da capa [validar].
- WhatsApp: `call_to_action.type: WHATSAPP_MESSAGE` e `value.app_destination: WHATSAPP` [validar]. É o mesmo valor que o `criativos` grava em `copy.csv` (contrato 4.7). O check `cta_conhecido` recusa botão fora da lista de `scripts/checks-plano.mjs`.
- Mensagem pronta do WhatsApp: vem da seção "Mensagem pronta" de `criativos/conversa.md`, que a revisão de política aprovou (linha `conversa` de `vereditos-midia.csv`). Vai no criativo pelo campo que o MCP aceitar [validar o campo no `tools/list`]. Sem campo confirmado, o payload não leva a mensagem e o `plano.md` traz o texto em "Antes de aprovar", para o aluno colar no Gerenciador.
- Formulário instantâneo: a versão 0.1 não cria formulário. Os textos de `criativos/conversa.md` (título, perguntas, privacidade, agradecimento) vão em "Antes de aprovar".
- Melhorias de criativo da Meta (Advantage+ Creative): com a linha `Melhorias de criativo da Meta: desligar` em `criativos/politica.md` (obrigatória com nicho regulado), o criativo leva as melhorias desligadas, como `degrees_of_freedom_spec.creative_features_spec` com cada melhoria em `OPT_OUT` [validar o nome do campo no MCP]. Sem o campo confirmado no schema, o payload não leva o bloco e "Antes de aprovar" diz para desligar à mão no anúncio, no Gerenciador. Com `pode ligar`, o payload não leva o bloco.
- Um anúncio por gancho: cada arquivo base (um gancho de um roteiro, uma imagem) vira um criativo e um anúncio. As proporções do mesmo gancho (`c01-9x16-1.mp4` e `c01-4x5-1.mp4`) e da mesma imagem (`c01-4x5-7.png` e `c01-9x16-7.png`) vão no mesmo criativo [validar a personalização por posicionamento no MCP].
- Um anúncio de imagem por conceito: no primeiro teste, todo conceito tem imagem montada em 4x5 e 9x16, também o de vídeo (com o número depois dos vídeos, como `c01-4x5-7.png`). Com a imagem aprovada, o conceito entra no plano com ela, e a Meta compara os ângulos desde o primeiro dia. O vídeo aprovado entra como outro anúncio quando o arquivo existe; sem o arquivo, vai para "Mídia que falta".
- Carrossel: os cartões de um conceito em carrossel (`c05-1x1-1.png` a `c05-1x1-3.png`, `tipo: carrossel` em `vereditos-midia.csv`) viram um criativo e um anúncio só, com os cartões em `midia` na ordem do número, e `object_story_spec.link_data.child_attachments` com um item por cartão [validar no `tools/list`].
- Um visual por anúncio no mesmo conjunto (check `visual_distinto_por_anuncio`; as proporções de um gancho e os cartões de um carrossel contam como um visual). Duas imagens montadas no mesmo conjunto com o mesmo `layout` e o mesmo `tratamento` em `criativos/midia/fonte/montagem.json` também reprovam: só o texto muda, e a Meta trata como o mesmo anúncio. A saída é montar de novo com `/criativos:montar-imagens refazer <arquivos>`. Variação de texto do mesmo visual vai como opções de texto do mesmo criativo, em `asset_feed_spec` com `bodies` e `titles` [validar no `tools/list`]. Sem esse campo confirmado, o plano leva só a variação `v1`.
- Criativo não leva `status`.

## Anúncio

```json
{ "name": "...", "status": "PAUSED" }
```

O objeto do anúncio no plano tem `pai_ref` (conjunto), `criativo_ref` (criativo), `conceito`, `copy` e `midia`. `aplicar-campanha` acrescenta `adset_id` e `creative: { creative_id }`.

Cada arquivo de `midia` precisa de linha com veredito `aprovado` em `criativos/vereditos-midia.csv` (check `midia_aprovada`); com destino `whatsapp` ou `formulario_instantaneo`, também a linha `conversa`.

## Orçamento

1. `orcamento_diario_max` do teto, em centavos.
2. Divisão do perfil (`verba.divisao`): cada parte é `round(max x percentual / 100)`. Se a soma passar de `max` por arredondamento, tire 1 centavo da maior parte.
3. Cada conjunto com orçamento precisa de pelo menos `verba.minimo_diario_conjunto x 100` centavos. Parte abaixo do mínimo é cortada e o valor vai para a parte de teste.
4. Total do dia: soma das campanhas com orçamento mais os conjuntos de campanhas sem orçamento.

Exemplo do caso fictício: teto 26355; perfil `infoproduto` com 100% em teste; uma campanha com 26355 e `spend_cap` 790650; conjunto sem orçamento; um anúncio de imagem por conceito (c01, c02 e c03) e um anúncio de vídeo para o c01 e o c02, cada um com visual próprio.

## Pedido ao media-buyer

Texto para a tool Agent, com `subagent_type` igual a `trafego-meta:media-buyer`:

```
Raiz do cliente: <raiz>
Data do plano: <AAAA-MM-DD>. Cliente: <slug>. Prefixo: <prefixo>. Conta: <conta>.
Teto: orcamento_diario_max <n> centavos; orcamento_total_max <n> centavos.
Perfil: <tipo>. Leia o perfil em <caminho do perfil> (seções Estrutura, Criativos por teste, Divisão de verba).
Leia só: <raiz>/negocio/brief.yaml, <raiz>/negocio/estrategia.md, <raiz>/criativos/conceitos.md, <raiz>/criativos/copy.csv, <raiz>/criativos/politica.md, <raiz>/criativos/vereditos-midia.csv, <raiz>/trafego/perfil.yaml<, <raiz>/criativos/conversa.md><, <raiz>/trafego/auditoria.md>.
Mídia aprovada (só estes arquivos entram; um anúncio de imagem por conceito, com as proporções da mesma imagem juntas; um anúncio por gancho de vídeo; um por carrossel): <uma linha por arquivo: criativos/midia/<arquivo> | tipo <roteiro|imagem|carrossel|video_ia> | gancho <slug>>.
Destino: <destino do perfil>. Conversa: <com whatsapp ou formulario_instantaneo: "aprovada em criativos/conversa.md"; senão "não se aplica">.
Melhorias de criativo da Meta: <desligar | pode ligar>, pela linha de criativos/politica.md.
Ids: page_id <id ou PREENCHER>; pixel_id <id ou PREENCHER>.
Nomes já usados (não repita; suba a versão): <lista de registrar-objeto.mjs --listar-nomes, ou "nenhum">.
Nomes de campo: <lista do MCP, ou "use os de referencia.md em ${CLAUDE_PLUGIN_ROOT}/skills/planejar-campanha/referencia.md">. Campo da mensagem pronta do WhatsApp: <nome confirmado no MCP, ou "não confirmado">. Campo das melhorias de criativo: <nome confirmado no MCP, ou "não confirmado">.
Link de destino da oferta: <ofertas[].pagina_url>. UTM no campo url_tags: <utm>.
Devolva só o JSON do formato do seu corpo.
```
