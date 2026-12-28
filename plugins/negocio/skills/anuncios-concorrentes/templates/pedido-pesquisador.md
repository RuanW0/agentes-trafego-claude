# Pedido ao pesquisador-mercado, modo anúncios

Só quando o passo 3 da skill achou pelo menos uma fonte (Chrome, resposta crua do `ads_library_search` ou dataset do Apify). Sem nenhuma, não chame o agente: siga a seção 7 da `referencia.md`.

Uma chamada por concorrente, com `model: "sonnet"` na tool `Agent` (a classificação pela taxonomia é julgamento); até 5 na mesma mensagem, para rodarem em paralelo, no máximo 3 com "Chrome: sim".

```
Modo: anuncios. Raiz: <raiz>. Data: <hoje>. Caso fictício: <sim|não>.
Concorrente: <nome> (slug <slug>). Site: <url ou "não sei">. Página na Meta: <pagina_meta_id ou "não sei">.
Resposta crua já salva (use primeiro, se houver): <raiz>/pesquisa/fontes/anuncios/<slug>-<data>.json, ou <raiz>/pesquisa/fontes/apify-<run_id>.json, ou "nenhuma".
Chrome: <sim|não>. Google Ads Transparency: domínio <domínio ou "pular">.
Nunca abra facebook.com/ads/library com WebFetch: a biblioteca recusa (erro 403). Com "Chrome: não" e sem resposta crua, não procure anúncios da Meta: registre a pendência "Meta não coletada: sem Chrome".
No dataset do Apify (que mistura todos os concorrentes), use só os itens com pageID igual a <pagina_meta_id> ou, sem id, com pageName igual a <nome>.
Nicho regulado do aluno: <lista de negocio.regulado, ou "nenhum">.
Leia ${CLAUDE_PLUGIN_ROOT}/skills/anuncios-concorrentes/referencia.md (seções 2 a 5).
Colete até 15 anúncios pela regra da seção 5, classifique pela taxonomia da seção 3 e grave só <raiz>/pesquisa/coleta/anuncios/<slug>.yaml, no molde ${CLAUDE_PLUGIN_ROOT}/skills/anuncios-concorrentes/templates/coleta-anuncios.yaml.
Responda só: arquivo gravado, até 3 linhas de resumo (quantos anúncios, o mais antigo em dias, ângulo mais comum), pendências.
```
