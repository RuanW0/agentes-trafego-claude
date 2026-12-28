# Como deixar a rotina rodando sozinha

A rotina só lê. Ela não pausa, não ativa e não muda orçamento. Rode uma vez à mão antes de agendar, para aprovar as permissões de arquivo.

## Opção 1, recomendada: tarefa agendada do Claude Desktop

1. **Abra o Claude Desktop** e vá na área de tarefas agendadas (Scheduled) [validar o nome do menu na versão instalada].
2. **Crie uma tarefa nova** com:
   - Pasta: a pasta do projeto onde está a pasta `fabrica/` (a mesma em que você abre o Claude Code).
   - Horário: todo dia às 7h.
   - Texto da tarefa, para colar exatamente assim:

     ```
     /agencia:rotina-diaria
     ```

3. **Deixe o computador ligado** nesse horário. A tarefa roda na sua máquina.
4. **Como saber que deu certo:** no dia seguinte existe `fabrica/agencia/rotina/<data de hoje>.md`.

## Opção 2, para testar: /loop numa sessão aberta

1. **Abra o Claude Code** na pasta do projeto.
2. **Digite:**

   ```
   /loop 24h /agencia:rotina-diaria
   ```

3. A sessão precisa ficar aberta. O `/loop` para sozinho depois de 7 dias.
4. **Como saber que deu certo:** a primeira rodada acontece logo e grava a página de hoje.

Para um teste rápido, `/loop 10m /agencia:rotina-diaria` roda de 10 em 10 minutos. Pare com Esc ou fechando a sessão.

## O que não usar

Tarefa agendada na nuvem não serve para esta rotina: ela não vê a pasta `fabrica/` do seu computador nem o Meta Ads MCP que você conectou com `claude mcp add`.
