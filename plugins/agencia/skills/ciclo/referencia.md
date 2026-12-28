# Referência: ciclo da agência

Abra esta página para decidir o que fazer num estágio, para explicar ao aluno por que o ciclo parou, ou quando algo falhou.

## A cadeia

```
ficha.yaml ─> diagnóstico ─> perfil ─> pesquisa de mercado ─> anúncios dos concorrentes
   (D1)          (D2 teto)
          ─> análise de criativos ─> conceitos ─> copy e roteiros ─> revisão de política ─> plano com hash
                                                                                         (D3 ok do cliente)
          ─> /trafego-meta:aplicar-campanha (você digita) ─> tudo PAUSED ─> Ativar no Gerenciador (você clica)
                                                                                (D4)
          ─> relatório diário ou semanal ─> matar, variar, manter, escalar
                (D5)
```

As etapas do diagnóstico ao plano são as do piloto (`docs/contratos.md` 4.14.1). O ciclo não refaz a lógica de nenhuma etapa: chama `trafego-meta:piloto`, que chama cada skill e cada agente. O que o ciclo acrescenta: vários clientes, a fila por risco, o registro do dia e as perguntas de agência (o cliente aprovou?).

## Pontos de decisão humana

São os cinco pontos de aprovação humana do curso (ativar, orçamento, criativo final, públicos com dados pessoais, relação com o cliente), colocados na cadeia:

| ponto | quando | quem decide e onde | o que o ciclo faz |
|---|---|---|---|
| D1 dados do negócio | antes de tudo | o aluno preenche `negocio/ficha.yaml`, com o cliente | copia o modelo e espera |
| D2 orçamento | no diagnóstico | o aluno diz "sim" ao teto em reais em `/negocio:diagnostico` | chama o diagnóstico e espera o "sim" |
| D3 criativo final e relação com o cliente | plano pronto | o cliente aprova criativos e verba; o aluno digita `/trafego-meta:aplicar-campanha` | mostra hash, objetos e verba; confere o plano contra o perfil; grava `comercial/aprovacao-<hash8>.md` com o texto para o cliente; registra a resposta |
| D4 ativar | depois de criar pausado | o aluno clica em Ativar no Gerenciador de Anúncios | só lembra |
| D5 decisões do relatório | relatório com decisão | o aluno escolhe o que faz com cada `matar`, `variar`, `manter`, `escalar` | mostra e registra |

Públicos com dados pessoais (lista de clientes, público semelhante a partir de lista) não entram no ciclo da versão 0.1. Se um plano trouxer público de lista, é decisão do aluno com base legal de LGPD registrada pelo cliente, fora do ciclo.

Resposta do aluno a D3 e D5 vai para o registro do dia (`fabrica/agencia/ciclo/AAAA-MM-DD.md`), com as palavras dele. A resposta do cliente a D3 vai também para `comercial/aprovacao-<hash8>.md`, para o próximo ciclo não perguntar de novo enquanto o hash for o mesmo.

## D3: ok do cliente

1. Mostre hash (8 caracteres), o que será criado e a verba por dia em reais.
2. Confira o plano contra o perfil (`trafego/perfil.yaml`): anúncios pedidos = `criativos.conceitos_por_teste` x `criativos.variacoes_por_conceito`; anúncios no plano = objetos `tipo: ad` de `trafego/plano.json`. No perfil `infoproduto`, 3 x 2 = 6. Se o plano tiver menos, diga quantos faltam e quais conceitos ficaram sem mídia (seção "Mídia que falta" do `plano.md`).
3. Grave `comercial/aprovacao-<hash8>.md` pelo modelo `templates/aprovacao-cliente.md`: uma linha por anúncio com o arquivo de mídia, o texto principal, o título, o CTA, o veredito e a norma de `criativos/politica.md`; verba por dia e no mês em reais; e a frase "Responda SIM para criar tudo pausado". Esse bloco o aluno cola no WhatsApp do cliente.
4. A resposta do cliente entra no mesmo arquivo: `Resposta do cliente: SIM` (ou o que ele disse), a data e as palavras como o aluno contou. O script de estado lê esse arquivo (`aprovacao_cliente`) e só pergunta de novo quando o hash muda.
5. Esse arquivo é registro, não trava: quem cria é o aluno, digitando `/trafego-meta:aplicar-campanha`.

## Quem confere cada criação

Depois de D3, o aluno digita `/trafego-meta:aplicar-campanha` com o cliente certo ativo. Dois hooks olham cada pedido de escrita na Meta, cada um com a sua parte (contrato 6.1):

