# Perfil: lançamento com abertura e fechamento de turma

Para: curso ou mentoria que vende só numa janela (abre carrinho, fecha carrinho), com captação de lista antes.

## Parâmetros

```yaml
objetivo: OUTCOME_LEADS
evento_otimizacao: LEAD
destino: site
criativos:
  conceitos_por_teste: 4
  variacoes_por_conceito: 2
  tipos: [video, imagem]
  proporcoes: [9x16, 4x5]
  copies_aprovadas_min: 4
  orientacoes:
    - 'O motivo para se inscrever (aula, desafio, material) aparece no gancho.'
    - 'Aquecimento com trechos do conteúdo, bastidores e depoimentos, em criativos separados dos de captação.'
    - 'Nada de "compre agora" antes da abertura do carrinho.'
  obrigatorios: { fases: [captacao, aquecimento], isca: true }
verba:
  divisao:
    - parte: captacao
      percentual: 80
    - parte: aquecimento
      percentual: 20
  minimo_diario_conjunto: 40.00
```

## Quando usar

- Na ficha, `negocio.tipo: curso_online` com `momento: lancamento`.
- Ou `negocio.tipo: nao_sei`, checkout de infoproduto e `momento: lancamento`.
- Existe data de abertura e de fechamento do carrinho.

## Objetivo e evento de otimização

- Captação: `OUTCOME_LEADS` com `OFFSITE_CONVERSIONS` e evento `LEAD` na página de inscrição (Pixel).
- Aquecimento: alcance ou visualização de vídeo para quem já se inscreveu ou engajou, com o conteúdo do evento [validar objetivo e público no MCP].
- Carrinho aberto: campanha de vendas do perfil `infoproduto`, num plano novo, para a lista e o público de engajamento.
- Este perfil planeja a fase de captação e aquecimento. A fase de vendas é um segundo plano.

## Estrutura de campanha e conjunto

- Campanha de captação: orçamento na campanha, um conjunto `advantage-br`, Advantage+ de público.
- Datas: a captação começa em `perfil_extra.lancamento.captacao_inicio` e vai até `abre_em` (carrinho abre). Com `captacao_inicio` no brief, o conjunto leva essa data de início [validar o campo `start_time` no MCP] ou, sem o campo, o plano põe em "Antes de aprovar": "Ative a campanha em <captacao_inicio>". Sem a data, o plano pergunta quando a captação começa e não inventa.
- Campanha de aquecimento: um conjunto com público de quem se inscreveu ou viu 50% dos vídeos [validar públicos personalizados; o plugin não cria público, a lista fica a cargo do aluno].
- Na versão 0.1: sem público de inscritos já criado no Gerenciador (o aluno informa o id), os 20% de aquecimento vão para a captação, e o aquecimento entra em "O que não será feito" com o passo a passo para criar o público à mão (Gerenciador de Anúncios > Públicos > Criar público > Público personalizado > Site ou Envolvimento) [validar caminho do menu]. O plugin não cria público personalizado.
- `special_ad_categories: ["NONE"]` (nicho com categoria especial, como imóveis, usa a do nicho: veja a referência do planejar-campanha).

## Criativos por teste

- 4 conceitos para captação, 2 variações cada; o motivo para se inscrever (aula, desafio, material) aparece no gancho.
- Aquecimento: trechos do conteúdo, bastidores, depoimentos; nada de "compre agora" antes da abertura.
- Mínimo de 4 copies `aprovado`.

## Divisão de verba

| parte | percentual |
|---|---|
| captação | 80 |
| aquecimento | 20 |

- Mínimo por conjunto: R$ 40,00 por dia. Lista pequena no começo: o aquecimento pode ficar abaixo do mínimo; nesse caso ele começa na segunda semana.

## Métricas de decisão

`cpa_teto_gerenciador` e `cpa_break_even` estão na escala do Gerenciador (sem imposto); `cpa_teto_gerenciador` = `unit_economics.cpa_teto` x `fator_imposto` (contrato 1.2). Vale também a regra de todos os perfis: anúncio com menos de 5% do gasto da campanha (`parte_do_gasto`) depois de 7 dias com gasto, numa campanha com até 10 anúncios, vai para `variar`.

Datas e meta do lançamento vêm de `perfil_extra.lancamento` do brief: `captacao_inicio`, `abre_em` (carrinho abre), `fecha_em` (carrinho fecha), `evento_em` (aula ao vivo ou evento de abertura) e `meta_inscritos`. Campo `null` cai na premissa escrita aqui. Sem `evento_em`, a regra de "mais de 5 dias até o evento" vira pendência e o anúncio fica em `manter`. Com `meta_inscritos`, o relatório mostra os inscritos do período e o acumulado contra a meta, e quantos faltam por dia até `abre_em`.

`custo_lead_teto` = `cpa_teto_gerenciador` x taxa de conversão da lista em venda. Sem histórico do aluno, premissa de 1 venda a cada 50 inscritos (2%), escrita como premissa.

| decisão | quando |
|---|---|
| `matar` | gasto maior ou igual a 3 x `custo_lead_teto` sem inscrição; ou custo por inscrito acima de 2 x `custo_lead_teto` com 20 inscritos ou mais |
| `variar` | frequência maior ou igual a 3 com CTR caindo 15% ou mais |
| `escalar` | custo por inscrito abaixo de `custo_lead_teto` com 50 inscritos ou mais, mais de 5 dias até o evento e, com `meta_inscritos`, o acumulado ainda abaixo da meta |
| `manter` | o resto |

## Antes de escalar

- Taxa de inscrição na página acima de 25% (visitas para inscritos).
- Tempo até o evento: escalar faltando 2 dias gasta caro e o aprendizado não fecha.
- Meta de inscritos (`meta_inscritos`): já batida, não escale; mantenha até `abre_em`.
- Entregabilidade da lista (e-mail e WhatsApp chegando).

## Cuidados de política e de nicho regulado

- Promessa de renda e de resultado ("faça R$ 10 mil no lançamento") é bloqueada.
- Contagem regressiva só com data real.
- Inscrição com consentimento claro para receber mensagens (LGPD).

## O que não fazer

- Não otimizar captação para clique.
- Não começar a captação a menos de 7 dias do evento.
- Não usar o mesmo criativo do começo ao fim: a lista cansa.
