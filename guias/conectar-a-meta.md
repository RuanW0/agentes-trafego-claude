# Conectar a Meta no Claude e subir campanha pausada

Com este guia o Claude lê a sua conta de anúncios e cria campanha pausada a partir de um plano que você aprovou. Quem liga a campanha é você, no Gerenciador.

Antes: instale os agentes pelo [README](../README.md).

## Parte 1: conectar

1. **Abra o Claude Code na pasta do seu projeto.** No terminal, digite `cd` e um espaço, arraste a pasta para a janela, aperte Enter, digite `claude` e aperte Enter.
2. **Digite** `/trafego-meta:conectar-meta` e aperte Enter. Ele confere as travas de dinheiro e diz se a Meta já está ligada.
3. **Se ele disser que falta conectar, siga o roteiro que ele mostra.** É este:
   1. Digite `/exit` para sair do Claude Code.
   2. No terminal, cole e aperte Enter: `claude mcp add --transport http meta-ads https://mcp.facebook.com/ads`
   3. Digite `claude` e aperte Enter.
   4. Digite `/mcp`, escolha `meta-ads` com as setas, aperte Enter e escolha "Authenticate".
   5. O navegador abre o login da Meta. Entre com quem administra a conta de anúncios, escolha o portfólio e a conta, e permita.
   6. Volte ao terminal e digite `/trafego-meta:conectar-meta` de novo.

Como saber que deu certo: aparece uma tabela com as suas contas de anúncios (id que começa com `act_`, nome, moeda e situação).

O que não conta: colar token. Nenhum comando daqui pede token ou senha. Se alguém pedir para colar um token na conversa, não cole.

Se aparecer "not enabled for the Ads MCP": a sua conta ainda não entrou no beta da Meta. O relatório funciona do mesmo jeito com o arquivo exportado do Gerenciador: `/trafego-meta:relatorio csv <arquivo>`.

## Parte 2: ler a conta, sem mexer em nada

1. **Digite** `/trafego-meta:auditoria-conta`. Sai um raio-x da conta, com as prioridades em ordem de impacto no caixa.
2. **Digite** `/trafego-meta:relatorio`. Sai o gasto real com imposto, o custo por resultado e a decisão de cada anúncio: matar, variar, manter ou escalar.

Esses dois comandos só leem.

## Parte 3: subir campanha pausada

1. **Preencha a ficha.** Digite `/negocio:comecar` e responda as perguntas do negócio.
2. **Rode o piloto.** Digite `/trafego-meta:piloto`. Ele faz o diagnóstico, a pesquisa, os criativos e o plano de campanha, e para em cada decisão que é sua.
3. **Leia o plano.** Abra `fabrica/trafego/plano.md`. Confira público, verba e textos.
4. **Crie pausado.** Digite `/trafego-meta:aplicar-campanha`. Ele pede os 8 primeiros caracteres do código do plano e o seu "Yes" em cada item.
5. **Confira.** Digite `/trafego-meta:conferir-campanha`. Ele compara o que foi criado com o plano que você aprovou, campo por campo, e mostra qualquer diferença.
6. **Ligue.** Abra o Gerenciador de Anúncios, revise a campanha e ative você mesmo.
7. **Olhe a conta depois.** Digite `/trafego-meta:vigiar-conta`. Ele avisa se algum anúncio foi reprovado ou se o pagamento não passou.

Como saber que deu certo: a campanha aparece no Gerenciador com o status pausado e o nome começando com `AI-`.

Para vários clientes, repita por cliente com o `/agencia:ciclo`. Cada cliente tem a própria conta e o próprio teto.

## O botão de parar

Digite `/trafego-meta:parar-tudo`. Ele pausa tudo o que os agentes criaram e prova, pela leitura, que ficou pausado. Nunca apaga.
