# Caso de treino: Inglês Destravado (fictício)

Tudo nesta pasta é fictício. Renata Albuquerque, o curso Inglês Destravado, a mentoria Destrava 90, os concorrentes, os anúncios e as citações não existem. Os sites usam o domínio `exemplo.com.br`, que não é de ninguém. Os números vêm de `plano/00-glossario-de-artefatos.md`, seção 9, do curso "Fábrica de tráfego pago com IA".

De onde vem: a pasta `fabrica/` é uma cópia de `exemplos/ingles-destravado/fabrica/`, na raiz do repositório, que é a fonte única do caso para os quatro plugins. Não edite a cópia: mude a fonte e rode `node scripts/sincronizar-exemplos.mjs`; `node scripts/conferir-exemplos.mjs` acusa cópia diferente. Este arquivo fica fora da cópia.

## O que tem aqui

| pasta | o que é | quem grava no uso real |
|---|---|---|
| `fabrica/negocio/` | ficha, brief e estratégia | plugin negocio |
| `fabrica/pesquisa/` | mercado, concorrentes, voz do cliente, anúncios coletados | plugin negocio |
| `fabrica/trafego/perfil.yaml` | parâmetros do perfil infoproduto (ilustrativos) | plugin trafego-meta |
| `fabrica/config/teto.json` | teto de exemplo de uma conta de treino, com créditos do Higgsfield em 0: nenhuma geração paga roda | plugin negocio, depois do seu "sim" |
| `fabrica/criativos/` | análise, conceitos, roteiros, copy, revisão de política, vereditos de mídia, lista de produção e briefings | este plugin |
| `fabrica/criativos/midia/` | os arquivos do primeiro teste, em placeholder pequeno (não são vídeos nem imagens de verdade) | você, ou `/criativos:gerar-criativos` |
| `fabrica/logs/custos.jsonl` | custo aproximado de cada etapa | este plugin |

## Como testar

Abra o Claude Code numa pasta vazia e digite:

```
/criativos:analise-criativos exemplo
```

A skill copia as entradas para `fabrica/` e roda a análise. Depois siga com `/criativos:conceitos`, `/criativos:copy-anuncios`, `/criativos:roteiros`, `/criativos:revisar-politica` e `/criativos:producao`.

Para comparar com o resultado esperado, peça "copie também o resultado esperado do exemplo": o script grava a pasta `fabrica/criativos/` daqui em `fabrica/_esperado/criativos/` do seu projeto.

O teto do exemplo tem créditos do Higgsfield em 0. Com ele, o guarda de créditos nega toda geração paga. A conta do teto (`act_000000000000000`) é de treino e não existe. O teto de verdade sai de `/negocio:diagnostico`, depois do seu "sim".
