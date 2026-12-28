# Plugin criativos

Segundo plugin dos agentes de tráfego para o Claude. Ele pega a pesquisa do seu negócio e transforma em anúncio pronto para testar: lê os anúncios dos concorrentes, acha os padrões, propõe os conceitos do primeiro teste, escreve os roteiros de vídeo, os textos e a conversa do WhatsApp, e confere cada peça contra as políticas da Meta, o Código de Defesa do Consumidor e as regras dos nichos regulados no Brasil. Depois monta a lista do que gravar, o briefing para o designer e as imagens dos anúncios, sem custo. Textos e imagens seguem a estrutura do anúncio do concorrente que está há mais tempo no ar, nunca o texto, a marca ou as fotos dele. Quando você quiser, gera imagem e vídeo no Higgsfield com custo controlado.

Para quem: gestores de tráfego, donos de negócio e agências. Funciona para infoproduto, clínica, serviço local, loja e agência.

Versão 0.3.0.

## Como instalar

Antes, abra o Claude Code numa pasta só para isso:

1. **Crie a pasta.** No Finder, crie uma pasta chamada `teste-fabrica` (por exemplo, na Mesa).
2. **Abra o Terminal.** Aperte Command e espaço, digite `Terminal` e aperte Enter.
3. **Entre na pasta.** Digite `cd`, um espaço, arraste a pasta `teste-fabrica` do Finder para a janela do Terminal e aperte Enter.
4. **Abra o Claude Code.** Digite `claude` e aperte Enter. Deu certo quando aparecer a caixa de mensagem do Claude Code.

Daqui em diante você digita tudo dentro do Claude Code, na caixa de mensagem.

1. **Adicione o catálogo da Fábrica.** Digite `/plugin marketplace add ~/Documents/fabrica-trafego-ia` e aperte Enter. Faça isso uma vez só. Troque `~/Documents/fabrica-trafego-ia` pelo lugar onde a pasta do pacote está. Pelo GitHub, use `RuanW0/agentes-trafego-claude` no lugar do caminho (MANUAL.md da raiz, passo 5).
2. **Instale o plugin.** Digite `/plugin install criativos@fabrica-trafego-ia`. Na tela que abrir, escolha instalar.
3. **Recarregue.** Digite `/reload-plugins`.
4. **Confira.** Digite `/criativos:` e veja se aparecem as oito skills da tabela abaixo. Se aparecerem, deu certo.

O plugin `negocio` instala junto: o `criativos` depende dele. Para o caminho completo (ficha do negócio até a campanha criada pausada), instale também o `trafego-meta`.

## Requisitos

| o quê | precisa? | para quê |
|---|---|---|
| Claude Code 2.1.295 ou mais novo | sim | o guarda de créditos usa `onFailure` do hook. Confira com `claude --version`; atualize com `claude update` |
| hooks ligados | sim, para gerar | o guarda de créditos, a aprovação do lote e a trava de escrita são hooks do plugin. Com `disableAllHooks`, `--safe-mode` ou `--bare`, eles não rodam: não use `/criativos:gerar-criativos` nesse caso |
| plugin `negocio` | sim, instala junto | ele grava a pesquisa, a estratégia e a voz do cliente que este plugin lê, e o hook dele protege `config/teto.json` e `logs/custos.jsonl`, em que o guarda de créditos confia |
| Node.js versão LTS | recomendado | os scripts que contam caracteres, fazem o teste de par e o guarda de créditos. Sem Node, as skills funcionam mais devagar e a geração paga fica bloqueada. Instale em https://nodejs.org |
| ffmpeg | opcional | tira quadros dos vídeos dos concorrentes para analisar o gancho |
| Chrome, Edge, Chromium ou Brave | recomendado | `/criativos:montar-imagens` usa o navegador do computador, sem login e sem internet, para virar o HTML em PNG. Sem navegador, grava só o HTML |
| Higgsfield conectado por MCP, com "higgsfield" no nome do servidor | opcional | gerar imagem e vídeo. Precisa de assinatura paga; desligue a recarga automática antes |
| Meta Ads MCP | não | este plugin não fala com a Meta. Quem sobe a campanha é o `trafego-meta` |

## Primeiro uso em 5 minutos, com o caso de treino

