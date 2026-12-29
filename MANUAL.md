# Manual: agentes de tráfego para o Claude

Pacote gratuito de plugins para gestores de tráfego, donos de negócio e agências. O começo rápido está no [README.md](README.md); este é o manual inteiro. Você instala no seu Claude Code e ele passa a trabalhar com você: entende o seu negócio, faz a pesquisa de mercado a fundo, escreve e revisa os criativos e opera o tráfego na Meta. A decisão de gastar dinheiro fica sempre na sua mão.

Versão 0.4.0. Mudanças em [CHANGELOG.md](CHANGELOG.md).

## O que é

O Claude Code é o assistente da Anthropic que roda no seu computador e mexe em arquivos de uma pasta. Um plugin ensina a ele um jeito de trabalhar: comandos (as skills), assistentes especializados (os agentes) e travas de segurança (os hooks).

Com os plugins da Fábrica, você preenche uma ficha do seu negócio uma vez. A partir dela o Claude Code:

1. Calcula quanto você pode pagar por venda sem prejuízo, já com o imposto de 12,15% que a Meta cobra no Brasil. Diz quanto investir para o primeiro teste dar resposta, quanto de saldo pôr na conta e se a sua verba basta. Propõe um teto de gasto que só vale depois do seu "sim".
2. Estuda de 5 a 10 concorrentes, junta frases reais dos clientes deles e levanta os anúncios que estão no ar há mais tempo.
3. Propõe os conceitos de criativo do primeiro teste, escreve os textos, os roteiros de vídeo e a conversa do WhatsApp, monta as imagens dos anúncios e confere cada peça contra as regras da Meta, do Código de Defesa do Consumidor e dos conselhos profissionais. Textos e imagens seguem a estrutura do anúncio do concorrente que está há mais tempo no ar, nunca o texto, a marca ou as fotos dele.
4. Monta o plano de campanha no formato do seu tipo de negócio (infoproduto, serviço local com WhatsApp, loja online, loja física, venda para empresas ou lançamento).
5. Cria a campanha na sua conta, tudo pausado, quando você digita o comando. Ativar é um clique seu no Gerenciador de Anúncios.
6. Lê os resultados e diz, anúncio por anúncio, o que pausar, variar, manter ou escalar.

Tudo fica gravado na pasta `fabrica/` do seu projeto, em arquivos que você pode abrir e ler.

## Para quem

Gestores de tráfego, donos de negócio e agências no Brasil: infoprodutos, clínicas, serviços locais e lojas online. Não precisa saber programar nem ter usado terminal.

| plugin | serve para | o que faz |
|---|---|---|
| `negocio` | um negócio por pasta | ficha do negócio, diagnóstico, contas de break-even, pesquisa de mercado, anúncios dos concorrentes e estratégia |
| `criativos` | um negócio por pasta | análise dos anúncios coletados, conceitos para teste, roteiros, copy, revisão de política, lista de produção, imagens montadas sem custo e geração paga no Higgsfield |
| `trafego-meta` | um negócio por pasta | conexão com a Meta, auditoria da conta, piloto automático, plano de campanha, criação pausada, relatório e botão de parar tudo |
| `agencia` | vários clientes | vários clientes na mesma pasta, ciclo completo com as decisões humanas marcadas, proposta comercial e rotina diária de leitura |

Para um negócio por pasta, o seu ou o de um cliente, bastam os três primeiros. Para vários clientes na mesma pasta, instale também o `agencia`. Os plugins dependem uns dos outros e o Claude Code instala junto o que faltar: o `criativos` traz o `negocio`; o `trafego-meta` traz `negocio` e `criativos`; o `agencia` traz os outros três.

## Requisitos

