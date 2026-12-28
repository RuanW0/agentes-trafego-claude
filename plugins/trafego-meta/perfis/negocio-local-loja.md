# Perfil: loja física e negócio de bairro

Para: loja de rua, restaurante, academia, salão, pet shop, negócio em que o cliente vai até o endereço.

## Parâmetros

```yaml
objetivo: OUTCOME_ENGAGEMENT
evento_otimizacao: CONVERSATIONS
destino: whatsapp
criativos:
  conceitos_por_teste: 3
  variacoes_por_conceito: 2
  tipos: [video, imagem]
  proporcoes: [9x16, 4x5]
  copies_aprovadas_min: 3
  orientacoes:
    - 'Mostre a fachada, o lugar por dentro e a pessoa que atende: quem passa na rua precisa reconhecer.'
    - 'O texto diz o bairro e a referência ("em frente à praça").'
    - 'O botão é mandar mensagem no WhatsApp, e a conversa traz a mensagem pronta que a pessoa envia.'
  obrigatorios: { bairro_no_texto: true, mensagem_whatsapp: true }
verba:
  divisao:
    - parte: teste
      percentual: 100
  minimo_diario_conjunto: 20.00
```

## Quando usar

- Na ficha, `negocio.tipo: loja_fisica`.
- Ou `negocio.tipo: nao_sei` e a oferta principal recebe por `loja_fisica`.
- O cliente precisa estar perto: `local.atende_no_local: true`, com endereço e raio.

## Objetivo e evento de otimização

- Objetivo `OUTCOME_ENGAGEMENT` com mensagem no WhatsApp (`optimization_goal: CONVERSATIONS`) [validar combinação no MCP].
- Por quê: a venda acontece no balcão, que a Meta não vê. A conversa ("tem tamanho 40?", "abre domingo?") é o sinal mais perto da visita.
- Plano B, para quem não atende no WhatsApp: `OUTCOME_AWARENESS` com alcance no raio (`optimization_goal: REACH`), medido por cupom ou pergunta "como conheceu a loja" no caixa.
- Promoção com cupom exclusivo do anúncio ajuda a contar quem veio pelo anúncio.

## Estrutura de campanha e conjunto

- Uma campanha, orçamento na campanha, `special_ad_categories: ["NONE"]` (nicho com categoria especial, como imóveis, usa a do nicho: veja a referência do planejar-campanha).
- Um conjunto com raio em volta do endereço (`local.endereco_ou_bairro`, `local.raio_km`, de 1 a 80 km; cidade pequena, 3 a 10 km). Público Advantage+, sem interesse fixo.
- Duas lojas em bairros distantes: um conjunto por loja.

## Criativos por teste

- 3 conceitos, 2 variações. Mostre a fachada, o lugar por dentro e a pessoa que atende: quem passa na rua precisa reconhecer.
- O texto diz o bairro e a referência ("em frente à praça").
- O botão é mandar mensagem no WhatsApp (`WHATSAPP_MESSAGE`), e a conversa traz a mensagem pronta que a pessoa envia: ela vem da seção "Mensagem pronta" de `criativos/conversa.md`, aprovada pela revisão de política.
- Mínimo de 3 copies `aprovado`.

## Divisão de verba

| parte | percentual |
|---|---|
| teste | 100 |

- Mínimo por conjunto: R$ 20,00 por dia. Raio pequeno gasta pouco: o teto raramente é atingido, e tudo bem.

## Métricas de decisão

`cpa_teto_gerenciador` e `cpa_break_even` estão na escala do Gerenciador (sem imposto); `cpa_teto_gerenciador` = `unit_economics.cpa_teto` x `fator_imposto` (contrato 1.2). Vale também a regra de todos os perfis: anúncio com menos de 5% do gasto da campanha (`parte_do_gasto`) depois de 7 dias com gasto, numa campanha com até 10 anúncios, vai para `variar`.

Taxa de visita por conversa: de cada 100 conversas, quantas viram visita com compra. Vem de `perfil_extra.servico.taxa_fechamento_percentual` do brief (0 a 100), quando o aluno respondeu; sem o número, premissa de 20 (1 visita com compra a cada 5 conversas), escrita no relatório como premissa. `custo_conversa_teto` = `cpa_teto_gerenciador` x taxa / 100.

| decisão | quando |
|---|---|
| `matar` | gasto maior ou igual a 3 x `custo_conversa_teto` sem conversa |
| `variar` | frequência maior ou igual a 4 com CTR caindo 15% ou mais (público local cansa rápido) |
| `escalar` | custo por conversa até `custo_conversa_teto` e raio ainda com frequência abaixo de 3 |
| `manter` | o resto |

## Antes de escalar

- Contar no caixa, por 2 semanas, quantos clientes citaram o anúncio ou usaram o cupom.
- Frequência no raio abaixo de 3: acima disso, aumentar orçamento só repete o anúncio para as mesmas pessoas. Aumente o raio com cuidado ou troque o criativo.

## Cuidados de política e de nicho regulado

- Bebida alcoólica (bar, adega): 18+, sem associar a dirigir ou a sucesso.
- Academia e estética: sem foco em defeito do corpo, sem promessa de resultado.
- Preço promocional com regra clara e prazo real.

## O que não fazer

- Não anunciar para o estado inteiro.
- Não usar foto de banco de imagem no lugar da loja de verdade.
- Não medir só por curtida.