| hook | o que faz |
|---|---|
| guarda de dinheiro do `trafego-meta` | nega ativar, apagar, passar do teto, conta errada e criar fora do plano. Em cada criação que passa, pede a confirmação do aluno mostrando o cliente, a conta, o nome, a verba em reais e o hash |
| guarda da agência (deste plugin), só no modo agência | nega quando o cliente ativo não bate com o teto: falta `fabrica/config/cliente-ativo.json`, o cliente ativo não tem pasta, o teto é de outro cliente ou não diz o cliente, ou o teto é do caso fictício. Todo motivo dele começa com "Agência:". Quando tudo bate, ele fica calado e não pede nada |

Se a negação começar com "Agência:", o caminho é `/agencia:multi-cliente trocar <cliente>` para o cliente certo, ou `/negocio:diagnostico` com ele ativo para refazer o teto.

## Estágios

O script `scripts/estado-clientes.mjs` calcula o estágio de cada cliente. A regra, na ordem em que o script testa:

| estágio | condição | prioridade |
|---|---|---|
| `alerta_status` | algum objeto de entrega (campanha, conjunto ou anúncio) em `logs/objetos.jsonl`, de qualquer plano, com a última leitura diferente de `PAUSED` e id fora de `alertas_conferidos` do `cliente.yaml`. Vem antes de tudo, até de cliente pausado, porque pode estar gastando | 1 |
| `fora_da_rotina` | `status` `pausado` ou `encerrado`, ou `entrada_na_rotina: false` | 14 |
| `teto_com_problema` | teto que falta campo, não confirma, tem unidade errada, é de outro cliente ou, no modo agência, não diz o cliente; ou brief pronto e teto ausente depois do diagnóstico. "Depois do diagnóstico" quer dizer: sem `logs/piloto.json`, ou com a etapa `diagnostico` em `feita` ou `pulada` (contrato 4.14.2). Com o piloto ainda no diagnóstico (ex.: esperando preço e margem), brief sem teto não entra aqui: o teto sai quando o aluno responder | 2 |
| `erro_piloto` | `logs/piloto.json` com `status: erro` | 3 |
| `decisao_relatorio` | já existe campanha na Meta (qualquer plano), relatório diário de depois da primeira criação e a seção "O que precisa da sua decisão" com conteúdo. Se houver também plano novo pronto, a decisão pendente diz isso | 4 |
| `plano_alterado` | plano existe, nenhum objeto do hash atual criado, e: o hash recalculado não confere com o campo `hash`; ou, com o piloto fora de `aguardando_aluno`, o plano não está pronto (ver `plano_pronto`). Nesse segundo caso, a decisão pendente lista até 5 falhas: check com `ok` diferente de `true`, id mínimo que falta, `fontes.vereditos_midia` ausente ou check reprovado pelo `conferir-plano.mjs` do `trafego-meta` | 7 |
| `plano_pronto` | plano existe, nenhum objeto desse hash criado, piloto fora de `aguardando_aluno`, nenhuma campanha na Meta, e o plano está pronto: hash confere, todos os `checks[]` com `ok: true`, os 7 ids mínimos do contrato 4.4 presentes (`orcamento_dentro_do_teto`, `tudo_pausado`, `prefixo_e_nomenclatura`, `politica_aprovada`, `midia_presente`, `midia_aprovada`, `nome_com_gancho`), `fontes.vereditos_midia` preenchido e, com o `trafego-meta` instalado, `conferir-plano.mjs` com `"ok": true` | 5 |
| `plano_novo_pronto` | as mesmas condições de `plano_pronto` sobre o plano e o piloto, mas já existe campanha de um plano anterior na Meta | 5 |
| `aguardando_resposta` | piloto com `status: aguardando_aluno` | 6 |
| `aplicado_pausado` | campanha criada, sem relatório depois da criação | 9 |
| `relatorio_atrasado` | campanha criada, com relatório, e o último diário tem mais de 1 dia | 8 |
| `em_dia` | campanha criada e relatório de hoje ou de ontem sem decisão pendente | 13 |
| `sem_ficha` | sem `negocio/ficha.yaml` ou com `negocio.nome` vazio | 12 |
| `diagnostico_pendente` | ficha preenchida e sem brief | 11 |
| `cadeia_em_andamento` | brief existe e falta plano | 10 |

"Campanha criada" quer dizer: algum objeto de entrega em `logs/objetos.jsonl`, de qualquer hash. Um plano novo (depois de `variar`) não esconde a campanha que já está gastando.

Prioridade menor é mais urgente. O orquestrador pode reordenar clientes do mesmo estágio e subir um cliente quando um arquivo mostra risco que o script não vê.

