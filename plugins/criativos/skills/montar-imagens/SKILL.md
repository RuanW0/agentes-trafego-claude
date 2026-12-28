---
description: Monta sozinho, sem custo, as imagens de anúncio que /criativos:producao listou e grava em criativos/midia/ com o nome exato que o plano procura. Cada imagem copia a estrutura do anúncio do concorrente que está há mais tempo no ar no mesmo ângulo ou tipo de gancho (gancho, ordem, formato e hierarquia), nunca o texto, o nome, o logo, as fotos ou a marca dele. O texto na arte sai da copy aprovada, com até 7 palavras, a linha de apoio do título e o selo do botão. Usa o Chrome, o Edge, o Chromium ou o Brave do computador, sem login e sem internet. Sem navegador, grava o HTML para você abrir. Use quando o aluno pedir "monta as imagens", "faz a arte", "imagem do anúncio", "criativo estático", "post-it", "imagem com depoimento", "make the ad images", "static ads".
when_to_use: Depois de /criativos:producao, antes da revisão das imagens prontas. O /trafego-meta:piloto chama na etapa de produção.
argument-hint: "[piloto | c03 | c03-4x5-1.png | refazer c03-4x5-1.png [arte=\"texto novo\"]]"
allowed-tools: Read, Grep, Glob, Bash(node --version), Bash(node "${CLAUDE_SKILL_DIR}/scripts/montar.mjs" *), Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/modelos.mjs" *), Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/similaridade.mjs" *), Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/conferir.mjs" *)
---

# Montar as imagens

Objetivo: transformar cada imagem e cada cartão de carrossel de `criativos/producao.md` num PNG pronto para revisar, a partir de um anúncio que o mercado já validou. No primeiro teste, todo conceito tem imagem em 4x5 e 9x16, também o de vídeo, para o plano rodar sem esperar a gravação.

Esta skill não gasta crédito e não chama o Higgsfield. Não usa o Claude in Chrome: abre o navegador do computador num perfil novo e vazio, sem conta, e fecha no fim.

Antes de tudo, leia [${CLAUDE_PLUGIN_ROOT}/referencia/comum.md](${CLAUDE_PLUGIN_ROOT}/referencia/comum.md) uma vez na sessão.

## Quando usar

- Depois de `/criativos:producao`, que lista os nomes dos arquivos.
- Quando o aluno não tem designer e quer as imagens agora.
- O `/trafego-meta:piloto` chama esta skill com `piloto` na etapa 10, logo depois da produção.

## Entradas

| arquivo | obrigatório | se faltar |
|---|---|---|
| `criativos/producao.md` | sim | pare: "Digite /criativos:producao." |
| `criativos/conceitos.md` e `criativos/copy.csv` com veredito | sim | pare: "Digite /criativos:copy-anuncios e depois /criativos:revisar-politica." |
| `pesquisa/anuncios.csv` | não | sem anúncio coletado, a imagem segue o ângulo da estratégia, e a skill diz isso |
| `negocio/brief.yaml` | sim | pare: "Digite /negocio:diagnostico." |
| `negocio/ficha.yaml` (bloco `marca`, com as cores, e bloco `depoimentos`, com `autorizado: sim` e, se houver, `foto`) | não | cores neutras; sem depoimento na arte |
| `criativos/marca/logo.png` (ou `.jpg`, `.svg`) | não | o nome do negócio no lugar do logo |
| `criativos/fotos/` (fotos do aluno, do produto ou da equipe; `c03-*.jpg` vale só para o c03) | não | layout sem foto |

Argumentos: `piloto`; ids de conceito (`c03`); nomes de arquivo (`c03-4x5-1.png`); `refazer <arquivos>` para montar de novo por cima de um arquivo que já existe; `refazer <arquivo> arte="<texto novo>"` para usar o texto do `ajustar` da revisão.

## Passos

