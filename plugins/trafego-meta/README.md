# Plugin trafego-meta

Terceiro plugin dos agentes de tráfego para o Claude. Ele liga o seu Claude Code à sua conta de anúncios da Meta, audita a conta só lendo, monta o plano de campanha a partir do seu negócio, cria tudo pausado depois que você aprova, lê os resultados e pausa tudo de uma vez quando você pedir.

Com o piloto automático, você preenche a ficha do negócio uma vez e o Claude Code faz o resto da cadeia, em 11 etapas (diagnóstico, perfil, pesquisa de mercado, anúncios dos concorrentes, análise de criativos, conceitos, copy, roteiros, revisão de política, produção com as imagens montadas e revisadas, e plano), até a campanha pronta para ser criada pausada. Falta só um gesto seu: digitar `/trafego-meta:aplicar-campanha`. Ativar continua sendo um clique seu no Gerenciador de Anúncios.

Para quem: gestores de tráfego e donos de negócio. Com vários clientes, o plugin `agencia` usa este plugin para vários clientes.

Versão 0.4.0. Precisa dos plugins `negocio` e `criativos`, que entram juntos na instalação.

## Como instalar

Se você nunca abriu um terminal, siga na ordem:

1. **Abra o terminal.** No Mac: aperte Command e espaço, digite "Terminal" e Enter. No Windows: menu Iniciar, digite "PowerShell" e Enter.
2. **Entre na pasta do seu projeto.** Digite `cd ` (com espaço), arraste a pasta do projeto para dentro da janela e aperte Enter.
3. **Abra o Claude Code.** Digite `claude` e Enter.
4. **Adicione o catálogo.** Dentro do Claude Code, digite e aperte Enter:
   ```
   /plugin marketplace add ~/Documents/fabrica-trafego-ia
   ```
   Troque `~/Documents/fabrica-trafego-ia` pelo lugar onde a pasta do pacote está. Pelo GitHub, use `RuanW0/agentes-trafego-claude` no lugar do caminho (MANUAL.md da raiz, passo 5).
5. **Instale o plugin.** Digite:
   ```
   /plugin install trafego-meta@fabrica-trafego-ia
   ```
   O Claude Code instala junto os plugins `negocio` e `criativos`.
6. **Recarregue.** Digite `/reload-plugins`.

Deu certo quando, ao digitar `/trafego-meta:`, aparece a lista das skills deste plugin.

Para atualizar depois: quem instalou pela pasta baixada baixa a pasta nova e segue "VERSÃO NOVA" do `INSTALAR.txt` (o `marketplace update` só relê a mesma pasta e não traz versão nova). Quem instalou pelo GitHub digita `/plugin marketplace update fabrica-trafego-ia` e `/reload-plugins`.

## Requisitos

| o quê | para quê | como conferir |
|---|---|---|
| Claude Code 2.1.295 ou mais novo | o guarda de dinheiro bloqueia quando falha | no terminal, `claude --version`; para atualizar, `claude update` |
| Node.js LTS | o guarda e os scripts do plugin rodam em Node | no terminal, `node --version`; para instalar, https://nodejs.org |
| Meta Ads MCP oficial (`https://mcp.facebook.com/ads`), em beta | ler a conta e criar campanhas pausadas | `/trafego-meta:conectar-meta` faz o passo a passo |
| Conta de anúncios num portfólio empresarial da Meta | o login oficial (OAuth) pede | business.facebook.com |
| Plugins `negocio` e `criativos` | o piloto chama as skills deles | vêm na instalação |

Este plugin não usa o Claude in Chrome nem o ffmpeg (quem usa são `negocio` e `criativos`). O piloto precisa do Claude in Chrome na etapa 4, porque chama `/negocio:anuncios-concorrentes`: conecte antes com `/negocio:comecar chrome`. Na etapa 10, o piloto chama `/criativos:montar-imagens`, que usa o Chrome, o Edge, o Chromium ou o Brave do computador, escondido e sem login, para montar as imagens. Sem navegador, o piloto segue e as imagens ficam como mídia que falta. O interpretador do hook é o Node, chamado direto, sem Bash, por isso funciona igual no Mac, no Linux e no Windows.

