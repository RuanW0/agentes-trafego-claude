# Referência da montagem das imagens

Para a skill `criativos:montar-imagens` e para quem mantém os scripts. O código está em `scripts/montar.mjs`, `scripts/layouts.mjs` e `scripts/navegador.mjs`, nesta pasta, e em `scripts/lib/modelos.mjs` e `scripts/lib/similaridade.mjs`, na raiz do plugin.

## 1. O anúncio validado

Na Biblioteca de Anúncios não aparece gasto nem resultado. O sinal que existe é o tempo no ar: quem mantém um anúncio rodando por meses costuma estar vendo resultado. Por isso o modelo de cada peça é o anúncio do concorrente que está há mais tempo no ar (`dias_no_ar` de `pesquisa/anuncios.csv`), entre os que servem:

1. formato `imagem` ou `carrossel` (para a copy, qualquer formato);
2. 14 dias ou mais no ar. Menos que isso é teste recente e não conta como vencedor (`plugins/negocio/skills/anuncios-concorrentes/referencia.md`, seção 4);
3. mesmo tipo de gancho ou mesmo ângulo do conceito, pela tabela abaixo, ou citado na `evidencia` do conceito;
4. sem `risco_politica`, sem marca de institucional ou vaga em `observacoes`;
5. em nicho de saúde regulado, nunca anúncio de antes e depois.

Empate: mais versões (`variacoes`), depois o id.

| `gancho_slug` do conceito | tipo de gancho do anúncio | ângulo do anúncio |
|---|---|---|
| `erro-comum` | `erro_comum` | `educativo` |
| `pergunta` | `pergunta` | `dor` |
| `prova-social` | `depoimento` | `prova_social` |
| `demonstracao` | `demonstracao` | `mecanismo` |
| `comparacao` | | `comparacao` |
| `chamada-direta` | `afirmacao_forte` | `desejo` |
| `quebra-de-crenca` | `afirmacao_forte` | `objecao` |
| `oferta-direta` | | `oferta` |
| `historia` | `historia` | `identidade` |

Sem anúncio que sirva, a peça segue o ângulo da estratégia (`angulo` do conceito, como `a05`), e a saída diz isso. Na copy, `modelo_de` fica `estrategia:a05`.

O que se copia: tipo de gancho, ordem (dor, mecanismo, prova, oferta, botão), formato, layout e hierarquia visual. O que nunca se copia: texto, nome, logo, foto, cores e marca do concorrente. O script não abre a imagem do concorrente; ele lê só as colunas de `anuncios.csv`.

Para ver o modelo de cada conceito sem montar nada: `node "${CLAUDE_PLUGIN_ROOT}/scripts/modelos.mjs" --raiz <raiz> --formatos imagem,carrossel`.

## 2. Os 7 layouts

| layout | quando | ordem na arte |
|---|---|---|
| `pergunta-dor` | gancho de pergunta, ângulo de dor | contexto, pergunta grande, apoio, até 3 benefícios, preço e garantia, botão |
| `prova-numero` | gancho de número, depoimento ou prova social, com prova em número no brief e na copy aprovada | número grande, rótulo, frase, apoio, até 2 benefícios, preço e garantia, botão |
| `lista-oferta` | gancho de lista, ângulo de oferta, urgência ou educativo, com 2 a 4 benefícios reais | frase, cartão com 2 a 4 benefícios, preço e parcelas, selo da garantia, botão |
| `nota-postit` | afirmação forte, erro comum, objeção, desejo, e quando os outros não têm o dado | frase num bilhete, apoio, até 3 benefícios, preço e garantia, botão |
| `conversa-whatsapp` | demonstração, comparação, mecanismo | conversa desenhada só com mensagens do próprio negócio (frase, apoio, benefícios, oferta), botão |
| `foto-faixa` | há foto do aluno em `criativos/fotos/` | foto, faixa com a frase, o apoio, até 2 benefícios e a oferta, botão |
| `depoimento` | a frase da arte é um depoimento da ficha marcado `autorizado: sim` | depoimento, quem disse, "Depoimento real, com autorização", até 2 benefícios, oferta, botão |

Todo layout preenche a área útil de forma equilibrada. Não há script no HTML: o `layouts.mjs` estima a altura de cada bloco (frase, apoio, benefícios, preço e garantia, botão), escolhe o corpo da letra que ocupa a maior parte da altura sem deixar o resto do texto pequeno demais para ler no celular, e o espaço que sobra fica dividido igual entre os blocos. No 9x16, as faixas de cima e de baixo ficam só com fundo e um enfeite de cor, sem texto.

A conversa desenhada nunca tem mensagem de cliente: um diálogo inventado com cliente seria depoimento falso. O negócio é o contato do topo e as mensagens dele chegam à esquerda, em branco, como recebidas por quem vê o anúncio. Bolha verde à direita é mensagem de quem segura o celular, e por isso não aparece.

No layout `depoimento`, a foto é só a que o próprio depoimento cita no campo `foto`. Foto do produto, da equipe ou da fachada nunca aparece como o rosto de quem falou.

