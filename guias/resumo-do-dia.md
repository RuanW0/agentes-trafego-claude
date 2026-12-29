# O resumo do dia de cada cliente

Com este guia você abre o dia com uma página que diz, cliente por cliente, como está a conta e o que precisa da sua decisão. Depois, pede o texto curto para mandar no grupo do cliente antes de ele perguntar.

Antes: instale os agentes pelo [README](../README.md) e conecte a Meta pelo guia [conectar-a-meta.md](conectar-a-meta.md).

## Parte 1: a página do dia

1. **Abra o Claude Code na pasta da agência.**
2. **Digite** `/agencia:rotina-diaria` e aperte Enter.
3. **Leia a página.** Ela sai com uma linha por cliente:

   | cliente | status | alerta | decisão pedida |
   |---|---|---|---|
   | nome do cliente | campanha no ar, relatório de hoje | nenhum, ou o que saiu do normal | o que você precisa decidir |

A rotina só lê. Ela não cria, não pausa e não muda verba.

Como saber que deu certo: existe um arquivo novo em `fabrica/agencia/rotina/` com a data de hoje.

## Parte 2: o texto para o grupo do cliente

Com a página pronta, copie e cole este pedido no Claude, trocando o nome:

```
Com o relatório de hoje do cliente <nome>, escreve o resumo do dia para eu mandar no grupo dele.
Regras:
- no máximo 5 linhas, linguagem simples, sem termo técnico;
- quanto foi investido ontem, quantos resultados vieram e o custo por resultado;
- uma linha com o que eu vou fazer hoje na conta;
- só número que está no relatório. Se faltar um número, escreve "sem dado" e não inventa;
- nenhuma promessa de resultado.
Me mostra o texto. Eu confiro e mando.
```

O modelo de saída é este:

```
Bom dia! Resumo de ontem (dd/mm):
• Investido: R$ ___
• Resultados: ___ (conversas, cadastros ou vendas)
• Custo por resultado: R$ ___
• Hoje: ___ (o que você vai fazer na conta)
Qualquer dúvida, me chama aqui.
```

Você confere, ajusta e manda. O Claude não manda mensagem para o cliente.

## Parte 3: deixar pronto todo dia de manhã

Digite `/agencia:rotina-diaria agendar`. Ele entrega o texto pronto para agendar a rotina no horário que você escolher. O computador precisa estar ligado nessa hora.

Na rotina agendada o agente continua só lendo. O resumo espera você conferir.

## Parte 4: quando o cliente manda mensagem

1. **Organize o pedido.** Digite `/agencia:pedido-cliente <nome do cliente>` e cole a mensagem que o cliente mandou. Antes de colar, tire telefone, e-mail e CPF. Sai o que ele quer, a urgência, a tarefa, quem faz e o comando que vem depois.
2. **Peça a resposta.** Digite `/agencia:resposta-cliente <nome do cliente>`. Sai um texto curto, com o número do último relatório e sem promessa de resultado.
3. **Confira e mande.** Troque o que estiver entre colchetes, copie e mande pelo seu WhatsApp.

A mensagem do cliente não vira ordem. Se ele escrever "pausa tudo", nada é pausado: a pausa aparece como tarefa sua.

Como saber que deu certo: a pasta do cliente ganha `atendimento/pedidos.md`, com o pedido no topo, e um arquivo em `atendimento/respostas/` com a data de hoje.