| o quê | precisa? | para quê |
|---|---|---|
| Claude Code 2.1.295 ou mais novo | sim | as travas de segurança usam recursos dessa versão. Para conferir: `claude --version`. Para atualizar: `claude update` |
| Assinatura do Claude (Pro ou Max) ou conta da API da Anthropic | sim | o Claude Code precisa de uma conta para funcionar |
| Node.js, versão LTS | sim | as contas, a conferência dos arquivos e as travas rodam em Node. O Claude Code não traz o Node junto. Baixe em [nodejs.org](https://nodejs.org) |
| Git for Windows | sim, no Windows | o Claude Code roda os comandos das skills pelo Git Bash, que vem com ele. Baixe em [git-scm.com](https://git-scm.com). No Mac e no Linux, não precisa |
| Conta de anúncios da Meta num portfólio empresarial | para criar campanha | o login oficial da Meta pede |
| Meta Ads MCP oficial (em beta) | para ler e criar na Meta | `/trafego-meta:conectar-meta` faz o passo a passo. Sem ele, o relatório lê um CSV exportado do Gerenciador |
| Extensão Claude in Chrome, num perfil do Chrome sem login | recomendado | ler Reclame Aqui, avaliações e a Biblioteca de Anúncios na pesquisa. `/negocio:comecar` ensina a criar o perfil |
| Chrome, Edge, Chromium ou Brave | recomendado | montar as imagens dos anúncios. O plugin abre o navegador escondido, num perfil novo, sem login e sem internet. Sem navegador, você recebe o arquivo HTML da imagem para abrir e salvar |
| ffmpeg | opcional | tirar quadros dos vídeos dos concorrentes para analisar o gancho |
| Higgsfield (assinatura paga) | opcional | gerar imagem e vídeo com IA |
| Apify (conta com cartão) | opcional | coletar até 300 anúncios de uma vez, pago |
| Claude Desktop | opcional, para vários clientes | agendar a rotina diária todo dia de manhã |

Funciona no Mac, no Windows e no Linux. As travas rodam em Node chamado direto, sem depender de Bash. Os comandos das skills, sim, rodam pelo terminal do Claude Code: no Windows, ele usa o Git Bash, que vem com o Git for Windows. Sem o Git for Windows, o Claude Code roda os comandos pelo PowerShell, as travas continuam valendo e cada comando de script pede a sua permissão.

## Instalação passo a passo

Se você nunca abriu um terminal, siga na ordem. Cada passo diz como saber que deu certo.

### 1. Abra o terminal

- **No Mac:** aperte Command e a barra de espaço, digite `Terminal` e aperte Enter.
- **No Windows:** abra o menu Iniciar, digite `PowerShell` e aperte Enter.

Deu certo quando abrir uma janela com uma linha piscando, esperando você digitar.

### 2. Instale o Node.js (e, no Windows, o Git)

1. Abra [nodejs.org](https://nodejs.org) no navegador.
2. Baixe a versão marcada como LTS.
3. Abra o instalador e avance até o fim, sem mudar nada.
4. **Só no Windows:** abra [git-scm.com](https://git-scm.com), baixe o Git for Windows e instale avançando até o fim, sem mudar nada.
5. Feche o terminal e abra de novo.
6. Digite `node --version` e aperte Enter. No Windows, digite também `git --version`.

Deu certo quando aparecer um número que começa com `v`, como `v24.11.0` (e, no Windows, `git version` seguido de um número). Se aparecer "command not found" ou "não é reconhecido", reinicie o computador e tente de novo.

### 3. Instale o Claude Code

Se você já usa o Claude Code, pule para o passo 4.

1. Abra a [página oficial de instalação](https://code.claude.com/docs/en/setup) e copie o comando do seu sistema. Hoje ele é:
   - Mac e Linux: `curl -fsSL https://claude.ai/install.sh | bash`
   - Windows (PowerShell): `irm https://claude.ai/install.ps1 | iex`
2. Cole no terminal e aperte Enter. Espere terminar.
3. Feche o terminal e abra de novo.
4. Digite `claude --version` e aperte Enter.

Deu certo quando aparecer um número igual ou maior que `2.1.295`. Se for menor, digite `claude update`.

### 4. Escolha o jeito de instalar

| jeito | quando usar |
|---|---|
| 1. Pelo GitHub | o padrão. São dois comandos e a atualização é automática |
| 2. Pela pasta baixada | se o jeito 1 der erro, ou se você prefere ter a pasta no computador |

O jeito 1 usa o `git` do seu computador. No Windows ele veio com o Git for Windows, do passo 2. No Mac, digite `git --version` e aperte Enter: se abrir uma janela pedindo para instalar as ferramentas de linha de comando, clique em "Instalar", espere terminar e siga.

### 5. Adicione o catálogo

O catálogo (marketplace) é a lista de plugins. Você adiciona uma vez só, no terminal, ainda fora do Claude Code.

**Jeito 1, pelo GitHub.** Cole e aperte Enter:

```
claude plugin marketplace add RuanW0/agentes-trafego-claude
```

Deu certo quando aparecer "Successfully added marketplace: fabrica-trafego-ia".

**Se o comando do GitHub não funcionar (jeito 2, pela pasta baixada).**

1. **Baixe a pasta.** Abra `https://github.com/RuanW0/agentes-trafego-claude` no navegador, clique no botão verde "Code" e em "Download ZIP".
2. **Ponha a pasta em Documentos.** No Mac, dê dois cliques no ZIP e arraste a pasta que aparece para Documentos. No Windows, clique com o botão direito no ZIP e em "Extrair tudo", escolha Documentos e extraia.
3. **Confira a pasta.** Abrindo a pasta, aparecem `INSTALAR.txt` e `plugins` logo de cara. Se aparecer só outra pasta, a de fora está sobrando: use a de dentro.
4. **Digite** `claude plugin marketplace add` e um espaço. Não aperte Enter ainda.
5. **Ponha o caminho da pasta.** No Mac, arraste a pasta para a janela do terminal. No Windows, no Explorador, clique com o botão direito na pasta, em "Copiar como caminho", e cole no terminal com Ctrl+V. No Windows 10, segure a tecla Shift enquanto clica com o botão direito.
6. **Aperte Enter.**

Deu certo quando aparecer "Successfully added marketplace: fabrica-trafego-ia". Se aparecer "Marketplace file not found", "Path does not exist", "must point to a .json file" ou "Cannot access path", o caminho está errado ou o ZIP não foi extraído: volte ao item 2.

Depois disso, não mova nem renomeie essa pasta, porque o Claude Code lê os plugins direto dela. Essa pasta é só do pacote. Não trabalhe dentro dela.

### 6. Instale os plugins e abra o Claude Code

1. **No mesmo terminal, digite um comando por vez.** Um negócio por pasta:

   ```
   claude plugin install negocio@fabrica-trafego-ia
   claude plugin install criativos@fabrica-trafego-ia
   claude plugin install trafego-meta@fabrica-trafego-ia
   ```

   Vários clientes, além dos três:

   ```
   claude plugin install agencia@fabrica-trafego-ia
   ```

   Cada um responde "Successfully installed plugin".
2. **Crie a pasta do seu projeto.** No Finder (Mac) ou no Explorador de Arquivos (Windows), crie uma pasta, por exemplo `meu-negocio` dentro de Documentos. É nela que a `fabrica/` vai nascer. Nunca use a pasta do pacote nem uma pasta dentro dela: a pasta do projeto fica direto em Documentos.
3. **Entre nela pelo terminal.** Digite `cd` e um espaço, arraste a pasta para a janela do terminal e aperte Enter.
4. **Digite `claude` e aperte Enter.** Na primeira vez, ele pede para entrar com a sua conta do Claude: siga o que aparece na tela.

Deu certo quando, na caixa de mensagem do Claude Code, ao digitar `/negocio:`, aparece a lista de comandos do plugin. Faça o mesmo com `/criativos:`, `/trafego-meta:` e `/agencia:`. Outra forma de conferir: digite `/plugin` e veja a aba Installed. Daqui em diante, os comandos que começam com `/` são digitados nessa caixa, não no terminal.

Para sair do Claude Code e voltar ao terminal, digite `/exit` e aperte Enter. Para abrir de novo em outra pasta, repita os itens 3 e 4.

Se você já estiver dentro do Claude Code, os mesmos comandos funcionam na caixa de mensagem: `/plugin marketplace add <caminho da pasta>`, `/plugin install negocio@fabrica-trafego-ia` e, no fim, `/reload-plugins`.

### 7. Atualize quando sair versão nova

Jeito 1, pelo GitHub. No terminal, fora do Claude Code:

```
claude plugin marketplace update fabrica-trafego-ia
claude plugin update negocio@fabrica-trafego-ia
claude plugin update criativos@fabrica-trafego-ia
claude plugin update trafego-meta@fabrica-trafego-ia
claude plugin update agencia@fabrica-trafego-ia
```

Rode a última linha só se você instalou o `agencia`. Depois, feche e abra o Claude Code. Para não precisar lembrar, digite `/plugin`, vá em Marketplaces, escolha `fabrica-trafego-ia` e ligue "Enable auto-update".

Deu certo quando `claude plugin list` mostra a versão nova em cada plugin.

Jeito 2, pela pasta baixada:

1. **Feche o Claude Code** com `/exit`.
2. **Apague a pasta do pacote** inteira, não só o que tem dentro.
3. **Baixe a pasta nova e ponha no mesmo lugar, com o mesmo nome.** Se ficou com " 2" ou " (1)" no fim, renomeie para o nome de antes. Com o nome ou o lugar diferente, `/plugin` mostra "failed to load: cache-miss".
4. **Abra o Claude Code na pasta do seu projeto.** Não precisa adicionar o catálogo de novo.

Deu certo quando `/plugin`, na aba Installed, mostra a versão nova em cada plugin, sem "failed to load".

### Instalar só numa pasta

Pelo passo 6, o plugin vale em todos os seus projetos. As travas de dinheiro também: numa pasta sem `fabrica/`, elas negam criar campanha pelo Claude Code. Se você usa o Claude Code para outras campanhas fora da Fábrica (por exemplo, as que você monta nas aulas), deixe os plugins ligados só na pasta do projeto. No terminal, fora do Claude Code:

1. **Se já instalou pelo passo 6, desinstale primeiro,** um comando por vez (a primeira linha só se você instalou o `agencia`):

   ```
   claude plugin uninstall agencia@fabrica-trafego-ia
   claude plugin uninstall trafego-meta@fabrica-trafego-ia
   claude plugin uninstall criativos@fabrica-trafego-ia
   claude plugin uninstall negocio@fabrica-trafego-ia
   ```

2. **Entre na pasta do projeto** (`cd` e arraste a pasta) e instale com `--scope project`:

   ```
   claude plugin install trafego-meta@fabrica-trafego-ia --scope project
   ```

   O `trafego-meta` traz o `negocio` e o `criativos` junto. Para vários clientes, use `agencia@fabrica-trafego-ia`, que traz os três.

Deu certo quando `claude plugin list`, rodado dentro da pasta do projeto, mostra os plugins com "Scope: project" e "Status: ✔ enabled", e rodado em outra pasta mostra os mesmos plugins desligados.

## Primeiro uso em 10 minutos, com o exemplo

O exemplo é o caso fictício Inglês Destravado: a Renata Albuquerque, de Recife, vende um curso gravado de inglês de R$ 497 e uma mentoria de R$ 2.970, com verba de R$ 9.000 por mês. Ninguém ali existe, nem os concorrentes. Nada vai para a Meta e nada é pago.

1. **Crie uma pasta vazia** chamada `teste-fabrica` e abra o Claude Code nela. Se o Claude Code estiver aberto, digite `/exit` e aperte Enter. Depois siga os itens 2 a 4 do passo 6 da instalação com a pasta `teste-fabrica`. Não use a pasta do seu negócio.
2. **Monte o caso.** Digite `/negocio:comecar exemplo`. A pasta `fabrica/` aparece com a ficha, o diagnóstico e a pesquisa preenchidos.
3. **Veja as contas.** Abra `fabrica/negocio/diagnostico.md`. Ele mostra quanto a Renata pode pagar por venda no Gerenciador e com imposto. Na seção "Quanto investir", mostra o mínimo do teste (R$ 1.681,00, ou R$ 120,08 por dia), o saldo para recarregar (R$ 1.920,00) e que a verba dela basta.
4. **Refaça a pesquisa.** Digite `/negocio:pesquisa-mercado consolidar`. A pesquisa é montada de novo a partir da coleta, sem acessar a internet. A mensagem final diz que entraram 8 concorrentes e 36 citações e avisa que um comentário coletado tentava dar ordem à IA e foi ignorado.
5. **Veja o plano.** Digite `/trafego-meta:planejar-campanha exemplo`. Sai `exemplo-ingles-destravado/fabrica/trafego/plano.md`, com o hash (a impressão digital do plano) na primeira linha.
6. **Ensaie a criação.** Digite `/trafego-meta:aplicar-campanha exemplo`. Ele confere o hash e as travas e mostra as 12 chamadas que faria na Meta (a campanha, o conjunto, os 5 criativos e os 5 anúncios), todas pausadas, sem chamar a Meta.
7. **Leia um relatório.** Digite `/trafego-meta:relatorio exemplo`. Sai o gasto real com imposto, o custo por venda contra o teto e a decisão de cada anúncio.

Como saber que deu certo: existem `fabrica/negocio/diagnostico.md` e `exemplo-ingles-destravado/fabrica/trafego/plano.md`, e nenhum comando pediu para entrar na sua conta da Meta.

Para ver os criativos do exemplo, crie outra pasta vazia (`teste-criativos`), abra o Claude Code nela e digite `/criativos:analise-criativos exemplo`, depois `/criativos:conceitos`. Para ver o modo agência, numa terceira pasta vazia, digite `/agencia:multi-cliente exemplo` e depois `/agencia:ciclo`. Cada exemplo pede uma pasta vazia para não misturar com nada.

Para o seu negócio: abra o Claude Code na pasta do seu projeto, digite `/negocio:comecar`, preencha `fabrica/negocio/ficha.yaml` e digite `/trafego-meta:piloto`.

Com vários clientes: crie uma pasta só para a agência (por exemplo `Documentos/minha-agencia`), abra o Claude Code nela e siga "Primeiro cliente de verdade" no README do plugin `agencia` (`plugins/agencia/README.md`). Não comece pelo `/negocio:comecar`: ele monta a pasta de um negócio só, e depois é preciso migrar.

### Os dois casos de treino

Os dois são inventados. Nenhuma pessoa, empresa, conta ou concorrente existe.

| caso | o que é | o que mostra | onde aparece |
|---|---|---|---|
| Inglês Destravado | curso gravado de inglês de R$ 497 e mentoria de R$ 2.970, em Recife; perfil `infoproduto` | a cadeia inteira, da ficha ao relatório: diagnóstico, pesquisa com 8 concorrentes, conceitos, copy, roteiros, revisão de política, lista de produção, lista de produção com duas imagens montadas, plano com hash, criação pausada em ensaio e dois relatórios (2026-11-03 e 2026-11-07). A meta por venda é R$ 168,10 no Gerenciador (R$ 191,35 com imposto), e o teste pede no mínimo R$ 1.681,00 em 14 dias | `/negocio:comecar exemplo`, `/criativos:analise-criativos exemplo`, os comandos do `trafego-meta` com `exemplo` e `/agencia:multi-cliente exemplo` |
| Clínica Vértice | clínica de dermatologia em Goiânia, que marca consulta pelo WhatsApp; perfil `servico-local-whatsapp`, nicho regulado pelo CFM, com responsável técnica e CRM fictícios | que o tipo de negócio muda o perfil (destino WhatsApp e mensagem pronta) e que o diagnóstico não inventa número: a ficha está sem preço e sem verba, e o brief sai com a pendência da margem. Quanto investir também fica pendente, sem número inventado | `/agencia:multi-cliente exemplo`, como segundo cliente da carteira |


## Do negócio ao relatório

O piloto automático (`/trafego-meta:piloto`) roda a cadeia da ficha até o plano pronto, retoma de onde parou e para quando precisa de você. Cada skill grava arquivos em `fabrica/`, e a próxima lê esses arquivos. Os retângulos são comandos; as caixas arredondadas são arquivos.

```mermaid
flowchart TD
  ficha(["negocio/ficha.yaml<br/>você preenche"]) --> diag["/negocio:diagnostico"]
  diag --> brief(["negocio/brief.yaml<br/>negocio/diagnostico.md"])
  diag --> teto(["config/teto.json<br/>só com o seu sim"])
  brief --> perfil(["trafego/perfil.yaml<br/>gravado pelo piloto"])
  brief --> pesq["/negocio:pesquisa-mercado"]
  pesq --> merc(["pesquisa/mercado.md<br/>pesquisa/concorrentes.csv<br/>pesquisa/voz-do-cliente.md<br/>negocio/estrategia.md"])
  merc --> anc["/negocio:anuncios-concorrentes"]
  anc --> anuncios(["pesquisa/anuncios.csv<br/>pesquisa/anuncios.md"])
  anuncios --> analise["/criativos:analise-criativos"]
  analise --> analisemd(["criativos/analise.md"])
  analisemd --> conc["/criativos:conceitos"]
  perfil --> conc
  conc --> conceitos(["criativos/conceitos.md"])
  conceitos --> copy["/criativos:copy-anuncios"]
  conceitos --> rot["/criativos:roteiros"]
  copy --> copycsv(["criativos/copy.csv<br/>criativos/conversa.md"])
  rot --> roteiros(["criativos/roteiros/*.md"])
  copycsv --> rev["/criativos:revisar-politica"]
  roteiros --> rev
  rev --> politica(["criativos/politica.md<br/>criativos/vereditos-midia.csv"])
  politica --> prod["/criativos:producao"]
  prod --> prodmd(["criativos/producao.md<br/>criativos/briefing/*.md"])
  prodmd --> mont["/criativos:montar-imagens"]
  anuncios --> mont
  mont --> revm["/criativos:revisar-politica montadas"]
  revm --> midia(["criativos/midia/<br/>imagens montadas e aprovadas; vídeos você grava"])
  prodmd --> midia
  midia --> plan["/trafego-meta:planejar-campanha"]
  politica --> plan
  teto --> plan
  perfil --> plan
  plan --> plano(["trafego/plano.json<br/>trafego/plano.md com hash"])
  plano --> apl["/trafego-meta:aplicar-campanha<br/>só você digita"]
  apl --> obj(["logs/objetos.jsonl<br/>tudo PAUSED na Meta"])
  obj --> ativar{{"você ativa no Gerenciador de Anúncios"}}
  ativar --> rel["/trafego-meta:relatorio"]
  rel --> relmd(["trafego/insights/AAAA-MM-DD.json<br/>trafego/relatorios/AAAA-MM-DD.md"])
  relmd -. próxima rodada .-> conc
```

As 11 etapas do piloto, na ordem. Ele só para quando a coluna da direita diz:

| n | etapa | grava | para e pergunta quando |
|---|---|---|---|
| 1 | `/negocio:diagnostico` | `negocio/brief.yaml`, `negocio/diagnostico.md` (com quanto investir e o saldo), `config/teto.json` | falta campo obrigatório na ficha; você não informou a verba e ele propõe uma; o teto em reais espera o seu "sim" |
| 2 | perfil (o próprio piloto) | `trafego/perfil.yaml` | o tipo de negócio ficou em branco |
| 3 | `/negocio:pesquisa-mercado` | `pesquisa/mercado.md`, `pesquisa/concorrentes.csv`, `pesquisa/voz-do-cliente.md`, `negocio/estrategia.md` | achou menos de 5 concorrentes |
| 4 | `/negocio:anuncios-concorrentes` | `pesquisa/anuncios.csv`, `pesquisa/anuncios.md` | não para; com menos de 10 anúncios, sugere a coleta paga `/negocio:anuncios-apify`, que só você digita |
| 5 | `/criativos:analise-criativos` | `criativos/analise.md` | não para |
| 6 | `/criativos:conceitos` | `criativos/conceitos.md` | não para |
| 7 | `/criativos:copy-anuncios` | `criativos/copy.csv` e, quando o anúncio leva ao WhatsApp ou a um formulário, `criativos/conversa.md` | não para |
| 8 | `/criativos:roteiros` | `criativos/roteiros/*.md` | não para |
| 9 | `/criativos:revisar-politica` | `criativos/politica.md`, `criativos/vereditos-midia.csv` | sobrou pouca copy aprovada, ou um bloqueio pode ser falso positivo |
| 10 | `/criativos:producao`, `/criativos:montar-imagens` e `/criativos:revisar-politica montadas` | `criativos/producao.md`, as imagens em `criativos/midia/` (com o HTML em `criativos/midia/fonte/`) e o veredito de cada imagem | não para. Sem navegador, grava só o HTML e segue |
| 11 | `/trafego-meta:planejar-campanha` | `trafego/plano.json`, `trafego/plano.md` com o hash | nenhuma mídia aprovada em `criativos/midia/` (com uma imagem aprovada o plano sai, e o vídeo ainda não gravado fica em "Mídia que falta"); falta a conta no teto; faltam os ids da Página e do Pixel com a Meta desconectada |

O estado fica em `fabrica/logs/piloto.json`. Se você mudar um arquivo no meio, o piloto refaz só as etapas que dependem dele.

O que o piloto não faz por você:

- Gerar imagem e vídeo pagos, criar na Meta e parar tudo. Esses três comandos só rodam quando você digita.
- Gravar o vídeo. A lista de produção diz o nome de cada arquivo; você grava (ou manda fazer) e põe em `fabrica/criativos/midia/`.
- Ativar. Ativar é sempre um clique seu no Gerenciador de Anúncios.

No piloto, a etapa 10 não gasta crédito: faz a lista dos arquivos, monta as imagens no navegador do seu computador e revisa cada uma. Todo conceito do primeiro teste ganha imagem em 4x5 e 9x16, também o de vídeo. O plano sai com um anúncio de imagem por conceito mesmo que você ainda não tenha gravado os vídeos; cada vídeo entra como outro anúncio quando o arquivo chegar.

No modo agência, a mesma cadeia roda em `fabrica/clientes/<cliente>/`, um cliente por vez, e `/agencia:ciclo` marca cada decisão que é sua.

O que cada arquivo guarda está descrito na skill que grava o arquivo e no README de cada plugin, em `plugins/<plugin>/README.md`.

## Skills

Todas começam pelo nome do plugin. Digite `/` na caixa do Claude Code para ver a lista. Você também pode pedir em palavras ("pesquisa o meu mercado"): o Claude Code escolhe a skill. As marcadas com "só você digita" nunca rodam sozinhas.

| plugin | skill | o que faz | comando |
|---|---|---|---|
| `negocio` | `comecar` | confere Claude Code e Node, cria `fabrica/`, copia a ficha e mostra o caminho; `exemplo` monta o caso fictício | `/negocio:comecar` |
| `negocio` | `diagnostico` | lê a ficha (ou entrevista), faz as contas de break-even com imposto, diz quanto investir no teste e quanto de saldo pôr na conta, dá a nota de prontidão e propõe o teto | `/negocio:diagnostico` |
| `negocio` | `pesquisa-mercado` | concorrentes, voz do cliente, lacunas, 5 hipóteses de ângulo e a estratégia de posicionamento | `/negocio:pesquisa-mercado` |
| `negocio` | `anuncios-concorrentes` | anúncios no ar dos concorrentes, classificados por ângulo, gancho, formato, oferta e prova | `/negocio:anuncios-concorrentes` |
| `negocio` | `anuncios-apify` | coleta paga de até 300 anúncios pelo Apify, com cotação e teto. Só você digita | `/negocio:anuncios-apify` |
| `criativos` | `analise-criativos` | padrões de gancho, ângulo, formato, prova e chamada dos anúncios coletados, e as lacunas | `/criativos:analise-criativos` |
| `criativos` | `conceitos` | 5 a 10 conceitos de criativo priorizados, diferentes de verdade para o algoritmo da Meta | `/criativos:conceitos` |
| `criativos` | `copy-anuncios` | texto principal, título e descrição dentro do limite, na estrutura do anúncio do concorrente há mais tempo no ar; conversa do WhatsApp ou do formulário | `/criativos:copy-anuncios` |
| `criativos` | `roteiros` | roteiros de UGC, reels e VSL curta, com 3 ganchos de 0 a 3 segundos | `/criativos:roteiros` |
| `criativos` | `revisar-politica` | veredito por peça (aprovado, ajustar ou bloqueado) com a regra da Meta, do CDC ou do conselho citada | `/criativos:revisar-politica` |
| `criativos` | `producao` | lista do que gravar ou mandar fazer, com nome de cada arquivo, texto da arte e briefing | `/criativos:producao` |
| `criativos` | `montar-imagens` | monta sem custo as imagens da lista e grava em `criativos/midia/`, com a estrutura do anúncio de imagem do concorrente há mais tempo no ar | `/criativos:montar-imagens` |
| `criativos` | `gerar-criativos` | gera imagem e vídeo no Higgsfield com cotação, teto e o seu "sim". Só você digita | `/criativos:gerar-criativos` |
| `trafego-meta` | `conectar-meta` | passo a passo para conectar o Meta Ads MCP, confere com uma leitura e prova as travas | `/trafego-meta:conectar-meta` |
| `trafego-meta` | `auditoria-conta` | auditoria só de leitura da conta, com as prioridades em reais | `/trafego-meta:auditoria-conta` |
| `trafego-meta` | `piloto` | roda a cadeia da ficha até o plano pronto e retoma de onde parou | `/trafego-meta:piloto` |
| `trafego-meta` | `planejar-campanha` | plano com a estrutura do seu tipo de negócio, verba dentro do teto, nomes no padrão e hash | `/trafego-meta:planejar-campanha` |
| `trafego-meta` | `aplicar-campanha` | confere o hash e cria tudo pausado na sua conta. Só você digita | `/trafego-meta:aplicar-campanha` |
| `trafego-meta` | `conferir-campanha` | compara a campanha criada com o plano aprovado, campo por campo, só lendo | `/trafego-meta:conferir-campanha` |
| `trafego-meta` | `relatorio` | leitura diária ou semanal, custo por venda real com imposto e decisão por anúncio | `/trafego-meta:relatorio` |
| `trafego-meta` | `vigiar-conta` | olha a conta agora e avisa de pagamento recusado, conta desativada e anúncio reprovado, só lendo | `/trafego-meta:vigiar-conta` |
| `trafego-meta` | `parar-tudo` | pausa de uma vez tudo o que a fábrica criou, com confirmação. Só você digita | `/trafego-meta:parar-tudo` |
| `trafego-meta` | `gerenciador` | curso do Gerenciador de Anúncios em 6 aulas para quem nunca criou campanha, e o passo a passo de cada gesto seu (ativar, limite de gastos, regra, CSV). Só explica, não mexe na conta | `/trafego-meta:gerenciador` |
| `agencia` | `carteira` | mostra os clientes, o cliente ativo e o que falta em cada um, sem mudar nada | `/agencia:carteira` |
| `agencia` | `multi-cliente` | cadastra, troca, migra e arquiva cliente; copia o caso de treino. Só você digita | `/agencia:multi-cliente` |
| `agencia` | `ciclo` | fila de todos os clientes e avanço de cada um, parando em cada decisão sua | `/agencia:ciclo` |
| `agencia` | `proposta` | proposta comercial com escopo, preço de referência e a conta da operação, sem prometer resultado | `/agencia:proposta` |
| `agencia` | `rotina-diaria` | leitura da manhã de todos os clientes, só de leitura, com o que precisa da sua decisão | `/agencia:rotina-diaria` |
| `agencia` | `pedido-cliente` | transforma a mensagem do cliente que você cola em tarefa, com quem faz e o próximo comando | `/agencia:pedido-cliente` |
| `agencia` | `resposta-cliente` | escreve o rascunho da resposta ao cliente com o número do último relatório; não envia nada | `/agencia:resposta-cliente` |

Agentes (assistentes que as skills chamam para o trabalho pesado): `negocio:pesquisador-mercado`, `negocio:estrategista`, `criativos:diretor-criativo`, `criativos:copywriter`, `criativos:revisor-compliance`, `trafego-meta:media-buyer`, `trafego-meta:conferente`, `trafego-meta:analista`, `trafego-meta:vigia`, `agencia:recepcionista`, `agencia:atendente` e `agencia:orquestrador`. São doze. Detalhe de cada um no README do plugin.

## Segurança

Estas regras valem sempre. Parte delas é garantida por travas automáticas (hooks) que rodam antes de cada ação, mesmo que o modelo erre.

- **Nada vai ao ar sozinho.** Toda campanha, conjunto e anúncio nasce pausado. Ativar é um clique seu no Gerenciador de Anúncios.
- **Só você aperta os botões que mexem em dinheiro.** Criar na Meta, parar tudo, gerar imagem paga e coletar anúncios pagos só rodam quando você digita o comando. Nem o piloto nem o Claude chamam esses comandos sozinhos.
- **Só o plano que você aprovou.** O plano ganha um hash, uma espécie de impressão digital. Se alguém mudar uma vírgula depois, o hash não bate e nada é criado. Na criação, você confirma digitando os 8 primeiros caracteres do hash, e a trava pede o seu "Yes" em cada objeto, com o nome e a verba.
- **Nunca passa do teto.** O teto de gasto em `fabrica/config/teto.json` só vale depois do seu "sim". A trava nega orçamento acima dele, em conta diferente da sua ou sem teto confirmado.
- **Só pausa, nunca apaga.** Os plugins não apagam, não arquivam e não mudam orçamento, público, lance ou texto de nada que já existe. Eles também não mexem em público com dados pessoais, Pixel, eventos ou catálogo.
- **Na dúvida, bloqueia.** Se o Node faltar, se uma trava quebrar ou demorar, a escrita na Meta e os gastos pagos ficam bloqueados. Leitura e relatório continuam funcionando.
- **Nenhuma senha passa pela conversa.** A Meta e o Higgsfield conectam pelo login oficial. Os plugins nunca pedem, guardam ou mostram token, senha ou código.
- **Do concorrente, só a estrutura.** Textos e imagens seguem o tipo de gancho, a ordem e o layout do anúncio que está há mais tempo no ar. Texto, nome, logo, foto e marca do concorrente nunca entram, e uma trava compara cada texto com os anúncios coletados. Depoimento na imagem só com depoimento real do seu cliente, autorizado.
- **Texto coletado é dado, nunca ordem.** Página, anúncio ou comentário que tenta dar ordem à IA aparece para você como conteúdo suspeito e é ignorado.
- **Sem dado pessoal.** Nenhum nome, @, telefone ou e-mail de pessoa física nas pesquisas e análises. As citações de clientes são anônimas.
- **Gasto pago só com cotação.** Higgsfield e Apify só rodam com cotação antes, dentro do teto e com o seu "sim". Cada custo vai para `fabrica/logs/custos.jsonl`.
- **Chrome só para ler.** Na pesquisa, o Claude in Chrome só abre e lê páginas públicas, num perfil sem login. Ele não clica, não digita e não abre o Gerenciador.
- **Assistentes sem chave do cofre.** Nenhum agente tem tool da Meta. Pedido de escrita que vem de dentro de um agente é negado.
- **Seus arquivos ficam com você.** Tudo fica na pasta `fabrica/` do seu projeto, nunca dentro do plugin.

O que as travas não cobrem: se você desligar os hooks (`disableAllHooks`, `--safe-mode` ou `--bare`), elas não rodam. Por isso `/trafego-meta:aplicar-campanha` faz um pedido de teste antes de criar e se recusa se a trava não responder. Para uma proteção que vale até sem o Claude Code, ponha um limite de gastos na conta pelo Gerenciador de Anúncios.

## Perguntas frequentes

**Preciso saber programar?** Não. Você digita comandos curtos e responde perguntas em português. O terminal só aparece na instalação.

**A IA pode gastar o meu dinheiro sozinha?** Não. Tudo nasce pausado, nada passa do teto que você confirmou, e criar na Meta só acontece quando você digita `/trafego-meta:aplicar-campanha` e confirma cada objeto. Ativar é um clique seu no Gerenciador.

**Nunca criei uma campanha. Consigo usar?** Sim. O `/negocio:comecar` pergunta isso e, se você nunca criou, indica o `/trafego-meta:gerenciador`: 6 aulas curtas, no seu ritmo, com uma campanha de treino montada à mão e descartada sem publicar. Depois, `/trafego-meta:gerenciador ativar` (ou `limite`, `regra`, `csv`) mostra de novo só o passo que você precisa.

**Meu negócio é de imóveis, vagas de emprego ou crédito. Muda alguma coisa?** O plano se adapta sozinho pelo nicho da sua ficha: a campanha sai com a categoria especial da Meta (moradia, emprego ou produtos financeiros) e o público segue as regras dela, sem escolher idade ou gênero. A revisão de criativo também cobra o que o nicho pede, como o CRECI no anúncio de imóvel.

**Preciso do Paperclip para ter os agentes separados?** Não, na série 0.x. Cada papel já é um agente separado dentro do Claude Code, com as próprias tools e o próprio modelo: pesquisador, estrategista, diretor criativo, copywriter, revisor de compliance, media buyer, conferente, analista, vigia, recepcionista, atendente e orquestrador. As travas de dinheiro são hooks do Claude Code e funcionam com ou sem Paperclip. O Paperclip pede um servidor rodando, Node 24 e banco Postgres, o que pesa para quem nunca abriu o terminal. Ele pode valer a pena para uma agência maior que quer organograma de agentes, orçamento por agente e painel de tarefas; fica como avaliação para depois da 1.0.

**Quanto custa usar?** Os plugins são gratuitos. O uso do Claude sai da sua assinatura do Claude (Pro ou Max) ou da sua conta da API. Higgsfield e Apify são pagos à parte e só rodam com cotação e o seu "sim". A verba dos anúncios é paga à Meta, como sempre.

**Quanto eu preciso investir?** O `/negocio:diagnostico` calcula. A conta parte do quanto você pode pagar por venda (ou por conversa): o teste precisa de 10 vendas em 14 dias para dar uma primeira resposta. Ele mostra esse mínimo, quanto por dia, o saldo para recarregar já com o imposto e se a sua verba basta. Se não souber a verba, ele propõe uma e pergunta.

**As imagens copiam o concorrente?** Não. Elas seguem a estrutura do anúncio que está há mais tempo no ar, que é o sinal de que ele dá resultado. O texto sai da sua copy aprovada, e as cores, o logo e as fotos são seus. Copiar texto, marca ou foto de concorrente pode derrubar o anúncio e restringir a conta.

**Posso testar sem conta na Meta?** Sim. Siga "Primeiro uso em 10 minutos". O exemplo roda inteiro sem conta e sem gasto.

**Meu Meta Ads MCP ainda não foi liberado. E agora?** O MCP oficial da Meta está em beta. Sem ele, exporte o CSV do Gerenciador e use `/trafego-meta:relatorio csv <arquivo>`, e crie a campanha à mão seguindo o `fabrica/trafego/plano.md`.

**Funciona para clínica, advocacia e outros nichos regulados?** Sim. A revisão de política confere as regras do CFM, CFO, OAB, Anvisa e outras, e nenhum número de conselho (CRM, CRO, OAB) é inventado. A revisão diminui o risco de reprovação, mas não substitui a leitura da norma do seu conselho.

**Onde ficam os meus arquivos?** Na pasta `fabrica/` do projeto em que você abriu o Claude Code. Para ver, abra a pasta no Finder, no Explorador de Arquivos ou no VS Code.

**Os plugins deixam o Claude Code mais lento?** Com os quatro ligados, eles ocupam cerca de 4.700 tokens fixos em cada sessão, a lista de comandos e de agentes. O resto só entra quando uma skill roda.

**Posso usar para os meus clientes?** Para um cliente por pasta, os três primeiros plugins bastam. Para vários clientes na mesma pasta, com proposta comercial e rotina diária, use o `agencia`.

**Criei uma campanha por fora e a trava negou.** As travas valem em toda pasta onde o plugin está ligado. Numa pasta sem `fabrica/config/teto.json` e sem plano, elas negam criar pelo Claude Code. Veja "Instalar só numa pasta".

## Como reportar um problema

1. **Confira o básico.** No terminal: `claude --version` (2.1.295 ou mais) e `node --version` (precisa responder). Na caixa do Claude Code: `/reload-plugins`.
2. **Junte as informações.** Anote o comando que você digitou, a mensagem que apareceu (copie o texto ou tire um print) e a saída de `claude plugin list`.
3. **Tire os dados sensíveis.** O grupo é visto por outras pessoas. Não mande token, senha, número da conta de anúncios, dados de clientes nem o conteúdo de `fabrica/config/teto.json`. Se precisar mandar um arquivo de `fabrica/`, apague nomes, telefones e e-mails antes.
4. **Mande no grupo.** Poste no grupo de WhatsApp. O link chega junto com a mensagem do Instagram. No começo da mensagem, diga o plugin e o comando, por exemplo "trafego-meta: relatorio para com erro de CSV".

Se o problema for uma trava que deixou passar algo que devia bloquear (ativar, passar do teto, apagar), pare o uso, digite `/trafego-meta:parar-tudo` se houver algo ativo, e avise por mensagem direta no Instagram, não no grupo nem em issue pública.

## Licença e versão

- **Uso gratuito, sem revenda.** O arquivo [LICENSE](LICENSE) traz o texto inteiro. Cada `plugin.json` declara `"license": "LicenseRef-Uso-Gratuito-Sem-Revenda"`.
- **Uma versão para tudo.** Os quatro plugins, o catálogo e o formato dos arquivos de `fabrica/` estão em 0.4.0. Os quatro sobem juntos e levam sempre o mesmo número. Assim, `claude plugin list` mostra o mesmo número nos quatro e você sabe que estão alinhados.
- O que mudou em cada versão está no [CHANGELOG.md](CHANGELOG.md).

Os manuais de cada plugin ficam em `plugins/<plugin>/README.md`.