Tamanhos: 4x5 com 1080x1350, 9x16 com 1080x1920 e 1x1 com 1080x1080. No 9x16, 14% de cima (269 px) e 20% de baixo (384 px) ficam sem texto, porque a interface do Stories e do Reels cobre essas faixas [validar as margens atuais na Central de Ajuda para Empresas da Meta]. As letras são as do sistema; nenhuma fonte vem da internet. O HTML tem uma política de segurança que bloqueia qualquer endereço de rede.

Cores: as cores em hexadecimal do bloco `marca` da ficha (ou do brief). Sem elas, azul-escuro e âmbar. Delas saem duas: a escura (a de menor luminância, escurecida até ter 7:1 com o branco quando precisa) e a viva (a de mais cor; sem cor viva na marca, um tom mais claro da escura). Todo par passa no contraste do WCAG 2.x (critério 1.4.3): texto 4,5:1 contra o fundo; letra de destaque (número da prova, aspas, contexto) 3:1, o mínimo para texto grande, escurecida ou clareada até chegar lá, senão na cor do texto; texto do botão 4,5:1 contra o botão.

## 2.1 Tratamento e imagens diferentes no mesmo teste

A entrega da Meta junta anúncios de visual parecido e trata como um só. Três imagens com o mesmo fundo, a mesma letra e o mesmo layout, mudando só a frase, viram um anúncio na prática, e o teste não compara os ângulos. Por isso cada imagem tem um tratamento, além do layout:

| tratamento | fundo | composição |
|---|---|---|
| `escuro` | a cor escura da marca, letra branca, destaque na cor viva | como o layout manda |
| `claro` | quase branco com um toque da cor escura, letra na cor escura | faixa na cor viva na borda esquerda |
| `destaque` | a cor viva da marca, letra preta ou branca (a que contrastar mais), botão na cor escura | círculo grande no canto; `pergunta-dor`, `prova-numero`, `nota-postit` e `depoimento` saem centralizados |

O `nota-postit` muda o papel (pautado no claro, fundo da marca no escuro e no destaque, com bilhete branco no destaque) e a `conversa-whatsapp` usa o tema claro, o tema escuro do aplicativo ou o fundo na cor viva.

Imagens de conceitos diferentes do mesmo teste (mesma `prioridade` em `conceitos.md`) saem com layout e tratamento diferentes:

1. Escolhe primeiro a imagem com depoimento real ou foto própria do conceito, depois a de modelo há mais tempo no ar, depois pelo nome.
2. Cada uma fica com o layout do modelo dela, se ninguém do teste usa. Já usado: o layout do anúncio validado seguinte (que vira o `modelo_de`); sem ele, outro tipo de layout que serve ao texto (`pergunta-dor` quando a frase é pergunta, `nota-postit`, `prova-numero` com prova em número, `lista-oferta` com 2 benefícios ou mais, `conversa-whatsapp`). Foto geral da pasta (sem prefixo de conceito) vai para uma imagem só.
3. O tratamento é o primeiro livre na ordem preferida do layout. Com mais imagens que opções, o layout repete com outro tratamento.

A escolha considera todas as imagens da lista, também as que ficaram fora de `--ids` e `--arquivos`, e sai igual a cada rodada. O `montagem.json` grava `layout`, `tratamento` e `motivo_layout`. O plano confere: duas imagens montadas no mesmo conjunto com o mesmo layout e o mesmo tratamento reprovam o check `visual_distinto_por_anuncio`.

## 3. O texto na arte

1. Frase principal, até 7 palavras, na ordem: o texto do `ajustar` da revisão (`arte=`, guardado em `montagem.json`); o texto na arte de `producao.md`; na imagem de conceito de vídeo, a tela de um gancho do roteiro aprovado (só os do `gancho_slug` do conceito, que é o gancho do nome do anúncio; texto que só faz sentido no vídeo, como "ouve isso", fica fora); o título da copy aprovada que é a fonte da peça; o título de outra copy aprovada do conceito; a primeira frase do texto principal. A frase vale sozinha, sem o vídeo, e com o contexto em cima diz do que se trata.
2. Frase que é fala de cliente (está entre aspas na copy aprovada, ou começa com "eu" num conceito de prova social) só entra com o mesmo depoimento escrito no bloco `depoimentos` da ficha, com `autorizado: sim`. Sem a autorização escrita, ou quando o depoimento só aparece em `provas` do brief (que não diz quem falou), a skill usa o próximo texto aprovado e deixa a pendência.
3. Contexto, acima da frase: o `negocio.nicho` do brief ("Curso de inglês", "Dermatologia em Goiânia"). É identificação do negócio, como o nome no topo, e não promessa. Fica fora quando a frase já diz isso.
4. Apoio: o título da copy fonte, ou a descrição quando o título já é a frase principal; depois, o título ou a descrição de outra copy aprovada do conceito, com até 12 palavras. O nome do negócio sozinho não é apoio: ele já aparece no topo da arte.
5. Benefícios: de 2 a 4, tirados dos `diferenciais`, dos `bonus` e do `formato` da oferta do brief, quando a copy aprovada do conceito também diz (60% das palavras de conteúdo, pelo começo da palavra, e todo número igual). O texto que vai para a arte é o do brief, que é real. Benefício que repete a frase principal fica fora.
6. Preço, parcelas e garantia: os do brief, quando a copy aprovada diz igual ("R$ 497", "em 12x", "garantia de 7 dias" ou "7 dias de garantia"). A garantia sai como "Garantia de 7 dias", nunca como bônus. Prova em número só se estiver no brief e na copy aprovada.
7. Selo do botão: o CTA da copy em português ("Saiba mais", "Chame no WhatsApp").
8. Nicho de saúde ou de direito: rodapé com nome, conselho, UF e número do responsável técnico do brief. Em saúde, também o RQE, quando o brief tem.

