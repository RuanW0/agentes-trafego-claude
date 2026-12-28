# Caso fictício: Inglês Destravado

Tudo nesta pasta é inventado para treino. Renata Albuquerque, o Inglês Destravado, a conta `act_000000000000000`, os ids, os números e os arquivos de mídia não existem. Nenhum arquivo aqui deve ser usado numa conta de anúncios de verdade.

## De onde vem

Esta pasta é uma cópia. A fonte única do caso fica em `exemplos/ingles-destravado/` na raiz do repositório (docs/contratos.md, seção 10). Para mudar um arquivo, mude a fonte e rode `node scripts/sincronizar-exemplos.mjs`; `node scripts/conferir-exemplos.mjs` acusa a cópia que ficou diferente. Este `LEIA.md` fica fora da cópia.

## O que tem aqui

- `fabrica/`: o pedaço do caso que o plugin trafego-meta lê e grava: `negocio/` (ficha, brief, diagnóstico, estratégia), os arquivos do criativos que o plano lê (conceitos, copy, política, `vereditos-midia.csv`, produção), `criativos/midia/` com os 10 arquivos do primeiro teste: os vídeos `c01-9x16-1.mp4`, `c01-4x5-1.mp4`, `c02-9x16-1.mp4` e `c02-4x5-1.mp4`, de mentira, só para o plano ter o que apontar, e as seis imagens montadas de verdade por `/criativos:montar-imagens`, duas por conceito (`c01-4x5-7.png`, `c01-9x16-7.png`, `c02-4x5-7.png`, `c02-9x16-7.png`, `c03-4x5-1.png`, `c03-9x16-1.png`), `trafego/`, `config/` e `logs/`.
- `dados/meta-14d.csv`: 14 dias (2026-10-20 a 2026-11-02) do CSV sintético do kit do curso, usado no modo exemplo de `/trafego-meta:relatorio` e `/trafego-meta:auditoria-conta`.
- `dados/meta-periodo.csv`: alcance de cada período (os dois de 7 dias do relatório e os 14 dias da auditoria), sem quebra por dia, para a frequência. Sintético: soma o alcance diário do kit; numa conta real o alcance do período é menor que essa soma.

A pesquisa (`pesquisa/`), a análise de criativos e os roteiros ficam nos exemplos dos plugins negocio e criativos.

O `fabrica/logs/piloto.json` é ilustrativo: mostra como fica o arquivo do piloto com o plano pronto. Como esta cópia não traz `pesquisa/`, `criativos/analise.md` nem `criativos/roteiros/`, o comando `node skills/piloto/scripts/estado.mjs conferir exemplos/ingles-destravado/fabrica` (rodado de dentro da pasta do plugin) marca `pesquisa-mercado` e as etapas seguintes como `precisa_rodar`, com o aviso "não existe". Isso é esperado. O estado conferido só bate com o log na fonte completa, em `exemplos/ingles-destravado/fabrica` na raiz do repositório.

## Para usar

Digite `/trafego-meta:relatorio exemplo` ou `/trafego-meta:planejar-campanha exemplo`. A skill copia esta pasta para `exemplo-ingles-destravado/` no seu projeto e trabalha lá, sem tocar na sua `fabrica/`.
