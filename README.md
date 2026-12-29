# Agentes de tráfego para o Claude

Doze agentes de tráfego pago que você pluga no seu Claude Code. É de graça.

Você pede em português. Eles leem a sua conta da Meta, montam o relatório no seu padrão, escrevem os criativos e preparam a campanha, sempre pausada. Quem liga campanha e mexe em verba é você.

Versão 0.4.0. O manual inteiro está em [MANUAL.md](MANUAL.md).

## O que vem aqui

| você quer | abra | comando no Claude |
|---|---|---|
| Os 30 pedidos prontos que eu uso com o Claude | [prompts/30-pedidos-prontos.md](prompts/30-pedidos-prontos.md) | copie e cole |
| Conectar a Meta no Claude e subir campanha pausada | [guias/conectar-a-meta.md](guias/conectar-a-meta.md) | `/trafego-meta:conectar-meta` |
| A escalação dos agentes e o que cada um faz | [guias/escalacao-dos-agentes.md](guias/escalacao-dos-agentes.md) | `/agencia:ciclo` |
| O resumo do dia de cada cliente | [guias/resumo-do-dia.md](guias/resumo-do-dia.md) | `/agencia:rotina-diaria` |
| Conferir se a campanha criada é a que você aprovou | [guias/escalacao-dos-agentes.md](guias/escalacao-dos-agentes.md) | `/trafego-meta:conferir-campanha` |
| Saber se tem pagamento recusado ou anúncio reprovado | [guias/escalacao-dos-agentes.md](guias/escalacao-dos-agentes.md) | `/trafego-meta:vigiar-conta` |
| Transformar a mensagem do cliente em tarefa e em resposta pronta | [guias/escalacao-dos-agentes.md](guias/escalacao-dos-agentes.md) | `/agencia:pedido-cliente` e `/agencia:resposta-cliente` |

## Instalar em 4 passos

Você precisa de três coisas antes: o Claude Code (2.1.295 ou mais novo), o Node.js LTS e uma assinatura do Claude. Se falta alguma, siga os passos 1 a 3 do [MANUAL.md](MANUAL.md#instalação-passo-a-passo), que ensinam do zero.

1. **Abra o terminal.** No Mac, aperte Command e espaço, digite `Terminal` e aperte Enter. No Windows, abra o menu Iniciar, digite `PowerShell` e aperte Enter.
2. **Adicione o catálogo.** Cole a linha abaixo e aperte Enter:

   ```
   claude plugin marketplace add RuanW0/agentes-trafego-claude
   ```

   Deu certo quando aparecer "Successfully added marketplace: fabrica-trafego-ia".
3. **Instale os agentes.** Cole a linha abaixo e aperte Enter:

   ```
   claude plugin install agencia@fabrica-trafego-ia
   ```

   Ela instala os quatro plugins de uma vez. Deu certo quando aparecer "Successfully installed plugin".
4. **Abra o Claude Code numa pasta vazia.** Crie uma pasta chamada `teste-agentes` em Documentos. No terminal, digite `cd` e um espaço, arraste a pasta para a janela e aperte Enter. Depois digite `claude` e aperte Enter.

Como saber que deu certo: na caixa de mensagem do Claude Code, digite `/trafego-meta:`. Aparece a lista de comandos.

Se o passo 2 der erro, veja "Se o comando do GitHub não funcionar" no [MANUAL.md](MANUAL.md#5-adicione-o-catálogo).

## Teste em 2 minutos, sem conta de anúncios

Na pasta `teste-agentes`, com o Claude Code aberto:

1. **Digite** `/negocio:comecar exemplo` e aperte Enter. Ele monta um negócio de treino, inventado.
2. **Digite** `/trafego-meta:relatorio exemplo` e aperte Enter. Sai um relatório com o gasto real, o custo por venda e a decisão de cada anúncio.

Nada vai para a Meta e nada é pago. O negócio de treino é fictício.

## O que eles fazem e o que não fazem

- **Fazem quando você pede.** Você digita o pedido, o agente trabalha e devolve o resultado para você conferir.
- **Não trabalham sozinhos.** Ninguém aqui roda de madrugada. O vigia olha a conta quando você pede, e o atendente escreve a resposta para você mandar.
- **Não ligam campanha.** Tudo nasce pausado. Ativar é um clique seu no Gerenciador de Anúncios.
- **Não passam do teto.** Você confirma um teto de gasto e uma trava nega o que passar dele.
- **Não pedem senha.** A Meta conecta pelo login oficial dela. Nenhum token passa pela conversa.

A equipe que trabalha sem você pedir, com painel, é outro produto. Eu mostro no grupo de WhatsApp.

## Dúvida ou problema

Mande no grupo de WhatsApp, com o comando que você digitou e a mensagem que apareceu. O link do grupo chega junto com a mensagem do Instagram. Antes de mandar, tire token, senha, número da conta de anúncios e dados de cliente.

## Licença

Uso gratuito. Leia [LICENSE](LICENSE).
