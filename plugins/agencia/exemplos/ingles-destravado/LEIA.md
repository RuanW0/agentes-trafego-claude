# Exemplo do plugin agencia: caso fictício

Tudo nesta pasta é fictício. Inglês Destravado, Renata Albuquerque, Clínica Vértice e a Agência Modelo não existem. Nenhum anúncio foi criado nem ativado de verdade; a campanha "no ar" da Inglês Destravado é uma leitura simulada do modo exemplo.

Para usar: numa pasta vazia, abra o Claude Code e digite `/agencia:multi-cliente exemplo`. A skill copia `fabrica/` para a sua pasta.

As datas do exemplo vão de 2026-11-03 a 2026-11-07. Se você abrir o exemplo antes de 2026-11-07, as skills vão avisar que há datas no futuro; é esperado.

O que tem:

| caminho | o que mostra |
|---|---|
| `fabrica/config/cliente-ativo.json` | cliente ativo: `ingles-destravado` |
| `fabrica/clientes/ingles-destravado/` | o caso completo, do `negocio/ficha.yaml` ao relatório: plano com hash b12f2684 (3 conceitos, 5 anúncios, 12 objetos: uma imagem montada por conceito e o vídeo do c01 e do c02), criado pausado em 2026-11-03, e relatório de 2026-11-07 pedindo decisão (entrega baixa e verba) |
| `fabrica/clientes/ingles-destravado/comercial/aprovacao-b12f2684.md` | texto de aprovação para a cliente e a resposta dela (ponto de decisão D3) |
| `fabrica/clientes/ingles-destravado/config/teto.json` | teto com `caso_ficticio: true` e conta de exemplo `act_000000000000000`: o guarda da agência nega qualquer escrita na Meta com ele |
| `fabrica/clientes/clinica-vertice/` | cliente novo (dermatologia em Goiânia, nicho regulado pelo CFM) com a ficha sem preço e sem verba, e o piloto parado no diagnóstico |
| `fabrica/agencia/ciclo/2026-11-03.md` | registro de um ciclo |
| `fabrica/agencia/rotina/2026-11-07.md` | página de uma rotina diária |
| `fabrica/agencia/custo-operacao.json` | premissas da conta da equipe, confirmadas para o treino |
| `fabrica/clientes/ingles-destravado/comercial/proposta.md` | proposta de exemplo, gerada com `conta-equipe.mjs` e conferida por `conferir-proposta.mjs` |

De onde vem: esta pasta é cópia da fonte única do repositório, feita por `node scripts/sincronizar-exemplos.mjs --plugin agencia` (lista em `exemplos/subconjuntos.json`). `fabrica/clientes/ingles-destravado/` vem de `exemplos/ingles-destravado/fabrica/`, `fabrica/clientes/clinica-vertice/` de `exemplos/clinica-vertice/fabrica/` e o resto (cliente ativo, `agencia/`, `cliente.yaml` e `comercial/` de cada cliente) de `exemplos/agencia/fabrica/`. Não edite a cópia: mude a fonte e rode a sincronização. Só este `LEIA.md` fica fora da cópia.

Os números da Inglês Destravado são os do glossário do curso (`plano/00-glossario-de-artefatos.md`, seções 9 e 14) e dos contratos (`docs/contratos.md`, 4.1, 4.2 e 4.4). A meta de custo por venda é R$ 168,10 no Gerenciador (R$ 191,35 com imposto). Os da Clínica Vértice ficam em branco até o kit do módulo M16 fixar preço e verba.
