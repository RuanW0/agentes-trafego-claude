# Plano de campanha, hash <hash completo>

Gerado por trafego-meta:planejar-campanha em <AAAA-MM-DD>.
<no caso de treino: Caso fictício: Inglês Destravado.>

Conta <de treino | real> `<act_...>`, prefixo `<TREINO- | AI->`. Proposta do agente `trafego-meta:media-buyer`, conferida pelo script do plugin (<n> de <n> checks ok).

## Tipo de negócio e perfil usado

<tipo_negocio_motivo, em palavras do aluno, e o que isso muda no plano: objetivo, onde a pessoa compra, como a verba se divide. Sem o slug sozinho.>

## O que será criado

Tudo nasce pausado. Nada vai ao ar.

| ordem | o quê | nome | detalhe |
|---|---|---|---|

Total: <n> objetos (<n> campanha, <n> conjunto, <n> criativos, <n> anúncios).

## Orçamento

- R$ <x> por dia (<centavos> centavos) <na campanha | por conjunto>.
- Seu teto: R$ <y> por dia, que é R$ <verba mensal> por mês x 0,8785 (imposto) / 30.
- Por mês, se ficar ativo 30 dias: cerca de R$ <x * 30> de mídia, que custam R$ <x * 30 / 0,8785> com o imposto de 12,15%.
- Limite de gasto da campanha (`spend_cap`): R$ <orcamento_total_max>. <sem o campo: Ponha esse limite à mão no Gerenciador.>
- Você pode pagar até R$ <cpa_teto_gerenciador> por <venda | conversa | lead> no Gerenciador, que são R$ <cpa_teto> com imposto. Acima de R$ <cpa_break_even> no Gerenciador, perde dinheiro.

## O que não será feito

- Nada é ativado. Ativar é um clique seu, no Gerenciador de Anúncios.
- <itens de nao_sera_feito e fora_do_plano>

## Mídia que falta

<uma linha por item de midia_que_falta do gravar-plano.mjs (linhas de criativos/vereditos-midia.csv sem arquivo em criativos/midia/): nome exato do arquivo, de onde sai (criativos/roteiros/<id_peca>.md ou criativos/briefing/<conceito>.md) e o veredito; ou "Nenhuma para este plano.">

## Antes de aprovar

<o que você faz antes de digitar o aplicar, em lista numerada, ou "Nada: pode seguir para a aprovação.">
<com destino whatsapp e sem campo confirmado no MCP: 1. Depois do aplicar, com tudo pausado e antes de ativar, cole esta mensagem pronta no anúncio, no Gerenciador, em "Mensagem pronta" do WhatsApp (/trafego-meta:gerenciador whatsapp): "<texto da seção Mensagem pronta de criativos/conversa.md>".>
<com WhatsApp não ligado à Página (perfil_extra.whatsapp_ligado_na_pagina nao ou nao_sei): ligue o WhatsApp Business na Página (Configurações da Página > WhatsApp) [validar caminho].>
<com formulario_instantaneo: crie o formulário no Gerenciador com estes textos: título, perguntas, privacidade e agradecimento de criativos/conversa.md.>
<com "Melhorias de criativo da Meta: desligar" e sem campo confirmado no MCP: depois do aplicar, com tudo pausado e antes de ativar, desligue as melhorias de criativo em cada anúncio, no Gerenciador (/trafego-meta:gerenciador melhorias).>
<peça com veredito pendente: digite /criativos:revisar-politica <arquivo> para revisar a peça pronta; ela entra no próximo plano.>
<ids que faltam (PREENCHER): como achar cada um.>

## Como aprovar

1. Leia a tabela. Para mudar algo, peça a mudança e rode `/trafego-meta:planejar-campanha` de novo; o hash muda.
2. Para criar tudo pausado, digite `/trafego-meta:aplicar-campanha`.
3. Quando ele pedir, confirme digitando `aplicar <8 primeiros caracteres do hash>`. Depois, o guarda pede o seu Yes em cada objeto.
4. Depois de criado, confira no Gerenciador. Para ativar, você clica em Ativar lá.
