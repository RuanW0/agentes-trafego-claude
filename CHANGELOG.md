# Changelog

## 0.4.0

Os doze agentes no pacote gratuito.

- Quatro agentes novos, que trabalham quando você pede: conferente, vigia, recepcionista e atendente.
- `/trafego-meta:conferir-campanha`: compara a campanha criada com o plano aprovado, campo por campo, só lendo.
- `/trafego-meta:vigiar-conta`: olha a conta e avisa de pagamento recusado, conta desativada e anúncio reprovado, só lendo.
- `/agencia:pedido-cliente`: transforma a mensagem do cliente que você cola em tarefa, com quem faz e o próximo comando.
- `/agencia:resposta-cliente`: escreve o rascunho da resposta ao cliente, com o número do último relatório. Não envia nada.
- Agora são 12 agentes e 30 comandos.

## 0.3.0

Primeira versão pública e gratuita.

- Quatro plugins: `negocio`, `criativos`, `trafego-meta` e `agencia`.
- Oito agentes: pesquisador de mercado, estrategista, diretor criativo, copywriter, revisor de compliance, media buyer, analista e orquestrador.
- 26 comandos, da ficha do negócio ao relatório.
- Travas de dinheiro: tudo nasce pausado, nada passa do teto confirmado, nada é apagado.
- Dois casos de treino fictícios: Inglês Destravado e Clínica Vértice.
- Guias em `guias/` e 30 pedidos prontos em `prompts/`.
