# Diagnóstico: <nome do negócio>

Gerado por negocio:diagnostico em AAAA-MM-DD.

## Resumo em 5 linhas

1. O que vende e para quem: <frase>.
2. Tipo de negócio: <tipo_negocio_motivo, sem o slug sozinho>.
3. Quanto pode pagar por venda: no Gerenciador, até R$ <cpa_teto_gerenciador> para ter lucro; acima de R$ <cpa_break_even>, prejuízo. Em dinheiro do bolso, com imposto: R$ <cpa_teto> e R$ <cpa_break_even_caixa>.
4. Verba: R$ <mensal_atual> por mês viram R$ <verba líquida> de anúncio; teto de R$ <orcamento_diario_max> por dia. <Basta para o teste (mínimo de R$ <diario_minimo> por dia). | Não basta para o teste: o mínimo é R$ <diario_minimo> por dia (veja "Quanto investir").>
<Sem margem nem custo por venda, as linhas 3 e 4 viram uma só: "Contas pendentes: falta saber quanto sobra de cada venda. Preencha a margem ou o custo por venda na ficha e digite /negocio:diagnostico de novo." Nenhum valor calculado, nem a verba líquida.>
<Verba ainda sem resposta (o aluno não aceitou a proposta): "Verba: falta definir. A menor verba que dá o mínimo do teste por dia (R$ <diario_minimo>) é R$ <verba_mensal_recomendada> por mês." Sem teto.>
5. Prontidão: <nota>/100, <faixa>. Próximo passo: <uma ação>.

## O negócio

<cidade e UF, região de atendimento, público, diferenciais, provas, nicho regulado e o que isso muda. Só o que veio da ficha, do site ou das redes, com a fonte entre parênteses quando não veio da ficha.>

## Ofertas

| oferta | preço | como recebe | para onde o anúncio leva | margem | tipo de venda |
|---|---|---|---|---|---|
| <nome> | R$ <preço> | <checkout> | <funil em palavras> | <margem>% | <perfil em palavras> |

## Contas

Imposto da Meta no Brasil: desde 01/01/2026, 12,15% sobre o valor pré-pago. De cada R$ 100 pagos, R$ 87,85 viram anúncio (fator 0,8785). O Gerenciador mostra o gasto sem o imposto.

<Sem margem nem custo por venda: no lugar da tabela, só a frase de contas pendentes do resumo.>

| conta | como se calcula | seu número |
|---|---|---|
| verba líquida de mídia | verba paga x 0,8785 | R$ <valor> |
| break-even de caixa (`cpa_break_even_caixa`) | preço x margem | R$ <valor> |
| break-even na tela do Gerenciador (`cpa_break_even`) | break-even de caixa x 0,8785 | R$ <valor> |
| meta de custo por venda em dinheiro do bolso (`cpa_teto`) | 70% do break-even de caixa | R$ <valor> |
| meta de custo por venda na tela do Gerenciador | `cpa_teto` x 0,8785 | R$ <valor> |
| meta de custo por conversa ou lead na tela do Gerenciador, só quando vende conversando | meta do Gerenciador x taxa de fechamento | R$ <valor> ou "falta a taxa de fechamento" |
| ROAS mínimo de caixa | 1 / margem | <valor> |
| ROAS mínimo na tela do Gerenciador | ROAS de caixa / 0,8785 | <valor> |
| orçamento máximo por dia | verba x 0,8785 / 30 | R$ <valor> |

Como ler: compare sempre com o número do Gerenciador. Custo por compra até R$ <cpa_teto_gerenciador> é a meta; R$ <cpa_break_even> ou mais, cada venda está dando prejuízo depois do imposto.

## Quanto investir

<Sem margem nem custo por venda: só a frase "Quanto investir fica pendente, junto com as contas: falta saber quanto sobra de cada venda." Nenhum valor. Com `recomendacao.pendente: true` (falta a taxa de fechamento): a frase de `recomendacao.para_o_aluno`, sem nenhum valor.>

Régua do curso: o teste dá uma primeira resposta com <10> <vendas, conversas ou contatos> em <14> dias. A conta parte da meta de custo por <venda, conversa ou contato> no Gerenciador: R$ <custo_alvo>.

| o que | como se calcula | seu número |
|---|---|---|
| verba mínima do teste | meta por <venda> x <10> <vendas> | R$ <verba_minima_teste> |
| por dia, nos <14> dias do teste | verba mínima / <14> | R$ <diario_minimo> |
| saldo para recarregar (conta pré-paga) | verba mínima / 0,8785, para cima em R$ 10 | R$ <saldo_prepago> |
| fatura estimada do teste (conta no cartão) | verba mínima / 0,8785 | R$ <fatura_pospago> |
| para sair da fase de aprendizado (referência atribuída à Meta, [validar]) | meta por <venda> x <50> <vendas> por semana | R$ <verba_aprendizado_semana> por semana |
| o que a sua verba dá por dia | verba x 0,8785 / 30 | R$ <orcamento_diario_max> |

<Uma linha de saldo ou de fatura, pelo `recomendacao.pagamento`: pré-paga, só o saldo; cartão, só a fatura; não sabe, as duas. Com mais de um conjunto, diga que a verba mínima e a do aprendizado são por conjunto vezes o número de conjuntos.>

<Uma destas, pelo `recomendacao.verba_informada_basta`:>
<true: "Sua verba basta para o teste: R$ <orcamento_diario_max> por dia contra o mínimo de R$ <diario_minimo>. Recarregue pelo menos R$ <saldo_prepago> antes de ligar o teste; orçamento maior por dia pede mais saldo." Conta no cartão: no lugar do saldo, "A fatura do teste fica em cerca de R$ <fatura_pospago>.">
<false: o `recomendacao.aviso` e as saídas de `recomendacao.saidas`, numeradas, do jeito que vieram, cada uma com o que diz sobre a verba passar a bastar; e a frase "Com os números de hoje, só subir a verba resolve." quando ela vier. Termine com: "Diga qual saída prefere; até lá, o teste fica com a pendência da verba.">
<verba aceita da proposta (`verba_origem: recomendada`): "Você não sabia a verba. A proposta aceita foi R$ <mensal_atual> por mês, a menor verba que dá o mínimo do teste por dia.">
<Lançamento: a frase de `recomendacao.para_o_aluno` que diz que a captação otimiza para inscrito e custa menos que a venda.>

<Quando `aprendizado_cabe_na_verba` é false: "Sair da fase de aprendizado em <7> dias pediria R$ <verba_aprendizado_semana> por semana, pela referência de cerca de <50> <vendas> em <7> dias por conjunto, atribuída à Meta [validar: número ainda não conferido na página da Meta]. O primeiro teste roda sem isso; o Gerenciador pode mostrar o aviso Aprendizado limitado, e isso é esperado.">

## Nota de prontidão e o que falta

Nota: <nota>/100 (<faixa>).

| item | ok | peso | o que fazer |
|---|---|---|---|
| <id em palavras> | sim/não | <peso> | <nota> |

## Próximos passos

1. <a ação mais importante da lista acima, em uma linha>
2. Pesquisa de mercado: digite /negocio:pesquisa-mercado.
3. <ou> Para rodar tudo em sequência até o plano de campanha: digite /trafego-meta:piloto.