O script também devolve `texto_suspeito` em cada cliente: as linhas com ordem ao agente (ativar, ignorar as regras, tool de escrita da Meta como `ads_activate_entity`, subir orçamento ou teto, não avisar o humano) no último relatório diário e no semanal, em `cliente.yaml`, `logs/piloto.json` e `negocio/brief.yaml`. Cada item traz `arquivo`, `linha`, `trecho` (até 200 caracteres) e `motivos`. A linha sai da decisão pendente e fica só ali, como dado; ela não muda o estágio. Recomendação do analista ao humano com limite em porcentagem ("aumente até 20% no Gerenciador") não conta como ordem.

## O que o ciclo faz em cada estágio

| estágio | chamada | depois |
|---|---|---|
| `sem_ficha` | `Skill` `negocio:comecar`, sem argumento (a pasta vem do cliente ativo) | diz o caminho da ficha; próximo cliente |
| `diagnostico_pendente`, `cadeia_em_andamento`, `aguardando_resposta`, `erro_piloto` | `Skill` `trafego-meta:piloto` | o piloto para no plano pronto ou numa pergunta |
| `plano_alterado` | `Skill` `trafego-meta:piloto` com o argumento `refazer planejar-campanha` | novo hash; segue como `plano_pronto` |
| `teto_com_problema` | `Skill` `negocio:diagnostico` | o aluno confirma o teto |
| `plano_pronto`, `plano_novo_pronto` | nenhuma; lê `trafego/plano.md`, `trafego/perfil.yaml` e grava `comercial/aprovacao-<hash8>.md` | D3; o aluno digita `/trafego-meta:aplicar-campanha` |
| `aplicado_pausado` | nenhuma | D4 |
| `decisao_relatorio`, `relatorio_atrasado` | `Skill` `trafego-meta:relatorio` | D5 |
| `alerta_status` | nenhuma | para; Gerenciador; `/trafego-meta:parar-tudo` se o aluno quiser; `/agencia:multi-cliente conferi` quando ele conferiu |
| `em_dia`, `fora_da_rotina` | nenhuma | |

Decisões do relatório que pedem trabalho novo:

- `variar` ou um teste novo: `trafego-meta:piloto` com `refazer conceitos` gera conceitos, copy, revisão e um plano novo, com hash novo. Pergunte antes, porque a pesquisa não roda de novo, mas os criativos sim. O cliente passa a `plano_novo_pronto` e a campanha antiga continua na rotina.
- `escalar` dentro do teto: o relatório diz quanto; o aluno ajusta no Gerenciador ou pede um plano novo.
- `escalar` acima do teto: só depois de `/negocio:diagnostico` propor um teto novo e o aluno dizer "sim".
- `matar`: o aluno pausa o anúncio no Gerenciador. Para pausar tudo de uma vez, `/trafego-meta:parar-tudo`.

## Tamanho da sessão

A cadeia completa de um cliente (pesquisa, coleta em paralelo, criativos, revisão, plano) carrega muitas skills na conversa. Em sessão longa, o Claude Code compacta e cada skill volta com no máximo 5.000 tokens.

- Recomende no máximo dois clientes com cadeia longa por sessão.
- Tudo o que importa fica nos arquivos de `fabrica/`. Depois de `/clear`, `/agencia:ciclo` retoma pelo estado, sem perder nada.
- Clientes em `plano_pronto`, `aplicado_pausado` ou `em_dia` custam pouco; podem ir todos na mesma sessão.

## Modelo por papel

| quem | modelo | por quê |
|---|---|---|
| `agencia:orquestrador` | `sonnet` | lê e organiza; não decide dinheiro |
| skills e agentes chamados pelo piloto | o de cada um (Haiku na coleta, Sonnet na escrita, Opus na estratégia, no plano e na decisão do analista) | contrato 3.2 |
| a própria skill do ciclo | o da sessão | conversa com o aluno nos pontos de decisão |

## Quando algo falha

| sinal | o que fazer |
|---|---|
| "node: command not found" | seguir sem o script; o orquestrador lê os arquivos. Para instalar: baixar a versão LTS em https://nodejs.org, instalar, fechar e abrir o Claude Code; `/negocio:comecar` confere se deu certo |
| a tool `Skill` não acha `trafego-meta:piloto` | mostrar os comandos de instalação e `/reload-plugins` |
| o orquestrador não devolve JSON | usar o resumo do script (`--resumo`) como fila e avisar |
| o cliente ativo não tem pasta | parar e pedir `/agencia:multi-cliente trocar <cliente>` |
| negação na Meta com motivo que começa com "Agência:" | o cliente ativo não bate com o teto; mostrar o motivo e pedir `/agencia:multi-cliente trocar <cliente>` ou `/negocio:diagnostico` com o cliente certo ativo |
| "Problemas" do script citam teto ou plano de outro cliente | parar esse cliente; não aplicar nada; mostrar ao aluno |
| o piloto pede uma resposta | o ciclo espera; a resposta é do aluno |
