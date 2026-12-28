# Pacote: outras profissões de saúde

Para: psicologia (CFP, registro CRP), nutrição (CFN, registro CRN), fisioterapia (COFFITO, registro CREFITO), biomedicina e biomedicina estética (CFBM, registro CRBM), veterinária (CFMV, registro CRMV), farmácia (CFF, registro CRF), enfermagem estética e outras profissões de saúde (`saude_outros`). Vale para os valores `cfp`, `cfn`, `coffito`, `cfbm`, `cfmv`, `cff` e `saude_outros` de `negocio.regulado`, até cada conselho ganhar o próprio pacote.

Fontes: códigos de ética e resoluções de publicidade de cada conselho [validar o artigo de cada conselho antes de publicar]; Meta saúde e bem-estar (transparency.meta.com).

## Regras comuns

| regra | exemplo que dispara | veredito |
|---|---|---|
| promessa de resultado ou de cura | "cure sua ansiedade", "perca 10 kg garantido" | `bloqueado` |
| antes e depois de corpo ou de emagrecimento | foto de barriga antes e depois | `bloqueado` (Meta proíbe para emagrecimento) |
| declaração de inferioridade sobre aparência | "livre-se dessa barriga feia" | `ajustar` |
| atributo pessoal de saúde | "você tem depressão?" | `ajustar` |
| depoimento de paciente | qualquer depoimento | `ajustar` com pergunta sobre autorização [validar regra do conselho] |

## Obrigatório

- Nome, conselho, UF e número do profissional responsável, como em `negocio.responsavel_tecnico` do brief (ex.: "Ana Lima, CRP-GO 09/12345") [validar exigência de cada conselho].