Bloco opcional da ficha, para quem quer depoimento e cores na arte:

```yaml
marca:
  cor_principal: "#1d3557"
  cor_secundaria: "#e63946"
depoimentos:
  - texto: "Eu tinha vergonha do meu sotaque. Hoje eu falo."
    autor: Carlos, aluno da turma de 2025
    autorizado: sim          # só com a autorização assinada; sem "sim", a fala não vai para a arte
    foto: carlos.jpg         # opcional: arquivo em criativos/fotos/ da própria pessoa
```

## 4. Trava de similaridade

O texto que vai para a arte (inteiro e, sozinhos, a frase principal e o apoio, para o resto da arte não diluir uma frase copiada) é comparado com o texto de cada anúncio de `pesquisa/anuncios.csv` (texto principal, título, descrição e gancho), em minúsculas, sem acento e sem pontuação, por pedaços de 5 palavras (5-gramas).

| situação | quando | o que acontece |
|---|---|---|
| bloqueio | 15% ou mais dos 5-gramas do texto do aluno aparecem num anúncio; 8 palavras seguidas iguais; nome de concorrente no texto | a peça não vira imagem |
| atenção | 5 a 7 palavras seguidas iguais; texto de 3 ou 4 palavras que aparece inteiro num anúncio; forma curta da marca feita só de palavras curtas e comuns | vira imagem; a revisão confere |

Nome de concorrente é qualquer forma da marca ou do método dele: o nome em `concorrentes.csv`, o nome da página em `anuncios.csv`, os `concorrentes_conhecidos` do brief e da ficha, o slug, a forma curta sem as palavras de rótulo ("Método Fluência Real" vira "Fluência Real"; "Fala Já Cursos" vira "Fala Já") e o nome do método achado no mecanismo e no texto dos anúncios ("método Fala Primeiro", "Método dos 3 Ciclos"). O nome e o método do próprio aluno ficam de fora.
| ok | o resto | segue |

Por que esses números: textos escritos de forma independente no mesmo nicho quase não dividem 5-gramas. As frases feitas do mercado ("toque em saiba mais", "7 dias de garantia") têm de 3 a 5 palavras, e num texto de 40 palavras ficam abaixo de 6%. Com 15%, já há uma frase de umas 10 palavras copiada. Na arte de 7 palavras há 3 5-gramas, e um só em comum dá 33%: são 5 das 7 palavras iguais ao concorrente. A mesma trava roda na copy (`similaridade.mjs --copy`).

## 5. Sem navegador

O script procura, nesta ordem: o caminho de `--navegador`, a variável `CHROME_PATH`, e depois Chrome, Edge, Chromium e Brave nos lugares de costume do macOS, do Windows e do Linux. Roda com `--headless=new`, `--screenshot`, `--window-size` e `--hide-scrollbars`, num perfil temporário (`--user-data-dir`) que apaga no fim.

Sem nenhum, grava só os HTML e devolve `como_instalar`. O aluno pode abrir o HTML no navegador que tiver e salvar a imagem, ou instalar o Chrome e rodar de novo. No piloto, a imagem fica como mídia que falta, e o plano sai com o que já está aprovado.

## 6. Rodar de novo

- Peça que não mudou (mesmo HTML e mesmo arquivo): fica `em_dia`, sem refazer a imagem e sem mexer no veredito.
- Mudou o texto aprovado, o modelo, as cores, a foto, o layout ou o tratamento (por exemplo, um conceito novo no teste): monta de novo e a linha volta a `pendente`.
- O aluno editou o HTML em `criativos/midia/fonte/`: vale o HTML dele. A trava confere o texto que está lá, e a frase principal (a tag `h1`) continua com até 7 palavras. Passou disso, ou sem `h1`, a peça fica `bloqueada`.
- Peça `bloqueada`, `pulada` ou com `erro`: nada muda no disco. A imagem anterior continua em `criativos/midia/`, com o veredito que tinha, e a entrada dela fica em `montagem.json`, com a `ultima_tentativa`. Corrigido o texto, rode de novo; não precisa de `refazer`.
- `ajustar` da revisão com `arte=<texto novo>`: rode `refazer <arquivo> arte="<texto novo>"` (no script, `--arquivos <arquivo> --arte "<texto novo>"`). O texto passa pelas mesmas regras e fica guardado em `montagem.json` para as próximas rodadas.
- Arquivo que o aluno ou o designer salvou em `criativos/midia/`: a skill não mexe. Para trocar, use `refazer <arquivo>`.
