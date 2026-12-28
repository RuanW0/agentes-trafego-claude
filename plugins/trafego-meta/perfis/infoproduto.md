# Perfil: venda direta de produto digital

Para: curso gravado, mentoria gravada, e-book, assinatura de conteúdo, produto digital vendido todo dia num checkout (Cakto, Hotmart, Kiwify, Eduzz).

## Parâmetros

```yaml
objetivo: OUTCOME_SALES
evento_otimizacao: PURCHASE
destino: site
criativos:
  conceitos_por_teste: 3
  variacoes_por_conceito: 2
  tipos: [video, imagem]
  proporcoes: [9x16, 4x5]
  copies_aprovadas_min: 3
  orientacoes:
    - 'Cada conceito tem visual próprio e ângulo diferente de verdade (a01 a a05 de estrategia.md).'
    - 'Pelo menos um vídeo 9x16 entre os conceitos quando houver; imagem 4x5 para o feed.'
    - 'Dois anúncios que só trocam a cor do fundo, ou só o texto, contam como um para a Meta.'
  obrigatorios: {}
verba:
  divisao:
    - parte: teste
      percentual: 100
  minimo_diario_conjunto: 50.00
```

## Quando usar

- Na ficha, `negocio.tipo: curso_online` com `momento` `perpetuo`, `nao_sei` ou vazio.
- Ou `negocio.tipo: nao_sei` e a oferta principal recebe por `cakto`, `hotmart`, `kiwify` ou `eduzz`.
- A venda acontece sem conversa: a pessoa clica, lê a página e paga.

Se a pessoa compra depois de falar no WhatsApp, a oferta usa o perfil `servico-local-whatsapp` (campo `ofertas[].tipo_negocio` do brief). Se o curso abre e fecha turma, o perfil é `lancamento`.

## Objetivo e evento de otimização

- Objetivo `OUTCOME_SALES`, conjunto otimizado para conversão no site (`optimization_goal: OFFSITE_CONVERSIONS`) com `promoted_object.custom_event_type: PURCHASE` e o `pixel_id` da conta [validar nomes no `tools/list` do Meta Ads MCP].
- Por quê: a Meta entrega para quem tem cara de comprador. Otimizar para clique traz gente que clica e não compra.
- Plano B, quando o Pixel ainda não registra compra (pixel novo, `historico.pixel` diferente de `sim`, ou menos de 10 compras em 7 dias na auditoria): otimizar para `INITIATE_CHECKOUT` na primeira semana e voltar para `PURCHASE` quando passar de 10 compras por semana. O plano escreve isso em "O que não será feito" e a auditoria (`trafego/auditoria.md`) mostra o número.
- Sem Pixel nenhum: o plano não sai. Instalar o Pixel e o evento de compra vem antes (módulo de rastreamento do curso).
- Cakto não manda venda para a Meta sozinha: o webhook `purchase_approved` precisa de uma função que envie `Purchase` pela Conversions API (módulo de rastreamento). Só com o Pixel, a venda por Pix aprovada depois que a pessoa saiu da página não volta para a Meta. Kiwify e Hotmart Pages têm Conversions API nativa por produto [validar a configuração atual de cada uma].
- Pix gerado e boleto gerado contam como `InitiateCheckout`, nunca como `Purchase`. Se o checkout manda `Purchase` nesses eventos, a Meta otimiza para quem gera Pix e não paga.

## Estrutura de campanha e conjunto

- Uma campanha de vendas no estado Advantage+: orçamento na campanha (`daily_budget` na campanha), `bid_strategy: LOWEST_COST_WITHOUT_CAP`, `special_ad_categories: ["NONE"]` (nicho com categoria especial, como imóveis, usa a do nicho: veja a referência do planejar-campanha).
- Um conjunto `advantage-br`: `geo_locations.countries: ["BR"]` (ou os estados de `publico.regioes`), `targeting_automation.advantage_audience: 1`, sem idade nem interesse fixo, sem restringir posicionamento. Idade de `publico.idade_min` e `idade_max` entra só como sugestão do Advantage+ [validar campo no MCP].
- Por quê um conjunto só: com R$ 263,55 por dia, dividir em vários conjuntos deixa cada um sem dado para sair da fase de aprendizado. Em 2026 o criativo faz o papel do público (Andromeda): a diversidade vai nos anúncios, não nos conjuntos.
- Plano B, se o MCP não aceitar orçamento na campanha: orçamento no conjunto, com o mesmo valor, e o plano anota `advantage_budget_state: DISABLED` em "O que não será feito".
- Retargeting fica para o segundo plano, depois de 30 dias e de pelo menos 1.000 visitas na página.

## Criativos por teste

- 3 conceitos, cada um com visual próprio: um anúncio de imagem por conceito no conjunto e, quando o vídeo gravado chega, um anúncio a mais por gancho de vídeo. As 2 variações de texto de cada conceito entram como opções de texto do mesmo criativo quando o Meta Ads MCP aceitar [validar `asset_feed_spec` no `tools/list`]; até lá, o plano usa a variação v1 e guarda a v2 para o próximo teste.
- Pelo menos um vídeo 9x16 entre os conceitos quando houver; imagem 4x5 para o feed.
- Conceitos com ângulos diferentes de verdade (a01 a a05 de `estrategia.md`). Dois anúncios que só trocam a cor do fundo, ou só o texto, contam como um para a Meta.
- Mínimo de 3 copies com veredito `aprovado` em `criativos/copy.csv` para planejar.

