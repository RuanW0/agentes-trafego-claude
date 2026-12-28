---
description: Gera no Higgsfield as imagens e os vídeos que /criativos:producao listou, sempre com cotação antes, hash do lote, teto de créditos de fabrica/config/teto.json e o seu "sim" na pergunta da skill. Gasta crédito pago. Grava em criativos/midia/. Só roda quando o aluno digita /criativos:gerar-criativos. Sem Higgsfield ou com teto zero, manda para /criativos:montar-imagens e /criativos:producao (sem custo). Use quando o aluno digitar "gerar criativos", "gerar imagem", "gerar vídeo", "Higgsfield", "generate ads", "AI video", "UGC com IA".
disable-model-invocation: true
argument-hint: "[c01 c02 | c01-9x16-1.mp4]"
allowed-tools: Read, Grep, Glob, Bash(node --version), Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/cotacao.mjs" *), Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/registrar-custo.mjs" *), Bash(node "${CLAUDE_SKILL_DIR}/scripts/creditos.mjs" *)
disallowed-tools: mcp__higgsfield__update_preferences, mcp__higgsfield__cancel_trial_auto_renewal, mcp__higgsfield__show_plans_and_credits, mcp__higgsfield__publish_project, mcp__higgsfield__publish_website, mcp__higgsfield__publish_playable_game, mcp__higgsfield__unpublish_project, mcp__higgsfield__tiktok_prepare_publish, mcp__higgsfield__tiktok_connect, mcp__higgsfield__tiktok_reconnect, mcp__higgsfield__deploy_website, mcp__higgsfield__website_secrets, mcp__higgsfield__website_repo_access, mcp__higgsfield__website_db, mcp__higgsfield__sandbox_exec, mcp__higgsfield__participate_in_contest, mcp__higgsfield__select_workspace
---

# Gerar criativos

Objetivo: gerar as peças que `criativos/producao.md` pede, com custo controlado e o "sim" do aluno.

Esta skill gasta crédito pago. Ela só roda quando você digita `/criativos:gerar-criativos`. O Claude não chama sozinho, e o `/trafego-meta:piloto` também não.

Antes de tudo, leia [${CLAUDE_PLUGIN_ROOT}/referencia/comum.md](${CLAUDE_PLUGIN_ROOT}/referencia/comum.md) uma vez na sessão.

## Como o dinheiro fica protegido

Três travas trabalham juntas. Nenhuma depende de você lembrar.

1. `cotacao.mjs` grava a cotação como pendente, com o sha256 de cada peça e o hash do lote.
2. Só a resposta do aluno "Sim, gerar este lote" na pergunta da skill aprova o lote. Quem grava a aprovação é um hook do plugin, não o modelo.
3. O guarda de créditos (hook do plugin, ativo a sessão inteira) confere cada chamada paga: peça com o mesmo hash da cotação, lote aprovado há menos de 3 h e ainda não gerado, teto do lote e do mês. Passando, ele ainda pede a sua confirmação, com o hash do lote na tela.

## Entradas

| arquivo | obrigatório | se faltar |
|---|---|---|
| `criativos/producao.md` | sim | pare: "Digite /criativos:producao. Ela lista as peças e o texto de cada uma, sem custo." |
| `criativos/vereditos-midia.csv` | sim | pare com o mesmo comando |
| `config/teto.json` (`creditos.higgsfield_max_lote`, `creditos.higgsfield_max_mes`) | sim | sem teto, sem confirmação ou com 0: pare e mande para `/criativos:producao` |
| `logs/custos.jsonl` | não | gasto do mês igual a 0 |
| `negocio/brief.yaml` (`regulado`, `caso_ficticio`) | sim | pare: "Digite /negocio:diagnostico." |

Argumentos: ids de conceito (`c01 c03`) ou nomes de arquivo de `producao.md` (`c03-4x5-1.png`).

## Passos

1. Ache a raiz do cliente (comum.md, seção 1). Confira as entradas e `node --version`. Sem Node, pare: "Sem o Node instalado a geração paga fica bloqueada. Instale em https://nodejs.org (versão LTS) ou use /criativos:producao."
2. Confira o Higgsfield nesta sessão: procure tools `mcp__<servidor>__generate_image`, `__generate_video` e `__balance` com "higgsfield" no nome do servidor. Sem elas, ou com servidor de outro nome, pare: "Não achei o Higgsfield conectado com o nome higgsfield. Veja a seção 1 de referencia.md. Até lá, use /criativos:producao." O guarda só reconhece servidor com "higgsfield" no nome.
3. Rode `node "${CLAUDE_SKILL_DIR}/scripts/creditos.mjs" --raiz <raiz>`. Com `"ligado": false`, pare e mande para `/criativos:producao`.
4. Escolha as peças: as linhas de `producao.md` com `origem: ia` (ou as que o aluno pediu) cujo arquivo ainda não existe em `criativos/midia/`. Fica fora toda peça de conceito sem copy `aprovado` e todo roteiro que não está `aprovado` em `vereditos-midia.csv`. Leia esse arquivo pelo nome da coluna (`arquivo_midia`, `tipo`, `veredito`), não pela posição: a coluna `gancho` entrou na versão 0.1.0. Diga quais ficaram fora e por quê.
5. Chame a tool `balance` e mostre o saldo, o teto do lote, o teto do mês e o que já foi usado.
6. Monte o lote pela [referencia.md](referencia.md): uma peça por arquivo, com tool, modelo, prompt (em PT-BR, com o texto na arte exatamente como em `producao.md`) e parâmetros. Nunca um rosto que se apresenta como cliente.
7. Cote sem gastar: para cada peça, chame `generate_image` ou `generate_video` com os mesmos `params` e `get_cost: true`. Para Ads Studio, `ads_studio_quote`. Anote os créditos que a tool devolveu. Nunca estime.
8. Registre a cotação pendente, passando as peças pela entrada padrão:
   ```
   node "${CLAUDE_PLUGIN_ROOT}/scripts/cotacao.mjs" --raiz <raiz> --pecas - <<'EOF'
   [{"tool":"generate_image","params":{...os mesmos params, sem get_cost...},"creditos":<n>,"arquivo":"c03-4x5-1.png"}]
   EOF
   ```
   - `"ok": false` com `cabe_no_lote` ou `cabe_no_mes` falso: não pergunte nada. Proponha um lote menor e volte ao passo 7.
9. Peça o "sim": mostre uma tabela (arquivo, modelo, proporção, créditos), o total, o saldo, o teto e o hash do lote (`hash8`). Chame AskUserQuestion com uma pergunta só, com o texto exato do campo `pergunta` da saída do passo 8, `multiSelect: false` e as opções `Sim, gerar este lote` e `Não`. Não preencha `answers`. Só "Sim, gerar este lote" vale. Qualquer outra resposta: pare.
10. Gere com exatamente os `params` cotados, sem `get_cost`. Prefira `generate_image_batch` e `generate_video_batch`: o lote sai numa chamada e o guarda pede uma confirmação só. O guarda nega se a peça mudou, se o lote já foi gerado ou se passou do teto: leia o motivo, explique ao aluno e não tente contornar.
    - Espere com `jobs_wait` (até 15 s por chamada). Em erro de rede ou tempo esgotado, nunca reenvie: consulte o job pelo id.
    - Baixe cada resultado logo (o link expira) para `criativos/midia/<arquivo>` de `producao.md`.
    - Chame `balance` de novo. Registre o gasto do lote:
      ```
      node "${CLAUDE_PLUGIN_ROOT}/scripts/registrar-custo.mjs" --raiz <raiz> --skill criativos:gerar-criativos --servico higgsfield --tipo gasto --creditos <saldo antes menos saldo depois> --lote <lote do passo 8>
      ```
      Se o saldo não fechar, use a soma informada pelas tools e diga isso. Depois do gasto, o lote fecha: outra geração pede cotação nova.
    - Acrescente em `criativos/briefing/<conceito>.md` a seção "Registro de geração": modelo, prompt, créditos, lote, hash, arquivo e "peça sintética: sim".
11. Mostre a saída.

## Pronto quando

- Cada peça gerada está em `criativos/midia/` com o nome de `producao.md`.
- `logs/custos.jsonl` tem a cotação pendente, a aprovação gravada pelo hook e o gasto do mesmo lote; o gasto não passou da cotação.
- Nenhuma chamada paga saiu sem passar pelo guarda.

## Saída

- `criativos/midia/<conceito>-<proporcao>-<n>.<ext>` (contrato 4.4.2). Toda peça gerada fica `pendente` em `vereditos-midia.csv` até a revisão.
- Linhas `cotacao` e `gasto` em `logs/custos.jsonl` (contrato 4.10.1).
- Mensagem ao aluno: o que foi gerado, créditos gastos e saldo, e o próximo passo: "Digite /criativos:revisar-politica para revisar as peças geradas. Depois, /trafego-meta:planejar-campanha."

## Guardrails

- Nunca gera sem cotação registrada, sem o "sim" do aluno na pergunta e dentro do teto do lote e do mês. O guarda nega se faltar qualquer um.
- Nunca liga recarga automática, nunca compra crédito, nunca muda plano, nunca publica nada. As tools de conta, publicação e segredo estão tiradas desta skill e o guarda nega todas, dentro e fora dela.
- Nunca grava aprovação de lote. Nunca escreve em `logs/custos.jsonl` com Write ou Edit.
- Nunca reenvia uma geração depois de erro de rede: isso pode cobrar duas vezes.
- Rosto ou voz gerados por IA nunca se apresentam como cliente, aluno ou paciente. Voz clonada só da própria pessoa, com autorização escrita.
- Nicho regulado: sem antes e depois, sem jaleco ou cenário que finja atendimento de quem não é profissional.
- No modo que pula confirmações (bypass), o guarda nega toda geração paga.
- Nada aqui vai para a Meta. Subir a mídia é tarefa do `/trafego-meta:aplicar-campanha`, que você digita.

## Exemplos de pedido do aluno

- "/criativos:gerar-criativos" (gera as peças de IA que faltam em `producao.md`)
- "/criativos:gerar-criativos c03"
- "/criativos:gerar-criativos c03-4x5-1.png"

## Referência

- [referencia.md](referencia.md): conectar o Higgsfield, rota por tipo de peça, parâmetros, como cotar, o que fazer em erro.
- [${CLAUDE_PLUGIN_ROOT}/skills/producao/templates/briefing.md](${CLAUDE_PLUGIN_ROOT}/skills/producao/templates/briefing.md): seção "Registro de geração".
