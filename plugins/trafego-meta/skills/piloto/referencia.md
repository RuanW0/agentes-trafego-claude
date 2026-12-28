# Referência do piloto

## Etapas, na ordem

| ordem | etapa | skill chamada | tempo médio [validar] | para e pergunta quando |
|---|---|---|---|---|
| 1 | `diagnostico` | `negocio:diagnostico` | 5 a 15 min | falta campo obrigatório da ficha; confirmar o teto em reais |
| 2 | `perfil` | o próprio piloto (`estado.mjs perfil`) | segundos | `tipo_negocio` é `null` |
| 3 | `pesquisa-mercado` | `negocio:pesquisa-mercado` | 15 a 30 min | menos de 5 concorrentes achados |
| 4 | `anuncios-concorrentes` | `negocio:anuncios-concorrentes` | 10 a 20 min | sem Claude in Chrome, sem `ads_library_search` e sem dataset do Apify, pede o Chrome; com menos de 10 anúncios, sugere `/negocio:anuncios-apify` (pago, só você digita) |
| 5 | `analise-criativos` | `criativos:analise-criativos` | 3 a 8 min | não para |
| 6 | `conceitos` | `criativos:conceitos` | 2 a 5 min | não para |
| 7 | `copy-anuncios` | `criativos:copy-anuncios` | 2 a 5 min | não para |
| 8 | `roteiros` | `criativos:roteiros` | 3 a 8 min | não para |
| 9 | `revisar-politica` | `criativos:revisar-politica` | 2 a 5 min | menos copy aprovada que `criativos.copies_aprovadas_min` do perfil |
| 10 | `producao` | `criativos:producao`, `criativos:montar-imagens` e `criativos:revisar-politica montadas`, nessa ordem | 4 a 10 min | não para; as imagens são montadas sem gasto a partir do anúncio do concorrente há mais tempo no ar e revisadas prontas; sem navegador, ficam como mídia que falta |
| 11 | `planejar-campanha` | `trafego-meta:planejar-campanha` | 3 a 6 min | nenhuma mídia aprovada (com uma imagem aprovada já sai; vídeo sem arquivo fica em "Mídia que falta"); falta conta no teto; faltam os ids da Página e do Pixel (Meta não conectada) |

Entradas e saídas de cada etapa: docs/contratos.md, 4.14.1. O script `scripts/estado.mjs` traz a mesma tabela e calcula os sha256 pela regra 4.14.3. Em resumo, o que mudou da versão com 10 etapas:

- `roteiros` lê também o brief.
- `revisar-politica` lê também `criativos/conversa.md` (se existir) e `trafego/perfil.yaml`, e grava também `criativos/vereditos-midia.csv`.
- `copy-anuncios` grava também `criativos/conversa.md` quando o destino do perfil é `whatsapp` ou `formulario_instantaneo`.
- `producao` lê conceitos, copy, roteiros, política, `vereditos-midia.csv` e brief, e grava `criativos/producao.md` e `criativos/briefing/`.
- `planejar-campanha` lê também `criativos/vereditos-midia.csv` e `criativos/conversa.md` (se existir).
- `producao` chama também `criativos:montar-imagens` e `criativos:revisar-politica montadas`; lê também `pesquisa/anuncios.csv`, `criativos/marca/` e `criativos/fotos/` (se existirem) e grava também `criativos/midia/` e `criativos/midia/fonte/`. O campo `skills` do `conferir` traz as três skills, na ordem.
- O sha256 de `criativos/vereditos-midia.csv` ignora as linhas `pendente`: a produção só acrescenta linhas `pendente`, e sem essa regra a revisão ficaria com a saída editada. Na saída de `revisar-politica` e na entrada de `producao`, ignora também as linhas de origem `montada`, que a própria etapa 10 grava e revisa; na entrada de `planejar-campanha`, elas contam.
- `logs/piloto.json` de antes, sem a etapa `producao`: o script acrescenta a etapa como `pendente` e devolve o id em `etapas_acrescentadas`.

## Como retoma