## Divisão de verba

| parte | percentual | no caso fictício (R$ 263,55 por dia) |
|---|---|---|
| teste | 100 | R$ 263,55 na campanha |

- Mínimo por conjunto: R$ 50,00 por dia. Com o teto, cabem até `orcamento_diario_max / 50,00` conjuntos; no caso, 5. O perfil usa 1.
- O orçamento total do dia nunca passa de `orcamento_diario_max` do teto.

## Métricas de decisão

Janela: 7 dias fechados, valores do Gerenciador (sem imposto). O relatório mostra também o valor real (gasto / 0,8785). `cpa_teto_gerenciador` e `cpa_break_even` estão na escala do Gerenciador (sem imposto): `cpa_break_even` vem de `negocio/brief.yaml` (`unit_economics`) e `cpa_teto_gerenciador` = `unit_economics.cpa_teto` x `fator_imposto` (contrato 1.2). No caso: `cpa_teto_gerenciador` R$ 168,10 (R$ 191,35 com imposto) e `cpa_break_even` R$ 240,14.

Por anúncio, nesta ordem (a primeira que bate decide):

| decisão | quando | caso fictício |
|---|---|---|
| `matar` | gasto no período maior ou igual a `cpa_break_even` e nenhuma venda; ou CPA acima de `cpa_break_even` com gasto maior ou igual a 2 x `cpa_teto_gerenciador` | gasto de R$ 240,14 sem venda; ou CPA acima de R$ 240,14 com R$ 336,20 gastos |
| `variar` | frequência maior ou igual a 3 e CTR de link caiu 15% ou mais contra os 7 dias anteriores (cansaço); ou CTR de link abaixo de 0,8% com gasto maior ou igual a `cpa_teto_gerenciador` (gancho fraco) | frequência 3,36 e CTR de 0,80% para 0,65% |
| `variar` | menos de 5% do gasto da campanha (`parte_do_gasto`) com 7 dias ou mais com gasto (`dias_com_gasto`), numa campanha com até 10 anúncios: a Meta já escolheu outros anúncios; troque por um conceito novo no próximo plano | 3,2% do gasto em 7 dias, numa campanha de 3 anúncios |
| `escalar` | CPA menor ou igual a `cpa_teto_gerenciador` com 5 vendas ou mais no período e frequência abaixo de 2,5 | CPA até R$ 168,10 com 5 vendas |
| `manter` | todo o resto, inclusive gasto abaixo de `cpa_break_even` sem venda (dado insuficiente) | |

Por conjunto: `matar` quando o gasto passa de `cpa_break_even` e o CPA do conjunto fica acima de `cpa_break_even`.

Por campanha: `escalar` vira proposta quando o CPA da campanha fica abaixo de `cpa_teto_gerenciador` com 10 vendas ou mais em 7 dias. Quem aumenta o orçamento é você, no Gerenciador, até 20% por vez.

`variar` quer dizer: novo gancho ou novo formato do mesmo conceito, num novo plano. O anúncio cansado segue até o novo entrar.

## Antes de escalar

- 7 dias seguidos com CPA abaixo de `cpa_teto_gerenciador` e pelo menos 10 vendas na campanha.
- Conferir as vendas no checkout (Cakto, Hotmart, Kiwify): a Meta costuma contar mais compras que o caixa. Rode o relatório com `caixa <arquivo.csv>`; se a diferença passar de 15%, vale o `cpa_caixa`. Sem o caixa, escalar fica bloqueado.
- Taxa de reembolso e chargeback dos últimos 30 dias no checkout: acima de 10%, refaça o break-even com a margem líquida de reembolso (`/negocio:diagnostico`). Garantia de 7 dias (CDC, art. 49) devolve parte das vendas.
- Reputação no Reclame Aqui sem queixa nova sem resposta: escalar aumenta o volume de reclamação.
- Frequência da campanha abaixo de 2,5 e CTR estável.
- Aumento de no máximo 20% por vez, com 3 dias entre um aumento e outro. A Meta aceita só 4 mudanças de orçamento por hora por conjunto.
- O novo orçamento continua dentro do teto. Para passar do teto, refaça o diagnóstico (`/negocio:diagnostico`) com a verba nova.

## Cuidados de política e de nicho regulado

- Promessa de resultado com prazo ("fluente em 30 dias") e promessa de renda ("ganhe R$ 10 mil") derrubam anúncio e conta. Quem revisa é `criativos:revisar-politica`; o plano só usa copy `aprovado`.
- Depoimento só com autorização escrita do aluno, sem prometer que todo mundo tem o mesmo resultado.
- Curso de investimento, trading ou crédito é `financeiro`: categoria especial e verificação do anunciante [validar regra atual da Meta].
- Página de destino com a mesma promessa do anúncio (espelhamento) e política de privacidade visível.

## O que não fazer

- Não abrir um conjunto por interesse para "testar público". O teste é de criativo.
- Não mexer no orçamento todo dia; cada mudança grande reinicia o aprendizado.
- Não julgar anúncio com menos de 3 dias com gasto ou com gasto abaixo de `cpa_teto_gerenciador`.
- Não usar `OUTCOME_TRAFFIC` para vender: traz clique barato e venda cara.
- Não copiar valor lido do Gerenciador (reais) direto para orçamento (centavos).
