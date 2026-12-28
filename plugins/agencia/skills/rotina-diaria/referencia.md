# Referência: rotina diária

Abra esta página para agendar a rotina, para entender por que uma execução agendada parou, ou para ajustar alertas.

## Formas de agendar

Fonte: documentação do Claude Code, páginas `scheduled-tasks` e `routines`, lidas em 2026-11-03 (relatório `pesquisa/07`, seção 2.6).

| forma | onde roda | vê a pasta `fabrica/` | vê o Meta Ads MCP | intervalo mínimo | quando usar |
|---|---|---|---|---|---|
| `/loop` dentro de uma sessão aberta | no seu computador, na sessão aberta | sim | sim, o da sessão | 1 minuto | teste e uso de poucos dias; expira em 7 dias |
| tarefa agendada do Claude Desktop | no seu computador, com ele ligado | sim | sim [validar se a tarefa usa os MCP adicionados por `claude mcp add`] | 1 minuto | uso diário; a recomendada |
| tarefa agendada na nuvem (antes chamada routine) | na nuvem da Anthropic | não, a não ser que `fabrica/` esteja no repositório | não; só conectores do claude.ai | 1 hora | não serve para esta rotina: a pasta do aluno e o MCP local ficam de fora |

Recomendação: tarefa agendada do Claude Desktop, todo dia às 7h, na pasta do projeto onde está `fabrica/`. Para testar antes, `/loop` numa sessão aberta.

`disable-model-invocation: true` impede uma skill de rodar por tarefa agendada. A rotina não tem esse campo de propósito, porque só lê. As skills que gastam dinheiro têm, e por isso nunca rodam agendadas.

## Execução sem você olhando

- Rode a rotina uma vez à mão antes de agendar. A rotina já vem com permissão para rodar os scripts dela e para gravar só em `fabrica/agencia/rotina/` [validar a sintaxe de `Skill(...)` e `Agent(...)` em `allowed-tools`]. Se aparecer algum pedido de permissão, a tarefa agendada vai ficar parada: abra a sessão e veja qual é.
- Pedido de permissão numa execução agendada fica esperando. Se a página do dia não apareceu, abra a sessão e veja o que está pendente [validar como a tarefa do Desktop mostra pedidos de permissão].
- A rotina não precisa de nenhuma permissão de escrita na Meta. Se aparecer um pedido de permissão para uma tool de escrita da Meta (criar, atualizar, ativar), negue: a rotina nunca deveria pedir isso.
- O Meta Ads MCP precisa estar com o login em dia. Se o login venceu, a rotina marca os clientes como "sem leitura nova hoje" e você refaz o login com `/mcp`.

## Cliente ativo durante a rotina

A rotina não troca o cliente ativo. Para ler cada cliente, ela chama `trafego-meta:relatorio` com o argumento `diario cliente <slug>`. O relatório acha a pasta do cliente com `raiz.mjs cliente <slug>`, lê e grava só em `fabrica/clientes/<slug>/` e não grava nada em `fabrica/config/` (contrato 9.2).

Antes de cada relatório, a rotina roda `scripts/conferir-leitura.mjs --slug <slug>`. O script chama `raiz.mjs cliente <slug>` e compara a pasta devolvida com a pedida. Uma versão antiga do `trafego-meta` ignora o argumento e devolve a pasta do cliente ativo, sem dar erro; sem essa conferência, o relatório de um cliente seria gravado na pasta de outro. Quando a pasta não bate, a rotina não chama o relatório e marca "sem leitura nova hoje".

Por isso a rotina pode rodar enquanto você trabalha em outro cliente na mesma pasta: o cliente ativo, o teto que o guarda confere e a conta onde `/trafego-meta:aplicar-campanha` cria continuam os seus. Se a rotina cair no meio (sessão fechada, tempo esgotado, pedido de permissão parado), nada fica pendente: a próxima rodada começa pelos clientes sem relatório de hoje.

O argumento `cliente <slug>` vale só para skill que não escreve na Meta. O `agencia:ciclo`, que chama skills que escrevem, continua trocando o cliente ativo com `cliente-ativo.mjs trocar`, um cliente por vez.

## Alertas que a rotina destaca

A coluna "alerta" da página do dia vem do script de estado e do orquestrador:

| alerta | origem |
|---|---|
| objeto da Meta sem `PAUSED` na última leitura, que você ainda não conferiu | `logs/objetos.jsonl` e `alertas_conferidos` do `cliente.yaml` |
| entrega baixa: gasto do período bem abaixo do orçamento (o relatório diz quanto) | `trafego/relatorios/` |
| teto inválido, não confirmado ou de outro cliente | `config/teto.json` |
| plano alterado depois de gerado (hash não confere) | `trafego/plano.json` |
| relatório com mais de 1 dia num cliente com campanha criada | `trafego/relatorios/` |
| texto suspeito tratado como dado | campo `texto_suspeito` de `estado-clientes.mjs` (último relatório diário e semanal, `cliente.yaml`, `logs/piloto.json`, `negocio/brief.yaml`), mais o que o orquestrador achar ao ler |
| sem leitura nova hoje (MCP desconectado, skill ausente ou `conferir-leitura.mjs` com `"ok": false`) | passo 3 da rotina |

Os critérios de `matar`, `variar`, `manter` e `escalar` são do analista, pelo perfil de negócio de cada cliente (`plugins/trafego-meta/perfis/`). A rotina não muda esses critérios; só junta as decisões.

## Quanto custa

Uma rotina lê um relatório por cliente e chama o orquestrador uma vez. O relatório chama o analista (Opus) por cliente. Com a assinatura Pro, Max ou Ultra, não há cobrança por token, mas a rotina consome o limite do plano. Com carteira grande, a sessão também compacta: por isso a rotina lê em lotes de 10 clientes. A linha de cada execução fica em `fabrica/agencia/custos.jsonl`, e o uso de cada cliente em `logs/custos.jsonl` dele.
