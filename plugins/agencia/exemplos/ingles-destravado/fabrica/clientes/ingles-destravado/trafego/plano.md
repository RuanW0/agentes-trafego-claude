# Plano de campanha, hash b12f2684bc1158da1fbbf05f0dd7dd66838096649ad2fa6cac0ff3450812c3de

Gerado por trafego-meta:planejar-campanha em 2026-11-03.
Caso fictício: Inglês Destravado.

Conta de treino `act_000000000000000`, prefixo `TREINO-`. Proposta do agente `trafego-meta:media-buyer`, conferida pelo script do plugin (11 de 11 checks ok).

## Tipo de negócio e perfil usado

Você vende um curso gravado todo dia, com pagamento na Cakto, sem abrir e fechar turma. Por isso o plano segue o perfil de venda direta de produto digital: uma campanha de vendas, otimizada para a compra no site, com o público aberto e a diversidade nos criativos.

## O que será criado

Tudo nasce pausado. Nada vai ao ar.

| ordem | o quê | nome | detalhe |
|---|---|---|---|
| 1 | campanha | TREINO-2026-11-03_ingles-destravado_vendas_v1 | vendas (OUTCOME_SALES), orçamento na campanha, limite de gasto de R$ 7.906,50, sem categoria especial |
| 2 | conjunto | TREINO-2026-11-03_ingles-destravado_advantage-br_v1 | Brasil, público Advantage+, otimiza para compra (PURCHASE) |
| 3 a 7 | 5 criativos | mesmos nomes dos anúncios | texto aprovado, link da página com UTM e `sck`; cada um leva o 9x16 e o 4x5 do mesmo visual |
| 8 | anúncio | ..._professora-recife_erro-comum_9x16_v1 | conceito c01, vídeo: copy c01-v1, `criativos/midia/c01-9x16-1.mp4` e `c01-4x5-1.mp4` |
| 9 | anúncio | ..._metodo-destrava_comparacao_9x16_v1 | conceito c02, vídeo: copy c02-v1, `criativos/midia/c02-9x16-1.mp4` e `c02-4x5-1.mp4` |
| 10 | anúncio | ..._aluno-real_prova-social_4x5_v1 | conceito c03, imagem: copy c03-v1, `criativos/midia/c03-4x5-1.png` e `c03-9x16-1.png` |
| 11 | anúncio | ..._professora-recife_erro-comum_4x5_v1 | conceito c01, imagem: copy c01-v1, `criativos/midia/c01-4x5-7.png` e `c01-9x16-7.png` |
| 12 | anúncio | ..._metodo-destrava_comparacao_4x5_v1 | conceito c02, imagem: copy c02-v1, `criativos/midia/c02-4x5-7.png` e `c02-9x16-7.png` |

Total: 12 objetos (1 campanha, 1 conjunto, 5 criativos, 5 anúncios). São 3 ideias de 3 ângulos diferentes. Cada conceito tem um anúncio com a imagem montada, e o c01 e o c02 têm também um anúncio com o vídeo gravado: um anúncio por visual, e a Meta compara os ângulos desde o primeiro dia. O gancho de cada nome vem de `criativos/vereditos-midia.csv`; o formato do nome é a proporção do primeiro arquivo do anúncio (4x5 na imagem, 9x16 no vídeo).

## Orçamento

- R$ 263,55 por dia (26355 centavos) na campanha.
- Seu teto: R$ 263,55 por dia, que é R$ 9.000 por mês x 0,8785 (imposto) / 30.
- Por mês, se ficar ativo 30 dias: cerca de R$ 7.906,50 de mídia, que custam R$ 9.000,00 com o imposto de 12,15%.
- Limite de gasto da campanha (`spend_cap`): R$ 7.906,50.
- Você pode pagar até R$ 168,10 por venda no Gerenciador, que são R$ 191,35 com imposto. Acima de R$ 240,14 no Gerenciador, perde dinheiro.

## O que não será feito

- Nada é ativado. Ativar é um clique seu, no Gerenciador de Anúncios.
- Sem retargeting neste plano: ele entra depois de 30 dias e 1.000 visitas na página.
- Sem campanha da mentoria Destrava 90: falta a margem dela no brief.
- Conceitos c04 e c05 ficaram de reserva (prioridade 2). A copy c04-v1 foi bloqueada na revisão de política (promessa de salário).
- Textos c01-v2, c02-v2 e c03-v2 ficaram fora: repetem o visual da v1. Entram como opção de texto do mesmo criativo quando o campo for validado no Meta Ads MCP. A c02-v2 ainda está em "ajustar".
- Os outros ganchos gravados de c01 e c02 ficam para o próximo teste: um anúncio por gancho, e este teste usa a imagem e um gancho por conceito.
- Os nomes dos campos do pedido seguem a Marketing API e precisam bater com o Meta Ads MCP [validar no `tools/list` antes de aplicar, inclusive `spend_cap` e a mídia por posicionamento].