1. Ache a raiz do cliente (comum.md, seção 1). Confira as entradas.
2. Rode `node "${CLAUDE_SKILL_DIR}/scripts/montar.mjs" --raiz <raiz>` e acrescente, conforme o pedido: `--ids c03,c05`, `--arquivos c03-4x5-1.png` ou `--refazer c03-4x5-1.png`. Com `arte="<texto novo>"`, use `--arquivos <arquivo> --arte "<texto novo>"` (um arquivo só). Só com o "sim" do aluno, acrescente `--incluir-ia` para montar também as linhas que a produção marcou para o Higgsfield.
3. O script faz tudo, peça por peça (detalhe em [referencia.md](referencia.md)):
   - escolhe o anúncio validado: formato imagem ou carrossel, mesmo ângulo ou tipo de gancho, 14 dias ou mais no ar, o que está há mais tempo no ar. Grava `modelo_de` (id, concorrente, dias no ar);
   - escolhe o layout pela estrutura desse anúncio e o tratamento (fundo escuro, claro ou na cor viva da marca). As imagens de conceitos diferentes do mesmo teste saem com layout e tratamento diferentes: a Meta junta peças parecidas e trata como uma só. Quando o layout do modelo já está em outra imagem do teste, usa o anúncio validado seguinte ou outro tipo de layout, e diz isso em `motivo_layout`;
   - tira o texto da copy aprovada ou da tela do gancho do roteiro aprovado (até 7 palavras na frase principal), a linha de apoio, o contexto do nicho, de 2 a 4 benefícios reais do brief que a copy também diz, preço, parcelas e garantia, e o selo do botão;
   - preenche a área toda, sem buraco: o tamanho da letra sai da altura de cada bloco;
   - passa o texto na trava de similaridade contra os anúncios coletados. Texto parecido demais não vira imagem;
   - grava o HTML em `criativos/midia/fonte/<nome>.html` e o PNG em `criativos/midia/<nome>.png`;
   - registra cada imagem nova em `criativos/vereditos-midia.csv` como `pendente`, origem `montada`, pelo `vereditos.mjs`.
4. Leia a saída. Para cada peça, `situacao`:
   - `montada` ou `em_dia`: pronta para a revisão;
   - `so_html`: não achou navegador. Mostre ao aluno o texto de `como_instalar` e diga que o HTML pode ser aberto no navegador que ele tiver;
   - `bloqueada`: texto parecido com o do concorrente, nome ou método dele no texto, ou HTML editado com mais de 7 palavras na frase principal. Mostre o `motivo`. Se for texto do concorrente, diga: "Peça um texto novo em /criativos:copy-anuncios <conceito> e monte de novo." A imagem anterior, se havia, continua como estava;
   - `pulada`: mostre o `motivo` (arquivo que já existia, conceito sem copy aprovada, linha de IA).
   - Imagem do primeiro teste que falta em `producao.md` (lista antiga, de antes da imagem para todo conceito): a skill monta do mesmo jeito e deixa a pendência para rodar `/criativos:producao` de novo.
5. Mostre as `pendencias` em palavras simples. As que falam de autorização (foto, depoimento) viram pergunta ao aluno fora do piloto.
6. Mostre a saída. Esta skill não chama agente e não grava linha de custo.

## Pronto quando

- Cada imagem e cada cartão de `producao.md` tem PNG em `criativos/midia/` ou está na lista com o motivo (sem navegador, bloqueada, pulada).
- Cada PNG novo tem linha `pendente`, origem `montada`, em `criativos/vereditos-midia.csv`.
- `criativos/midia/fonte/montagem.json` diz, por peça, o modelo usado, o layout, o tratamento e o texto que foi para a arte.
- Nenhuma imagem de outro conceito do mesmo teste tem o mesmo layout e o mesmo tratamento.

## Saída

- `criativos/midia/<conceito>-<proporcao>-<n>.png`: 1080x1350 no 4x5, 1080x1920 no 9x16 (14% de cima e 20% de baixo sem texto, por causa da interface do Stories e do Reels), 1080x1080 no 1x1.
- `criativos/midia/fonte/<nome>.html`: a fonte de cada imagem, para editar o texto ou a cor e montar de novo.
- `criativos/midia/fonte/montagem.json`: modelo, layout, tratamento e texto de cada peça.
- Linhas novas em `criativos/vereditos-midia.csv`.
- Mensagem ao aluno: uma tabela (arquivo, layout, tratamento, anúncio que serviu de modelo e há quantos dias está no ar, texto na arte), as pendências e o próximo passo: "As imagens ficam pendentes até a revisão. Digite /criativos:revisar-politica montadas."

No modo piloto, use os três blocos de comum.md, seção 7.

## Guardrails

- Copia a estrutura, nunca o texto, o nome, o logo, as fotos ou a marca do concorrente. Nenhum arquivo do concorrente entra na imagem.
- Texto na arte só da copy aprovada ou do texto na tela do roteiro aprovado. Benefício, preço, parcela e garantia só do brief, quando a copy aprovada também diz. Nada inventado.
- Depoimento só com depoimento real escrito na ficha, com `autorizado: sim`. A foto do depoimento é só a que ele cita. Fala de cliente de concorrente nunca.
- Nicho de saúde regulado: sem antes e depois, e o nome e o registro do responsável técnico no rodapé.
- Foto de pessoa só do aluno, com autorização de quem aparece.
- Nada vai para a Meta daqui. A imagem fica pendente até a revisão, e o plano só usa imagem aprovada.

## Exemplos de pedido do aluno

- "Monta as imagens do primeiro teste."
- "Não tenho designer. Faz a arte do c03."
- "/criativos:montar-imagens refazer c03-4x5-1.png"

## Referência

- [referencia.md](referencia.md): como escolhe o modelo, os 7 layouts, o texto na arte, a trava de similaridade e o que fazer sem navegador.
