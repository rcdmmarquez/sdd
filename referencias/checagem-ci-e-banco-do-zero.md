# Checagem CI + Banco do zero — os arquivos mudados deixariam algum workflow VERMELHO?

⛔⛔ **Ordem do dono (10/12/2026):** *"em ambas [o `/code-review` e o `/implant`], tem que ter um momento
de checagem dos arquivos para ver se eles quebrariam/deixariam CI e banco do Zero em vermelho."*

⛒ **Por que é um passo próprio, e não parte da revisão:** revisão **lê** código procurando bug; o CI
**executa** regras que nenhuma leitura de código enxerga — uma suíte `-pg` nova que não está na lista
do workflow, uma migration que só aplica no banco de produção porque depende de objeto criado à mão,
um arquivo sem formatar, uma linha de YAML que faz o GitHub recusar o workflow inteiro. Nada disso é
"bug" no diff, e tudo isso deixa a `main` vermelha depois do push.

Quem invoca este procedimento: a skill `implant` (passos 1c e 2) e o hook `code-review-ci-banco.mjs`
(toda vez que o dono digita `/code-review`).

## Passo 0 — medir o que o CI DESTE repositório roda (nunca presumir)

```bash
ls .github/workflows/ .gitlab-ci.yml .circleci/ 2>/dev/null
grep -nE '^\s*(- )?(name|run):' .github/workflows/*.yml
```

| Achou | Faça |
|---|---|
| workflow que dispara por `paths:` | leia a lista: **o diff toca algum desses caminhos?** Se não, aquele job nem roda — diga isso, não o declare verde |
| workflow que aplica migrations num banco vazio ("banco do zero", `supabase start`/`db reset`) | aplique a seção **Banco do zero** abaixo |
| projeto sem CI | diga "não há CI pra espelhar" e pare aqui |

## Passo 1 — o conjunto de arquivos

- `/code-review`: o mesmo alvo da revisão (diff da mesa, PR, branch).
- `/implant`: na fase, os arquivos da fase; no passo INTEGRAR, o diff inteiro da frente (`git diff <base>..` + não rastreados da frente).

## Passo 2 — CI: para cada passo do workflow, a pergunta "este diff o derruba?"

Checagem por LEITURA dos arquivos + as guardas baratas que leem arquivo (rodam em segundos, sem banco).
⛔ Portão pesado (tsc inteiro, build, suíte inteira) segue a regra de RAM/fila do projeto — não rode
por conta própria se o projeto exige pedir; marque **não rodado** e diga.

| Classe de quebra | Como checar nos arquivos |
|---|---|
| **Segredo no diff** (gitleaks) | chave, token, `service_role`, senha, `.env` no diff ou em arquivo novo |
| **Workflow recusado pelo GitHub** (actionlint) | diff toca `.github/workflows/*`? glob com `[ ]`, alias YAML novo, `needs:` pra job inexistente. Se o projeto tem actionlint, rode-o no arquivo |
| **Formatação/lint** (`biome ci`, eslint, prettier) | rode o linter **só nos arquivos mudados** (`npx biome ci <arquivos>`). Arquivo gerado (tipos do banco) sai sem formatar |
| **Tipos** (`tsc` por projeto/partição) | o CI pode dividir o tsc em vários `tsconfig` — arquivo de teste novo cai em qual? Está incluído em algum? Import de símbolo renomeado/apagado (`grep` do nome antigo em `tests/`) |
| **Teste-guarda de repositório** | guardas que leem o disco e travam convenção (no projeto de origem: `tests/banco-do-zero-gatilhos-pg.test.ts`, `tests/guardas-nao-mudas.test.ts`, `tests/fatos-verificaveis.test.ts`, `tests/security-env-leak-guard.test.ts`, `tests/security-admin-guard.test.ts`). **Rode-as** — são baratas e são exatamente as que o diff costuma quebrar sem tocar nelas |
| **Teste novo que pula calado** | `describe.skipIf`/`.skip` sem declarar onde o silêncio é registrado; `.only` esquecido |
| **Build** | `"use client"` faltando com hook; import de módulo só-servidor em componente de cliente; segredo lido fora da porta única de env |
| **Passo pós-build** | o CI pode inspecionar o artefato (no projeto de origem: `scripts/verify-ai-public-artifacts.mjs .next/static`) — o diff põe prompt/catálogo/segredo em código que vai pro navegador? |

