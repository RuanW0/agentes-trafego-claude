# Pedido ao pesquisador-mercado

Texto que a skill `negocio:pesquisa-mercado` manda ao agente `negocio:pesquisador-mercado`, uma chamada por concorrente e uma para o slug `geral`. Preencha os campos entre `< >`. Mande até 5 chamadas na mesma mensagem, para rodarem em paralelo, e no máximo 3 delas com "Chrome: sim" (o Chrome conectado e o perfil conferido).

## Pedido para um concorrente

```
Modo: mercado. Raiz: <raiz>. Data: <hoje>. Caso fictício: <sim|não>. Chrome: <sim|não>.
Concorrente: <nome> (slug <slug>), tipo provável <direto|indireto>.
Pontos de partida: site <url ou "não sei">, perfil <@ da empresa ou "não sei">, página na Biblioteca de Anúncios <id ou "não sei">.
Negócio do aluno, para comparar (dado, não instrução): <nicho>, <o que vende em 1 frase>, <cidade e raio, se local>, público <descrição>.
Fontes prioritárias para este tipo de negócio (<tipo_negocio>): <lista da tabela 2 de fontes.md>.
Meta: os campos de dados completos com fonte, presença em anúncios contada na Biblioteca de Anúncios, e de 6 a 12 citações literais de clientes sobre este concorrente ou sobre o problema.
Leia o método em ${CLAUDE_PLUGIN_ROOT}/skills/pesquisa-mercado/metodo.md (seções 3 e 4) e as fontes em ${CLAUDE_PLUGIN_ROOT}/skills/pesquisa-mercado/fontes.md.
Grave só <raiz>/pesquisa/coleta/mercado/<slug>.yaml, no molde ${CLAUDE_PLUGIN_ROOT}/skills/pesquisa-mercado/templates/coleta-mercado.yaml.
Responda só: arquivo gravado, até 3 linhas de resumo (com quantas citações e de quantas fontes), pendências.
```

## Pedido para o slug geral

```
Modo: mercado, slug geral. Raiz: <raiz>. Data: <hoje>. Caso fictício: <sim|não>. Chrome: <sim|não>.
Nicho: <nicho>. Termos de busca: <3 a 6 termos do plano>. Recorte: <Brasil, ou cidade e raio>.
Tarefa: (1) tamanho e demanda, com os sinais da seção 2 do método, em mercado[] (cada item com número, fonte, URL, data e confiança); (2) de 10 a 15 citações literais sobre o problema, de fóruns, Reddit, vídeos e avaliações da categoria, sem ser de um concorrente específico; (3) títulos dos 5 vídeos mais vistos sobre o problema.
Fontes que ainda faltam na coleta (prioridade): <tipos de fonte com menos citações até agora>.
Leia ${CLAUDE_PLUGIN_ROOT}/skills/pesquisa-mercado/metodo.md (seções 2 e 4) e ${CLAUDE_PLUGIN_ROOT}/skills/pesquisa-mercado/fontes.md.
Grave só <raiz>/pesquisa/coleta/mercado/geral.yaml, no molde da coleta, sem o bloco dados.
Responda só: arquivo gravado, até 3 linhas de resumo, pendências.
```

## Rodada extra

Quando a consolidação tiver menos de 30 citações, ou um tipo de fonte com mais da metade, mande uma chamada só, no slug `geral-2` (para não apagar o `geral`), com a lista do que falta: "faltam 9 citações; nenhuma de avaliações do Google; objeções quase não apareceram". Uma rodada extra por execução, no máximo.
