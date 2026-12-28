# Auditoria da conta de anúncios

Gerado por trafego-meta:auditoria-conta em 2026-11-03.
Caso fictício: Inglês Destravado.

Modo exemplo: leitura dos 14 dias do CSV do caso de treino (`dados/meta-14d.csv`, de 2026-10-20 a 2026-11-02). Nada foi mudado na conta. Valores do Gerenciador, sem o imposto de 12,15%; o valor real divide por 0,8785.

## Resumo

- Gasto de R$ 3.605,53 em 14 dias (real R$ 4.104,19): R$ 2.941,17 em vendas e R$ 664,36 em leads da mentoria.
- Vendas: 22 compras a R$ 133,69 cada (real R$ 152,18), abaixo do teto de R$ 168,10 no Gerenciador (R$ 191,35 com imposto). A conta dá lucro na média.
- O desperdício está concentrado: um conjunto acima do break-even e 16 anúncios sem nenhum resultado.
- A estrutura divide R$ 210 por dia de vendas em três conjuntos, o que atrasa o aprendizado.
- Pixel, Conversions API e EMQ não aparecem no CSV: falta conferir no Events Manager.

## Pixel e CAPI

- Não avaliado no modo exemplo. O CSV não traz dados de eventos.
- Na conta real, a skill lê as tools de sinais e datasets do Meta Ads MCP [validar nomes] ou pede um print do Events Manager (você arrasta a imagem para a conversa).
- O que conferir: evento Purchase chegando pelo navegador e pelo servidor, com `event_id` igual nos dois (deduplicação). A Cakto não tem Conversions API nativa: a compra aprovada por Pix só chega à Meta se houver uma integração pelo webhook `purchase_approved`.

## EMQ

- Não avaliado no modo exemplo.
- Referência de mercado (fornecedores, não da Meta): Purchase com EMQ 8 ou mais. Abaixo de 6, a Meta acha menos compradores parecidos.

## Estrutura

| campanha | conjunto | gasto em 14 dias | resultados | custo por resultado | frequência |
|---|---|---|---|---|---|
| vendas_v1 | advantage-br_v1 | R$ 2.047,84 | 16 vendas | R$ 127,99 | 1,58 |
| vendas_v1 | interesse-idiomas_v1 | R$ 548,21 | 2 vendas | R$ 274,11 | 1,33 |
| vendas_v1 | rmk-site-30d_v1 | R$ 345,12 | 4 vendas | R$ 86,28 | 3,59 |
| leads_v1 | advantage-br_v1 | R$ 664,36 | 49 leads | R$ 13,56 | 1,23 |

- O conjunto `interesse-idiomas` tem CPA de R$ 274,11, acima do break-even de R$ 240,14. O público por interesse perde para o Advantage+ na mesma campanha.
- O retargeting tem frequência 3,59: normal para público pequeno, e o CPA é o melhor da conta.

## Diversidade de criativo

- 40 anúncios: 4 conceitos (professora-recife, viagem-trabalho, metodo-destrava, aluno-real) x 3 ganchos (erro-comum, prova-social, pergunta) x 3 formatos (9x16, 4x5, 1x1).
- Na prática, a Meta trata o mesmo criativo em três formatos como um só (agrupamento por semelhança no Andromeda). São cerca de 12 ideias diferentes, não 40.
- 10 anúncios com frequência perto ou acima de 3 em 14 dias; 2 deles com CTR caindo (fadiga).

## Nomenclatura

- 40 de 40 anúncios, 4 de 4 conjuntos e 2 de 2 campanhas seguem o padrão `^(TREINO|AI)-AAAA-MM-DD_<campos>_v<n>$`.
- O nome do anúncio traz conceito, gancho e formato: dá para somar resultado por conceito sem planilha.

## Desperdício

- 16 anúncios sem nenhum resultado em 14 dias gastaram R$ 789,95 (22% do gasto).
- Conjunto `interesse-idiomas`: R$ 548,21 para 2 vendas. Se o dinheiro fosse para o `advantage-br`, com o CPA de R$ 127,99, viriam cerca de 4 vendas.
- Fora deste recorte: no CSV de 90 dias do kit, o dia 2026-10-15 gastou R$ 781,94 contra uma média de R$ 261,88 (mudança de orçamento de um conjunto). Vale uma regra automática de alerta de gasto no Gerenciador.

## Prioridades

1. Pausar o conjunto `interesse-idiomas` (economia de cerca de R$ 39 por dia, que voltam para o conjunto que vende).
2. Conferir no Events Manager se a compra chega pelo servidor (CAPI) e qual é o EMQ do Purchase. Sem isso, nenhuma decisão de escala é confiável.
3. No próximo plano, um conjunto só com Advantage+ e 3 conceitos realmente diferentes, como pede o perfil de venda direta.
4. Trocar o gancho dos 2 anúncios com fadiga.
5. Criar no Gerenciador uma regra que avisa quando o gasto do dia passar de 2 vezes a média.