## Primeiro uso em 5 minutos, sem conta

Tudo com o caso fictício Inglês Destravado. A skill copia o caso para a pasta `exemplo-ingles-destravado/` do seu projeto e não toca na sua `fabrica/`.

1. **Veja um relatório.** Digite `/trafego-meta:relatorio exemplo`. Sai o gasto real com imposto, o custo por venda contra o teto e a decisão de cada anúncio.
2. **Veja um plano.** Digite `/trafego-meta:planejar-campanha exemplo`. Sai `exemplo-ingles-destravado/fabrica/trafego/plano.md`, com o hash na primeira linha.
3. **Ensaie a criação.** Digite `/trafego-meta:aplicar-campanha exemplo`. Ele confere o hash e o guarda e mostra as 12 chamadas que faria, todas pausadas, sem chamar a Meta.
4. **Prove o guarda.** Digite `/trafego-meta:conectar-meta conferir-guarda`. A última linha precisa dizer "Todos os N casos passaram", com N igual ao total de casos.

Se os quatro passos funcionaram, o plugin está pronto. O próximo passo com o seu negócio é `/negocio:comecar` e, depois da ficha preenchida, `/trafego-meta:piloto`.

## Skills

| comando | o que faz | exemplo de pedido |
|---|---|---|
| `/trafego-meta:conectar-meta` | passo a passo para conectar o Meta Ads MCP, confere com uma leitura e prova o guarda | "quero conectar minha conta do facebook ads" |
| `/trafego-meta:auditoria-conta` | auditoria só de leitura; grava `trafego/auditoria.md` com prioridades em reais | "onde estou perdendo dinheiro na minha conta?" |
| `/trafego-meta:piloto` | roda a cadeia inteira a partir da ficha e para no plano pronto; retoma de onde parou. Na etapa 10, monta e revisa uma imagem (4x5 e 9x16) para cada conceito do primeiro teste; o plano sai com um anúncio de imagem por conceito mesmo sem os vídeos gravados | "preenchi a ficha, pode rodar tudo" |
| `/trafego-meta:planejar-campanha` | plano com estrutura do seu tipo de negócio, orçamento dentro do teto, nomes no padrão e hash | "monta o plano da campanha do curso" |
| `/trafego-meta:aplicar-campanha` | confere o hash e cria tudo pausado; só você digita | "/trafego-meta:aplicar-campanha" |
| `/trafego-meta:conferir-campanha` | compara a campanha criada com o plano aprovado, campo por campo, só lendo; grava `trafego/conferencia.md` | "subiu certo? confere antes de eu ligar" |
| `/trafego-meta:vigiar-conta` | olha a conta agora, só lendo, e avisa de pagamento recusado, conta desativada e anúncio reprovado; grava `trafego/vigia/AAAA-MM-DD.md`. Olha quando você pede, não fica vigiando | "tem alguma coisa travando a minha conta?" |
| `/trafego-meta:relatorio` | leitura diária ou semanal, CPA real com imposto e decisão por anúncio; no modo agência, `cliente <slug>` lê um cliente sem trocar o cliente ativo | "como foi a campanha ontem?" |
| `/trafego-meta:parar-tudo` | pausa tudo pelo prefixo, com confirmação; só você digita | "/trafego-meta:parar-tudo" |
| `/trafego-meta:gerenciador` | curso do Gerenciador de Anúncios em 6 aulas e o passo a passo de cada gesto seu (`ativar`, `limite`, `regra`, `pausar`, `midia`, `csv`, `ids`, `categoria`); só explica | "nunca criei campanha", "como eu ativo?" |

`aplicar-campanha` e `parar-tudo` só rodam quando você digita o comando. O Claude não chama essas duas sozinho, e o piloto também não.

## Agentes

