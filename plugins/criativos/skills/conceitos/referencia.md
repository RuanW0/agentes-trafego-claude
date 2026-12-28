# Método dos conceitos de criativo

Para o agente `criativos:diretor-criativo`, modo `conceitos`.

## 1. Criativo é o novo público

Desde 2024 o criativo pesa mais que a segmentação na escolha de quem vê o anúncio (Meta, 22/04/2025). O Andromeda (o sistema que seleciona os anúncios candidatos) e o GEM (o que ordena) são da Meta. O agrupamento de anúncios parecidos numa mesma "entidade" (o mercado chama de Entity ID, termo não oficial) vem de fonte secundária. Na prática:

- Trocar headline, cor, música ou recorte mantém o anúncio na mesma entidade.
- Trocar formato, persona, ambiente e benefício (ângulo) cria entidade nova.
- Poucos conceitos realmente distintos entregam mais alcance e mais aprendizado do que muitas variações do mesmo conceito.
- O Gerenciador mostra a coluna "Creative diversity" (baixa, média, alta) por conjunto [validar o nome da coluna em português].

Fontes: engineering.fb.com (Andromeda, 02/12/2024); facebook.com/business/news (diversificação criativa, 22/04/2025); adsuploader.com/blog/meta-andromeda (04/06/2026, fonte secundária).

## 2. Os quatro eixos e o teste de par

| eixo | campo | exemplos |
|---|---|---|
| ângulo (benefício ou motivo de compra) | `angulo` | `a01 (trava na hora de falar)`, `a04 (oportunidade de trabalho)` |
| persona | `persona` | `adulto-que-trava (28 a 45 anos, estudou na escola)` |
| formato | `formato` | `video`, `imagem`, `carrossel` |
| ambiente | `ambiente` | `sala-de-casa (luz natural, celular na vertical)` |

Regra da casa: dois conceitos são distintos quando diferem em pelo menos 2 dos 4 eixos. O script `conferir.mjs conceitos` compara o primeiro termo de cada campo (o slug antes do parêntese). Por isso:

- comece `persona` e `ambiente` com um slug curto e diferente para cada coisa diferente;
- use o mesmo slug quando for a mesma persona ou o mesmo ambiente, para o teste ser honesto.

## 3. Como escolher

1. Ponto de partida: os ângulos `a01` a `a05` de `estrategia.md`, na ordem de confiança, e as lacunas de `analise.md`.
2. Para cada ângulo, escolha a persona em que a voz do cliente mostra a dor ou o desejo com mais força (cite os números das citações).
3. Escolha o formato pelo perfil (`criativos.tipos`) e pelo que o mercado não explora. Se todos os concorrentes estão em imagem, um vídeo de demonstração é lacuna.
4. Escolha o ambiente que torna a cena crível para a persona (casa, trabalho, carro, consultório, loja).
5. Gancho: a primeira frase ou os primeiros 3 s, na linguagem da voz do cliente. `gancho_slug` resume o tipo: `erro-comum`, `pergunta`, `prova-social`, `demonstracao`, `bastidor`, `comparacao`, `chamada-direta` ("Dentista em Boa Viagem:"), `quebra-de-crenca` ("Gramática primeiro não destrava ninguém"), `oferta-direta` (a oferta do brief logo de cara) e `historia` (começo de uma história real). No Brasil, chamada direta e oferta direta costumam render bem em negócio local e em oferta com parcela e Pix.
6. Prova: só o que está em `brief.yaml` (`provas`) ou uma demonstração que o aluno consegue gravar ou montar. A prova combina com o formato: em vídeo, a demonstração gravada (um trecho de aula, um exercício de fala); em imagem e carrossel, o que cabe na arte (o número do brief, a frase de um depoimento autorizado, as frases do curso escritas, a tela do curso). Demonstração que só existe em movimento, como alguém falando, pede formato `video`. Sem prova: escreva "demonstração ao vivo" ou "falta prova: pedir ao aluno" e registre a pendência.
7. Oferta: o `id` da oferta do brief (`curso`, `mentoria`).
8. Nível de consciência (`consciencia`): o quanto a persona já sabe. `inconsciente` (não sabe que tem o problema), `problema` (sabe da dor, não conhece saída), `solucao` (conhece saídas, não a sua), `produto` (conhece a sua oferta, ainda não comprou), `pronto` (só falta o empurrão). Quanto menos consciente, mais o gancho fala da situação e menos da oferta.
9. Objeção (`objecao`): a objeção principal que o anúncio responde, tirada da seção "Objeções" de `voz-do-cliente.md`, com o número da citação.
10. Mecanismo (`mecanismo`): por que o caminho funciona, em uma frase. Sai dos diferenciais do brief ou da estratégia. É o que separa o conceito de uma promessa solta.
11. Hipótese (`hipotese`): `se <métrica> ficar <limite> em <n> dias, o ângulo vale`. O limite está na escala do Gerenciador de Anúncios, que é o número que o aluno vai ler lá (contrato 1.2):
    - venda: custo por compra até o `cpa_teto_gerenciador`, que é `unit_economics.cpa_teto` vezes `unit_economics.fator_imposto` do brief, com duas casas. No caso de treino: 191,35 x 0,8785 = R$ 168,10. A skill passa o valor pronto. O `cpa_teto` sozinho (R$ 191,35) é a escala do caixa, com o imposto: não compare com o Gerenciador;
    - lead e conversa (WhatsApp, formulário): custo por conversa ou por lead até `cpa_teto_gerenciador` x `perfil_extra.servico.taxa_fechamento_percentual` / 100, quando o brief tem a taxa. Sem a taxa, use a taxa de clique no link ou deixe a pendência "Quantas de cada 10 conversas viram cliente?";
    - sem `unit_economics` no brief: use a taxa de clique no link e registre a pendência da margem. Nunca invente o número.
    Exemplo: `se o custo por compra no Gerenciador ficar abaixo de R$ 168,10 em 7 dias, o ângulo vale`.
12. Orientações do perfil: quando a skill passar `criativos.orientacoes` e `criativos.obrigatorios` do perfil, siga. Exemplos: bairro no texto (loja local), mensagem pronta do WhatsApp (serviço local), pelo menos um carrossel com os mais vendidos (ecommerce), sem "compre agora" na fase de aquecimento (lançamento), material de isca (b2b).

## 4. Prioridade

- Prioridade 1: o primeiro teste. Exatamente o número que a skill passou. Pelo menos 2 ângulos diferentes. Quando o perfil tem vídeo e imagem, os dois tipos aparecem.
- Prioridade 2: os 2 próximos, prontos para entrar quando um do teste for desligado.
- Prioridade 3: o resto, para a rodada seguinte.

Critério para subir na prioridade, nesta ordem: evidência forte (muitas citações ou longevo no mercado); conceito que o aluno consegue produzir esta semana; ângulo ainda não usado por ele.

## 5. Nicho regulado e política

Antes de escrever, leia "O que não prometer" em `estrategia.md` e `negocio.regulado` no brief. Nenhum conceito depende de:

- promessa de resultado ou prazo de resultado;
- antes e depois em saúde ou emagrecimento;
- ganho de dinheiro;
- preço, desconto ou gratuidade em anúncio de advogado;
- rosto gerado por IA apresentado como cliente ou paciente.

## 6. Formato do arquivo

Siga o template à risca. Campos com chave sem acento, um por linha, na ordem: `slug`, `angulo`, `persona`, `consciencia`, `objecao`, `mecanismo`, `gancho`, `gancho_slug`, `formato`, `proporcoes`, `ambiente`, `prova`, `oferta`, `evidencia`, `hipotese`, `prioridade`, `por_que_testar`. Proporções separadas por vírgula, dentro de `9x16`, `4x5`, `1x1`.
