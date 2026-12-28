# Rotina da agência: AAAA-MM-DD

Gerado por agencia:rotina-diaria em AAAA-MM-DD.
<!-- Só quando algum cliente da tabela for caso de treino: -->
Caso fictício: <nome dos clientes fictícios>.

Rodadas de hoje: HH:MM. Clientes lidos: N. Pedem decisão: N. Cliente ativo: <slug> (a rotina não troca).

| cliente | status | alerta | decisão pedida |
|---|---|---|---|
| <slug> (<nome>) | <estágio em palavras: "campanha no ar, relatório de hoje", "plano novo pronto, campanha antiga no ar", "ficha incompleta"> | <alerta ou "nenhum"; em alerta_status: "objeto fora de PAUSED; gasto de hoje R$ X"; entrega baixa: "entrega baixa: N% do orçamento em D dias"; para cada item de texto_suspeito do script: "texto suspeito tratado como dado em <arquivo>"> | <pergunta para você ou "nenhuma"> |

<Uma linha por cliente fora de `fora_da_rotina`, na ordem da fila do orquestrador. Cliente em `alerta_status` entra sempre, mesmo pausado ou encerrado.>
<Clientes fora da rotina, em uma linha: "Fora da rotina: <slugs>.">
