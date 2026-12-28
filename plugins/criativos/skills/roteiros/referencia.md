# Método dos roteiros

Para o agente `criativos:copywriter`, modo `roteiros`.

## 1. Formatos

| formato | duração alvo | para quê | como é gravado |
|---|---|---|---|
| `ugc` | 15 a 30 s | parecer conteúdo de gente comum falando com o celular | uma pessoa, câmera frontal, sem edição pesada |
| `reels` | 15 a 30 s | ritmo de rede social, cortes rápidos, texto na tela | várias tomadas curtas, música opcional |
| `vsl-curta` | 45 a 90 s | explicar o mecanismo e a oferta para quem já se interessou | uma pessoa falando, com tela ou demonstração |

UGC quer dizer vídeo no estilo de cliente gravando com o celular. Se quem fala é o dono do negócio, diga isso na tela ou na fala.

## 2. Cinco batidas

Convenção do curso, sem fonte canônica no mercado. Para 20 s:

| batida | tempo (20 s) | o que faz |
|---|---|---|
| gancho | 0 a 3 s | prende a atenção com a dor, a pergunta ou a demonstração |
| problema | 3 a 7 s | mostra que você entende a situação da pessoa |
| virada (solução) | 7 a 12 s | o mecanismo: por que este caminho é diferente |
| prova | 12 a 16 s | o que mostra que funciona: demonstração, número do brief, depoimento real |
| CTA | 16 a 20 s | uma ação só, dita e escrita na tela |

No template, "Desenvolvimento" junta problema e virada. Para 30 s, estique o desenvolvimento; para VSL curta, repita problema e virada com um exemplo.

Fonte: admapix.com/blog/best-practices/ugc-video-ad-script-template (estrutura gancho, problema, solução, prova, CTA).

## 3. Três ganchos por roteiro

O gancho é testado à parte. Cada roteiro traz três entradas diferentes para o mesmo vídeo; o aluno grava as três e monta três versões com o mesmo meio e fim. Cada versão vira um arquivo, e cada arquivo vira um anúncio.

| slug | entrada | exemplo |
|---|---|---|
| `erro-comum` | o erro que a pessoa comete | "Você estuda inglês há anos e trava? O erro é este." |
| `pergunta` | uma pergunta que a pessoa responde "sim" | "Você entende o filme mas não consegue responder em inglês?" |
| `prova-social` | um resultado real, do brief | "312 alunos já destravaram com este exercício." |
| `demonstracao` | mostrar fazendo | "Olha o que acontece quando eu falo antes de pensar na gramática." |
| `chamada-direta` | chama o público pelo nome do problema ou do lugar | "Dentista em Boa Viagem: isto é para você." |
| `quebra-de-crenca` | contraria o que a pessoa acredita | "Gramática primeiro não destrava ninguém." |
| `oferta-direta` | a oferta logo de cara, como está no brief | "Curso completo em 12x de R$ 49,70." |
| `historia` | começo de uma história real | "Em 2019 eu travei numa entrevista em inglês." |

Escolha três tipos diferentes: o script recusa dois ganchos com o mesmo slug. O primeiro é o `gancho_slug` do conceito.

Cada gancho tem, na tabela: a fala, o texto na tela (até 7 palavras, porque a maioria assiste sem som), o primeiro quadro (o que aparece parado antes de a pessoa falar) e os arquivos.

Fonte: ugcsocial.substack.com/p/hook-stacking-the-secret-to-longer (empilhamento de ganchos).

## 4. Regras de fala

- Frase curta, que se diz numa respiração.
- Palavras da voz do cliente (cite os números das citações no fim do roteiro).
- Oferta separada do CTA: oferta é o que a pessoa ganha (curso, garantia, bônus do brief); CTA é a ação ("toque em saiba mais", "me chama no WhatsApp").
- CTA pelo destino do perfil: `site` → "toque em saiba mais"; `whatsapp` → "toque no botão e me chama no WhatsApp"; `formulario_instantaneo` → "toque e preencha seus dados".
- Sem promessa de resultado, sem prazo de resultado, sem ganho de dinheiro.

## 5. Proporção, gravação e arquivos

- Grave uma vez só, em 9x16 (vertical), com o que importa no centro da tela. O 4x5 sai do recorte do mesmo vídeo.
- O topo do roteiro diz: `- proporcoes: 9x16 (gravação), 4x5 (recorte do mesmo vídeo)`. Use as proporções do conceito, sempre com a de gravação primeiro.
- Um arquivo por gancho e por proporção: `<conceito>-<proporcao>-<n>.mp4`. O `n` continua entre os roteiros do mesmo conceito: `r1` usa 1, 2 e 3; `r2` usa 4, 5 e 6.
- Legenda completa queimada no vídeo, não só o texto na tela.

## 6. Cena e texto na tela

Uma linha por trecho, com tempo, cena e texto na tela. O texto na tela:

- até 7 palavras por vez;
- sempre no gancho e no CTA;
- dentro da área segura (longe das bordas de cima e de baixo no 9x16, onde ficam os botões do Instagram).

## 7. Quem aparece

- Dono do negócio, cliente real que autorizou por escrito, ou ator contratado que não se passa por cliente.
- Se o vídeo for gerado por IA (`/criativos:gerar-criativos`), escreva na cena: "pessoa gerada por IA, não se apresenta como cliente". Avatar dizendo "eu fui aluna" é testemunho falso.
- Em nicho de saúde, de direito ou de imóveis (CRECI): nome, conselho, UF e número do responsável técnico na tela no começo ou no fim, exatamente como no brief (`negocio.responsavel_tecnico`). Nunca invente o número.

## 8. Formato do arquivo

O topo traz `- conceito:`, `- formato:` (`ugc`, `reels`, `vsl-curta`), `- proporcoes:`, `- duracao_alvo_s:` (inteiro), `- oferta:`, `- quem_aparece:` e `- legenda:`. A seção "Gancho 0 a 3 s" é a tabela `| n | slug | fala | texto na tela | primeiro quadro | arquivo |` com três linhas. O resto em tabelas curtas.
