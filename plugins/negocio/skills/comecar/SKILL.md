---
description: >-
  Primeiro passo da Fábrica de tráfego pago com IA. Confere se o Claude Code e o Node estão prontos, cria a
  pasta fabrica/ no projeto, copia a ficha do negócio para o aluno preencher e explica o caminho (diagnóstico,
  pesquisa de mercado, anúncios dos concorrentes, criativos e plano de campanha), oferecendo o piloto
  automático. Com o argumento exemplo, monta o caso fictício Inglês Destravado para testar sem conta real. Use
  quando o aluno acabou de instalar, não sabe por onde começar ou quer ver o exemplo. Gatilhos: "começar", "por
  onde começo", "primeiro passo", "acabei de instalar", "como funciona", "quero testar com o exemplo", "conectar o chrome", "perfil sem login", "start",
  "getting started", "onboarding", "setup".
argument-hint: "[exemplo | chrome]"
allowed-tools: Read, Glob, Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/fabrica.mjs" *), Bash(node --version), Bash(claude --version)
---

# Começar

Objetivo: deixar o projeto do aluno pronto para a cadeia (pasta `fabrica/` e ficha) e mostrar, em linguagem de quem nunca abriu um terminal, o que acontece em cada passo e qual é o próximo comando.

## Quando usar

- Logo depois de instalar o plugin.
- O aluno não sabe por onde começar, ou voltou depois de um tempo e não lembra onde parou.
- Argumento `exemplo`: montar o caso fictício Inglês Destravado numa pasta vazia, para ver tudo pronto sem conta real.
- Argumento `chrome`, ou o aluno pergunta como conectar o Chrome: só o passo 8.

## Entradas

| arquivo | se existir |
|---|---|
| `fabrica/negocio/ficha.yaml` | não copia de novo; mostra o que já está preenchido |
| `fabrica/negocio/brief.yaml`, `fabrica/pesquisa/*`, `fabrica/criativos/*`, `fabrica/trafego/plano.json` | mostra onde o aluno parou e o próximo comando |
| `fabrica/logs/piloto.json` | mostra o `status` e a `etapa_atual` do piloto |
| `fabrica/clientes/` | modo agência: a raiz é `fabrica/clientes/<slug>/` do cliente ativo |

## Regras

1. Fale simples. Frases curtas. Toda palavra técnica ganha uma explicação curta entre parênteses na primeira vez que aparece: plugin, teto de gasto, criativos, Gerenciador de Anúncios, perfil do Chrome. As frases dos passos 6 e 10 já vêm explicadas: use como estão.
2. Nunca peça, guarde ou mostre token, senha ou código. A conexão com a Meta é feita depois, pelo fluxo oficial (`/trafego-meta:conectar-meta`).
3. Nunca sobrescreva arquivo do aluno. O script só cria o que falta.
4. Não rode a cadeia sozinho: ofereça e espere o aluno escolher.
5. Mensagem curta: a primeira resposta cabe numa tela (até 15 linhas). Nada de emoji, de tabela técnica, de nome de arquivo interno além da ficha, nem do bloco de `/permissions`.
6. Se o aluno já disse como quer seguir (por exemplo, "vou preencher a ficha depois, no editor" ou "não precisa me perguntar nada"), não pergunte de novo: siga a escolha dele no passo 7.

## Passos

1. Confira as versões, uma linha de cada. Estando tudo certo, não comente as versões com o aluno:
   - `claude --version`. Abaixo de 2.1.295: diga "Seu Claude Code está desatualizado. No terminal, digite `claude update`, feche e abra o Claude Code de novo." e pare.
   - `node --version`. Sem resposta: diga que o Node é um programa gratuito que o plugin usa para as contas e para as travas de segurança; mostre como instalar a versão LTS em https://nodejs.org (baixar, abrir o instalador, avançar até o fim), fechar e abrir o Claude Code; e pare.
