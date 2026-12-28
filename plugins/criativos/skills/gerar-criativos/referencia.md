# Geração com custo controlado

Para a skill `criativos:gerar-criativos`. Nomes de tool conferidos no servidor Higgsfield em 2026-11-03; parâmetros e custo podem mudar: confira com `models_explore` antes de montar o lote.

## 1. Conectar o Higgsfield (uma vez)

1. Precisa de assinatura paga do Higgsfield. Toda geração por agente desconta crédito, em qualquer plano, e o Higgsfield não tem teto de gasto próprio.
2. No site do Higgsfield, desligue a recarga automática e a compra de crédito avulso antes de conectar.
3. No Claude Code, digite `claude mcp add --transport http higgsfield https://mcp.higgsfield.ai/mcp` no terminal, abra o Claude Code e digite `/mcp` para entrar com a sua conta (login oficial, OAuth). O plugin nunca pede chave nem senha. [validar na página do Higgsfield se este é o caminho oficial para o Claude Code ou se a recomendação é a CLI `@higgsfield/cli`; o guarda deste plugin só cobre o conector MCP]
4. O nome do servidor precisa ter "higgsfield". Com outro nome, o guarda não reconhece as tools e a skill para.
5. Teste: digite `/mcp` e veja `higgsfield` como conectado. Depois peça "qual meu saldo no Higgsfield?". Deu certo quando aparecer o saldo.

Fonte: higgsfield.ai/creator-hub/help-center/integrations/how-do-i-connect-higgsfield-to-ai-agent (lido em 2026-11-03).

## 2. Rota por tipo de peça

| peça | tool | modelo sugerido | proporção |
|---|---|---|---|
| imagem de anúncio com texto em PT-BR | `generate_image` ou `generate_image_batch` | `marketing_studio_image` | `1:1`, `4:5` [validar 4:5 no modelo], `9:16` |
| vídeo curto de produto ou de cena, sem pessoa se passando por cliente | `generate_video` ou `generate_video_batch` | `marketing_studio_video` (12 a 15 s) ou `kling3_0` (3 a 15 s, com som) | `9:16` |
| conceitos de anúncio a partir de produto cadastrado | `ads_studio_quote` e `ads_studio_generate` | Ads Studio | `1:1`, `9:16`, `3:4` (não tem `4:5`) |

Proporção do contrato para o parâmetro: `9x16` → `"9:16"`, `4x5` → `"4:5"`, `1x1` → `"1:1"`. O nome do arquivo usa sempre a forma do contrato (`c01-9x16-1.mp4`).

## 3. Como cotar

- `generate_image` e `generate_video` aceitam `get_cost: true` dentro de `params`: devolvem o custo em créditos sem gerar. O guarda deixa passar sem pedir confirmação só nessas duas tools.
- As tools `*_batch` não aceitam `get_cost`: cote cada peça com a tool unitária e os mesmos `params`. O hash é o mesmo na unitária e no batch (o batch usa `count: 1`).
- `count` entra no hash. Cotou `count: 1`, gere com `count: 1`.
- `ads_studio_quote` recebe os mesmos argumentos de `ads_studio_generate` e não gasta. Em `ads_studio_generate`, use um `idempotency_key` fixo por lote e `expected_credits` igual ao total cotado: o servidor recusa se o preço mudou.
- `virality_predictor`, `upscale_*`, `reframe`, `remove_background` e as outras tools que gastam crédito sem `get_cost`: só entram no lote com o custo que o aluno aceita pagar, como uma peça.
- Referência de preço (fonte oficial do Higgsfield, 17/08/2026): um UGC vertical de 20 s custou 270 créditos (US$ 13,50). Use só como ordem de grandeza.

## 4. Prompt

- Em PT-BR, com o texto que vai na peça entre aspas, exatamente como em `producao.md` (o texto revisado).
- Descreva a cena do conceito (`ambiente`) e a persona sem pedir rosto parecido com pessoa real.
- Para pessoa gerada: "apresentadora", "pessoa explicando", nunca "cliente contando que comprou".
- Texto na imagem curto (até 7 palavras) e legível no celular.

## 5. Erros

| situação | o que fazer |
|---|---|
| tempo esgotado ou erro de rede numa geração | não reenvie; use `jobs_wait` com o id que voltou; sem id, chame `transactions` e veja se cobrou |
| custo real acima da cotação | pare, chame `transactions`, registre o gasto real e avise o aluno |
| saldo insuficiente | pare; nunca compre crédito |
| o guarda negou | leia o motivo, explique ao aluno e não tente contornar |
| o aluno recusou no pedido de confirmação do guarda | as peças daquela chamada saem do lote; cote de novo |
| a pergunta do lote não foi aprovada pelo hook | o aviso do hook diz por quê; rode a cotação de novo |
| link do resultado expirou | `show_generation_by_ids` com o id para pegar um link novo |

## 6. Nome e pasta

- Imagem e vídeo: `criativos/midia/<conceito>-<proporcao>-<n>.<ext>`, com `ext` em `mp4`, `mov`, `jpg`, `png`, como em `producao.md`.
- Registro: seção "Registro de geração" de `criativos/briefing/<conceito>.md`.
- Custo: `logs/custos.jsonl`, uma `cotacao` pendente (de `cotacao.mjs`), uma `cotacao` aprovada (do hook) e uma `gasto` por lote, com o mesmo `lote`. O que o guarda liberou fica em `logs/guarda-higgsfield.jsonl`.
