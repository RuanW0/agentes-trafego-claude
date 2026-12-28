# Perfil: serviço com conversa no WhatsApp

Para: clínica, consultório, estética, advocacia, contabilidade, prestador de serviço com agenda, mentoria ou serviço fechado no WhatsApp.

## Parâmetros

```yaml
objetivo: OUTCOME_LEADS
evento_otimizacao: CONVERSATIONS
destino: whatsapp
criativos:
  conceitos_por_teste: 3
  variacoes_por_conceito: 2
  tipos: [video, imagem]
  proporcoes: [9x16, 4x5]
  copies_aprovadas_min: 3
  orientacoes:
    - 'Rosto e voz de quem atende convertem melhor que arte pronta: priorize vídeo 9x16 com a pessoa do negócio.'
    - 'O texto diz o bairro ou a região de atendimento.'
    - 'O botão é falar no WhatsApp, e a conversa traz a mensagem pronta que a pessoa envia.'
  obrigatorios: { bairro_no_texto: true, mensagem_whatsapp: true }
verba:
  divisao:
    - parte: teste
      percentual: 100
  minimo_diario_conjunto: 30.00
```

## Quando usar

- Na ficha, `negocio.tipo: servico_com_agenda`.
- Ou `negocio.tipo: nao_sei` e a oferta principal recebe por `whatsapp` ou `agenda`.
- Por oferta: quando uma oferta fecha no WhatsApp num negócio de outro tipo (no caso fictício, a mentoria Destrava 90).
- Serviço atendido online, sem região: mesmo perfil, com `local.raio_km: null` e o Brasil como região.

## Objetivo e evento de otimização

- Objetivo `OUTCOME_LEADS` com destino de mensagem no WhatsApp e otimização para conversas (`optimization_goal: CONVERSATIONS`, `destination_type: WHATSAPP`) [validar a combinação aceita pelo MCP e se a Página tem o WhatsApp Business ligado].
- Por quê: o cliente desse negócio quer perguntar antes de marcar. A conversa é o primeiro passo da venda.
- Plano B, quando há página com formulário e Pixel: `OFFSITE_CONVERSIONS` com `LEAD`. Plano C, sem WhatsApp Business ligado à Página: formulário instantâneo (perfil `b2b-lead`, seção 5).
- Venda fechada no WhatsApp não volta sozinha para a Meta. Sem a Conversions API para mensagens, a Meta otimiza para conversa, não para cliente. O relatório trata isso com a taxa de fechamento (seção 8).

## Estrutura de campanha e conjunto

- Uma campanha de leads, orçamento na campanha, `special_ad_categories: ["NONE"]` (nicho com categoria especial, como imóveis, usa a do nicho: veja a referência do planejar-campanha).
- Um conjunto por região de atendimento. Negócio local: raio em volta do endereço (`local.endereco_ou_bairro`, `local.raio_km`, de 1 a 80 km) [validar limites de raio no MCP]. Serviço online: Brasil, com `advantage_audience: 1`.
- Idade mínima de 18 anos sempre; nicho de saúde e estética com procedimento: 18+ obrigatório.
- Advantage+ de público ligado, sem interesse fixo. Em raio pequeno (menos de 5 km), o público é pequeno: um conjunto só.

## Criativos por teste

- 3 conceitos, 2 variações de texto cada.
- Rosto e voz de quem atende convertem melhor que arte pronta: priorize vídeo 9x16 com a pessoa do negócio.
- O texto diz o bairro ou a região de atendimento (`local.endereco_ou_bairro` do brief), quando o negócio atende num lugar.
- O CTA é falar no WhatsApp: `call_to_action.type: WHATSAPP_MESSAGE`, o mesmo valor que o `criativos` grava em `criativos/copy.csv` (contrato 4.7) [validar valor no `tools/list`].
- A mensagem pronta (o texto que já aparece digitado para a pessoa enviar) vem da seção "Mensagem pronta" de `criativos/conversa.md`, que `criativos:copy-anuncios` grava e `criativos:revisar-politica` aprova (linha `conversa` de `criativos/vereditos-midia.csv`). O plano põe a mensagem no criativo quando o campo está confirmado no MCP; senão, em "Antes de aprovar", para o aluno colar no Gerenciador.
- Se o WhatsApp Business está ligado à Página vem de `perfil_extra.whatsapp_ligado_na_pagina` do brief (`sim`, `nao`, `nao_sei`). Com `nao` ou `nao_sei`, o plano põe em "Antes de aprovar" como ligar (Configurações da Página > WhatsApp) [validar caminho].
- Mínimo de 3 copies `aprovado`.