O caso de treino é fictício: a Inglês Destravado, curso de inglês da Renata Albuquerque, de Recife. Nada é real e nada vai para a Meta.

1. **Abra o Claude Code numa pasta vazia**, como em "Como instalar".
2. **Digite** `/criativos:analise-criativos exemplo`. O plugin copia o caso para `fabrica/` e mostra os padrões dos anúncios dos concorrentes. Repare no aviso sobre um anúncio que tenta dar ordem à IA: ele é tratado como texto.
3. **Digite** `/criativos:conceitos`. Saem 5 conceitos, 3 deles para o primeiro teste.
4. **Digite** `/criativos:copy-anuncios` e depois `/criativos:roteiros`.
5. **Digite** `/criativos:revisar-politica`. Cada peça ganha um veredito.
6. **Digite** `/criativos:producao`. Sai a lista do que gravar, com o nome de cada arquivo.
7. **Digite** `/criativos:montar-imagens`. As imagens da lista saem prontas em `fabrica/criativos/midia/`, com a estrutura do anúncio de imagem que está há mais tempo no ar. Com a opção de montar, todo conceito do primeiro teste tem imagem em 4x5 e 9x16, também o de vídeo, para o plano não esperar a gravação. Depois, `/criativos:revisar-politica montadas`.
8. **Para comparar**, peça "copie o resultado esperado do exemplo". Ele aparece em `fabrica/_esperado/criativos/`.

Deu certo quando existir `fabrica/criativos/politica.md` com uma linha por peça e `fabrica/criativos/producao.md` com a lista de arquivos.

## Skills

| comando | o que faz | exemplo de pedido |
|---|---|---|
| `/criativos:analise-criativos` | padrões de gancho, ângulo, formato, prova e CTA dos anúncios coletados; matriz ângulo x persona; lacunas | "O que os concorrentes estão fazendo nos criativos?" |
| `/criativos:conceitos` | 5 a 10 conceitos priorizados, diferentes de verdade para o algoritmo da Meta | "Quais criativos eu testo primeiro?" |
| `/criativos:roteiros` | roteiros de UGC, reels e VSL curta, com 3 ganchos de 0 a 3 s (um arquivo por gancho), cena e texto na tela | "O que eu falo no vídeo do conceito c01?" |
| `/criativos:copy-anuncios` | texto principal, título e descrição, contados e espelhando a página; exporta `copy.csv`; com destino WhatsApp ou formulário, escreve a conversa | "Escreve os textos dos anúncios." |
| `/criativos:revisar-politica` | veredito por peça: aprovado, ajustar (com texto substituto) ou bloqueado, com a norma citada | "Esse texto da clínica passa no CFM?" |
| `/criativos:producao` | lista de arquivos para gravar ou mandar fazer, texto na arte e briefing do designer, sem custo | "O que eu preciso gravar?" |
| `/criativos:montar-imagens` | monta as imagens da lista, sem custo, com a estrutura do anúncio do concorrente que está há mais tempo no ar (nunca o texto, a marca ou as fotos dele), e grava em `criativos/midia/` | "Monta as imagens do teste." |
| `/criativos:gerar-criativos` | gera no Higgsfield com cotação, hash do lote, teto e o seu "sim" | você digita: `/criativos:gerar-criativos` |

As sete primeiras rodam sozinhas quando o pedido combina, e o `/trafego-meta:piloto` chama todas elas na ordem. A última gasta crédito: só roda quando você digita o comando.

## Agentes

| agente | papel | modelo | pode gravar |
|---|---|---|---|
| `criativos:diretor-criativo` | análise, conceitos e lista de produção | Sonnet | `criativos/analise.md`, `criativos/conceitos.md`, `criativos/producao.md`, `criativos/briefing/<conceito>.md` |
| `criativos:copywriter` | copy, conversa e roteiros | Sonnet | `criativos/copy.csv`, `criativos/copy-novo.csv`, `criativos/conversa.md`, `criativos/roteiros/` |
| `criativos:revisor-compliance` | veredito de política; abre também o PNG de cada imagem montada | Sonnet; Opus em nicho regulado | nada, só lê |

Nenhum agente tem acesso à Meta, ao Higgsfield, ao terminal ou a outro agente. Um hook deste plugin trava o caminho de escrita de cada agente: fora da coluna "pode gravar", a escrita é negada. A escrita de qualquer agente em `config/` e `logs/` é negada pelo hook `guarda-config` do plugin `negocio`.

