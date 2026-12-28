# Referência: vários clientes

Abra esta página quando precisar do detalhe de pastas, da migração ou do acesso à conta de um cliente.

## Layout

Com a pasta `fabrica/clientes/` presente, todas as skills dos plugins `negocio`, `criativos` e `trafego-meta` leem e escrevem em `fabrica/clientes/<slug>/`, com o `<slug>` de `fabrica/config/cliente-ativo.json` (contrato 2.2). Sem `fabrica/clientes/`, usam `fabrica/` direto.

```
fabrica/
├── config/
│   └── cliente-ativo.json          só isto fica em fabrica/config/ no modo agência
├── clientes/
│   ├── ingles-destravado/
│   │   ├── cliente.yaml            ficha do cliente na agência (contrato 4.16)
│   │   ├── negocio/ ... trafego/   o mesmo layout de um negócio só (contrato 2.1)
│   │   ├── config/teto.json        o teto deste cliente, e só dele
│   │   ├── logs/                   acoes.jsonl, objetos.jsonl, custos.jsonl, piloto.json
│   │   └── comercial/              proposta.md e aprovacao-<hash8>.md (ok do cliente ao plano)
│   └── clinica-vertice/
└── agencia/
    ├── rotina/AAAA-MM-DD.md        agencia:rotina-diaria
    ├── ciclo/AAAA-MM-DD.md         agencia:ciclo
    ├── custo-operacao.json         premissas da proposta (contrato 4.17)
    └── custos.jsonl                custo das etapas da agência (contrato 4.19)
```

Pastas que começam com `_` ou `.` dentro de `clientes/` não contam como cliente. Use `_modelo/` se quiser guardar um modelo seu.

## Status do cliente

| status | o que quer dizer | entra na rotina e no ciclo |
|---|---|---|
| `onboarding` | ficha ainda sendo preenchida | sim |
| `treino` | conta de treino, prefixo `TREINO-` | sim |
| `ativo` | conta real, prefixo `AI-` | sim |
| `pausado` | fora por um tempo | não |
| `encerrado` | contrato terminou; nada foi apagado | não |

`entrada_na_rotina: false` tira o cliente só da rotina diária, sem mudar o status.

## Migração de um negócio só para o modo agência

O script move, para `fabrica/clientes/<slug>/`: `negocio/`, `pesquisa/`, `criativos/`, `trafego/`, `logs/` e todo arquivo de `fabrica/config/` menos `cliente-ativo.json` (na prática, `teto.json`).

Ordem: copia tudo, confere o sha256 de cada arquivo copiado contra o original e só então apaga a origem. Se um arquivo não conferir, para antes de apagar e diz onde está a cópia parcial. Depois cria `cliente.yaml` (status `ativo`) e marca o cliente como ativo.

Durante a migração o guarda da Meta não acha o teto e nega toda escrita. É o comportamento certo (falha fechado).

Depois de migrar, rode `/agencia:multi-cliente listar`: a linha "Problemas" precisa vir vazia.

## Acesso à conta do cliente

O plugin nunca pede token. A conexão com a Meta é a do Meta Ads MCP oficial, pelo login do Facebook (OAuth), feita em `/trafego-meta:conectar-meta`. O que muda de cliente para cliente é se esse login enxerga a conta de anúncios do cliente.

| forma (`acesso_meta.forma`) | como funciona | quando usar |
|---|---|---|
| `conta_propria` | a conta de anúncios é sua (conta de treino ou o seu negócio) | treino e negócio próprio |
| `parceiro_no_bm` | o cliente adiciona a sua empresa como parceira no Business Manager dele, com acesso à conta de anúncios, à Página e ao Pixel. Durante o piloto, peça só o acesso de ver desempenho; para criar campanha pausada, o de gerenciar campanhas | o caminho de menos atrito [validar se a conta de parceiro aparece no login do MCP] |
| `app_review` | fora do plugin na 0.1: app próprio da Meta, com revisão (App Review), pede token. Não use com a fábrica; o script de estado aponta como problema | nenhum, na 0.1 |
| `nao_definido` | ainda não conferido | |

Regras:

- Uma conta de anúncios por cliente. Nunca troque o anunciante de uma conta que já existe e nunca use a conta de um cliente para outro.
- O teto de cada cliente traz a `conta` (`act_...`) e o `cliente` (o slug). O guarda de dinheiro do `trafego-meta` nega escrita quando a conta da chamada não é a do teto do cliente ativo, e o guarda da agência nega quando o `cliente` do teto não é o cliente ativo.
- Conta real usa prefixo `AI-` e `tipo_conta: real`; conta de treino usa `TREINO-` e `tipo_conta: treino`. Quem decide é `/negocio:diagnostico`, com o seu "sim".

## Isolamento entre clientes

- O teto, o plano e os logs de um cliente moram na pasta dele. O guarda lê o teto do cliente ativo.
- As skills de agência nunca copiam arquivo de um cliente para outro. Um pedido assim é recusado.
- O script de estado aponta como problema: teto ou plano com o campo `cliente` de outro slug (ou teto sem o campo), a mesma conta de anúncios no teto de dois clientes, cliente ativo sem pasta e dados de negócio soltos em `fabrica/` junto com `fabrica/clientes/`.
- O guarda da agência (hook do plugin) guarda só o cliente ativo. Ele nega escrita na Meta quando falta o cliente ativo, quando o teto é de outro cliente e quando é a conta do exemplo (contrato 9.1). Ele também nega gravação de subagente e conteúdo inválido em `config/cliente-ativo.json`, e pede a sua confirmação nas outras gravações desse arquivo feitas fora do script. Com a sessão num modo sem confirmação (`bypassPermissions`, `auto` ou `dontAsk`), ele nega essas gravações.
- O pedido de confirmação de cada criação, com o cliente e a conta, é do guarda de dinheiro do `trafego-meta`. A confirmação antes de gravar `config/teto.json` é do `negocio`.

## Alertas conferidos

O estágio `alerta_status` aparece quando a última leitura de um objeto em `logs/objetos.jsonl` não é `PAUSED`. Se foi você quem ativou, com o ok do cliente, confira no Gerenciador e digite `/agencia:multi-cliente conferi <cliente> <ids>`. Os ids vão para `alertas_conferidos` do `cliente.yaml` e saem da fila. O alerta desses ids não volta sozinho: se um deles mudar de novo, quem confere é você, no Gerenciador.
- Relatório e proposta de um cliente citam só esse cliente.

## Duas sessões na mesma pasta

O cliente ativo é um arquivo só para a pasta inteira. Se você abre duas sessões do Claude Code na mesma pasta e troca de cliente numa delas, a outra passa a trabalhar no cliente novo sem perceber.

- Trabalhe um cliente por vez em cada pasta.
- Antes de `/trafego-meta:aplicar-campanha`, confira o cliente ativo com `/agencia:carteira`.
- A rotina diária não troca o cliente ativo: ela lê cada cliente pelo argumento `cliente <slug>` do relatório. Ela pode rodar no horário agendado sem mudar o cliente com que você está trabalhando.