## Mídia que falta

Nenhuma para este plano. Para os próximos testes, faltam estes arquivos de `criativos/vereditos-midia.csv`:

- `criativos/midia/c01-9x16-2.mp4`: de `criativos/roteiros/c01-r1.md`, gancho `pergunta`, veredito `aprovado`.
- `criativos/midia/c01-4x5-2.mp4`: de `criativos/roteiros/c01-r1.md`, gancho `pergunta`, veredito `aprovado`.
- `criativos/midia/c01-9x16-3.mp4`: de `criativos/roteiros/c01-r1.md`, gancho `prova-social`, veredito `aprovado`.
- `criativos/midia/c01-4x5-3.mp4`: de `criativos/roteiros/c01-r1.md`, gancho `prova-social`, veredito `aprovado`.
- `criativos/midia/c01-9x16-4.mp4`: de `criativos/roteiros/c01-r2.md`, gancho `erro-comum`, veredito `aprovado`.
- `criativos/midia/c01-4x5-4.mp4`: de `criativos/roteiros/c01-r2.md`, gancho `erro-comum`, veredito `aprovado`.
- `criativos/midia/c01-9x16-5.mp4`: de `criativos/roteiros/c01-r2.md`, gancho `pergunta`, veredito `aprovado`.
- `criativos/midia/c01-4x5-5.mp4`: de `criativos/roteiros/c01-r2.md`, gancho `pergunta`, veredito `aprovado`.
- `criativos/midia/c01-9x16-6.mp4`: de `criativos/roteiros/c01-r2.md`, gancho `demonstracao`, veredito `aprovado`.
- `criativos/midia/c01-4x5-6.mp4`: de `criativos/roteiros/c01-r2.md`, gancho `demonstracao`, veredito `aprovado`.
- `criativos/midia/c02-9x16-2.mp4`: de `criativos/roteiros/c02-r1.md`, gancho `pergunta`, veredito `aprovado`.
- `criativos/midia/c02-4x5-2.mp4`: de `criativos/roteiros/c02-r1.md`, gancho `pergunta`, veredito `aprovado`.
- `criativos/midia/c02-9x16-3.mp4`: de `criativos/roteiros/c02-r1.md`, gancho `demonstracao`, veredito `aprovado`.
- `criativos/midia/c02-4x5-3.mp4`: de `criativos/roteiros/c02-r1.md`, gancho `demonstracao`, veredito `aprovado`.
- `criativos/midia/c02-9x16-4.mp4`: de `criativos/roteiros/c02-r2.md`, gancho `comparacao`, veredito `aprovado`.
- `criativos/midia/c02-4x5-4.mp4`: de `criativos/roteiros/c02-r2.md`, gancho `comparacao`, veredito `aprovado`.
- `criativos/midia/c02-9x16-5.mp4`: de `criativos/roteiros/c02-r2.md`, gancho `pergunta`, veredito `aprovado`.
- `criativos/midia/c02-4x5-5.mp4`: de `criativos/roteiros/c02-r2.md`, gancho `pergunta`, veredito `aprovado`.
- `criativos/midia/c02-9x16-6.mp4`: de `criativos/roteiros/c02-r2.md`, gancho `erro-comum`, veredito `aprovado`.
- `criativos/midia/c02-4x5-6.mp4`: de `criativos/roteiros/c02-r2.md`, gancho `erro-comum`, veredito `aprovado`.

As seis imagens montadas estão aprovadas e entram neste plano.

## Antes de aprovar

1. Desligue as melhorias de criativo da Meta em cada anúncio, no Gerenciador: a revisão de política pede `desligar` e o campo ainda não foi confirmado no Meta Ads MCP.
2. Suba os 10 arquivos de `criativos/midia/` que aparecem na tabela acima na biblioteca de mídia da conta, no Gerenciador. O aplicar lê o id de cada um.

## Como aprovar

1. Leia a tabela. Para mudar algo, peça a mudança e rode `/trafego-meta:planejar-campanha` de novo; o hash muda.
2. Para criar tudo pausado, digite `/trafego-meta:aplicar-campanha`.
3. Quando ele pedir, confirme digitando `aplicar b12f2684`. Depois, o guarda pede o seu Yes em cada objeto.
4. Depois de criado, confira no Gerenciador. Para ativar, você clica em Ativar lá. Neste caso fictício, nada é ativado.
