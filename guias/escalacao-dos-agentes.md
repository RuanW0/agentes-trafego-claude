# A escalação dos agentes

Gestor de tráfego joga em todas as posições: pesquisa, criativo, subida, relatório, cliente. Aqui cada posição tem um agente.

## Os 12 que vêm neste pacote

Eles entram em campo quando você chama. Você pede, eles fazem, você confere.

| posição | agente | o que faz | como chamar |
|---|---|---|---|
| Olheiro | Pesquisador de mercado | estuda de 5 a 10 concorrentes e junta frases reais dos clientes deles | `/negocio:pesquisa-mercado` |
| Técnico | Estrategista | faz a conta de quanto dá para pagar por venda e propõe o teto de gasto | `/negocio:diagnostico` |
| Armador | Diretor criativo | propõe de 5 a 10 conceitos de criativo para o primeiro teste | `/criativos:conceitos` |
| Meia | Copywriter | escreve texto, título, descrição e roteiro de vídeo | `/criativos:copy-anuncios` |
| Zagueiro | Revisor de compliance | confere cada peça contra as regras da Meta e do nicho | `/criativos:revisar-politica` |
| Atacante | Media buyer | monta o plano da campanha: conjuntos, criativos, anúncios e divisão de verba, tudo pausado | `/trafego-meta:planejar-campanha` |
| Árbitro de vídeo | Conferente | confere se a campanha criada é a que você aprovou, campo por campo | `/trafego-meta:conferir-campanha` |
| Analista de desempenho | Analista | lê os resultados e decide por anúncio: matar, variar, manter ou escalar | `/trafego-meta:relatorio` |
| Goleiro | Vigia | olha a conta e avisa de pagamento recusado, conta desativada e anúncio reprovado | `/trafego-meta:vigiar-conta` |
| Porteiro | Recepcionista | pega a mensagem do cliente que você cola e transforma em tarefa | `/agencia:pedido-cliente` |
| Assessor | Atendente | escreve a resposta pronta para você mandar ao cliente | `/agencia:resposta-cliente` |
| Capitão | Orquestrador | organiza a fila dos clientes e diz o que fazer hoje em cada um | `/agencia:ciclo` |

## O que muda na equipe com painel

Os doze são os mesmos. O que muda é quem dá a partida.

| | este pacote | equipe com painel |
|---|---|---|
| Quando trabalham | quando você pede | no horário deles, sem você pedir |
| Pedido do cliente | você cola a mensagem na conversa | eles leem o grupo do cliente |
| Problema na conta | você pede para olhar | o aviso chega no seu WhatsApp |
| Onde você acompanha | na conversa com o Claude | no painel e no WhatsApp |
| Quem liga campanha e mexe em verba | você | você |

A equipe com painel eu mostro no grupo de WhatsApp.

## Jogar com os 12 hoje

1. **Instale** pelo [README](../README.md).
2. **Crie a pasta da agência** em Documentos, por exemplo `minha-agencia`, e abra o Claude Code nela.
3. **Cadastre o primeiro cliente.** Digite `/agencia:multi-cliente novo <nome do cliente>`.
4. **Rode o ciclo.** Digite `/agencia:ciclo`. Ele avança o cliente, da ficha ao relatório, e para em cada decisão que é sua.

Como saber que deu certo: o `/agencia:carteira` mostra o cliente, em que pé ele está e de quem é o próximo passo.
