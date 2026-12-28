# Checks da auditoria

Todos os valores na escala do Gerenciador (sem imposto), salvo onde diz "real" (dividido por 0,8785). `cpa_break_even` e `cpa_teto` vêm de `unit_economics` do brief, em reais; os de `config/teto.json` são cópias para o pedido de confirmação e nenhuma conta lê de lá (contrato 4.2). `cpa_break_even` está na escala do Gerenciador. `cpa_teto` está na escala do caixa: compare com `cpa_teto_gerenciador` = `cpa_teto` x `fator_imposto`, com duas casas (contrato 1.2; no caso, R$ 168,10).

## Pixel e CAPI

| check | como | bom | ruim |
|---|---|---|---|
| evento de otimização chegando | tool de dataset ou print do Events Manager | Purchase (ou o evento do perfil) com eventos nos últimos 7 dias | sem eventos, ou só PageView |
| navegador e servidor | mesma fonte | o evento aparece com "Navegador" e "Servidor" e deduplicado | só navegador: compra por Pix aprovada depois não volta |
| checkout | `ofertas[].checkout` do brief | Kiwify e Hotmart têm CAPI nativa por produto; Shopify no nível "Máximo" | Cakto sem integração pelo webhook `purchase_approved` |
| compras da Meta contra o caixa | resultados da campanha contra vendas do checkout no mesmo período, se o aluno tiver | diferença até 15% | acima de 15%: use o caixa para o CPA |

## EMQ

- Nota de 0 a 10 por evento, no Events Manager.
- Referência de fornecedores (a Meta não publica a fórmula): Purchase 8 ou mais; PageView 6 a 7.
- Abaixo de 6: mandar e-mail e telefone com hash, `fbc` e `fbp` pelo servidor.

## Estrutura

| check | limite | por quê |
|---|---|---|
| conjuntos por campanha de teste | gasto diário da campanha dividido pelo número de conjuntos abaixo de `verba.minimo_diario_conjunto` do perfil: fragmentado | cada conjunto precisa de dado para sair do aprendizado |
| conjunto com CPA acima de `cpa_break_even` e gasto maior ou igual a `cpa_break_even` | qualquer | candidato a pausar |
| público por interesse ao lado de Advantage+ na mesma campanha | qualquer | em 2026 o criativo faz o papel do público |
| objetivo da campanha | diferente do `objetivo` do perfil | ex.: tráfego para vender |
| retargeting | frequência acima de 4 é normal em público pequeno; olhe o CPA | |
| situação da conta | `account_status` diferente de 1 | nada roda até resolver |

## Diversidade de criativo

- Conte conceitos, ganchos e formatos distintos pelo nome do anúncio (campos de `{conceito}_{gancho}_{formato}`), ou pelo texto quando o nome não segue o padrão.
- Mesmo criativo em três proporções conta como uma ideia (a Meta agrupa por semelhança).
- Fadiga: frequência maior ou igual a 3 com CTR de link caindo 15% ou mais contra o período anterior.
- Menos de 3 ideias diferentes por campanha de teste: prioridade.

## Nomenclatura

- Regex da casa: `^(TREINO|AI)-[0-9]{4}-[0-9]{2}-[0-9]{2}(_[a-z0-9-]+)+_v[0-9]+[a-z]?$`.
- Conte quantos objetos passam. Nome fora do padrão não é erro da Meta, mas impede somar resultado por conceito.
- Objetos sem prefixo foram criados fora da fábrica (por você ou por outra pessoa).

## Desperdício

| item | conta |
|---|---|
| anúncios sem resultado | soma do gasto dos anúncios com 0 resultado no período e o percentual do gasto total |
| conjunto acima do break-even | gasto do conjunto menos (resultados x `cpa_teto_gerenciador`) |
| dia fora da curva | gasto do dia maior que 2 x a média dos mesmos dias da semana; cite a data |
| orçamento acima do teto | orçamento diário somado das campanhas ativas maior que `orcamento_diario_max` |

## Prioridades

Ordem: o que para de queimar dinheiro hoje (pausar), o que deixa a medição confiável (Pixel e CAPI), o que melhora o próximo plano (estrutura e criativo), o que protege (regra automática de alerta no Gerenciador). Cada prioridade diz quem faz: você no Gerenciador, ou qual skill.
