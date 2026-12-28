# Perfil: loja online

Para: loja em Shopify, Nuvemshop, WooCommerce ou site próprio, com vários produtos e entrega.

## Parâmetros

```yaml
objetivo: OUTCOME_SALES
evento_otimizacao: PURCHASE
destino: site
criativos:
  conceitos_por_teste: 4
  variacoes_por_conceito: 2
  tipos: [video, imagem, carrossel]
  proporcoes: [9x16, 4x5, 1x1]
  copies_aprovadas_min: 4
  orientacoes:
    - 'Pelo menos um carrossel com os mais vendidos e um vídeo 9x16 mostrando o produto em uso.'
    - 'Para prospecção, produto em uso, com gente; foto em fundo branco fica para o catálogo.'
    - 'Preço e frete no texto quando são vantagem; promoção só com data de fim real.'
  obrigatorios: { carrossel_min: 1 }
verba:
  divisao:
    - parte: prospeccao
      percentual: 80
    - parte: catalogo
      percentual: 20
  minimo_diario_conjunto: 60.00
```

## Quando usar

- Na ficha, `negocio.tipo: loja_online`.
- Ou `negocio.tipo: nao_sei` e a oferta principal recebe por `shopify` ou `nuvemshop`.
- A venda é pelo carrinho do site, com frete.

## Objetivo e evento de otimização

- Objetivo `OUTCOME_SALES`, `OFFSITE_CONVERSIONS` com `PURCHASE` e valor da compra.
- Por quê: com valor da compra, a Meta aprende quem compra mais caro.
- Plano B, com menos de 10 compras por semana: `ADD_TO_CART` ou `INITIATE_CHECKOUT` na primeira semana.
- Shopify com compartilhamento de dados "Máximo" já manda Pixel e Conversions API. Nuvemshop e outras: conferir na auditoria se a compra chega pelo servidor.

## Estrutura de campanha e conjunto

- Campanha de prospecção no estado Advantage+ (orçamento na campanha, público Advantage+, posicionamento automático), com um conjunto `advantage-br`.
- Campanha de catálogo (anúncios dinâmicos do catálogo, para quem viu produto e não comprou) só quando o catálogo existe na conta e o Pixel manda `ViewContent` com o id do produto [validar tools de catálogo no MCP]. Sem catálogo, os 20% vão para a prospecção.
- Na versão 0.1, catálogo fica fora: o plugin não cria nem mexe em catálogo, e o guarda nega as tools de catálogo. O plano põe 100% em prospecção e escreve o catálogo em "O que não será feito".
- `special_ad_categories: ["NONE"]` (nicho com categoria especial, como imóveis, usa a do nicho: veja a referência do planejar-campanha).

## Criativos por teste

- 4 conceitos, 2 variações cada. Pelo menos um carrossel com os mais vendidos e um vídeo 9x16 mostrando o produto em uso.
- Foto de produto em fundo branco serve para o catálogo; para prospecção, produto em uso, com gente.
- Preço e frete no texto quando são vantagem. Promoção com data de fim real.
- Mínimo de 4 copies `aprovado`.

## Divisão de verba

| parte | percentual |
|---|---|
| prospecção | 80 |
| catálogo | 20 |

- Mínimo por conjunto: R$ 60,00 por dia. Se 20% do teto ficar abaixo do mínimo, o catálogo espera e tudo vai para a prospecção.
- Soma nunca passa de `orcamento_diario_max`.

## Métricas de decisão

`cpa_teto_gerenciador` e `cpa_break_even` estão na escala do Gerenciador (sem imposto); `cpa_teto_gerenciador` = `unit_economics.cpa_teto` x `fator_imposto` (contrato 1.2). Vale também a regra de todos os perfis: anúncio com menos de 5% do gasto da campanha (`parte_do_gasto`) depois de 7 dias com gasto, numa campanha com até 10 anúncios, vai para `variar`.

Use ROAS além do CPA, porque o valor da compra varia. `roas_break_even` vem do brief (escala do Gerenciador). Janela de 7 dias.

| decisão | quando |
|---|---|
| `matar` | gasto maior ou igual a `cpa_break_even` sem venda; ou ROAS abaixo de 0,7 x `roas_break_even` com gasto maior ou igual a 2 x `cpa_teto_gerenciador` |
| `variar` | frequência maior ou igual a 3 com CTR caindo 15% ou mais; ou CTR de link abaixo de 0,8% com gasto maior ou igual a `cpa_teto_gerenciador` |
| `escalar` | ROAS maior ou igual a 1,3 x `roas_break_even` com 5 vendas ou mais e frequência abaixo de 2,5 |
| `manter` | o resto |

Sem receita na leitura (`receita: null`), o analista decide pelo CPA, como no perfil `infoproduto`.

## Antes de escalar

- 7 dias com ROAS acima do break-even e 10 vendas ou mais.
- Conferir pedidos pagos na plataforma da loja contra as compras da Meta.
- Estoque dos produtos que mais vendem.
- Aumento de até 20% por vez, dentro do teto.

## Cuidados de política e de nicho regulado

- Suplemento, cosmético com promessa e produto de saúde passam pela Anvisa: sem "cura", "emagrece", "trata".
- Bebida alcoólica: 18+ e regras próprias.
- Preço "de" e "por" só com preço anterior real (Código de Defesa do Consumidor).
- Página do produto com política de troca e prazo de entrega.

## O que não fazer

- Não subir o catálogo inteiro na prospecção sem conceito; produto solto sem história não para o dedo.
- Não usar desconto como único ângulo.
- Não criar uma campanha por produto.