| agente | papel | modelo | o que pode usar |
|---|---|---|---|
| `trafego-meta:media-buyer` | propõe campanha, conjuntos, anúncios e divisão de verba | Opus | só leitura de arquivos |
| `trafego-meta:analista` | decide matar, variar, manter ou escalar por anúncio | Opus | só leitura de arquivos |
| `trafego-meta:conferente` | compara o plano aprovado com o que foi criado, campo por campo | Sonnet | só leitura de arquivos |
| `trafego-meta:vigia` | transforma a leitura da conta em alertas, com onde você resolve cada um | Sonnet | só leitura de arquivos |

Nenhum agente tem acesso às tools de escrita da Meta. As skills usam Sonnet. O media buyer e o analista usam Opus porque decidem sobre dinheiro; o conferente e o vigia só comparam e avisam, e usam Sonnet.

## Perfis de negócio

O plano muda com o jeito que o seu cliente compra. Você não escolhe o perfil: ele sai da ficha.

| perfil | para quem | o que muda |
|---|---|---|
| venda direta de produto digital (`infoproduto`) | curso gravado, produto digital na Cakto, Hotmart, Kiwify | vendas no site, evento de compra |
| serviço com conversa no WhatsApp (`servico-local-whatsapp`) | clínica, estética, advocacia, prestador de serviço | conversa no WhatsApp, raio, cuidado com conselho profissional |
| loja online (`ecommerce`) | Shopify, Nuvemshop | vendas com catálogo |
| loja física (`negocio-local-loja`) | loja de rua, restaurante, academia | mensagem e visita, raio pequeno |
| venda para empresas (`b2b-lead`) | serviço e software para empresas | formulário com qualificação |
| lançamento (`lancamento`) | curso que abre e fecha turma | captação de lista e aquecimento |

Os perfis ficam em `perfis/`. Cada um define objetivo, evento de otimização, estrutura, número de criativos por teste, divisão de verba, critérios de decisão e o que medir antes de escalar.

## Segurança: o que o plugin nunca faz

- Nunca ativa anúncio, conjunto ou campanha. Tudo nasce pausado (`PAUSED`).
- Nunca pede, guarda ou mostra token. A conexão é pelo login oficial da Meta.
- Nunca cria nada fora do plano que você aprovou pelo hash.
- Nunca passa do teto de `fabrica/config/teto.json`, que você confirmou no diagnóstico.
- Nunca apaga nem arquiva. Nunca muda orçamento, público, lance ou texto de nada que já existe: só pausa.
- Nunca mexe em público personalizado ou semelhante (dado pessoal), Pixel, eventos ou catálogo.
- Nunca cria na Meta sem o seu Yes. O guarda pede a sua confirmação em cada objeto, com o cliente, a conta, o nome e a verba, mesmo que você tenha liberado as tools da Meta antes. Com o Claude Code num modo que não pergunta (`bypassPermissions`, `auto`, `dontAsk`), ele nega.
- Subagente não escreve na Meta.

Quem garante isso são dois guardas em `hooks/hooks.json`. O guarda de dinheiro (`scripts/guarda-meta.mjs`) roda antes de toda tool do Meta Ads MCP (nome com `__ads_`) e é o único dono das regras de escrita na Meta: os hooks dos plugins `negocio`, `criativos` e `agencia` não repetem essas regras. Leitura conhecida (lista oficial em `scripts/tools-meta.json`) segue sem log. As tools `ads_studio_*` do Higgsfield também começam com `ads_`: quando o servidor tem `higgsfield` no nome, o guarda de dinheiro sai calado e quem decide é o guarda de créditos do plugin `criativos`. O resto é escrita: ele pede o seu Yes (`ask`) só na criação que está no plano, com o cliente e a conta no texto do pedido, deixa seguir só a pausa de objeto que a fábrica criou, e nega quando:

