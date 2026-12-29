# Conferência da campanha

Gerado por trafego-meta:conferir-campanha em AAAA-MM-DD.

Plano: `<8 primeiros caracteres do hash>`. Cliente: `<cliente>`. Conta: `<conta>`.
Conta lida: <sim, pelo Meta Ads MCP | leitura fictícia do caso de treino | não: a comparação é entre o plano e o registro da criação>.

## Resumo

| objetos do plano | iguais | diferentes | não lidos | não criados | sobrando na conta |
|---|---|---|---|---|---|
| 0 | 0 | 0 | 0 | 0 | 0 |

Sem leitura da conta, troque a coluna "iguais" por "registrados": o objeto bate com o registro da criação, mas a conta não foi lida.

## Objeto por objeto

| ref | tipo | nome | id | veredito |
|---|---|---|---|---|
| camp-1 | campanha | ... | ... | igual |

## Diferenças

Uma linha por diferença: o campo, o valor do plano, o valor da conta e quem resolve. Sem diferença, escreva "Nenhuma diferença encontrada no que foi lido."

## O que não deu para ler

Uma linha por campo ou objeto não lido, com o motivo. Sem leitura da conta, diga isso aqui e como ligar a leitura: `/trafego-meta:conectar-meta`.

## Sobrando na conta

Objetos com o prefixo do plano que não estão no registro da criação. Sem nenhum, escreva "Nada sobrando."

## Próximo passo

- Tudo igual: você pode ativar no Gerenciador de Anúncios. O passo a passo está em `/trafego-meta:gerenciador ativar`.
- Com diferença: resolva no Gerenciador ou gere um plano novo com `/trafego-meta:planejar-campanha`.
- Algo ligado que não devia: digite `/trafego-meta:parar-tudo`.
