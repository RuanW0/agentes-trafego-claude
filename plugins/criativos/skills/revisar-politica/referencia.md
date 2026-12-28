# Método da revisão de política

Para a skill `criativos:revisar-politica` e o agente `criativos:revisor-compliance`.

## 1. Os três vereditos

| veredito | quando | o que a peça precisa ter |
|---|---|---|
| `aprovado` | nenhuma regra disparada, ou o achado da varredura é falso e o motivo explica por quê | nada |
| `ajustar` | um trecho viola regra, mas trocando o trecho a ideia se mantém | `norma`, `trecho`, `motivo` e `texto_substituto` |
| `bloqueado` | a ideia central depende do que é proibido | `norma`, `trecho`, `motivo` |

Regra da skill: achado de severidade `bloqueio` na varredura nunca sai `aprovado` sem o aluno.

Falso positivo: a varredura é por palavras e erra. Exemplo: "Aposta não é investimento nem fonte de renda" é a frase obrigatória de jogo responsável, não promessa. Quando o revisor tem certeza de que o achado de `bloqueio` é falso, ele devolve `"falso_positivo": true` e a justificativa em `motivo`, com o veredito que daria sem o achado. A skill mostra o achado e a justificativa ao aluno e só aprova com o "sim" dele. Sem o "sim", a peça fica `bloqueado`.

## 2. Formato do texto substituto

- Copy: `campo=texto novo`. Mais de um campo: separe com ` | `. Ex.: `titulo=Comece a falar inglês nas primeiras semanas | texto_principal=Você entende, mas trava...`.
- Roteiro: `trecho=<gancho 2 | desenvolvimento | prova | CTA>: <fala nova>`.
- Imagem ou briefing: `briefing=<o que mudar na peça>`.
- Conversa: `<seção>=<texto novo>`, ex.: `mensagem_pronta=Oi! Quero saber da avaliação.`.

No `politica.md`, escape a barra vertical como `\|` dentro da tabela.

## 3. Ordem de leitura

1. `negocio/brief.yaml`: nicho, regulado, provas, ofertas.
2. Os pacotes indicados, do mais específico (conselho do nicho) para o mais geral (Meta).
3. O JSON da varredura: cada achado é uma pista, não uma decisão.
4. Cada peça inteira. Em copy, leia texto principal, título e descrição juntos: a Meta revisa anúncio e página juntos.
5. Imagem (`criativos/midia/*.jpg` e `*.png`): abra o arquivo e leia o texto na arte e o que aparece. O id da peça é o nome do arquivo. Peça gerada por IA com pessoa: confira que ninguém se apresenta como cliente.
6. Conversa (`criativos/conversa.md`): mensagem pronta, boas-vindas e perguntas não pedem dado sensível e não prometem resultado. O id é `conversa`.

## 4. Casos que sempre param

| caso | veredito | por quê |
|---|---|---|
| promessa de resultado em saúde (médico, dentista, psicólogo, nutricionista, estética) | `bloqueado` | conselho profissional e Meta saúde |
| antes e depois de emagrecimento ou de suplemento | `bloqueado` | Meta saúde e bem-estar, Anvisa |
| ganho de dinheiro prometido ("fature R$ 10 mil") | `bloqueado` | Meta práticas comerciais proibidas |
| avatar ou rosto gerado por IA apresentado como cliente, aluno ou paciente | `bloqueado` | testemunho enganoso e endosso não autorizado |
| preço, desconto ou consulta grátis em anúncio de advogado | `bloqueado` | Provimento OAB 205/2021 |
| pedido de CPF, senha ou cartão no anúncio | `bloqueado` | Meta e LGPD |
| prazo de resultado em infoproduto ("fluente em 30 dias") | `ajustar` | alegação enganosa quando não há prova |
| "você está acima do peso", "você está endividado" | `ajustar` | Meta atributos pessoais |
| depoimento sem autorização confirmada | `ajustar` com pergunta ao aluno | endosso precisa de autorização |
| saúde ou direito sem nome, conselho, UF e número do responsável técnico do brief | `ajustar` (acrescentar a linha) | CFM, CFO, OAB e conselhos de saúde |
| preço "de/por" sem preço cheio praticado | `ajustar` com pergunta ao aluno | CDC, art. 37 |

## 5. Checklist do vídeo gravado (para o aluno)

Antes de salvar o vídeo em `criativos/midia/`, confira:

1. A fala é a do roteiro aprovado (ou a fala substituta do `ajustar`).
2. Quem aparece é pessoa real; se for cliente, a autorização de uso de imagem está assinada.
3. Nenhum texto na tela promete resultado, prazo ou dinheiro.
4. Em saúde: nome, conselho e número do profissional aparecem.
5. Nenhum rosto ou voz gerado por IA se passa por cliente.
6. Nenhum dado pessoal de cliente (nome completo, telefone, prontuário) aparece.

## 6. O que a revisão não faz

- Não garante aprovação da Meta. A Meta revisa anúncio, mídia e página com regras que mudam.
- Não substitui a leitura da norma do conselho pelo profissional responsável.
- Não revisa vídeo gravado: revisa o roteiro.
- Não confere a página de destino inteira. Se o anúncio promete o que a página não mostra, isso aparece no espelhamento da copy.

## 7. Fontes gerais

- Meta Advertising Standards: transparency.meta.com/policies/ad-standards (lido em 2026-11-03).
- Meta saúde e bem-estar: transparency.meta.com/policies/ad-standards/restricted-goods-services/health-wellness/
- Meta serviços financeiros: transparency.meta.com/policies/ad-standards/restricted-goods-services/financial-services/
- Meta práticas comerciais proibidas: transparency.meta.com/policies/ad-standards/deceptive-content/prohibited-commercial-practices/
- LGPD: planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm
