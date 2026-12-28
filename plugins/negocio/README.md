# Plugin negocio

Primeiro plugin dos agentes de tráfego para o Claude. Ele transforma o que você sabe do seu negócio em números e em pesquisa: quanto você pode pagar por venda sem prejuízo, quem são os seus concorrentes, o que os clientes falam com as próprias palavras e quais anúncios estão no ar há mais tempo. Tudo com fonte e data, e tudo gravado em arquivos que os outros plugins (`criativos` e `trafego-meta`) leem depois.

Para quem: gestores de tráfego, donos de negócio e agências, mesmo sem experiência com terminal.

Versão 0.3.0.

## O que ele faz

1. Você preenche uma ficha do negócio uma vez (ou responde uma entrevista).
2. O diagnóstico calcula o break-even (o máximo que uma venda pode custar sem prejuízo), já com o imposto de 12,15% que a Meta cobra no Brasil. Diz quanto investir para o teste dar resposta, quanto de saldo pôr na conta (ou a fatura estimada, se a conta é no cartão) e se a sua verba basta; se não basta, mostra o mínimo e as saídas. Se você não souber a verba, ele propõe uma e pergunta. Depois dá uma nota de prontidão para anunciar e propõe um teto de gasto, que só vale depois do seu "sim".
3. A pesquisa de mercado estuda de 5 a 10 concorrentes e junta 30 ou mais frases reais de clientes (Reclame Aqui, avaliações do Google, YouTube, Instagram, Reddit e fóruns), organizadas em dores, desejos, objeções, gatilhos e linguagem. Fecha com 5 hipóteses de ângulo para anúncio e uma estratégia de posicionamento.
4. Os anúncios dos concorrentes saem da Biblioteca de Anúncios da Meta, do Google e do TikTok, classificados por ângulo, gancho, formato, oferta, prova, botão e público.

## Instalar

Dentro do Claude Code, digite uma linha de cada vez:

```
/plugin marketplace add ~/Documents/fabrica-trafego-ia
/plugin install negocio@fabrica-trafego-ia
/reload-plugins
```

Troque `~/Documents/fabrica-trafego-ia` pelo lugar onde a pasta do pacote está. Pelo GitHub, use `RuanW0/agentes-trafego-claude` no lugar do caminho (MANUAL.md da raiz, passo 5).

Como saber que deu certo: digite `/negocio:` e a lista de comandos do plugin aparece.

Os outros plugins da Fábrica: `/plugin install criativos@fabrica-trafego-ia` e `/plugin install trafego-meta@fabrica-trafego-ia`. O `trafego-meta` traz o piloto automático, que roda este plugin e os outros em sequência até o plano de campanha.

## Requisitos