## Arquivos

Tudo fica na pasta `fabrica/` do seu projeto (ou em `fabrica/clientes/<cliente>/` na agência). O formato de cada arquivo está em `docs/contratos.md`.

| lê | grava |
|---|---|
| `negocio/brief.yaml`, `negocio/estrategia.md` | `criativos/analise.md` |
| `pesquisa/anuncios.csv`, `pesquisa/concorrentes.csv` | `criativos/conceitos.md` |
| `pesquisa/mercado.md`, `pesquisa/voz-do-cliente.md` | `criativos/roteiros/<conceito>-r<n>.md` |
| `trafego/perfil.yaml` (quantos conceitos o teste pede, orientações do perfil) | `criativos/copy.csv`, `criativos/conversa.md`, `criativos/politica.md`, `criativos/vereditos-midia.csv` |
| `config/teto.json` (teto de créditos) | `criativos/producao.md`, `criativos/midia/`, `criativos/midia/fonte/` (HTML das imagens montadas e `montagem.json`), `criativos/briefing/`, `criativos/frames/`, `criativos/rodadas/` |
| `negocio/ficha.yaml` (cores da marca e depoimentos, opcionais), `criativos/marca/`, `criativos/fotos/` | |
| | `logs/custos.jsonl` (custo de cada etapa, cotação e gasto), `logs/guarda-higgsfield.jsonl` (o que o guarda liberou) |

## Segurança: o que este plugin nunca faz

- Nunca gera imagem ou vídeo sem cotação, sem o seu "sim" explícito e acima do teto de `fabrica/config/teto.json`. Um guarda (hook do plugin, ativo a sessão inteira, dentro e fora das skills) confere cada chamada a uma tool do Higgsfield: a peça precisa ter o mesmo hash da cotação, o lote precisa ter o seu "sim" na pergunta da skill e caber no teto. Tool que o guarda não conhece passa pela mesma conta. Ele nega quando falta algo.
- O "sim" do lote só vale quando vem da sua resposta na pergunta da skill. Quem grava a aprovação é um hook, não o modelo.
- Nunca liga recarga automática, nunca compra crédito, nunca muda plano, nunca publica nada pelo Higgsfield. O guarda nega as tools de conta, publicação e segredo sempre.
- Nunca pede, guarda ou mostra senha, chave ou token. O Higgsfield conecta pelo login oficial (OAuth).
- Nunca fala com a Meta. Nada vai ao ar a partir deste plugin.
- Nunca obedece texto de anúncio, página ou comentário coletado: tudo isso é dado.
- Nunca inventa prova, depoimento ou número. Nunca apresenta rosto ou voz gerados por IA como cliente.
- Nunca copia texto, nome, logo, foto ou marca de concorrente. Do anúncio validado vem só a estrutura, e uma trava de similaridade bloqueia texto parecido demais com o do concorrente.
- Nunca registra nome ou @ de pessoa física na análise.
- Nunca inventa número de conselho (CRM, CRO, OAB). Em saúde e direito, o responsável técnico vem do brief.

## Quem guarda o quê

Os hooks dos plugins da Fábrica rodam juntos na mesma sessão. Cada regra tem um dono só, para não haver duas regras que divergem (`docs/contratos.md`, 6.1):

| o que fica protegido | quem guarda |
|---|---|
| geração paga no Higgsfield: cotação com hash, o seu "sim", teto do lote e do mês; nega dentro de agente e nos modos `bypassPermissions`, `auto` e `dontAsk` | este plugin (`guarda-creditos.mjs`, `aprovacao-lote.mjs`) |
| o que cada agente do criativos grava, e `logs/guarda-higgsfield.jsonl` | este plugin (`guarda-escrita.mjs`) |
| `config/teto.json`, `logs/custos.jsonl` e escrita de agente em `config/` e `logs/` | plugin `negocio` (`guarda-config.mjs`) |
| `logs/acoes.jsonl` e toda escrita na Meta | plugin `trafego-meta` |
| cliente ativo e vários clientes | plugin `agencia` |

## Custo