## Divisão de verba

| parte | percentual |
|---|---|
| teste | 100 |

- Mínimo por conjunto: R$ 30,00 por dia. Mais de um conjunto só quando o negócio atende regiões separadas.
- O total do dia nunca passa de `orcamento_diario_max`.

## Métricas de decisão

`cpa_teto_gerenciador` e `cpa_break_even` estão na escala do Gerenciador (sem imposto); `cpa_teto_gerenciador` = `unit_economics.cpa_teto` x `fator_imposto` (contrato 1.2). Vale também a regra de todos os perfis: anúncio com menos de 5% do gasto da campanha (`parte_do_gasto`) depois de 7 dias com gasto, numa campanha com até 10 anúncios, vai para `variar`.

O resultado é conversa iniciada. Para comparar com o caixa, o relatório usa a taxa de fechamento (de cada 100 conversas, quantas viram cliente). Ela vem de `perfil_extra.servico.taxa_fechamento_percentual` do brief, um número de 0 a 100. Sem esse número no brief ou na resposta do aluno, a premissa é 10 (1 cliente a cada 10 conversas), escrita no relatório como premissa e com a pergunta para o aluno confirmar.

- `custo_conversa_teto` = `cpa_teto_gerenciador` x `taxa_fechamento_percentual` / 100. Com `cpa_teto_gerenciador` R$ 168,10 e taxa 10: R$ 16,81 por conversa. `cpa_teto_gerenciador` = `unit_economics.cpa_teto` x `fator_imposto` (escala do Gerenciador, contrato 1.2).
- `custo_conversa_break_even` = `cpa_break_even` x `taxa_fechamento_percentual` / 100.

Sem margem da oferta no brief (`margem_contribuicao: null`), não existe `cpa_teto_gerenciador` para ela. O analista marca todos os anúncios como `manter`, diz que falta a margem e pede `/negocio:diagnostico`.

Por anúncio, 7 dias, nesta ordem:

| decisão | quando |
|---|---|
| `matar` | gasto maior ou igual a 3 x `custo_conversa_teto` sem nenhuma conversa; ou custo por conversa acima de `custo_conversa_break_even` com gasto maior ou igual a 5 x `custo_conversa_teto` |
| `variar` | frequência maior ou igual a 3 com CTR caindo 15% ou mais; ou muita conversa e nenhum agendamento na semana (o aluno conta: conversa ruim é anúncio que atrai a pessoa errada) |
| `escalar` | custo por conversa até `custo_conversa_teto`, 20 conversas ou mais na semana e agenda com espaço |
| `manter` | o resto |

## Antes de escalar

- Contar, na mão ou na planilha, quantas conversas da semana viraram agendamento e cliente. Sem esse número, não escale.
- A agenda aguenta mais clientes? Escalar com agenda cheia só aumenta o custo.
- 7 dias com custo por conversa abaixo do teto e taxa de fechamento conferida.
- Aumento de até 20% por vez, dentro do teto.

## Cuidados de política e de nicho regulado

- Medicina (CFM, Resolução 2.336/2023), odontologia (CFO), advocacia (OAB, Provimento 205/2021) e outras áreas de saúde têm regra própria: sem promessa de resultado, sem preço como chamariz em alguns conselhos, antes e depois só educativo e com regras, nome e registro profissional visíveis [validar texto atual de cada norma].
- Advocacia: publicidade informativa, sem captação de cliente e sem promessa de ganho de causa.
- Saúde e estética: público 18+, sem "perca 10 kg", sem foco em defeito do corpo.
- Dado de saúde do paciente nunca entra em público personalizado (LGPD, dado sensível).
- Quem decide é `criativos:revisar-politica`. O plano só usa copy `aprovado`.

## O que não fazer

- Não otimizar para clique no link do WhatsApp (`LINK_CLICKS`): vem gente que só olha.
- Não abrir raio maior que a distância que o cliente aceita andar.
- Não julgar o anúncio pela quantidade de conversas sem olhar quantas viraram cliente.
- Não responder a conversa com robô que promete o que o anúncio não pode prometer.