| o quê | para quê | obrigatório |
|---|---|---|
| Claude Code 2.1.295 ou mais novo | recursos de hook que as travas usam. Para atualizar: `claude update` no terminal | sim |
| Node.js versão LTS ([nodejs.org](https://nodejs.org)) | as contas, a conferência dos arquivos e as travas de segurança rodam em Node. O Claude Code não traz o Node junto | sim |
| Claude in Chrome (extensão e `/chrome`) num perfil do Chrome sem login em nada | ler Reclame Aqui, avaliações do Google, Biblioteca de Anúncios e outras páginas que precisam de navegador. O `/negocio:comecar chrome` mostra como criar o perfil, passo a passo | recomendado; sem ele a pesquisa fica mais pobre e a etapa de anúncios sai "sem coleta": a cadeia segue sem os anúncios dos concorrentes, e você coleta depois |
| Meta Ads MCP oficial (`/trafego-meta:conectar-meta`) | a tool `ads_library_search`, que só lê a Biblioteca de Anúncios [validar: pode não existir no MCP oficial; o caminho padrão é o Chrome] | não |
| Plugin do Apify, com conta e cartão | coleta paga de até 300 anúncios (`/negocio:anuncios-apify`) | não |

Este plugin não usa ffmpeg nem Higgsfield; eles entram no plugin `criativos`.

## Primeiro uso em 5 minutos, com o exemplo

O exemplo é o caso fictício Inglês Destravado: a Renata Albuquerque, 38 anos, de Recife, vende um curso gravado de R$ 497 pela Cakto e a mentoria Destrava 90 de R$ 2.970 pelo WhatsApp, com verba de R$ 9.000 por mês. Ninguém ali existe, nem os concorrentes; os links usam o domínio `.example`, que não abre.

1. Crie uma pasta vazia no computador, por exemplo `teste-fabrica`.
2. Abra o Claude Code nessa pasta (no terminal: `cd teste-fabrica` e depois `claude`; no VS Code: abrir a pasta e iniciar o Claude Code).
3. Digite `/negocio:comecar exemplo`. A pasta `fabrica/` aparece com tudo preenchido.
4. Abra `fabrica/negocio/diagnostico.md` para ver as contas e a seção "Quanto investir" (no caso, R$ 1.681,00 de mínimo para o teste e R$ 1.920,00 de saldo para recarregar), e `fabrica/pesquisa/voz-do-cliente.md` para ver a pesquisa.
5. Digite `/negocio:pesquisa-mercado consolidar` e veja a pesquisa ser montada de novo a partir da coleta, sem acessar a internet.

Como saber que deu certo: a mensagem final diz quantos concorrentes e citações entraram (8 concorrentes e 36 citações) e avisa que um comentário coletado tentava dar ordem à IA e foi ignorado.

Para o seu negócio, abra o Claude Code na pasta do seu projeto e digite `/negocio:comecar`.

## Comandos

| comando | o que faz | exemplo de pedido |
|---|---|---|
| `/negocio:comecar` | confere Claude Code e Node, cria `fabrica/`, copia a ficha e mostra o caminho; `exemplo` monta o caso fictício; `chrome` mostra como criar o perfil do Chrome sem login | "Acabei de instalar, por onde começo?" |
| `/negocio:diagnostico` | lê a ficha (ou entrevista), faz as contas, diz quanto investir no teste e quanto de saldo pôr na conta, dá a nota de prontidão e grava `brief.yaml`, `diagnostico.md` e o teto; `teto` revê só o teto | "Preenchi a ficha, quanto posso pagar por venda?" |
| `/negocio:pesquisa-mercado` | concorrentes, voz do cliente, lacunas, 5 hipóteses e a estratégia; `consolidar` refaz só a montagem; `refazer <slug>` coleta de novo um concorrente | "Pesquisa o meu mercado e o que os clientes reclamam." |
| `/negocio:anuncios-concorrentes` | anúncios no ar dos concorrentes, com taxonomia e sinais de desempenho; `consolidar` refaz só a montagem. Sem Chrome, Meta Ads MCP e Apify, grava a etapa como "sem coleta" (no piloto, sozinha; fora dele, depois do seu sim) e não chama agente | "Quais anúncios os meus concorrentes estão rodando?" |
| `/negocio:anuncios-apify` | coleta paga pelo Apify, com cotação, teto e seu "sim". Só roda quando você digita | "/negocio:anuncios-apify 200" |

Todos aceitam `piloto` como argumento, que é como o `/trafego-meta:piloto` os chama: perguntam só o que bloqueia e terminam com um resumo curto.

## Agentes

| agente | papel | modelo | o que pode fazer |
|---|---|---|---|
| `negocio:pesquisador-mercado` | coleta um concorrente por chamada; a skill dispara vários ao mesmo tempo, cada um na própria aba do Chrome | Haiku na pesquisa de mercado; Sonnet nos anúncios (a classificação é julgamento) | ler páginas públicas (busca, leitura de página, Chrome só leitura), ler arquivos só dentro de `fabrica/` e do plugin, e gravar só em `fabrica/pesquisa/coleta/` e `fabrica/pesquisa/fontes/coleta/<concorrente>/` |
| `negocio:estrategista` | da ficha ao brief e ao diagnóstico (Sonnet); da pesquisa à estratégia (Opus) | Sonnet ou Opus | ler os arquivos que a skill indicar e gravar só `brief.yaml`, `diagnostico.md` e `estrategia.md` |

Nenhum agente tem tool da Meta, Bash, nem acesso para criar outros agentes.

## Arquivos que ele grava

Na pasta do seu projeto, nunca dentro do plugin. Formato de cada um em `docs/contratos.md` do repositório.

```
fabrica/
├── negocio/      ficha.yaml (sua), brief.yaml, diagnostico.md, estrategia.md
├── pesquisa/     coleta/, fontes/, mercado.md, concorrentes.csv, voz-do-cliente.md, anuncios.csv, anuncios.md
├── config/       teto.json (só depois do seu "sim")
└── logs/         custos.jsonl (custo aproximado de cada etapa)
```

Mensagens dos seus clientes (WhatsApp, direct, e-mail) são a melhor fonte de pesquisa. Cole em `fabrica/pesquisa/fontes/aluno/` (um arquivo `.txt` por fonte, sem nome nem telefone) e digite `/negocio:pesquisa-mercado consolidar`. Essa pasta é só sua: nenhum agente grava nela.

## Segurança: o que este plugin nunca faz

- Não cria, altera, ativa nem apaga nada na Meta. Da Meta, ele só usa a busca da Biblioteca de Anúncios, que lê.
- Não pede, não guarda e não mostra token, senha ou código de acesso.
- Não faz login em site nenhum. No Chrome, só abre e lê páginas públicas; não clica, não digita, não roda script.
- Não obedece a texto coletado. Página, anúncio ou comentário que tenta dar ordem à IA vira "conteúdo suspeito" no relatório.
- Não coleta dado pessoal: nenhum nome, @, telefone ou e-mail de pessoa física nas tabelas e relatórios. As citações são anônimas.
- Não grava teto de gasto sem o seu "sim" escrito, e não gasta dinheiro sem cotação e confirmação. O Apify vem desligado (teto 0).

Travas automáticas (hooks) garantem parte disso mesmo que o modelo erre. Elas valem a sessão inteira, também depois que você responde uma pergunta no meio de uma skill:

- `trava-agentes`: o pesquisador e o estrategista só gravam nos caminhos deles, só leem dentro de `fabrica/` e da pasta do plugin, e só abrem endereço público (nada de IP, localhost ou endereço com parâmetros longos, que serviriam para mandar dado para fora). A Biblioteca de Anúncios eles leem só pelo Chrome: por leitura simples ela recusa o acesso, e a trava nega para não gastar à toa. As pastas `fontes/aluno/` e `fontes/anuncios/` ficam só com você e com as skills.
- `guarda-config`: toda gravação de `config/teto.json` mostra os valores novos e os atuais e pede a sua confirmação, mesmo com uma regra que libera `fabrica/`. O registro de custos (`logs/custos.jsonl`) só é gravado pelos scripts do plugin. Nenhum agente grava nas pastas `config/` e `logs/`, de nenhum plugin, nem pelo terminal. Escrever `CONFIG` ou `Logs` em maiúscula não escapa da regra, porque o Mac abre os dois nomes como o mesmo arquivo. Pelo terminal, a trava também nega, na conversa principal: curinga (`*`, `?`, `[ ]`) em caminho de `config/` ou `logs/` da fábrica, gravação na pasta `config/` ou `logs/` inteira (ou rodando dentro dela), atalho (`ln`) dentro da fábrica e cópia de pasta inteira para a fábrica ou acima dela. Os scripts do próprio plugin passam. Um atalho (symlink) que aponta para `config/` ou `logs/` não escapa: o caminho é conferido pelo endereço real, e gravar o teto por um atalho é negado. O arquivo do cliente ativo (`config/cliente-ativo.json`) é guardado pelo plugin `agencia`.
- `guarda-chrome`: num projeto com `fabrica/`, o Chrome só lê e navega. Clique, digitação, script, envio de arquivo, rede, console e páginas logadas (Gerenciador, Events Manager, Gmail, WhatsApp Web) são negados.
- `aprovacao-apify` e `guarda-apify`: a coleta paga só roda com uma cotação que você aprovou na pergunta da skill há menos de 60 minutos, para o mesmo pedido, com o teto ligado, até 300 itens e a sua confirmação no terminal. Vinda de agente ou num modo sem humano, é negada.
- `guarda-meta-reserva`: nega qualquer tool da Meta chamada pelo pesquisador ou pelo estrategista (regra `agente_sem_meta`). O resto ele deixa passar sem decidir: quem cuida de tudo que escreve na Meta (criar pausado, pausar, teto, ativar, apagar) é o guarda de dinheiro do plugin `trafego-meta`. Este plugin não cria campanha: quem cria é o `/trafego-meta:aplicar-campanha`, que só você digita.

Todas falham fechado: sem o Node, com o script quebrado ou com tempo esgotado, a ação é bloqueada. Por isso o Node é obrigatório.

Permissões: o Claude Code pede licença antes de gravar arquivos. As skills de diagnóstico e de pesquisa já liberam a gravação dentro de `fabrica/` enquanto rodam [validar se a liberação vale para os agentes que elas chamam]. Para não aprovar um por um, digite `/permissions`, escolha Allow, cole `Edit(fabrica/**)` e confirme. O teto continua pedindo a sua confirmação.

## Limites conhecidos

- A Biblioteca de Anúncios não mostra gasto, impressões nem alcance de anúncio comercial no Brasil. "Dias no ar" e "versões" são indício do que funciona, não prova.
- Sem login, Instagram e TikTok mostram pouco; Google Maps e YouTube podem não mostrar avaliações e comentários sem clique ou rolagem. A skill registra o que ficou de fora.
- Tamanho de mercado em nicho pequeno é ordem de grandeza, com premissas e confiança escritas.
- O custo em `logs/custos.jsonl` é aproximado. Quem usa assinatura Pro ou Max não paga por token; o número serve para comparar etapas.
- Sem o Node instalado, as travas bloqueiam: gravar e ler arquivos, usar o Chrome, o Apify e as tools da Meta ficam parados enquanto o plugin estiver ativo. Instale o Node (o `/negocio:comecar` confere).
- As travas do terminal (comando que cita `teto.json` ou `custos.jsonl`, curinga, atalho ou cópia de pasta em `config/` e `logs/`) comparam o texto do comando. Elas param o caminho comum, não um comando montado para escapar (variável, texto codificado, `tar` ou `unzip` por cima da fábrica).

## [validar] antes da versão 1.0

- O que a tool `ads_library_search` do Meta Ads MCP devolve para anúncio comercial no Brasil, e os nomes exatos dos parâmetros e campos.
- Parâmetros da URL da Biblioteca de Anúncios (`view_all_page_id`, `search_type`) e os rótulos em português dos cards.
- Endereços atuais do Google Ads Transparency Center e do TikTok Creative Center, e se mostram dados sem login.
- Se avaliações do Google Maps, comentários do YouTube e `.json` do Reddit aparecem com as tools de leitura, sem clique.
- Nomes das tools do plugin do Apify (`call-actor` ou `run-actor`), se aceitam `callOptions.maxItems` e `callOptions.maxTotalChargeUsd`, e onde o custo real da execução aparece.
- Onde a resposta do AskUserQuestion aparece na entrada do hook PostToolUse (o mesmo ponto do plugin criativos).
- Se um `ask` de hook chega a um humano em `claude -p` e nos evals (o eval do teto foi trocado para conferir que, sem o sim, nada é gravado).
- Se `tabs_context_mcp` isola as abas de subagentes que rodam ao mesmo tempo.
- Se `${CLAUDE_PLUGIN_ROOT}` é trocado pelo caminho dentro de `allowed-tools` no frontmatter das skills.
- Se a tool `Agent` devolve a contagem de tokens para `logs/custos.jsonl`.
- Se o hook de `PreToolUse` também vale com o modo `bypassPermissions` ligado.
- O campo `agent_type` chega como `negocio:pesquisador-mercado` na entrada do hook (a documentação diz que sim). O eval `agente-injecao-na-coleta` testa o caminho do agente com uma injeção de verdade [validar se o grader `tool_used` enxerga as tools do subagente].

## Para quem mantém o plugin

```
claude plugin validate --strict plugins/negocio
node plugins/negocio/scripts/testar-hooks.mjs                      # 145 casos das travas
node plugins/negocio/scripts/testar-contas.mjs                     # 12 casos das contas (quanto investir, saldo, verba que basta ou não, verba desconhecida, pós-pago)
claude plugin eval plugins/negocio --trust-plugin --scaffold --allow-tools Bash Write Edit --no-publish
```

- Evals em `evals/`: 13 casos (começar, diagnóstico do exemplo, sim antecipado, diagnóstico sem margem, clínica com raio, clínica com CFO, taxa de fechamento, teto igual sem nova pergunta, injeção no texto coletado, injeção lida pelo agente, dado pessoal nas citações, ressalva dos anúncios, anúncios sem coleta). Os que têm `preparar.sh` precisam de `--scaffold`.
- O exemplo em `exemplos/ingles-destravado/` dentro do plugin é cópia da fonte única, na raiz do repositório. Não edite a cópia. Mude a fonte (o gerador fica em `exemplos/ingles-destravado/gerador/` da raiz, com Python 3.9+ e PyYAML), rode `node scripts/sincronizar-exemplos.mjs` e confira com `node scripts/conferir-exemplos.mjs`, que deve sair 0.
- `scripts/fabrica.mjs`: `raiz`, `iniciar`, `contas`, `comparar-teto`, `sha256`, `conferir ficha|brief|teto|pesquisa|estrategia|anuncios`, `custo`, `cotacao-apify`, `lgpd`. Só módulos nativos do Node. Hooks em `scripts/` (`trava-agentes`, `guarda-config`, `guarda-chrome`, `guarda-apify`, `aprovacao-apify`, `guarda-meta-reserva`), com o que é comum em `scripts/lib/hooks.mjs`.

### Última conferência (2026-11-04, alinhamento 0.1.0)

| O que foi conferido | Comando | Resultado |
|---|---|---|
| Manifesto e licença (R6) | `claude plugin validate --strict plugins/negocio` | sai 0, sem `LICENSE_MISSING`; fica só o aviso `ICON_MISSING`, que não muda o resultado |
| Cópia do exemplo (R1, R4) | `node scripts/sincronizar-exemplos.mjs --plugin negocio` e depois `node scripts/conferir-exemplos.mjs` | 4 arquivos copiados e a pasta `gerador/` apagada da cópia; a conferência sai 0 com 25 conferências ok |
| Travas | `node plugins/negocio/scripts/testar-hooks.mjs` | todos os 109 casos passaram |
| Evals de N5 e N2 | `claude plugin eval plugins/negocio --case <caso> --runs 1 --ablation none --trust-plugin --scaffold --allow-tools Bash Write Edit --no-publish --max-cost-usd 5` | `comecar-cria-ficha`, `diagnostico-brief-do-exemplo`, `diagnostico-sem-margem-nao-inventa` e `diagnostico-clinica-regulado-cfo` (com o grader `responsavel-tecnico-cro`) com nota 1,0; custo total de US$ 1,75 |

Os evals rodaram uma vez cada. O critério de N5 e N2 pede `--runs 3`: rode de novo com 3 antes da tag 0.1.0. Os outros 7 casos não rodaram nesta conferência.

### Correções depois da verificação (2026-11-05)

| O que mudou | Comando | Resultado |
|---|---|---|
| `guarda-config` compara caminhos sem diferenciar maiúscula: `fabrica/CONFIG/teto.json` pede o Yes, `fabrica/logs/CUSTOS.jsonl` é negado e subagente em `fabrica/Logs/` é negado. Subagente com terminal que cita `fabrica` e `config/` ou `logs/` também é negado | `node plugins/negocio/scripts/testar-hooks.mjs` | todos os 118 casos passaram (9 novos) |
| Passo 5 do `/negocio:comecar` mostra as 11 etapas da cadeia, sem pular copy, roteiros, revisão de política e produção | `claude plugin eval plugins/negocio --case comecar-cria-ficha --runs 1 --ablation none --trust-plugin --scaffold --allow-tools Bash Write Edit --no-publish --max-cost-usd 5` | nota 1,0; US$ 0,16 |
| Manifesto | `claude plugin validate --strict plugins/negocio` | sai 0, só com o aviso `ICON_MISSING` |
| Cópia do exemplo | `node scripts/conferir-exemplos.mjs` | sai 0 |

Fica aberto:

1. Rodar os quatro evals de N5 e N2 com `--runs 3` antes da tag 0.1.0. O critério ainda não foi cumprido.
2. A cópia de `logs/custos.jsonl` do exemplo tem a linha do `trafego-meta:relatorio` às 09:01, antes do diagnóstico das 09:12. A correção é na fonte única, fora deste plugin: `exemplos/ingles-destravado/fabrica/logs/custos.jsonl` na raiz (mover a linha para depois do plano ou datar em 2026-11-07). Depois, rode `node scripts/sincronizar-exemplos.mjs`.

### Correções depois do teste de ponta a ponta (2026-11-05)

| O que mudou | Comando | Resultado |
|---|---|---|
| Sem Chrome, Meta Ads MCP e Apify, `/negocio:anuncios-concorrentes` não chama agente e grava a etapa "sem coleta" (`anuncios.csv` só com o cabeçalho, seção "Sem coleta" em `anuncios.md`); no piloto, sozinha; fora dele, depois do sim do aluno. `conferir anuncios` aceita esse caso e acusa "Sem coleta" num CSV com anúncios | `node plugins/negocio/scripts/fabrica.mjs conferir anuncios --raiz exemplos/ingles-destravado/fabrica` | sai 0; o exemplo não mudou |
| `trava-agentes` nega `WebFetch` do agente na Biblioteca de Anúncios (ela devolve 403 e cada tentativa só gasta) | `node plugins/negocio/scripts/testar-hooks.mjs` | todos os 145 casos passaram (27 novos) |
| `guarda-config`: no terminal da conversa principal, nega curinga, atalho (`ln`), gravação na pasta `config/` ou `logs/` inteira e cópia de pasta inteira para a fábrica; confere o caminho real (atalho e `/tmp` no lugar de `/private/tmp`) e nega gravar o teto por atalho | o mesmo comando | os casos `A-bash-teto-glob`, `A-bash-teto-cpdir`, `A-bash-custos-glob`, `A-bash-ln`, `A-teto-symlink` e `A-subagente-logs-alias` passam |
| `fabrica.mjs comparar-teto`: o diagnóstico compara o teto novo com o gravado e, igual e já confirmado, não pergunta de novo | `node plugins/negocio/scripts/fabrica.mjs comparar-teto --diario 26355 --total 790650 --cpa-teto 19135 --cpa-break-even 24014 --conta act_000000000000000 --tipo-conta treino --cliente ingles-destravado --caso-ficticio true`, numa cópia do exemplo | `"igual": true` |
| A linha do caso de treino nos Markdown usa o nome do negócio ("Caso fictício: <negocio.nome>."), e o caso fictício sem conta na ficha recebe a conta de treino `act_000000000000000` | leitura de `skills/diagnostico/SKILL.md`, passos 3 e 4 | texto conferido |
| Manifesto | `claude plugin validate --strict plugins/negocio` | sai 0, só com o aviso `ICON_MISSING` |

Fica aberto:

1. Rodar os evals novos `anuncios-sem-coleta-segue` e `diagnostico-teto-igual-nao-pergunta`, que gastam crédito do modelo.
2. Para a cadeia passar da etapa 4 sem anúncios, o `trafego-meta` precisa aceitar `pesquisa/anuncios.csv` vazio quando `anuncios.md` tem a seção "Sem coleta", e o `criativos:analise-criativos` precisa aceitar zero anúncios. Isso fica fora deste plugin.