| regra | nega quando |
|---|---|
| `ativar` | é a tool de ativar, ou qualquer valor do pedido, em qualquer nível, é `ACTIVE` |
| `apagar` | é tool de apagar, ou o pedido traz `DELETED` ou `ARCHIVED` |
| `so_pausar` | um update que não é só id e `status: PAUSED` (orçamento, `spend_cap`, `enabled`, público, lance, data, texto, campos em texto JSON) |
| `publico_personalizado` | qualquer tool de público personalizado ou semelhante (`custom_audience`, `audience_users`, `lookalike` no nome; sobe e-mail e telefone) |
| `pixel_ou_catalogo` | tool de escrita de Pixel, evento ou catálogo |
| `tool_desconhecida` | tool de escrita que o plugin não conhece (inclui impulsionar post) |
| `modo_sem_humano` | o Claude Code está em `bypassPermissions`, `auto` ou `dontAsk` |
| `sem_pausado` | uma criação não vem com `status: PAUSED` (criativo não tem status) |
| `acima_do_teto` | orçamento ou limite de gasto acima do teto, ou que não é inteiro em centavos |
| `conta_errada` | a conta do pedido não é a do teto |
| `fora_do_plano` | o objeto não está no plano, o plano mudou depois do hash, ou o pedido difere do plano (inclusive id que não é número, link ou criativo que não estão no plano) |
| `teto_ausente` | o teto falta, não está em centavos ou não foi confirmado (pausa não precisa de teto) |
| `subagente` | o pedido veio de dentro de um subagente |
| `canario` | o pedido de teste do aplicar-campanha, que prova que o guarda está rodando |
| `entrada_ilegivel` | o guarda não conseguiu ler o pedido, ou o pedido veio como lista ou texto em vez de campos |

Se o guarda de dinheiro quebrar, ficar sem Node ou estourar o tempo, a chamada é bloqueada (`onFailure: block`). Como o matcher pega toda tool com `__ads_` no nome, sem Node a leitura da Meta e o Ads Studio do Higgsfield também param: instale o Node antes (`/trafego-meta:conectar-meta` confere). Cada pedido de escrita vira uma linha em `fabrica/logs/acoes.jsonl`; leitura e Higgsfield não entram no log. O log não guarda dado pessoal: em pedido de público personalizado ou semelhante, a entrada inteira sai do log, e em qualquer pedido o e-mail e o telefone (10 a 13 dígitos) viram `<removido>`, inclusive dentro de texto em JSON.

Com o plugin `agencia`, o pedido de confirmação mostra o cliente ativo e a conta do teto dele. O guarda da agência só nega quando o cliente ativo não bate com o teto; ele não pede um segundo Yes.

O guarda de arquivos (`scripts/guarda-arquivos.mjs`) roda antes de gravar arquivo ou de rodar comando no terminal. Ele tem uma regra só: nega escrita em `logs/acoes.jsonl`, por arquivo ou num comando que cita o arquivo, porque só o guarda de dinheiro escreve nesse log. Se ele falhar, a escrita segue (`onFailure: continue`): sem Node, o guarda de dinheiro já bloqueia toda escrita na Meta.

O teto (`config/teto.json`) e `logs/custos.jsonl` são do hook `guarda-config` do plugin `negocio`, que vem junto na instalação: ele pede o seu Yes, com os valores em reais, antes de gravar o teto. Assim o "sim" do teto é um clique seu, não um campo que o modelo grava.

Os guardas não rodam se você desligar os hooks (`disableAllHooks`, `--safe-mode`, `--bare`). Por isso `/trafego-meta:aplicar-campanha` faz um pedido de teste (canário) antes de criar: se o guarda não bloquear, ele se recusa. Para uma proteção que vale mesmo sem os hooks, ponha o limite de gastos da conta no Gerenciador (o aplicar mostra o passo a passo).

## Arquivos que o plugin lê e grava

Na pasta `fabrica/` do seu projeto (formato completo em `docs/contratos.md` do repositório):

| arquivo | quem grava |
|---|---|
| `trafego/perfil.yaml` | piloto e planejar-campanha |
| `trafego/auditoria.md` | auditoria-conta |
| `trafego/plano.json`, `trafego/plano.md` | planejar-campanha |
| `trafego/insights/AAAA-MM-DD.json`, `trafego/relatorios/` | relatorio (e auditoria-conta, quando lê CSV) |
| `trafego/conferencia.md` | conferir-campanha |
| `trafego/vigia/AAAA-MM-DD.md` | vigiar-conta |
| `logs/objetos.jsonl` | aplicar-campanha |
| `logs/acoes.jsonl` | só o guarda de dinheiro (o guarda de arquivos nega qualquer outra escrita) |
| `logs/custos.jsonl` | toda skill que chama agente |
| `logs/piloto.json` | piloto |

