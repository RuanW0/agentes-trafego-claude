# Método da copy de anúncio

Para o agente `criativos:copywriter`, modo `copy`.

## 1. Limites de caracteres

| campo | onde aparece | recomendado | máximo que o script aceita |
|---|---|---|---|
| `texto_principal` | acima da imagem ou do vídeo | primeira linha até 125 caracteres (o resto fica no "ver mais") | 2.200 [validar] |
| `titulo` | abaixo da mídia, em negrito | até 40 (em alguns posicionamentos corta em 27) | 255 [validar] |
| `descricao` | abaixo do título, só em alguns posicionamentos | até 30 | 255 [validar] |

O script conta pontos de código (um emoji conta como 1 ou 2, depende do emoji). As colunas `chars_*` são preenchidas pelo script, nunca à mão.

Fonte dos recomendados: guias de especificação de anúncio da Meta (facebook.com/business/ads-guide) [validar os números de 2026 na página oficial].

## 2. Estrutura do texto principal

1. Primeira linha: o gancho do conceito, na linguagem da voz do cliente. Precisa funcionar sozinha.
2. Duas a quatro linhas curtas: a dor, a virada (o `mecanismo` do conceito), a prova do brief. Responda a `objecao` do conceito numa linha, com as palavras da citação.
3. A oferta: o que a pessoa leva, com o preço como no brief, com a parcela e o Pix quando o brief tiver ("12x de R$ 49,70" ou "R$ 497 à vista no Pix"). Use os diferenciais do brief, não adjetivos.
4. O CTA em palavras, igual ao botão.
5. Saúde ou direito: a última linha é a identificação do responsável técnico, como a skill passou ("Dra. Ana Lima, CRM-GO 12345"; "RQE 6789" quando o texto cita especialidade). Nunca invente o número.

Uma variação curta (até 125 caracteres no total) e uma longa (até 600) por conceito costuma ser um bom par.

## 2.1 Estrutura do anúncio validado

A skill passa, para cada conceito, o anúncio do concorrente que está há mais tempo no ar no mesmo ângulo ou tipo de gancho (`modelo_de`). Tempo no ar é o sinal de que o anúncio funciona: a Biblioteca de Anúncios não mostra resultado.

- Copie a estrutura: o tipo de gancho (pergunta, número, erro comum), a ordem (dor, mecanismo, prova, oferta, botão), o tamanho (curto ou longo) e onde entra a prova.
- Reescreva tudo com a oferta, o preço e as provas do brief e com as palavras da voz do cliente.
- Nunca copie frase, nome do concorrente, nome do método dele, marca, depoimento ou número dele. Violação de propriedade intelectual derruba o anúncio e pode restringir a conta.
- Grave o id do anúncio na coluna `modelo_de`. Sem anúncio que sirva, grave `estrategia:<ângulo>` (ex.: `estrategia:a05`).
- A skill roda a trava de similaridade depois: 15% ou mais de pedaços de 5 palavras iguais, 8 palavras seguidas iguais ou o nome do concorrente bloqueiam a linha.

## 3. Espelhamento com a página

`headline_pagina` é a frase principal da página de destino. O `titulo` repete a mesma promessa. Quem clica precisa reconhecer na página o que viu no anúncio; promessa diferente derruba conversão e a revisão da Meta olha anúncio e página juntos.

Se a `headline_pagina` estiver vazia, escreva o título pelo conceito e deixe a pendência.

## 4. CTA por destino

| `destino` do perfil | `cta` | frase no texto |
|---|---|---|
| `site` (venda direta) | `LEARN_MORE` ou `SHOP_NOW` | "Toque em saiba mais" |
| `site` (cadastro) | `SIGN_UP` | "Toque em cadastre-se" |
| `whatsapp` | `WHATSAPP_MESSAGE` | "Toque no botão e me chama no WhatsApp" |
| `formulario_instantaneo` | `SIGN_UP`, `APPLY_NOW` ou `GET_QUOTE` | "Toque e preencha seus dados" |
| `ligacao` | `CALL_NOW` | "Toque para ligar" |
| `catalogo` | `SHOP_NOW` | "Veja os produtos" |