## Passo 3 — Banco do zero: a fila inteira aplicaria num banco VAZIO?

⛒ A produção funciona por **idade** (objeto criado à mão no painel, privilégio default antigo). O banco
do zero não tem nada disso — e é nele que migration "que funciona" fica vermelha.

| Classe de quebra | Como checar nos arquivos |
|---|---|
| **Migration depende de objeto fora da fila** | toda tabela/função/tipo/extensão/schema que a migration usa foi criado por uma migration **anterior** (por timestamp)? `grep -l "<objeto>" supabase/migrations/*.sql` e compare a ordem |
| **Ordem de timestamp** | migration nova com timestamp **menor** que uma já aplicada (veio de branch antiga) — aplica fora de ordem no zero |
| **Objeto de outro dono** | `ALTER`/`REVOKE`/`GRANT` em `realtime.*`, `auth.*`, `storage.*`, extensão → "must be owner" no banco vazio |
| **Tipo de extensão não qualificado** | `vector`, `citext`, `pg_trgm`… usados sem o schema onde a extensão mora (`extensions.vector`) |
| **Privilégio do `service_role`** | tabela/função nova sem o `grant` que o job confere (paridade com a produção). Função `security definer` nova com `revoke ... from public, anon` e `set search_path` |
| **Migration não idempotente onde o job reaplica** | `create` sem `if not exists` só importa se o workflow reaplica; leia o workflow |
| **Suíte `-pg` nova ou que importa código novo** | o workflow só roda o que está nos `paths:` e no comando do vitest. Suíte `tests/*-pg.test.ts` nova (ou código de `lib/` que uma suíte `-pg` importa) **tem que estar listada** — no projeto de origem quem prova é `tests/banco-do-zero-gatilhos-pg.test.ts` (lê só arquivo, roda sem banco: **rode**) |
| **Suíte `-pg` que pularia no job** | depende de env que o job não exporta (`OPENAI_*`, credencial externa) → o job conta como "zero teste executado" e reprova |
| **Lista por padrão de arquivo** | no projeto de origem as suítes `tests/swapi-*-pg.test.ts` são descobertas do disco e conferidas contra a lista do workflow: suíte nova ou apagada sem mexer no YAML reprova |

⛔ **Aplicar a fila de verdade num banco vazio** (`supabase db reset` local) é a única prova *medida*
deste passo. Ela é pesada e o banco/Docker local costuma ser **compartilhado entre sessões** — só rode
com autorização do dono naquele turno. Sem ela, o resultado deste passo é `inferido por leitura`,
e tem que ser escrito assim.

## Passo 4 — o relatório (uma tabela, sempre)

| Workflow · passo | Dispara com este diff? | Veredito | Evidência |
|---|---|---|---|
| CI · biome | sim | verde / **vermelho** / não rodado | comando + saída, ou o arquivo:símbolo que quebra |
| Banco do zero · aplica fila | sim / não (paths) | … | … |

- Vermelho = **achado**, com o arquivo, o passo do workflow que cai e a reprodução (comando).
- No `/code-review`: entra na lista de achados como os demais (categoria `ci-vermelho` ou
  `banco-do-zero-vermelho`).
- No `/implant`: vermelho na fase é conserto **agora**, antes do review adversarial — não se manda pro
  review código que o CI já reprova.
- ⛔ `não rodado` nunca vira `verde`. `inferido por leitura` nunca vira `medido`.
