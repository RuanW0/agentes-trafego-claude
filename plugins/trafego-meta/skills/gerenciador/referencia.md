# Gerenciador de Anúncios: aulas e tarefas

Texto que a skill mostra ao aluno. Os nomes de botão e de menu são os da tela em português, escritos em 2026-11 sem conferência numa conta real [validar caminho com print datado]. Quando a tela do aluno estiver diferente, vale o print dele.

## Como mandar um print

Mostre este bloco na primeira vez que pedir um print. Antes, cubra número de cartão e dado de cliente.

- **Mac:** aperte Command + Control + Shift + 4 e marque a área da tela. A imagem vai para a memória. Na caixa de texto do Claude Code, aperte Control + V (não Command + V).
- **Windows:** aperte Windows + Shift + S e marque a área. Na caixa de texto do Claude Code, aperte Alt + V (o Ctrl + V não cola imagem ali).
- **Se não colar:** salve o print como arquivo e arraste o arquivo para a janela do Claude Code.

Deu certo quando: aparece [Image #1] na caixa de texto. Aí é só escrever a dúvida e mandar.

## Aula 1. O mapa da sua conta

A Meta guarda os anúncios em quatro peças. Saber qual é qual evita anunciar na conta errada.

| peça | o que é | onde aparece |
|---|---|---|
| Portfólio empresarial (o antigo Business Manager) | a "empresa" dentro da Meta, que junta tudo | business.facebook.com, no menu da esquerda |
| Conta de anúncios | onde ficam as campanhas, o cartão e a fatura. Tem um número de 15 ou 16 dígitos | no topo do Gerenciador, no seletor de contas |
| Página do Facebook e perfil do Instagram | quem "assina" o anúncio | escolhidos dentro de cada anúncio |
| Pixel (conjunto de dados) | o código no seu site que conta visita, cadastro e venda | Gerenciador de Eventos (Events Manager), "Fontes de dados" |

1. **Abra o Gerenciador.** No seu Chrome de sempre (não no perfil Fábrica), entre em adsmanager.facebook.com com o seu login do Facebook.
2. **Confira a conta.** No topo, à esquerda, aparece o nome da conta de anúncios e o número dela. Clique e veja se é a conta do seu negócio (ou do cliente).
3. **Ache as três abas.** Logo abaixo aparecem "Campanhas", "Conjuntos de anúncios" e "Anúncios".

Deu certo quando: você vê o nome da sua conta no topo e as três abas.

## Aula 2. Campanha, conjunto e anúncio

Todo anúncio mora em três níveis, um dentro do outro.

| nível | decide | exemplo |
|---|---|---|
| Campanha | o objetivo (o que a Meta vai buscar: venda, cadastro, conversa) e, quase sempre, a verba por dia | "Vendas do curso" |
| Conjunto de anúncios | para quem, onde e quando: país ou raio, idade, posicionamento (Feed, Stories, Reels) e o evento do Pixel que conta como resultado | "Brasil, aberto" |
| Anúncio | o que a pessoa vê: imagem ou vídeo, texto, título, botão e o link | "Conceito 1, imagem" |

- Desligar a campanha desliga tudo dentro dela. Para um anúncio rodar, os três níveis precisam estar ligados.
- A fábrica cria os três níveis pausados. Por isso, na hora de ativar, você liga os três (tarefa `ativar`).

Deu certo quando: você consegue dizer onde mudaria a verba (campanha), a cidade (conjunto) e o texto (anúncio).

## Aula 3. Como ler a tela

1. **Escolha o período.** No canto de cima à direita fica o seletor de datas. Escolha "Ontem" ou "Últimos 7 dias". Todo número da tabela é desse período.
2. **Leia o status.** A coluna "Veiculação" diz o que está acontecendo: "Ativa" (rodando), "Desativada" (pausada), "Em análise" (a Meta está conferindo), "Rejeitada" (a Meta recusou; clique para ver o motivo) e "Concluída".
3. **Leia as colunas de dinheiro.** "Valor usado" é o que a Meta cobrou no período, sem o imposto de 12,15%. "Resultados" é o que o objetivo conta (vendas, cadastros, conversas). "Custo por resultado" é o valor usado dividido pelos resultados.
4. **Ache o botão de ligar.** Na primeira coluna de cada linha fica uma chave azul e cinza. Azul é ligada; cinza é desligada.
5. **Entre num nível.** Clique no nome da campanha para ver só os conjuntos dela; clique no nome do conjunto para ver os anúncios.

Deu certo quando: você acha o seletor de datas, a coluna "Veiculação", a coluna "Valor usado" e a chave de ligar. Conta nova, sem campanha: a tabela aparece vazia, e isso é normal; faça a aula 4 e volte aqui com o rascunho na tela. Para ver como a leitura fica com números, digite `/trafego-meta:relatorio exemplo`, que lê uma conta fictícia. Com campanha rodando, o `/trafego-meta:relatorio` faz a conta com o imposto e compara com o seu teto.

## Aula 4. Treino: uma campanha à mão, sem publicar

Não clique em "Publicar" em nenhum momento desta aula. O objetivo é conhecer as telas e descartar no fim.

1. **Comece.** Na aba "Campanhas", clique no botão verde "+ Criar".
2. **Escolha o objetivo.** Aparecem os objetivos (Reconhecimento, Tráfego, Engajamento, Cadastros, Promoção do app, Vendas). Escolha "Tráfego" e clique em "Continuar".
3. **Nível da campanha.** Veja o nome da campanha, a seção "Categorias especiais de anúncio" (aula 6, tarefa `categoria`) e o orçamento. Não mude nada que não entenda.
4. **Nível do conjunto.** No menu da esquerda, clique no conjunto. Veja "Público" (local, idade), "Posicionamentos" e "Orçamento e programação", se o orçamento estiver aqui.
5. **Nível do anúncio.** Clique no anúncio. Veja "Identidade" (Página e Instagram), "Configuração do anúncio", "Criativo do anúncio" (onde entra a imagem ou o vídeo), "Texto principal", "Título" e o link de destino. À direita aparece a pré-visualização.
6. **Descarte.** Feche a edição. Na tabela, a campanha de treino aparece como rascunho. Marque a caixinha dela e use "Descartar" (ou "Excluir rascunho").

Deu certo quando: você passou pelos três níveis, a pré-visualização apareceu e o rascunho sumiu da tabela sem ter sido publicado.

## Aula 5. Onde fica o dinheiro

A conta de anúncios cobra pelo cartão ou pelo saldo que você coloca antes. Nada disso a fábrica faz por você.

1. **Abra a cobrança.** No Gerenciador, menu (as três linhas no canto de cima à esquerda) > "Cobrança e pagamentos".
2. **Forma de pagamento.** Em "Configurações de pagamento" você vê o cartão ou o saldo pré-pago. Pix e boleto entram como saldo pré-pago: "Adicionar fundos". Com saldo pré-pago, o anúncio para quando o saldo acaba.
3. **Limite de gastos da conta** (tarefa `limite`): é a trava da própria Meta, que vale mesmo se o plugin estiver desligado. Ponha a sua verba do mês, a da ficha.
4. **Imposto.** A Meta soma 12,15% de imposto ao valor usado. Por isso a fábrica fala em dois números: o do Gerenciador e o real, com imposto.

Deu certo quando: você sabe qual é a forma de pagamento da conta e o limite de gastos aparece com o valor que você escolheu.

## Aula 6. O que a fábrica vai te pedir

A fábrica monta o plano e cria tudo pausado. Estes gestos são seus, no Gerenciador. Cada um tem uma tarefa abaixo: digite `/trafego-meta:gerenciador <tarefa>` para ver de novo.

| tarefa | quando aparece |
|---|---|
| `ativar` | depois do `/trafego-meta:aplicar-campanha` |
| `limite` | antes de ativar, uma vez por conta |
| `regra` | depois de criar, para pausar anúncio caro sozinho |
| `pausar` | quando o relatório manda pausar, ou numa emergência |
| `midia` | quando o aplicar pede para subir uma imagem ou um vídeo, antes de criar |
| `csv` | quando a sua conta não está no beta do Meta Ads MCP |
| `ids` | quando o plano pede o número da conta, da Página ou do Pixel |
| `categoria` | negócio de imóveis, vagas de emprego ou crédito |
| `whatsapp` | depois do aplicar, antes de ativar: campanha de conversa no WhatsApp sem o campo da mensagem pronta |
| `melhorias` | depois do aplicar, antes de ativar: quando a revisão de política pede para desligar as melhorias de criativo |

## Tarefas

### ativar

1. **Termine o que o plano pediu.** Se o `plano.md` tem passos para "depois do aplicar" (mensagem pronta do WhatsApp, melhorias de criativo), faça agora, com tudo pausado: tarefas `whatsapp` e `melhorias`.
2. **Confira antes.** Na aba "Campanhas", ache a campanha com o prefixo da fábrica (`AI-` em conta real). Clique no nome e confira: orçamento por dia igual ao do `plano.md`; no conjunto, o local e o público; em cada anúncio, a pré-visualização, o texto e o link. Algo diferente do plano: não ative, avise no Claude Code.
3. **Ligue os três níveis.** A fábrica cria campanha, conjuntos e anúncios pausados. Ligue a chave da campanha, depois a de cada conjunto (aba "Conjuntos de anúncios") e a de cada anúncio (aba "Anúncios").
4. **Publique, se pedir.** Se aparecer o botão "Publicar" ou "Revisar e publicar", clique e confirme.

Deu certo quando: a coluna "Veiculação" mostra "Em análise" e, depois de algumas horas, "Ativa". "Rejeitada": clique no anúncio para ver o motivo e leve ao `/criativos:revisar-politica`.

### limite

1. **Abra.** Menu > "Cobrança e pagamentos" > "Configurações de pagamento".
2. **Defina.** Em "Limite de gastos da conta", clique em "Definir limite" (ou "Alterar"), digite a sua verba do mês (a que você informou na ficha, `verba.mensal_atual` do brief) e salve. É o mesmo valor que o `/trafego-meta:aplicar-campanha` mostra.
3. **Limite da campanha.** É outro número: o teto total da campanha (`orcamento_total_max` do teto). Normalmente ele já vem na campanha criada. Se o `/trafego-meta:aplicar-campanha` disse que a campanha saiu sem limite: abra a campanha, em "Orçamento" procure "Limite de gastos da campanha" e ponha o valor que ele mostrou.

Deu certo quando: o valor aparece na tela de pagamento. Quando a conta chega no limite, todos os anúncios param até você aumentar.

### regra

1. **Marque a campanha** da fábrica na aba "Campanhas".
2. **Crie a regra.** Na barra de cima, "Regras" > "Criar nova regra".
3. **Preencha.** "Aplicar regra a": anúncios ativos. "Ação": desativar anúncios. "Condições": "Valor usado" é maior que o valor que o aplicar mostrou e "Resultados" é menor que 1. "Período": últimos 7 dias. "Programação": continuamente. Deixe a notificação ligada.
4. **Salve** com um nome que comece com o prefixo da fábrica.

Deu certo quando: a regra aparece em "Regras" > "Gerenciar regras", ligada.

### pausar

1. **Ache.** Na aba "Campanhas", digite o prefixo da fábrica na busca.
2. **Desligue** a chave de cada campanha da lista.

Deu certo quando: a coluna "Veiculação" mostra "Desativada" em todas. O `/trafego-meta:parar-tudo` faz o mesmo pelo Claude Code, quando o Meta Ads MCP está conectado.

### midia

O aplicar pede isso antes de criar a campanha, então ainda não existe anúncio para abrir: o arquivo vai para a biblioteca de mídia da conta.

1. **Confira a conta** no seletor do topo do Gerenciador: a do plano.
2. **Abra a biblioteca.** No menu (as três linhas no canto de cima à esquerda), procure "Biblioteca de mídia" (ou "Imagens e vídeos").
3. **Carregue.** Clique em "Carregar" e escolha o arquivo de `fabrica/criativos/midia/` com o nome exato que o aplicar mostrou.
4. **Volte ao Claude Code** e escreva "subi". Ele lê de volta e confere pelo nome.

Deu certo quando: o arquivo aparece na biblioteca com o mesmo nome e o aplicar confirma que achou.

### csv

1. **Escolha o período:** os últimos 14 dias, no seletor de datas.
2. **Abra a aba "Anúncios"**, para vir anúncio por anúncio.
3. **Ponha as colunas** que o relatório lê: nome da campanha, do conjunto e do anúncio, "Valor usado (BRL)", "Impressões", "Alcance", "Cliques no link" e "Resultados" (em "Colunas" > "Personalizar colunas"). A lista completa está na referência do `/trafego-meta:relatorio`.
4. **Quebre por dia:** em "Detalhamento", escolha "Por tempo" > "Dia".
5. **Exporte.** No botão "Exportar" (ou "Relatórios" > "Exportar dados da tabela"), escolha `.csv` e baixe.
6. **Leve para a fábrica.** Ponha o arquivo na pasta do projeto e digite `/trafego-meta:relatorio csv <nome-do-arquivo>`. Para a frequência, o relatório pede um segundo export, sem a quebra por dia (`periodo <arquivo>`); ele explica quando precisar.

Deu certo quando: o relatório sai com o mesmo valor usado que a tela mostrava.

### ids

- **Conta de anúncios:** no seletor de contas, no topo do Gerenciador, o número embaixo do nome.
- **Página:** na sua Página do Facebook, "Sobre" > "Transparência da Página", o "ID da Página".
- **Pixel:** no Gerenciador de Eventos, "Fontes de dados", o número embaixo do nome do Pixel.

Deu certo quando: você colou só números no Claude Code. Número de cartão, senha ou código não é id: nunca cole.

### categoria

Negócio de imóveis, vagas de emprego ou crédito entra numa categoria especial da Meta. A fábrica já monta o plano assim, pelo nicho da sua ficha. Quando criar ou conferir à mão:

1. **Abra a campanha**, nível da campanha.
2. **Declare.** Em "Categorias especiais de anúncio", marque a do seu negócio: "Moradia" (imóveis), "Emprego" (vagas) ou "Produtos e serviços financeiros" (crédito).
3. **Aceite o público mais aberto.** Com a categoria, a Meta não deixa escolher idade nem gênero, e o raio em volta de um endereço fica maior. Isso é a regra, não um erro.

Deu certo quando: a categoria aparece marcada no nível da campanha.

### whatsapp

Faça depois do `/trafego-meta:aplicar-campanha`, com tudo ainda pausado e antes de ativar: só aí o anúncio existe.

1. **Abra o anúncio**, em "Configuração do anúncio" ou "Destino", ache "Mensagem de boas-vindas" (ou "Modelo de mensagem").
2. **Cole a mensagem pronta** que o plano mostrou, sem mudar uma palavra, e feche sem publicar.

Deu certo quando: a pré-visualização da conversa mostra o texto colado.

### melhorias

Faça depois do `/trafego-meta:aplicar-campanha`, com tudo ainda pausado e antes de ativar.

1. **Abra cada anúncio**, em "Criativo do anúncio".
2. **Desligue** "Melhorias de criativo da Advantage+" (ou "Otimizações de criativo"): abra a lista e desmarque cada opção.

Deu certo quando: as melhorias aparecem como desativadas. Elas mudam o texto e a imagem sem revisão, por isso a revisão de política pediu para desligar.

### pagamento

É a aula 5. Mostre os passos 1 e 2 e, se o aluno for ativar, a tarefa `limite`.