O `cta` é o valor de `type` em `call_to_action` da Marketing API (contrato 4.7). O botão de WhatsApp é `WHATSAPP_MESSAGE`, como a referência da Marketing API lista (lida em 2026-11-03). O nome com `SEND_` na frente não existe na lista: `conferir.mjs copy` recusa. [validar se o Meta Ads MCP aceita a mesma lista]

## 5. URL de destino

- `url_destino` sem UTM e sem parâmetro de rastreio. O `/trafego-meta:planejar-campanha` acrescenta a UTM e o `sck` pelo padrão de nomes.
- Sempre `https://`.
- Para destino WhatsApp, a URL pode ficar vazia: o botão leva para a conversa.

## 6. Variações

Variações do mesmo conceito mudam a abertura e o argumento (dor contra desejo, curta contra longa). Mudar só uma palavra não ajuda o teste: a Meta trata como o mesmo anúncio.

## 7. Orientações do perfil

Quando a skill passar `criativos.orientacoes` e `criativos.obrigatorios`, siga. Os mais comuns:

- `bairro_no_texto: true` (loja e serviço local): o bairro de `local.endereco_ou_bairro` aparece no texto principal ou no título, com a referência que o cliente reconhece.
- `mensagem_whatsapp: true`: escreva `criativos/conversa.md` (seção 9).
- `fases: [captacao, aquecimento]` (lançamento): na fase de aquecimento, nada de "compre agora".
- `isca: true` (b2b): o anúncio oferece o material de isca do brief, não a venda.

## 8. O que não escrever

- "Garantido", "100%", "resultado em X dias" quando não dá para provar.
- Ganho de dinheiro ("fature R$ 10 mil").
- Atributo pessoal: "você está acima do peso", "você está endividado", "você tem ansiedade".
- "Últimas vagas", "só hoje" quando não é verdade.
- Depoimento de quem não autorizou; nome de cliente sem autorização.
- Preço "de R$ X por R$ Y" sem o preço cheio que o negócio pratica de verdade (CDC, art. 37).
- "Garantia de 7 dias" como bônus em venda online: é direito do consumidor (CDC, art. 49). Pode citar, não pode chamar de vantagem exclusiva.
- Nota do Reclame Aqui ou de avaliação que não está no brief, com o link público. Nota baixa nunca combina com "atendimento nota 10".

## 9. Conversa do WhatsApp e do formulário

Quando o `destino` é `whatsapp` ou `formulario_instantaneo`, a skill pede também `criativos/conversa.md`, pelo template. É o que mais pesa no custo por lead bom: a pessoa clicou, e a conversa decide se ela vira cliente.

WhatsApp:

- Mensagem pronta: o texto que já aparece digitado para a pessoa enviar, até 80 caracteres, na voz dela ("Oi! Vi o anúncio e quero saber da avaliação.").
- Boas-vindas: a primeira mensagem automática, curta, com o nome do negócio.
- Perguntas rápidas: 3 botões de resposta, um por dúvida comum (preço, horário, como funciona).
- Primeira resposta de quem atende: o texto para a pessoa do negócio copiar, que faz uma pergunta e leva para o agendamento.

Formulário instantâneo:

- Título do formulário: a mesma promessa do anúncio.
- Perguntas: 3, com opções de resposta, que separam o lead bom (porte, prazo, orçamento), como o perfil pede.
- Texto de privacidade: o que será feito com os dados e o link da política de privacidade do brief (LGPD).
- Agradecimento: o que acontece agora e em quanto tempo alguém responde.

Nada de pedir CPF, RG, dado de saúde ou dado bancário. Em saúde e direito, sem promessa e sem preço na conversa automática.

## 10. Formato do CSV

Separador vírgula, aspas duplas quando o texto tem vírgula, aspas ou quebra de linha. Quebra de linha dentro do texto é permitida entre aspas. Decimal com ponto. `veredito` sempre `pendente`. Colunas `chars_*`, `motivo_veredito` e `texto_substituto` vazias.
