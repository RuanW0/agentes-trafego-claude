# Produção dos criativos

Gerado por criativos:producao em AAAA-MM-DD.
Caso fictício: <nome do negócio>.   <- só quando o brief tem caso_ficticio: true

Resumo: <N> arquivos esperados: <V> vídeos para gravar, <I> imagens, <C> cartões de carrossel. <M> montados por /criativos:montar-imagens (grátis). <F> gerados com IA (pago, só com /criativos:gerar-criativos).

## Arquivos esperados

| arquivo | conceito | origem | fonte | peca | proporcao | texto na arte |
|---|---|---|---|---|---|---|
| c01-9x16-1.mp4 | c01 | gravacao | c01-r1 gancho 1 | video | 9x16 | <texto na tela do gancho> |
| c01-4x5-1.mp4 | c01 | gravacao | c01-r1 gancho 1 | video | 4x5 | <o mesmo, no recorte> |
| c01-4x5-7.png | c01 | montada | c01-v1 | imagem | 4x5 | <até 7 palavras, da tela de um gancho do roteiro aprovado ou da copy aprovada> |
| c01-9x16-7.png | c01 | montada | c01-v1 | imagem | 9x16 | <o mesmo texto> |
| c03-4x5-1.png | c03 | montada | c03-v1 | imagem | 4x5 | <até 7 palavras, do texto aprovado> |

<!-- origem: gravacao (o aluno grava pelo roteiro), montada (/criativos:montar-imagens, grátis, com a estrutura do anúncio validado do concorrente), designer (alguém faz a arte), ia (/criativos:gerar-criativos, pago). Com montada, todo conceito do primeiro teste tem imagem em 4x5 e 9x16, também o de vídeo (número depois dos vídeos, como c01-4x5-7.png): o plano roda com as imagens sem esperar a gravação. -->

## Carrosséis

<só quando houver conceito em carrossel; um bloco por cartão>

### c05-1x1-1.png

- Texto do cartão: <até 7 palavras>
- O que aparece: <produto, cena ou número>

## Como entregar

1. Grave ou faça cada arquivo da tabela e salve em `criativos/midia/` com o nome exato da coluna `arquivo`.
2. Vídeo: grave em 9x16 com o que importa no centro; o 4x5 é recorte do mesmo vídeo. Legenda completa.
3. Imagem montada: digite `/criativos:montar-imagens` e depois `/criativos:revisar-politica montadas`. Imagem e vídeo de IA ficam `pendente` até você digitar `/criativos:revisar-politica` de novo com os arquivos na pasta.
4. Depois, `/trafego-meta:planejar-campanha`.
