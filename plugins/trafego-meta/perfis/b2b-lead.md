# Perfil: venda para empresas

Para: software, consultoria, serviço para empresas, indústria, atacado. Venda com mais de uma conversa antes de fechar.

## Parâmetros

```yaml
objetivo: OUTCOME_LEADS
evento_otimizacao: LEAD_GENERATION
destino: formulario_instantaneo
criativos:
  conceitos_por_teste: 3
  variacoes_por_conceito: 2
  tipos: [video, imagem]
  proporcoes: [4x5, 1x1, 9x16]
  copies_aprovadas_min: 3
  orientacoes:
    - 'Prova com número de cliente e rosto de quem vende.'
    - 'Material de isca (diagnóstico gratuito, planilha, aula curta) costuma trazer mais lead que "fale com um consultor".'
  obrigatorios: {}
verba:
  divisao:
    - parte: teste
      percentual: 100
  minimo_diario_conjunto: 50.00
```

## Quando usar

- Na ficha, `negocio.tipo: venda_para_empresas`.
- O cliente é uma empresa e a venda passa por reunião, proposta ou demonstração.

## Objetivo e evento de otimização

- Objetivo `OUTCOME_LEADS` com formulário instantâneo (`optimization_goal: LEAD_GENERATION`) [validar campos do formulário no MCP; o formulário pode precisar ser criado no Gerenciador].
- Formulário com "maior intenção" (tela de revisão antes de enviar) e 2 ou 3 perguntas de qualificação: cargo, tamanho da empresa, prazo de compra.
- Por quê: formulário dentro da Meta converte mais que página, e as perguntas filtram curioso.
- Na versão 0.1, o formulário instantâneo não é criado pelo plugin: o anúncio precisa do id do formulário (`lead_gen_form_id` no botão) [validar campo no MCP]. Crie o formulário no Gerenciador e informe o id; ele vem de `perfil_extra.b2b.formulario_id` do brief. O diagnóstico deixa `null`: sem o id, o plano usa o plano B abaixo e diz isso em "O que não será feito". Os textos do formulário (título, perguntas, privacidade, agradecimento) vêm de `criativos/conversa.md` e entram em "Antes de aprovar" do `plano.md`.
- Plano B, com página e Pixel: `OFFSITE_CONVERSIONS` com `LEAD`. Depois, quando houver volume, mandar o lead qualificado de volta pela Conversions API (evento `QualifiedLead`) para a Meta otimizar pelo lead bom.

## Estrutura de campanha e conjunto

- Uma campanha de leads, orçamento na campanha, `special_ad_categories: ["NONE"]` (nicho com categoria especial, como imóveis, usa a do nicho: veja a referência do planejar-campanha) (crédito para empresa é `CREDIT` [validar]).
- Um conjunto com o Brasil ou as regiões atendidas, Advantage+ de público. Interesse por cargo raramente funciona na Meta; o filtro é o formulário.

## Criativos por teste

- 3 conceitos, 2 variações. Prova com número de cliente ("reduziu o fechamento do mês de 5 para 2 dias") e rosto de quem vende.
- Material de isca (diagnóstico gratuito, planilha, aula curta) costuma trazer mais lead que "fale com um consultor".
- Mínimo de 3 copies `aprovado`.

## Divisão de verba

| parte | percentual |
|---|---|
| teste | 100 |

- Mínimo por conjunto: R$ 50,00 por dia.

## Métricas de decisão

`cpa_teto_gerenciador` e `cpa_break_even` estão na escala do Gerenciador (sem imposto); `cpa_teto_gerenciador` = `unit_economics.cpa_teto` x `fator_imposto` (contrato 1.2). Vale também a regra de todos os perfis: anúncio com menos de 5% do gasto da campanha (`parte_do_gasto`) depois de 7 dias com gasto, numa campanha com até 10 anúncios, vai para `variar`.

O que importa é lead qualificado (o aluno marca na planilha ou no CRM). A taxa de fechamento vem de `perfil_extra.servico.taxa_fechamento_percentual` do brief (de cada 100 leads, quantos viram cliente; 0 a 100). Sem taxa de qualificação e de fechamento, premissa de 5 (1 cliente a cada 20 leads), escrita como premissa. `custo_lead_teto` = `cpa_teto_gerenciador` x taxa / 100.

| decisão | quando |
|---|---|
| `matar` | gasto maior ou igual a 3 x `custo_lead_teto` sem lead; ou leads da semana sem nenhum qualificado com 10 leads ou mais |
| `variar` | frequência maior ou igual a 3 com CTR caindo 15% ou mais; ou custo por lead bom e qualificação ruim (troque a promessa) |
| `escalar` | custo por lead qualificado abaixo de `custo_lead_teto` com 10 qualificados ou mais em 14 dias |
| `manter` | o resto |

Janela de 14 dias, porque o lead de empresa demora mais para virar reunião.

## Antes de escalar

- Taxa de lead para reunião e de reunião para cliente medida por 30 dias.
- O time comercial dá conta de mais reuniões?
- Aumento de até 20% por vez, dentro do teto.

## Cuidados de política e de nicho regulado

- Serviço financeiro e de crédito: categoria especial e verificação do anunciante.
- LGPD: o formulário diz para que o dado vai ser usado e traz o link da política de privacidade.
- Sem promessa de faturamento ou economia garantida.

## O que não fazer

- Não pedir 8 campos no formulário.
- Não medir só pelo custo por lead.
- Não deixar lead sem resposta por mais de um dia: a Meta não sabe, mas o caixa sabe.
