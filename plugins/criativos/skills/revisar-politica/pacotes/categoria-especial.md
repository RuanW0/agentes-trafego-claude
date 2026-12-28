# Pacote: categoria especial da Meta (imóveis e vagas de emprego)

Para: imobiliária, corretor, construtora e loteamento (`negocio.regulado` com `imoveis`); recrutamento, agência de emprego e empresa que anuncia vaga (`vagas_emprego`).

Fontes: política de categorias especiais de anúncio da Meta (transparency.meta.com e facebook.com/business/help, "Categorias especiais de anúncio") [validar no Brasil: quando a Meta exige declarar a categoria para anúncio veiculado aqui]; CLT, art. 373-A, inciso I (planalto.gov.br/ccivil_03/decreto-lei/del5452.htm); Lei 6.530/1978 e Resolução COFECI 1.065/2007, sobre o CRECI na publicidade [validar artigo]; CDC, art. 37.

## Regra geral

Anúncio de imóvel e de vaga não escolhe nem afasta pessoa pelo que ela é: sexo, idade, cor, religião, estado civil, filhos. Quando a categoria especial está declarada no Gerenciador, a Meta também limita a segmentação (idade, gênero, raio mínimo) [validar no Brasil]. O texto precisa seguir a mesma regra.

## Vagas de emprego (`vagas_emprego`)

| regra | exemplo que dispara | veredito |
|---|---|---|
| referência a sexo, idade, cor ou situação familiar | "apenas mulheres", "candidatos até 30 anos", "de 18 a 25 anos", "boa aparência", "sem filhos". Tempo de empresa ou de experiência ("20 anos de mercado", "experiência de até 10 anos") não é idade | `bloqueado` (CLT, art. 373-A, I), salvo quando a natureza da atividade exige e o aluno explica |
| cobrar do candidato | "pague a taxa de inscrição", "Pix para o kit" | `ajustar` ou `bloqueado`: vaga que cobra do candidato é sinal de golpe para a Meta [validar] |
| promessa de renda | "ganhe R$ 5 mil por semana sem experiência" | `bloqueado` (Meta: práticas comerciais proibidas) |
| salário, benefício ou cargo que a empresa não oferece | qualquer número que não está no brief | `ajustar` com pergunta ao aluno |

## Imóveis (`imoveis`)

| regra | exemplo que dispara | veredito |
|---|---|---|
| preferência por perfil de pessoa | "só para casais", "não aceita crianças", "ideal para evangélicos" | `ajustar` (Meta: categoria especial de habitação) [validar no Brasil] |
| valorização, aluguel ou retorno garantido | "valorização garantida", "renda de aluguel garantida" | `bloqueado` (Meta: práticas comerciais proibidas; CDC, art. 37) |
| preço, metragem, entrega ou financiamento que o brief não confirma | "entrega em 6 meses", "sem entrada" sem fonte | `ajustar` com pergunta ao aluno (CDC, art. 37) |
| falta o CRECI | anúncio de corretor ou imobiliária sem o número | `ajustar`: o número do CRECI aparece na peça [validar artigo da Resolução COFECI 1.065/2007] |

## Obrigatório

- Imóveis: número do CRECI do corretor ou da imobiliária no texto ou na arte.
- No Gerenciador, declarar a categoria especial quando a Meta pedir para anúncio veiculado no Brasil [validar no Brasil]. Diga isso ao aluno na revisão; quem declara a categoria é o `/trafego-meta:planejar-campanha`, pelo nicho do brief (check `categoria_especial`).

## Permitido

- Vaga com cargo, cidade, salário e benefícios reais, aberta a qualquer pessoa ("Vaga de atendente em Goiânia, R$ 2.100 e vale-transporte. Envie seu currículo.").
- Imóvel com bairro, metragem, preço e condições como estão no brief, com o CRECI.