2. Modo `chrome`: vá direto ao passo 8 e termine. Nos outros, a raiz: `node "${CLAUDE_PLUGIN_ROOT}/scripts/fabrica.mjs" raiz`. Com erro, mostre e pare.
3. Modo `exemplo`:
   - Rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/fabrica.mjs" iniciar --exemplo`. Se o script recusar porque já existe um negócio, um teto ou o modo agência na pasta, repita a orientação dele: abrir o Claude Code numa pasta nova e vazia.
   - Explique: "Montei o caso fictício Inglês Destravado. A Renata e os concorrentes não existem; os números servem para treinar." Mostre o que abrir primeiro: `fabrica/negocio/ficha.yaml` (o que a Renata preencheu), `fabrica/negocio/diagnostico.md` (as contas), `fabrica/pesquisa/mercado.md` e `fabrica/pesquisa/voz-do-cliente.md` (a pesquisa), `fabrica/negocio/estrategia.md` (os ângulos).
   - Sugira um teste: "Digite /negocio:pesquisa-mercado consolidar para ver a pesquisa ser montada de novo a partir da coleta." Termine aqui.
4. Projeto do aluno: rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/fabrica.mjs" iniciar`. Ele cria as pastas e copia a ficha só se ela não existir.
5. Se já houver trabalho feito, diga onde o aluno está, nesta ordem, e o próximo comando:
   | existe | falta | próximo comando |
   |---|---|---|
   | só a ficha | brief | `/negocio:diagnostico` |
   | brief | `pesquisa/mercado.md` | `/negocio:pesquisa-mercado` |
   | pesquisa | `pesquisa/anuncios.csv` | `/negocio:anuncios-concorrentes` |
   | anúncios | `criativos/analise.md` | `/criativos:analise-criativos` |
   | análise dos criativos | `criativos/conceitos.md` | `/criativos:conceitos` |
   | conceitos | `criativos/copy.csv` ou `criativos/roteiros/` | `/criativos:copy-anuncios` e `/criativos:roteiros` (um depois do outro, em qualquer ordem) |
   | copy e roteiros | `criativos/politica.md` | `/criativos:revisar-politica` |
   | revisão de política | `criativos/producao.md` | `/criativos:producao` |
   | produção | `trafego/plano.json` | `/trafego-meta:planejar-campanha` |
   Do "anúncios" em diante, diga também que `/trafego-meta:piloto` faz as etapas que faltam, na ordem, e para só quando precisa do aluno. Com `logs/piloto.json`, diga o `status` e a etapa em palavras e sugira `/trafego-meta:piloto` para continuar de onde parou.
6. Explique o caminho em até 6 linhas, com estas palavras:
   1. Você preenche a ficha do negócio uma vez.
   2. O diagnóstico faz as contas de quanto você pode pagar por venda e propõe o teto de gasto (o máximo que a IA pode pôr de verba por dia), que só vale com o seu sim.
   3. A pesquisa de mercado estuda concorrentes e o que os clientes falam, com fonte.
   4. Os anúncios dos concorrentes mostram o que está no ar há mais tempo.
   5. Disso saem os criativos (as imagens, os vídeos e os textos dos anúncios) e o plano de campanha.
   6. Nada vai ao ar sozinho: a campanha é criada pausada e só você ativa, no Gerenciador de Anúncios (o painel da Meta onde ficam os anúncios).
7. Se o aluno ainda não disse como quer seguir, pergunte com `AskUserQuestion`. Na mesma chamada, se o projeto ainda não tem brief e o aluno não disse a experiência dele, faça também a pergunta do passo 7a. Respostas do passo 7:
   - "Vou preencher a ficha no editor": diga onde está (`fabrica/negocio/ficha.yaml`), como abrir (no VS Code, no painel de arquivos à esquerda; ou com o editor de texto do computador), que as instruções estão no topo do arquivo, que pode deixar em branco o que não souber (o diagnóstico pergunta depois), e que ao terminar ele digita `/negocio:diagnostico`. Se o plugin `trafego-meta` estiver instalado, acrescente: "Ou digite /trafego-meta:piloto para rodar tudo até o plano de campanha, parando só quando precisar de você."
   - "Prefiro responder perguntas agora": chame a skill `negocio:diagnostico` com a tool `Skill`. Ela conduz a entrevista e preenche a ficha.
   - "Quero ver o exemplo primeiro": explique que o exemplo não pode ficar na mesma pasta do negócio dele. Passo a passo: criar uma pasta vazia (ex.: `teste-fabrica`), abrir o Claude Code nela e digitar `/negocio:comecar exemplo`.
