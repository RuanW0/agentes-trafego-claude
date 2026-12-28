# Pacote: criativo gerado por IA

Fontes: transparency.meta.com/policies/ad-standards/deceptive-content/prohibited-commercial-practices/ (endosso não autorizado); about.fb.com/news/2024/04/metas-approach-to-labeling-ai-generated-content-and-manipulated-media/ (rótulo "AI info"); pesquisa interna 05 e 11 do curso (2026-11-03).

## Regras

| regra | exemplo que dispara | veredito |
|---|---|---|
| rosto ou voz gerado por IA apresentado como cliente, aluno ou paciente | avatar dizendo "eu fui aluna da Renata", "eu perdi 12 kg" | `bloqueado` |
| rosto parecido com pessoa real ou famosa sem autorização | "influencer" gerado igual a uma atriz conhecida | `bloqueado` |
| voz clonada sem autorização escrita da pessoa | clonar a voz de um cliente | `bloqueado` (LGPD art. 7 e direito de imagem) |
| pessoa gerada por IA como apresentadora, sem se passar por cliente | avatar explicando o método em terceira pessoa | `aprovado`, com a anotação "peça sintética" |
| antes e depois gerado por IA | qualquer um | `bloqueado` |

A varredura (`varrer.mjs`) tira a lista de termos negada antes de testar a regra do avatar como cliente, quando ela nega um papel de pessoa: "não é cliente nem avatar" e "nem aluna nem paciente" não disparam. O resto da frase continua valendo: "não é ator: é avatar falando como aluna" dispara. Negar só a IA e dizer que é cliente também dispara ("não é avatar: é a aluna Joana"), porque num vídeo sintético essa é a alegação enganosa. Plural conta ("depoimentos de alunas geradas com IA").

## Rótulo

- A Meta põe o rótulo "AI info" sozinha quando a peça usa ferramenta generativa da própria Meta ou carrega marcação C2PA. Peça gerada fora da Meta pode não ter marcação [validar para Higgsfield].
- Fora de anúncio político e de tema social, a Meta não tem hoje regra geral que obrigue declarar IA em anúncio comercial. A responsabilidade pelo conteúdo é sempre do anunciante.
- Termos de responsabilidade por conteúdo de IA com vigência em 20/11/2026 vieram de fonte secundária [validar na Central de Ajuda].
- Regra da casa: toda peça gerada por IA leva "peça sintética" na tabela de `politica.md`.