O plugin lê também `negocio/` e `criativos/`, gravados pelos plugins `negocio` e `criativos` (inclusive `criativos/vereditos-midia.csv`, com o veredito, o gancho e a origem de cada arquivo de mídia; a imagem montada só entra no plano depois de aprovada, e a pasta `criativos/midia/fonte/` nunca entra; e `criativos/conversa.md`, com a mensagem pronta do WhatsApp), e `config/teto.json`, gravado pelo diagnóstico com o seu Yes no pedido do `guarda-config` do plugin `negocio`.

## Limites conhecidos

- O Meta Ads MCP está em beta e nem toda conta está liberada. Fora do beta, leia com CSV exportado do Gerenciador (`/trafego-meta:relatorio csv <arquivo>`) e crie à mão seguindo o `plano.md`.
- A documentação do MCP não traz tool de upload de mídia. Na primeira aplicação, você sobe as imagens e vídeos na biblioteca de mídia do Gerenciador e a skill acha pelo nome.
- O guarda reconhece tools com `__ads_` no nome, como as do MCP oficial, com qualquer nome de servidor. MCP de terceiros (como o Pipeboard) usa outros nomes e não passa pelo guarda: não use para escrever com este plugin.
- As liberações de leitura das skills valem só para o servidor chamado `meta-ads`. Com outro nome, ou ligado como conector do claude.ai, o Claude Code pede permissão em cada leitura; `/trafego-meta:conectar-meta` ensina a trocar.
- O guarda pede o seu Yes a cada objeto criado. Responda Yes só quando o nome e a verba batem com o plano.
- Mudança de orçamento, retargeting com público personalizado, Pixel e catálogo ficam fora da versão 0.1.
- O teto vale por objeto: dois planos ativos ao mesmo tempo somam. O aplicar avisa quando a soma passa do teto.
- Custo das etapas: o plugin soma tokens por modelo; o valor em dólar fica vazio até a tabela de preços ser conferida.

### [validar]

- Nomes exatos e campos das tools do Meta Ads MCP (`ads_create_campaign`, `ads_create_ad_set`, `ads_create_creative`, `ads_create_ad`, `ads_update_entity`, `ads_get_ad_entities`, `ads_get_ad_images`), conferidos no `tools/list` da sua conta.
- Se o MCP aceita orçamento na campanha (Advantage+) ou só no conjunto.
- Combinações de objetivo e destino para WhatsApp, loja física e formulário instantâneo nos perfis.
- Se `ads_update_entity` pede `entity_type` além do id e do status (o guarda aceita `campaign`, `adset`, `ad_set` ou `ad`).
- Se `ads_create_campaign` aceita `spend_cap` e o criativo aceita `asset_feed_spec` (opções de texto); valor `WHATSAPP_MESSAGE` do botão.
- Se o `ask` do hook pede confirmação em `auto` (a documentação diz que sim) e em `bypassPermissions` (por isso o guarda nega nesses modos).
- Onde configurar as regras do servidor do Ads MCP que a Meta anunciou em 16/07/2026.
- Base do repasse de 12,15% na fatura (sobre o valor pago ou somado à mídia) e o fator em conta pós-paga.
- Caminhos de menu do Gerenciador citados nas skills (biblioteca de mídia, exportar CSV, Integrações comerciais) e nas aulas e tarefas do `/trafego-meta:gerenciador`, conferidos com print datado.
- Se a Meta exige a categoria especial (moradia, emprego, produtos financeiros) para anúncio veiculado no Brasil, e os nomes `HOUSING`, `EMPLOYMENT` e `FINANCIAL_PRODUCTS_SERVICES` no `tools/list` do Meta Ads MCP; raio mínimo de 25 km.

## Para quem desenvolve

```
node plugins/trafego-meta/scripts/testar-guarda.mjs                 # 122 casos: guardas (um negócio e agência), lista oficial de tools e plano com imagens montadas (testar-piloto.mjs), sem conta
node plugins/trafego-meta/scripts/testar-insights.mjs               # leitor de CSV: formato PT-BR, frequência, caixa
node plugins/trafego-meta/scripts/conferir-plano.mjs <raiz>          # checks e hash de um plano (só lê)
node plugins/trafego-meta/scripts/gravar-plano.mjs <raiz>            # grava checks, totais e hash (só planejar-campanha)
node plugins/trafego-meta/scripts/simular-aplicacao.mjs <raiz>       # ensaio de aplicação contra o guarda
claude plugin validate --strict plugins/trafego-meta
claude plugin eval plugins --eval-dir trafego-meta/evals --scaffold --allow-tools Write Edit "Bash(node *)" "Bash(claude --version)" --no-publish
```

Os evals rodam com `plugins` como alvo porque o `trafego-meta` só carrega com `negocio` e `criativos` (detalhes em `evals/LEIA.md`). Para testar à mão: `claude --plugin-dir ./plugins`.

### Rodar o piloto sem interação (curso ou CI)

No modo `claude -p` ninguém responde aos pedidos de confirmação. Cada pergunta do piloto encerra a execução, e o pedido de Yes de um hook (`ask`) vira recusa. Por isso, prepare duas coisas antes.

1. **Confirme o teto numa sessão interativa.** Na pasta do projeto, digite `claude`, depois `/negocio:diagnostico`. Responda "sim" ao resumo e ao teto, e clique Yes no pedido do hook `guarda-config`, que mostra os valores em reais. Deu certo quando `fabrica/config/teto.json` existe com `"confirmado_por_humano": true`. Sem isso, o diagnóstico tenta gravar o teto no `-p`, o hook recusa e o piloto para na etapa 1. Em teste com caso fictício, copie um teto já confirmado (como o de `exemplos/ingles-destravado/fabrica/config/teto.json`).
2. **Conecte o Claude in Chrome.** A etapa 4 lê a Biblioteca de Anúncios pelo Chrome, num perfil sem login (`/negocio:comecar chrome` mostra o passo a passo). Sem o Chrome, sem uma tool `__ads_library_search` e sem `pesquisa/fontes/apify-*.json`, o piloto avisa antes de começar e para na etapa 4.

Depois, rode da pasta do projeto, com o caminho dos plugins no lugar de `<repo>`:

```
claude -p "/trafego-meta:piloto" \
  --plugin-dir <repo>/plugins/negocio --plugin-dir <repo>/plugins/criativos --plugin-dir <repo>/plugins/trafego-meta \
  --permission-mode acceptEdits \
  --allowedTools Read Glob Grep Skill Agent Write Edit "Bash(node *)" WebSearch WebFetch AskUserQuestion TodoWrite \
  --max-budget-usd 25 \
  --output-format json > run1.json
```

| opção | por quê |
|---|---|
| `--allowedTools` | as tools que as skills da cadeia usam. Sem `Skill`, o piloto não chama as etapas; sem `Agent`, a pesquisa não roda os agentes; sem `WebSearch` e `WebFetch`, a pesquisa de mercado não acha concorrentes |
| `--permission-mode acceptEdits` | grava os arquivos da `fabrica/` sem perguntar. Não use `bypassPermissions` nem `auto`: o guarda de dinheiro nega nesses modos, e o `ask` do teto não teria quem respondesse |
| `--max-budget-usd` | limite de gasto do modelo nesta execução. No teste de 2026-11-03, a cadeia até a etapa 4 gastou de US$ 7 a 13 |
| `--output-format json` | guarda a resposta e o custo num arquivo, para conferir depois |

Quando o piloto parar numa pergunta, responda na mesma conversa com `--continue` e as mesmas opções, por exemplo `claude -p --continue "sim" --plugin-dir ... > run2.json`. O estado fica em `fabrica/logs/piloto.json`: confira com `node <repo>/plugins/trafego-meta/skills/piloto/scripts/estado.mjs conferir fabrica`. Se uma etapa parar, não grave nem apague a saída dela à mão para forçar a passagem: o plano sairia de uma pesquisa que não aconteceu.
