# Referência: relatório

## Fórmulas

Valores em reais, na escala do Gerenciador, salvo onde diz real.

| campo | conta |
|---|---|
| `gasto_real` | gasto / `fator_imposto` (0,8785 no pré-pago) |
| `frequencia` | impressões / alcance do período inteiro. Alcance não soma entre dias: com CSV por dia, só com o arquivo do período (`--periodo`); senão `null` |
| `dias_com_gasto` | dias do período com gasto acima de zero |
| `parte_do_gasto` | gasto do anúncio ou conjunto / gasto da campanha x 100 (percentual) |
| `vendas_caixa`, `receita_caixa` | vendas aprovadas do checkout no período, ligadas ao anúncio pelo `sck` (nome do anúncio) |
| `cpa_caixa` | gasto (Gerenciador) / `vendas_caixa`, na mesma escala das regras |
| `mer` | `receita_caixa` / gasto real (com imposto) |
| `ctr_link` | cliques no link / impressões x 100 (percentual) |
| `cpm` | gasto / impressões x 1000 |
| `custo_por_resultado` | gasto / resultados; `null` sem resultado |
| `custo_por_resultado_real` | gasto real / resultados |
| `roas` | receita / gasto, só quando a leitura traz receita |
| `tipo_resultado` | `purchase`, `lead`, `conversation`; no CSV sem a coluna, sai do nome da campanha (`_vendas_` é compra, `_leads_` é lead) |

Comparar com o teto: os dois valores vêm de `unit_economics` do brief, em reais (contrato 4.2: os `cpa_teto` e `cpa_break_even` de `config/teto.json` são cópias para o aluno ver no pedido de confirmação, e nenhuma regra lê de lá). `cpa_break_even` está na escala do Gerenciador; `cpa_teto` está na escala do caixa (com imposto). Nas regras vale `cpa_teto_gerenciador` = `cpa_teto` x `fator_imposto`, com duas casas (no caso, 191,35 x 0,8785 = R$ 168,10). No texto para o aluno: "até R$ 168,10 por venda no Gerenciador, que são R$ 191,35 com imposto". CPA real serve para o caixa e para o texto, não para a regra.

Caixa contra Meta: com o arquivo do caixa, se as vendas da Meta passam das do caixa em mais de 15%, as regras usam `cpa_caixa`. Sem o caixa, escalar fica bloqueado.

Pós-pago: o fator pode ser outro [validar com a Meta]; o brief guarda o modo em `historico.pagamento`.

## Janelas e fuso

- Relatório da Meta segue o fuso da conta. "Ontem" é no fuso da conta, não no do computador.
- Desde 12/01/2026 a API não devolve `7d_view` nem `28d_view`; `1d_view` continua. O número de ontem ainda muda por alguns dias, porque compra até 7 dias depois do clique entra depois.
- Por isso o diário olha 7 dias fechados, não só ontem.

## Leitura pelo Meta Ads MCP

- `ads_get_ad_entities` traz estrutura e métricas, com filtro de datas e nível [validar nomes de campo e de filtro no `tools/list`].
- Peça por campanha e depois por anúncio de cada campanha: a saída de uma tool passa de 25 mil tokens em conta grande.
- `ads_insights_anomaly_signal`, quando existir: cite a anomalia no relatório, com a data.
- Campos que o MCP não trouxer ficam `null` no insights e o analista não decide com eles.

## Export do Gerenciador (CSV)

Colunas que o script reconhece (kit em inglês ou export em PT-BR [validar nomes exatos do export]):

| campo | kit | Gerenciador |
|---|---|---|
| data | `date` | `Dia` |
| anúncio | `ad_name`, `ad_id` | `Nome do anúncio`, `Identificação do anúncio` |
| campanha e conjunto | `campaign_name`, `adset_name` | `Nome da campanha`, `Nome do conjunto de anúncios` |
| gasto | `spend` | `Valor usado (BRL)` |
| impressões, alcance | `impressions`, `reach` | `Impressões`, `Alcance` |
| cliques no link | `clicks` | `Cliques no link` |
| resultados | `results` | `Resultados` |

No Gerenciador: aba Anúncios, colunas acima, "Detalhamento" por Dia, período de 14 dias, Exportar como CSV. Números no formato brasileiro (`1.465,07`) são lidos certo.

Para a frequência, exporte também o período sem "Detalhamento" por dia, duas vezes (os 7 dias do relatório e os 7 anteriores), nos níveis de campanha, conjunto e anúncio, com as colunas `Início dos relatórios`, `Término dos relatórios`, os nomes e ids e `Alcance`. Junte num arquivo e passe com `periodo <arquivo>` [validar nomes exatos do export]. No exemplo, o arquivo é `dados/meta-periodo.csv`.

Caixa: no checkout (Cakto: Vendas > Exportar) [validar caminho], exporte as vendas aprovadas do período com data, valor e `sck` (ou `utm_content`). Pix gerado e boleto gerado não contam.

## Gestos que o relatório pode pedir

| decisão | gesto do aluno |
|---|---|
| `matar` um anúncio ou conjunto | pausar no Gerenciador, ou `/trafego-meta:parar-tudo <nome completo>` (pausa o que começa com esse nome) |
| `variar` | `/criativos:roteiros` e `/criativos:copy-anuncios` para o conceito, depois `/trafego-meta:planejar-campanha` |
| `escalar` | conferir os itens de "Antes de escalar" do perfil; aumentar até 20% no Gerenciador, dentro do teto |
| `manter` | nada |

## Um cliente da agência sem trocar o cliente ativo

Com `cliente <slug>` (contrato 9.2), a raiz é `fabrica/clientes/<slug>/`, devolvida por `raiz.mjs cliente <slug>`. O script não grava nada e sai com 1 quando a pasta não existe. Tudo o que o relatório lê e grava fica nessa raiz: brief, teto (só a conta), perfil, `logs/objetos.jsonl`, `logs/acoes.jsonl`, insights e relatórios. A rotina diária da agência chama `/trafego-meta:relatorio diario cliente <slug>` para cada cliente; o `agencia:ciclo`, que chama skills que escrevem na Meta, continua trocando o cliente ativo.

## Modo exemplo

O CSV do caso fictício tem 14 dias (2026-10-20 a 2026-11-02) da conta de treino antiga do Inglês Destravado, com fadiga plantada em dois anúncios e um conjunto acima do break-even. O relatório esperado está em `exemplos/ingles-destravado/fabrica/trafego/relatorios/2026-11-03.md`: 2 anúncios para variar, o conjunto `interesse-idiomas` para matar e a campanha de vendas candidata a escalar, bloqueada até conferir o caixa (o exemplo não traz arquivo do caixa). A frequência sai de `dados/meta-periodo.csv`.
