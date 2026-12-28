# 30 pedidos prontos para o gestor de tráfego usar no Claude

Copie, cole na caixa de mensagem do Claude Code e troque o que está entre `< >`. Funcionam com os agentes deste pacote instalados ([README](../README.md)).

Os pedidos que começam com `/` são comandos: só rodam quando você digita. São os que criam na Meta, pausam ou gastam.

## Relatório e leitura da conta

1. `Faz o relatório de ontem dessa conta e me diz, por anúncio, o que matar, variar, manter e escalar.`
2. `Faz o relatório semanal e compara com a semana anterior.`
3. `Faz o relatório a partir deste arquivo exportado do Gerenciador: <caminho do CSV>.`
4. `Qual é o meu CPA real, já com o imposto de 12,15% da Meta?`
5. `Confere o relatório com as vendas do meu checkout. O arquivo é <caminho>.`

## Auditoria

6. `Faz uma auditoria da conta, só lendo, e me dá as prioridades em ordem de impacto no caixa.`
7. `Confere o Pixel e a API de Conversões dessa conta e me diz o que está faltando.`
8. `Onde essa conta está desperdiçando verba nos últimos 30 dias?`
9. `Os nomes das campanhas seguem um padrão? Me mostra o que está fora.`
10. `Tem diversidade de criativo nessa conta ou está tudo no mesmo ângulo?`

## Negócio e pesquisa

11. `Começa a ficha do negócio do meu cliente. Me pergunta o que faltar.`
12. `Quanto esse negócio pode pagar por venda sem ter prejuízo?`
13. `Quanto eu preciso investir para o primeiro teste dar resposta, e quanto de saldo ponho na conta?`
14. `Faz a pesquisa de mercado: de 5 a 10 concorrentes e o que os clientes deles reclamam e elogiam.`
15. `Levanta os anúncios dos concorrentes que estão há mais tempo no ar.`

## Criativos

16. `Analisa os anúncios coletados e me mostra os padrões de gancho, ângulo e formato.`
17. `Cria os conceitos de criativo para o primeiro teste, cada um com um ângulo diferente.`
18. `Escreve o texto principal, o título e a descrição de cada conceito.`
19. `Escreve os roteiros de vídeo, com três ganchos diferentes para os 3 primeiros segundos.`
20. `Revisa cada peça contra as políticas da Meta e as regras do meu nicho.`

## Campanha

21. `/trafego-meta:conectar-meta`
22. `/trafego-meta:piloto`
23. `Monta o plano de campanha dentro do teto, tudo pausado.`
24. `/trafego-meta:aplicar-campanha`
25. `/trafego-meta:parar-tudo`

## Carteira de clientes

26. `/agencia:multi-cliente novo <nome do cliente>`
27. `Como está a carteira? Me mostra cada cliente, em que pé está e de quem é o próximo passo.`
28. `O que eu preciso decidir hoje em cada cliente?`
29. `Escreve a proposta comercial para o cliente <nome>, com escopo e entregáveis, sem prometer resultado.`
30. `Com o relatório de hoje do cliente <nome>, escreve o resumo do dia em até 5 linhas para eu mandar no grupo dele. Só número que está no relatório.`

## Três regras que valem para todos

- **Você confere antes de usar.** O agente devolve o trabalho para você ler. Nada vai para o cliente nem para a Meta sem o seu sim.
- **Nada liga sozinho.** Campanha nasce pausada. Ativar é um clique seu no Gerenciador.
- **Número só do relatório.** Se faltar um dado, peça para ele dizer "sem dado" e não inventar.