1. O script compara o sha256 de cada entrada com o que foi gravado na última vez que a etapa rodou. Igual e saída válida: em dia.
2. Etapa sem registro com saída válida (o aluno rodou a skill à mão): em dia; o piloto marca `pulada`.
3. Saída editada pelo aluno que passa no contrato: aceita; as etapas que leem esse arquivo ficam fora de dia.
4. Saída que não passa no contrato: o piloto para e mostra o problema.
5. `refazer <etapa>`: a etapa e todas as que dependem dela voltam a `pendente`. Dependências, por arquivo:
   - `diagnostico` → todas.
   - `pesquisa-mercado` → `anuncios-concorrentes`, `analise-criativos`, `conceitos`, `copy-anuncios`, `roteiros`, `revisar-politica`, `producao`, `planejar-campanha`.
   - `conceitos` → `copy-anuncios`, `roteiros`, `revisar-politica`, `producao`, `planejar-campanha`.
   - `copy-anuncios` → `revisar-politica`, `producao`, `planejar-campanha`.
   - `revisar-politica` → `producao`, `planejar-campanha`.
   - `anuncios-concorrentes` → `analise-criativos`, `conceitos`, `copy-anuncios`, `roteiros`, `revisar-politica`, `producao`, `planejar-campanha`.
   - `producao` → `planejar-campanha` (as imagens montadas são entrada do plano).
6. Sessão que caiu no meio deixa a etapa `em_andamento`; ela roda de novo.

## Quando o piloto para

| situação | pergunta ao aluno | como segue |
|---|---|---|
| teto à espera de confirmação | a skill de diagnóstico mostra o teto em reais e pede "sim" | sem "sim", nada de escrita na Meta; o plano não sai |
| Claude in Chrome que falta na etapa 4 | o piloto avisa antes de começar (passo 3) e, na etapa 4, mostra os passos para conectar | o aluno conecta e digita `/trafego-meta:piloto`; o piloto continua da etapa 4. Sem Chrome, o piloto não grava a coleta no lugar da skill |
| menos de 5 concorrentes | "Você conhece mais algum concorrente? Pode ser o nome ou o @ da empresa." | a resposta volta para `negocio:pesquisa-mercado` |
| copy aprovada abaixo do mínimo | a própria `criativos:revisar-politica` pergunta se usa os textos substitutos | o piloto só repassa a resposta do aluno para a skill |
| mídia que falta | o `plano.md` lista, em "Mídia que falta", as linhas de `criativos/vereditos-midia.csv` sem arquivo, com os nomes exatos. Com uma imagem aprovada, o plano já sai; sem nenhuma mídia aprovada, para | o aluno grava os vídeos (ou instala o Chrome para montar as imagens, ou digita `/criativos:gerar-criativos`, pago), salva em `criativos/midia/` e digita `/trafego-meta:piloto` |
| mídia sem veredito `aprovado` | o `plano.md` diz, em "Antes de aprovar", qual arquivo ainda está `pendente` | o aluno digita `/criativos:revisar-politica <arquivo>` e depois `/trafego-meta:piloto` |
| falta conta no teto | "Qual é o id da sua conta de anúncios (act_...)?" | o aluno escreve na ficha e o diagnóstico regrava o teto |
| faltam ids da Meta | "Para terminar o plano, conecte sua conta: digite /trafego-meta:conectar-meta e depois /trafego-meta:piloto. Leva 5 minutos." | o piloto refaz só `planejar-campanha` |

## O que cada skill devolve quando chamada com `piloto`

Três coisas, e o piloto usa as três: arquivos gravados, resumo de até 3 linhas, pendências (perguntas). A skill também grava a linha de custo em `logs/custos.jsonl` com o `etapa`.

## Custo

- O script soma `logs/custos.jsonl` por modelo (`haiku`, `sonnet`, `opus`), em tokens, a partir de uma data: `retomado_em` (esta execução) e `iniciado_em` (desde o começo). `estado.mjs iniciar` grava `retomado_em` a cada execução.
- Valor em dólar: a versão 0.1 não traz tabela de preço; o campo `valor` fica `null` [validar preços na página oficial da Anthropic antes de incluir].
- Quem usa assinatura Pro ou Max não paga por token; o número serve para ver qual etapa pesa mais.