7a. Experiência com o Gerenciador. Pergunta: "Você já criou alguma campanha no Gerenciador de Anúncios?", com as opções "Nunca criei" e "Já criei". No modo agência, pergunte só quando `fabrica/clientes/` tiver um cliente só (o primeiro cadastro); depois disso, não pergunte de novo.
   - "Nunca criei": acrescente ao fim da mensagem, em duas linhas: "Antes de chegar no plano de campanha, faça o curso rápido do Gerenciador: digite /trafego-meta:gerenciador. São 6 aulas curtas, no seu ritmo, e você monta uma campanha de treino sem publicar." Se o plugin `trafego-meta` não estiver instalado (passo 10), diga que o curso vem com ele.
   - "Já criei": siga sem comentar. Diga só que `/trafego-meta:gerenciador <tarefa>` mostra o passo a passo de qualquer gesto no Gerenciador, quando precisar.
8. Chrome sem login: fica fora da primeira resposta (a pesquisa de mercado confere o Chrome antes da primeira página e, se faltar o perfil, manda o aluno digitar `/negocio:comecar chrome`). Com o argumento `chrome`, ou quando o aluno pedir, mostre este passo a passo (a pesquisa de mercado e os anúncios dos concorrentes leem páginas que só abrem num navegador):
   1. No Chrome, clique na sua foto, no canto de cima à direita, e em "Adicionar".
   2. Escolha "Continuar sem uma conta" e dê o nome Fábrica.
   3. Nessa janela nova, instale a extensão Claude in Chrome pela Chrome Web Store e entre só no Claude. Não entre no Facebook, no Google nem em nenhum outro site nesse perfil.
   4. Volte ao Claude Code e digite `/chrome`. Se aparecer mais de um navegador, escolha o perfil Fábrica.
   Deu certo quando aparecer "conectado". Diga também: "Use esse perfil só para a pesquisa. O Gerenciador de Anúncios e o Events Manager você abre no seu Chrome de sempre; quando precisar de algo de lá, eu peço um print ou um CSV."
9. Permissões: só quando o aluno reclamar de aprovar arquivo por arquivo ou perguntar como evitar. Nunca na primeira resposta. Diga: "Digite /permissions, escolha Allow, cole Edit(fabrica/**) e confirme. Assim o Claude grava dentro de fabrica/ sem perguntar; fora dela continua perguntando. O teto de gasto sempre pede a sua confirmação, mesmo com essa regra."
10. Outros plugins: não entram na primeira resposta de quem está começando. Mostre quando o aluno perguntar o que vem depois, ou quando o passo 5 apontar para uma etapa de outro plugin. Para saber se estão instalados, veja se as skills `criativos:conceitos` e `trafego-meta:piloto` aparecem na lista de skills da sessão. Se faltarem, use uma frase ("Os criativos e o plano de campanha vêm em mais dois plugins (complementos que acrescentam comandos ao Claude Code). Para instalar, digite no Claude Code, uma linha de cada vez:") e mostre:
   ```
   /plugin install criativos@fabrica-trafego-ia
   /plugin install trafego-meta@fabrica-trafego-ia
   /reload-plugins
   ```

## Saída

- Pastas de `fabrica/` (contrato, seção 2.1) e `fabrica/negocio/ficha.yaml` copiada do template, sem sobrescrever nada.
- No modo `exemplo`: a pasta `fabrica/` do caso fictício.
- Mensagem ao aluno, curta e sem emoji, nesta ordem: o que foi criado e onde está a ficha; o que fazer com ela (pode deixar em branco o que não souber); o próximo comando, escrito exatamente como ele deve digitar (`/negocio:diagnostico`); e o caminho em até 6 linhas, com "nada vai ao ar sozinho". O Chrome (passo 8) e os comandos dos outros plugins (passo 10) ficam para depois.

## Pronto quando

- `fabrica/negocio/ficha.yaml` existe (ou o exemplo foi copiado; no modo `chrome`, o passo a passo foi mostrado).
- O aluno sabe o próximo comando.

## Guardrails

- Não grava nada fora de `fabrica/`. Não mexe em `config/teto.json`: ele só nasce no diagnóstico, com o sim do aluno.
- Não conecta a Meta, não abre navegador, não chama tool paga.

## Exemplo de pedido do aluno

- "Acabei de instalar, e agora?"
- "Por onde eu começo?"
- "/negocio:comecar exemplo"