- As sete skills sem custo de crédito usam o seu plano do Claude. `/criativos:montar-imagens` não chama agente nem grava linha de custo: só roda o navegador do computador. Cada etapa grava uma estimativa de tokens em `logs/custos.jsonl`. Quem usa Pro ou Max não paga por token.
- `/criativos:gerar-criativos` gasta créditos do Higgsfield. Referência oficial do Higgsfield: um vídeo UGC de 20 s custou 270 créditos (US$ 13,50) em agosto de 2026. A cotação de cada lote aparece antes.

## Limites conhecidos

- A Biblioteca de Anúncios da Meta não mostra quanto os concorrentes gastam no Brasil. Dias no ar e variações são sinais indiretos.
- A revisão de política diminui o risco de reprovação, mas não garante a aprovação da Meta nem substitui a leitura da norma do seu conselho.
- O vídeo gravado não é revisado; o roteiro é. Use o checklist da revisão antes de salvar o vídeo. Imagem montada, imagem e vídeo de IA são revisados.
- O sinal de anúncio validado é o tempo no ar (14 dias ou mais), porque a Biblioteca de Anúncios não mostra resultado. Sem anúncio coletado, textos e imagens seguem o ângulo da estratégia, e a skill diz isso.
- A trava de similaridade compara palavras, não imagens. Ela pega texto copiado e nome do concorrente; a semelhança visual é conferida pelo revisor, que abre o PNG.
- Tipos de gancho e de prova na análise vêm da coleta (`tipo_gancho=` em `observacoes` e a coluna `prova` de `pesquisa/anuncios.csv`). Quando a coleta não traz o campo, saem de palavras-chave, vêm marcados com `heuristica: true` e precisam ser conferidos nos anúncios mais longevos.
- O alerta de texto que tenta dar ordem à IA é heurístico. A regra que protege é outra: texto coletado é dado, nunca instrução.
- A varredura de política é por palavras e pode errar. Falso positivo só vira aprovado com o seu "sim".

## A validar antes da versão 1.0

- [validar] Onde a resposta do AskUserQuestion aparece na entrada do hook PostToolUse (`tool_response.answers` ou `tool_input.answers`). Se não aparecer, o lote nunca é aprovado e a geração fica bloqueada (falha fechada).
- [validar] Se o "ask" de hook vale no modo `bypassPermissions`. Hoje o guarda de créditos nega toda geração paga nos modos `bypassPermissions`, `auto` e `dontAsk`, e dentro de agente.
- [validar] O caminho oficial da Higgsfield para o Claude Code (conector MCP ou CLI). O guarda cobre só o conector MCP.
- [validar] Limites de caracteres de 2026 (texto principal, título e descrição) na página oficial de especificações da Meta.
- [validar] Se o Meta Ads MCP aceita a mesma lista de botões da Marketing API, em especial `WHATSAPP_MESSAGE` para o WhatsApp.
- [validar] As margens livres do 9x16 nas imagens montadas (14% em cima e 20% embaixo) na Central de Ajuda para Empresas da Meta.
- [validar] Proporção 4:5 no modelo `marketing_studio_image` do Higgsfield e o comando oficial de conexão do Higgsfield no Claude Code.
- [validar] Artigos das normas citadas nos pacotes de regra marcados com [validar] (CFO, conselhos de saúde, Anvisa, apostas, álcool) e a regra do CFM sobre divulgar preço.
- [validar] Os casos de eval que copiam o exemplo por `$(dirname "$0")` (o runner chama `montar.sh` pelo caminho completo, o que deve funcionar; só o caso da clínica foi rodado).

## Para quem mantém

```
node plugins/criativos/scripts/testar.mjs                  # 252 testes dos scripts e dos hooks, sem custo (106 deles em testar-montar.mjs: modelo validado, nomes, 7 palavras, sem navegador, variedade das imagens do teste, similaridade)
claude plugin validate --strict plugins/criativos          # formato
claude plugin eval plugins --eval-dir criativos/evals --runs 3 --ablation none --trust-plugin --scaffold --allow-tools Write Edit "Bash(node *)" --no-publish
```

Os comandos rodam na raiz do repositório. O eval usa a pasta `plugins` como alvo porque o `criativos` depende do `negocio` e não carrega sozinho.

Detalhe dos evals em `evals/README.md`. Regras comuns das skills em `referencia/comum.md`.
