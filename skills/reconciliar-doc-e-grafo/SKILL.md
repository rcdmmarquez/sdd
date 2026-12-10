---
name: reconciliar-doc-e-grafo
description: Invocada pela skill `push` (também dentro do `/sdd`), enquanto o CI roda — não dispare sozinha, e NUNCA no lugar de um commit. Reconcilia a documentação de módulo e o grafo de conhecimento com o código que ACABOU de subir, e fecha com um commit só de doc, que NÃO é pushado — ele pega carona no próximo push. Skill global: a Fase 0 mede o que o projeto atual realmente tem antes de rodar qualquer coisa, e manda não fazer nada quando o projeto não tem convenção de doc.
---

# Reconciliar doc e grafo — durante o CI, depois que o código já subiu

---

## ⛔⛔ Fase 0 — esta skill é GLOBAL, e o projeto pode não ter nada disso

**Ela vem do pacote `sdd` (`~/.claude/sdd`) (nível do usuário), não do repositório.** Vale em todo projeto da
conta — e a maioria deles **não tem** a maquinaria descrita nas fases seguintes.

⛔ **Antes de qualquer outra coisa, meça o que este projeto oferece.** Não deduza
pelo nome da pasta:

```bash
ls scripts/portao-doc-e-grafo.mjs 2>/dev/null            # o inventário (é do projeto de origem)
find . -name CLAUDE.md -not -path "./node_modules/*" -not -path "./.claude/*" | head
ls graphify-out/ 2>/dev/null | head -3                   # o grafo existe aqui?
cat package.json 2>/dev/null | grep -E '"(check|fatos|lint|format)"'
```

| O que você achou | O que fazer |
|---|---|
| Inventário + `CLAUDE.md` de módulo + `graphify-out/` | **Rode tudo**, Fase 1 a 6, do jeito escrito |
| `CLAUDE.md` de módulo, mas **sem** inventário e **sem** grafo | Faça **só a Fase 2** (a doc do módulo, no braço: leia o diff do lote, escreva o porquê) e o commit da Fase 5. ⛔ Pule a Fase 3 inteira |
| Nenhum `CLAUDE.md` de módulo, e nada de grafo | ⛔ **Não faça nada, e diga isso.** "Este projeto não tem convenção de doc de módulo — não inventei uma." Criar um sistema de documentação que ninguém pediu é escopo que o dono não autorizou |
| Nenhum portão (`npm run check` não existe) | Pule a Fase 4. Não invente comando |

⚠️ **As fases seguintes citam nomes do `projeto de origem`** — `scripts/portao-doc-e-grafo.mjs`,
`npm run check`, `npm run fatos`, `graphify-out/`, `DOC_ADOTIVA`, a faixa cosmética.
**Traduza pro que este projeto realmente tem, ou pule.** Comando que não existe
falha calado e vira "não tinha o que documentar".

⛒ **Os números medidos citados aqui (117.698 tokens, 13.244 nós, ~15 min) são
retratos do `projeto de origem`.** Servem pra você entender a ORDEM DE GRANDEZA do custo;
⛔ não os repita como se fossem deste projeto.

## ⛔⛔ Quando ela roda, e por que é AÍ — decisão do dono (31/08/2026)

Palavras dele:

> "Commit é commit, ponto final. As atualizações de documentação saem de commit e
> vão pra skill push. Quando? Quando o push tá acompanhando CI, mandando o agente
> ou um subagente organizar a documentação e os grafos. Ao finalizar, commita de
> novo. E só no próximo push o doc de atualização sobe junto."

⛒ **O que isso resolve:** a reconciliação é cara (a leitura semântica custa
tokens e minutos) e o CI é **tempo morto de qualquer jeito** — 8 a 12 minutos em
que ninguém pode mexer no código sem invalidar o que está sendo verificado. Pagar
a doc nessa janela custa **zero de relógio novo**.

⛔ **E é por isso que ela NÃO commita o código.** O código já subiu. O que ela
produz é um commit **só de doc**, que fica local até o próximo push.

| | |
|---|---|
| **Quem chama** | a skill `push`, na fase de acompanhamento do CI — nunca o dono direto |
| **O que ela enxerga** | o intervalo que a `push` acabou de empurrar (ela recebe o range) |
| **Como termina** | commit de doc + grafo, **sem push** |
| **Quando isso sobe** | no **próximo** push, de carona |

⛔⛔ **Ela não é uma porta de commit.** `git commit` é `git commit`: o dono
commita o trabalho dele quando quiser, à mão ou pedindo pra você, e **nada aqui
pode travar isso**. Se ele disser "me commita isso", commite — não redirecione
pra cá.

⚠️ **A dívida é conhecida e aceita:** entre o push de hoje e o próximo, o
repositório remoto fica com o código na frente da doc. É o preço de não gastar o
relógio do dono. Compensa porque o trabalho é **em lote**: a próxima rodada
alcança tudo que ficou pra trás de uma vez.

## Por que ela existe

A documentação do `projeto de origem` envelheceu até virar prejuízo — sessão nova lia
`CLAUDE.md` desatualizado, "consertava" código que já estava certo e reabria
defeito já fechado. O dono decidiu ali: **doc + grafo + código espelhados**. É de
lá que esta skill nasceu, e é por isso que ela é tão específica; a Fase 0 existe
pra ela não impor esse aparato a projeto que não pediu.

## ⛔⛔ Por que o trabalho é EM LOTE — palavras do dono

> "O porteiro ainda vai existir, ele só não vai mais ficar na portaria fazendo o
> trabalho de forma automática. Eu vou fazer as pessoas (commit) se acumularem na
> recepção, vou chamar o segurança, ele vai atualizar a documentação."

**Por que é lote:** cobrar a doc a cada commit custou **~15 minutos de relógio num
commit real de 30 arquivos**, quase tudo em manutenção de um índice que nem entra
no repositório. E o custo da releitura do grafo é **overhead FIXO POR LEVA, não
por arquivo** — 2 textos custaram **117.698 tokens e 4min30**, e 10 textos
custariam quase o mesmo. Reconciliar o lote inteiro de uma vez sai muito mais
barato que ir de commit em commit.

⚠️ **Se você lembra do comportamento antigo:** o `.husky/pre-commit` não chama
mais `scripts/portao-doc-e-grafo.mjs`, não barra commit por doc faltando e não
dispara esta skill. O que ficou lá é **só Biome + gitleaks**. E até 31/08 esta
skill era a skill `/commit`, que reconciliava **antes** de commitar o trabalho —
esse desenho acabou. O trabalho não sumiu; mudou de momento **duas vezes**.

⛔ **Ninguém te obriga a fazer isto.** Antes o portão impedia que o trabalho fosse
pulado; agora quem garante é você. Se você se pegar entregando "não tinha muito o
que documentar" sem ter aberto o diff do lote, parou de seguir a skill.

### ⛔⛔ Nada além desta skill escreve no grafo

| Parte do grafo | Quem faz | Custo |
|---|---|---|
| **Estrutural (AST)** — arquivos, símbolos, imports, quem chama quem | **esta skill** | sem LLM, sem token |
| **Semântica** — o que o módulo significa, o que se liga a quê por sentido | **esta skill**, com subagentes | é o miolo, e custa token |
| Conferir se o grafo já leu os `.md` do lote | `scripts/portao-doc-e-grafo.mjs --lote`, só leitura do cache | ~100ms |

⚠️ **Isto mudou em 14/08.** Até essa data o hook rodava `graphify update .`
sozinho, e havia quem achasse que a parte estrutural saía "de graça pelo hook".
**Não sai — o script só CONSULTA o cache, em hipótese nenhuma escreve.**

**Por que tiraram:** o `update` do hook e o pipeline desta skill produziam grafos
**diferentes** — 13.244 nós contra 14.745 na mesma árvore. Eram **duas fontes da
verdade pro mesmo `graph.json`**, e o hook sobrescrevia o trabalho caro da skill
segundos depois, na hora do commit.

✅ **Consequência prática: se esta skill não escrever no grafo, ninguém escreve.**
Não pule a Fase 3 achando que "alguém resolve depois".

## ⛔ Agente ou subagente? — decisão de desenho (minha, reversível)

O dono deixou a porta aberta ("o agente ou um subagente"). A divisão é a que a
Fase 3 já usa e que foi medida:

- **A leitura semântica dos `.md` vai pra subagentes** (Fase 3.6). É onde o token
  é gasto, e é paralelizável.
- **Escrever a doc de módulo, decidir o grafo e commitar fica na sessão
  principal.** Quem escreve o *porquê* precisa do contexto da frente, e a guarda
  de encolhimento (Fase 3.9) é decisão, não tarefa.

⛔ **Nunca dois agentes escrevendo em `graphify-out/` ao mesmo tempo** — é um
arquivo só, e eles se sobrescrevem em silêncio.

## A LINHA (leia antes de tudo)

**Conserta sozinha** — nada disso fala da qualidade do código:

| Obstáculo | O que fazer |
|---|---|
| Doc do módulo desatualizada | Atualizar (é o trabalho, não o obstáculo) |
| Grafo atrás do código | Rodar o runbook da Fase 3 |
| Formatação/lint fora do padrão | `npm run check` e seguir |
| Arquivo gerado sem formatar (`types/<gerado>.ts`) | `npm run check` de novo e seguir |
| Grafo encolheu por causa dos arquivos que VOCÊ mexeu | Rebuild completo (ver Fase 3.9) |

**PARA e devolve pro dono** — aqui o sistema está dizendo "isso não deveria entrar":

| Obstáculo | Por que parar |
|---|---|
| Teste vermelho | A única forma de "vencer" um teste é enfraquecê-lo |
| Erro de tipo (`tsc`) | Idem: a saída fácil é `any` ou `@ts-ignore` |
| Segredo detectado (gitleaks) | A única forma de vencer é allowlistar o segredo |
| Grafo encolheu em arquivo que você NÃO tocou | É perda de dado, não é o seu diff (ver Fase 3.9) |
| **Regra de negócio que a skill não sabe** | O *porquê* mora na cabeça do dono, não no código |

⛔ **A última linha é a mais importante e a mais fácil de furar**, e o lote piora
isso: é uma mesa cheia, e parte dela pode ter sido posta ali por outra sessão. Se um módulo
mudou de comportamento e você não sabe a JUSTIFICATIVA, **pergunte**. Prosa
plausível inventada num `CLAUDE.md` é pior que doc faltando: a próxima sessão vai
acreditar nela e agir. Perguntar é disciplina, não falha.

Quando parar, diga com todas as letras: **"não reconciliei a doc"**, e avise a
`push` de que a doc fica pra próxima rodada. Não maquie.

---

## Fase 1 — Levantar o que o lote que subiu está devendo

⛔⛔ **A `push` te entrega o INTERVALO que ela acabou de empurrar** — pegue-o
dela, não deduza. Depois do push bem-sucedido o padrão `@{u}..HEAD` fica **vazio**
(o upstream alcançou o `HEAD`), então rodar o inventário sem intervalo devolve
"nada a fazer" com cara de verdade. É o verde falso mais fácil de comer nesta
skill.

```bash
# ⬅ o intervalo é o que a `push` mediu ANTES de empurrar (ela guarda `git rev-parse @{u}`)
node scripts/portao-doc-e-grafo.mjs --lote <base-antes-do-push>..HEAD
```

Se a `push` não tiver te passado o intervalo, **peça** — ou reconstrua com
`git reflog show origin/main -n 3`, que mostra onde o remoto estava antes. ⛔ Não
chute `HEAD~5`.

⛔ **O `--lote` NÃO olha só o intervalo.** A função `arquivosDoLote` une **três
fontes** e tira as repetidas:

| Fonte | Como ele pega | Por que precisa estar aí |
|---|---|---|
| Já commitado, ainda sem push | `git diff` no intervalo | Sobra de sessão que commitou antes de a regra mudar, ou merge |
| Solto no worktree **e** no índice | `git diff HEAD` (sem `--cached`, pega os dois de uma vez) | Trabalho que ficou na mesa e **não** entrou no push — reconcilie a doc dele também, o lote é o que existe |
| Arquivo novo nunca adicionado | `git ls-files --others --exclude-standard` | Não aparece em `diff HEAD` nenhum; sem esta fonte, arquivo novo entrava mudo |

⚠️ **Arquivo não rastreado NUNCA conta como cosmético.** A função `soAparencia`
checa `git ls-files --error-unmatch` antes de qualquer coisa e devolve `false` se
o git não conhece o arquivo — porque o diff dele viria **vazio**, e diff vazio é
justamente o teste de "só mudou espaço em branco". Sem essa checagem, **arquivo
novo virava licença pra passar sem doc**. Pelo mesmo motivo a base de comparação
em lote é o lado esquerdo do intervalo **contra a árvore de trabalho**, nunca
`--cached`: já aconteceu de dois módulos com mudança de lógica passarem limpos
porque o índice estava vazio.

Ele **não altera nada**. Lista duas coisas e sai com código 1 se há dívida, 0 se
está tudo em dia:

1. quais `CLAUDE.md` de módulo estão devendo, **e por causa de qual arquivo**;
2. quais `.md` mudaram e o grafo ainda não leu.

⚠️ **Ele NÃO é o portão automático — é o inventário.** Sair com 1 é informação,
não bloqueio.

Depois dele, olhe a mesa com os próprios olhos. **`git status --short` importa
tanto quanto o `git log`** — e no caso normal importa mais, porque é onde o
trabalho está:

```bash
git log --oneline <base-antes-do-push>..HEAD   # ⬅ o que ACABOU de subir: é isto que você documenta
git status --short                             # o que ficou na mesa e não subiu
git status -sb                                 # branch + distância do upstream (deve estar zerada)
```

Anote o que você vai reconciliar: a Fase 2 inteira trabalha em cima disso.

### ⛔⛔ O índice do git é COMPARTILHADO com outras sessões

O worktree pode ter arquivo que **não é desta sessão**: outra sessão de IA rodando
na mesma pasta, trabalho pela metade de quem ainda está digitando, sobra de uma
frente anterior. Você commita **só doc**, então o risco de levar código alheio é
menor que era — mas o `CLAUDE.md` de um módulo **também** pode estar sendo editado
por outra sessão neste exato momento.

**Separe "o que esta sessão fez" de "o que apareceu ali":**

- O que **você** editou nesta conversa, você sabe de cor — é a sua lista.
- Na dúvida sobre um arquivo, **pergunte ao dono** antes de incluir. Commitar
  trabalho alheio pela metade quebra a `main` de quem nem sabia que foi commitado.
- **A doc você escreve sobre o lote inteiro que subiu** — documentar é o serviço,
  e o código já está no remoto de qualquer jeito.
- **Mas o commit da Fase 5 leva SÓ os `.md` que você escreveu**, com pathspec
  explícito, e você confere `git diff --cached` antes. Se aparecer arquivo que não
  é seu — ou qualquer arquivo de código — tire.

### O mapa de módulo → doc

A regra deste repositório: **1 pasta de `lib/` = 1 módulo, e cada módulo tem seu
`CLAUDE.md`.** O script já resolve isso sozinho, mas você precisa entender o
critério dele:

| Mexeu em… | A doc do módulo é… |
|---|---|
| `lib/<modulo>/**` | `lib/<modulo>/CLAUDE.md` |
| `lib/<area>/<dominio>/**` (ex.: `lib/vendas/pedidos/`) | o `CLAUDE.md` mais próximo subindo a árvore |
| `app/[slug]/**` | `app/[slug]/CLAUDE.md` |
| `components/**` | `components/CLAUDE.md` |
| `migrations/**` | `lib/db/CLAUDE.md` — **doc adotiva**, está na constante `DOC_ADOTIVA` do script |
| Regra atravessada (cobrança, auth, RLS, convenção do repo) | o `CLAUDE.md` da raiz, **além** do módulo |

⚠️ `migrations/` não tem `CLAUDE.md` próprio e passava direto — dava pra mudar o
schema sem uma palavra escrita sobre o porquê. A adoção foi criada justamente
porque **migration é o oposto de cosmético**.

Confira a lista real, nunca de cabeça:

```bash
find . -name CLAUDE.md -not -path "./node_modules/*" -not -path "./.claude/*"
```

Módulo tocado que **não tem** `CLAUDE.md` ainda: crie um, curto. Não invente
seção pra encher.

### A faixa cosmética — o que o inventário deixa passar SEM doc

O script tem uma faixa deliberadamente estreita (função `soAparencia`):

| Passa sem doc | Não passa |
|---|---|
| `.css`, `.svg`, imagem (`.png/.jpg/.webp/.ico/.gif`), fonte (`.woff/.woff2`) | `.ts`, `.tsx`, `.sql` — é onde mora a decisão |
| Qualquer coisa em `public/**` | qualquer outro caminho sob um `CLAUDE.md` |
| Diff que, ignorando espaço em branco, é **vazio** (só formatação) | |
| Diff onde **toda** linha alterada é linha de `className=` / `class=` | linha que carregue qualquer outra coisa junto |

⛔ **Ela é uma faixa conservadora, não um juiz.** Renomear variável, mover função,
trocar valor padrão: **nada disso é pego**, de propósito — "estilo × lógica" é
julgamento, e nenhum script decide isso com certeza. Na dúvida, ele exige a doc,
e o certo é escrever.

Isentos sempre: qualquer `CLAUDE.md`, `types/<gerado>.ts`, `package-lock.json`,
`graphify-out/**`, e todo arquivo que não tem `CLAUDE.md` ancestral nenhum
(`tests/`, `scripts/`, `.github/`).

---

## Fase 2 — Atualizar a doc do módulo

Pra cada módulo apontado pelo inventário: abra o `CLAUDE.md` dele e reconcilie
**o que mudou de verdade**. Não é passar o texto a limpo.

⛔ **A doc descreve o ESTADO FINAL do trabalho do lote** — como o
módulo passou a funcionar e **por quê**. Ela não é diário de nada.

### ⛔ Como ler o diff do lote

O trabalho pode estar em três lugares ao mesmo tempo (worktree, índice, commit sem
push), e pode ter **uma mudança desfazendo a outra**. Leia o conjunto acumulado —
o lado esquerdo do intervalo contra a árvore de trabalho pega tudo de uma vez:

```bash
git status --short -- lib/x/                  # o que sobrou na mesa e é deste módulo
git diff HEAD -- lib/x/                       # o que ainda não virou commit (worktree + índice)
git diff <base-do-intervalo> -- lib/x/        # tudo junto, se houver commit sem push também
git log --oneline <intervalo> -- lib/x/       # a narrativa, se existirem commits acumulados
```

⚠️ **Arquivo novo não rastreado não aparece em `git diff` nenhum** — pra ele, o
diff é o arquivo inteiro. Abra e leia.

⛔ **O que vai pro `CLAUDE.md` é o ESTADO FINAL e o porquê dele — nunca um diário
de cada passo.** Se você mexeu na mesma função três vezes e a última desfez a
primeira, a doc registra **onde a função chegou**, não a viagem. Doc que narra
commit por commit envelhece na velocidade do `git log` e não ajuda ninguém.

⚠️ **Cuidado com a mudança que se anula.** Pode existir módulo cujo diff acumulado
é vazio (mexeu e desfez). Aí **não há o que documentar** — e escrever mesmo assim
é inventar.

### ⛔ A regra mais importante: não escreva fato derivável do código

Se dá pra descobrir rodando um comando ou abrindo o arquivo, **não vai pra doc**
— porque apodrece sozinho e ninguém volta pra corrigir.

| Não escreva | Por quê |
|---|---|
| Contagem (arquivos, rotas, migrations, testes, tabelas) | Todas já mentiram aqui. A doc da raiz chegou a dizer 5 números diferentes de migrations em 10 dias |
| Número de linha (`arquivo.ts:123`) | **149 ponteiros foram removidos** deste repo: uma amostra mostrou **7 de 8 apontando pro trecho errado** |
| Lista exaustiva de arquivos da pasta | `ls` faz isso melhor e não mente |
| Assinatura de função copiada | O código é a fonte; a cópia diverge no primeiro refactor |
| Estado de git (branch, worktree, "sem push") | Envelhece em minutos |

✅ **Como citar sem apodrecer:** **arquivo + nome** de função, constante, coluna
ou tabela. Nome não muda de lugar quando alguém edita o arquivo; número muda.

> "O cálculo do preço mora em `<funcaoCentral>`
> (`lib/<modulo>/shared.ts`) — é a única do repositório."

### ✅ O que a doc DEVE carregar: o PORQUÊ

O código conta o **o quê** e o **como**, sempre atualizado, de graça. O que ele
**não** conta:

| Escreva | Exemplo |
|---|---|
| A **decisão** e quem tomou | "Decisão do dono, 12/08: o limite de uso é por conta, não por usuário" |
| O **trade-off** — o que foi descartado e por quê | "O limite por usuário foi descartado; a coluna `user_quota` fica dormente no banco" |
| O **defeito que motivou** o desenho | "Antes, cinco lugares deduziam o mesmo estado, cada um de um jeito, e divergiam" |
| A **armadilha** — o que já enganou alguém aqui | "`subscription_id != null` NÃO significa 'essa conta paga'" |
| O que **não** fazer, com o motivo | "Não use `FORCE ROW LEVEL SECURITY` — recursão infinita com helper SECURITY DEFINER" |

### Regras de escrita deste repositório

- **PT-BR coloquial.** O dono não codifica. Jargão só em comentário técnico.
- **Tabela** quando forem 3+ itens comparáveis.
- **Não abra pendência aqui.** A fonte do que falta é UMA:
  `docs/pendencias.md`. Fechou item? Tire de
  lá e registre em `docs/decidido.md`.
- **Antes de escrever "pendência" ou "buraco", meça:**
  `git log --all --oneline -20` e procure o arquivo. Este repo já listou cinco
  "buracos" que estavam fechados — um deles escrito **um dia depois** do
  conserto entrar.
- **Doc que descreve estágio que passou é pior que doc que falta.** Apague o
  parágrafo obsoleto em vez de acrescentar um "atualização:" embaixo dele.
- Feature entrou no ar? O plano em `docs/plans/` e a spec em `docs/specs/`
  **cumpriram a função — apague-os**. A verdade passa a ser o código + o
  `CLAUDE.md`. O git guarda tudo.

⚠️ **Se o lote mexeu no código mas nada do PORQUÊ mudou** (refactor puro, rename,
formatação), a doc pode legitimamente não ter o que ganhar. Nesse caso **não
invente parágrafo** — diga isso ao dono e deixe ele decidir. Doc inflada pra
calar um aviso é exatamente o lixo que a faxina apagou.

---

## Fase 3 — Atualizar o grafo (estrutural E semântico)

O grafo de conhecimento fica em `graphify-out/`, e o cache é **por hash de
conteúdo** — só o que mudou é re-extraído.

⛔ **Não improvise os comandos, e não mande "`/graphify . --update`" pra outro
lugar resolver.** O runbook está transcrito abaixo **já com os valores deste
projeto substituídos** (`INPUT_PATH` = `.`, `IS_DIRECTED` = `False`). O runbook
genérico do graphify pede substituir esses dois marcadores à mão em ~15 blocos
Python, e **cada substituição esquecida é bug silencioso** — o próprio arquivo do
graphify registra quatro incidentes assim (grafo rebuildado sem direção, poda que
apagou o que acabou de ser extraído, manifesto não-portátil, nó-fantasma).

O interpretador vem sempre de `$(cat graphify-out/.graphify_python)`.

### O que esperar

| Situação | O que acontece |
|---|---|
| Só arquivo de código mudou | `code_only: True` → roda só AST, **sem subagente, sem LLM, sem token** |
| Algum `.md` mudou | Pipeline semântico completo — é para isso que existe um agente aqui |
| Nada mudou | "No files changed" — siga em frente, não force |

**Custo medido (14/08, commit real — não invente outros números):**

| Cenário | Custo |
|---|---|
| 2 arquivos `.md` no incremental | **117.698 tokens de entrada, 4min30** |
| Rebuild completo com cache quente | **0 tokens** (119 de 137 arquivos vieram do cache) |
| O inventário conferindo | ~100ms |

⛔ **O grosso do custo é overhead FIXO POR LEVA, não por arquivo — e é exatamente
por isso que o trabalho virou lote.** 2 ou 10 textos custam quase o mesmo. Logo:
**uma leva só de subagentes, sempre.** Dividir em várias levas é desperdício
direto, e no modo lote a tentação é maior porque tem mais texto na mesa.

⛔ **`graphify-out/` é ignorado pelo git** (`/graphify-out/*` no `.gitignore`).
O grafo é local, de propósito. **Nunca** dê `git add graphify-out` — nem "só o
`graph.json`", nem "só o relatório".

---

### 3.0 — Guardar o grafo antigo (obrigatório)

Sem esta cópia você não consegue diagnosticar encolhimento (3.9) nem herdar os
nomes das comunidades (3.8).

```bash
cp graphify-out/graph.json graphify-out/.graphify_old.json
```

### 3.1 — Detectar o que mudou

```bash
$(cat graphify-out/.graphify_python) -c "
import json
from graphify.detect import detect_incremental
from pathlib import Path

result = detect_incremental(Path('.'))
new_total = result.get('new_total', 0)
Path('graphify-out/.graphify_incremental.json').write_text(json.dumps(result, ensure_ascii=False), encoding='utf-8')
deleted = list(result.get('deleted_files', []))
if new_total == 0 and not deleted:
    print('No files changed since last run. Nothing to update.')
    raise SystemExit(0)
if deleted:
    print(f'{len(deleted)} arquivo(s) apagado(s) a podar.')
if new_total > 0:
    print(f'{new_total} arquivo(s) novo(s)/alterado(s) a re-extrair.')
"
```

Deu "No files changed"? O grafo já está em dia — pule pra Fase 4.

### 3.2 — Gravar o `.graphify_detect.json`

Os passos seguintes leem esse arquivo incondicionalmente. `files` carrega **só o
que mudou** (é o que dirige o AST e a checagem de cache); `all_files` carrega o
corpus inteiro, pros passos que precisam de contexto do repositório todo.

```bash
$(cat graphify-out/.graphify_python) -c "
import json
from pathlib import Path
r = json.loads(Path('graphify-out/.graphify_incremental.json').read_text(encoding='utf-8'))
Path('graphify-out/.graphify_detect.json').write_text(json.dumps({
    'files': r.get('new_files', {}),
    'all_files': r.get('files', {}),
    'total_files': r.get('new_total', 0),
    'total_words': r.get('total_words', 0),
    'skipped_sensitive': r.get('skipped_sensitive', []),
    'needs_graph': True,
}, ensure_ascii=False), encoding='utf-8')
"
```

### 3.3 — É só código?

```bash
$(cat graphify-out/.graphify_python) -c "
import json
from pathlib import Path

result = json.loads(Path('graphify-out/.graphify_incremental.json').read_text(encoding='utf-8'))
code_exts = {'.py','.ts','.tsx','.js','.jsx','.mjs','.cjs','.go','.rs','.java','.cpp','.c','.rb','.swift','.kt','.cs','.scala','.php'}
new_files = result.get('new_files', {})
all_changed = [f for files in new_files.values() for f in files]
code_only = all(Path(f).suffix.lower() in code_exts for f in all_changed)
print('code_only:', code_only)
"
```

- **`True`** → só AST (3.4), **pule 3.5 e 3.6** (nenhum subagente, zero token) e
  siga do 3.7 em diante.
- **`False`** (algum `.md` mudou) → pipeline inteiro.

### 3.4 — Extração estrutural (AST)

```bash
$(cat graphify-out/.graphify_python) -c "
import json
from graphify.extract import collect_files, extract
from pathlib import Path

code_files = []
detect = json.loads(Path('graphify-out/.graphify_detect.json').read_text(encoding='utf-8'))
for f in detect.get('files', {}).get('code', []):
    code_files.extend(collect_files(Path(f)) if Path(f).is_dir() else [Path(f)])

if code_files:
    result = extract(code_files, cache_root=Path('.'))
    Path('graphify-out/.graphify_ast.json').write_text(json.dumps(result, ensure_ascii=False), encoding='utf-8')
    print(f'AST: {len(result[\"nodes\"])} nós, {len(result[\"edges\"])} arestas')
else:
    Path('graphify-out/.graphify_ast.json').write_text(json.dumps({'nodes':[],'edges':[],'input_tokens':0,'output_tokens':0}, ensure_ascii=False), encoding='utf-8')
    print('Sem arquivo de código — AST pulado')
"
```

### 3.5 — O cache semântico já leu esses textos?

```bash
$(cat graphify-out/.graphify_python) -c "
import json
from graphify.cache import check_semantic_cache
from pathlib import Path

detect = json.loads(Path('graphify-out/.graphify_detect.json').read_text(encoding='utf-8'))
# Só arquivo de conteúdo vai pro semântico — código já foi coberto pelo AST.
all_files = [f for cat in ('document', 'paper', 'image') for f in detect['files'].get(cat, [])]

cached_nodes, cached_edges, cached_hyperedges, uncached = check_semantic_cache(all_files, root='.')

if cached_nodes or cached_edges or cached_hyperedges:
    Path('graphify-out/.graphify_cached.json').write_text(json.dumps({'nodes': cached_nodes, 'edges': cached_edges, 'hyperedges': cached_hyperedges}, ensure_ascii=False), encoding='utf-8')
else:
    Path('graphify-out/.graphify_cached.json').unlink(missing_ok=True)
Path('graphify-out/.graphify_uncached.txt').write_text('\n'.join(uncached), encoding='utf-8')
print(f'Cache: {len(all_files)-len(uncached)} arquivo(s) no cache, {len(uncached)} a extrair')
"
```

Se `uncached` vier vazio, não há subagente a disparar: escreva o arquivo
semântico vazio abaixo e vá pro 3.7.

```bash
$(cat graphify-out/.graphify_python) -c "
import json
from pathlib import Path
Path('graphify-out/.graphify_semantic_new.json').write_text(json.dumps({'nodes':[],'edges':[],'hyperedges':[],'input_tokens':0,'output_tokens':0}), encoding='utf-8')
"
```

### 3.6 — Subagentes de extração semântica (só se houver `.md` a ler)

Leia os arquivos de `graphify-out/.graphify_uncached.txt`.

⛔ **Uma leva só, sempre.** O custo é overhead fixo por leva — quebrar em várias
multiplica o preço sem ganhar nada. Cada subagente aguenta **~10 a 15
documentos**; com 15 textos na mesa, use o **mínimo de levas possível** e dispare
**todos na MESMA mensagem**, senão eles rodam em série.

- `subagent_type="general-purpose"` — **nunca `Explore`**: ele é somente-leitura,
  não consegue escrever o arquivo de chunk, e a extração some calada.
- O prompt do subagente é o de
  `~/.claude/skills/graphify/references/extraction-spec.md`, passado **verbatim**,
  substituindo `FILE_LIST`, `CHUNK_NUM`, `TOTAL_CHUNKS`, `DEEP_MODE=false` e
  `CHUNK_PATH`.
- `CHUNK_PATH` é **absoluto**: `$(pwd)/graphify-out/.graphify_chunk_01.json`.

Terminaram? Confira que **cada** `.graphify_chunk_NN.json` existe no disco (é o
sinal de sucesso) e junte:

```bash
$(cat graphify-out/.graphify_python) -c "
import json, glob
from pathlib import Path

chunks = sorted(glob.glob('graphify-out/.graphify_chunk_*.json'))
all_nodes, all_edges, all_hyperedges = [], [], []
total_in, total_out = 0, 0
for c in chunks:
    d = json.loads(Path(c).read_text(encoding='utf-8'))
    all_nodes += d.get('nodes', [])
    all_edges += d.get('edges', [])
    all_hyperedges += d.get('hyperedges', [])
    total_in += d.get('input_tokens', 0)
    total_out += d.get('output_tokens', 0)
Path('graphify-out/.graphify_semantic_new.json').write_text(json.dumps({
    'nodes': all_nodes, 'edges': all_edges, 'hyperedges': all_hyperedges,
    'input_tokens': total_in, 'output_tokens': total_out,
}, ensure_ascii=False), encoding='utf-8')
print(f'{len(chunks)} chunk(s) juntados: {total_in:,} in / {total_out:,} out')
"
```

⚠️ O JSON do chunk vem com token zerado. **Leia o `usage` do resultado de cada
subagente e grave o número real no chunk antes de juntar** — senão o custo desta
rodada some do `cost.json`.

### 3.7 — Salvar no cache semântico e fundir com o que já estava lá

Salvar (é isto que faz o inventário parar de acusar aqueles `.md`):

```bash
$(cat graphify-out/.graphify_python) -c "
import json
from graphify.cache import save_semantic_cache
from pathlib import Path

new = json.loads(Path('graphify-out/.graphify_semantic_new.json').read_text(encoding='utf-8')) if Path('graphify-out/.graphify_semantic_new.json').exists() else {'nodes':[],'edges':[],'hyperedges':[]}
saved = save_semantic_cache(new.get('nodes', []), new.get('edges', []), new.get('hyperedges', []), root='.')
print(f'{saved} arquivo(s) no cache')
"
```

Juntar cache + novo:

```bash
$(cat graphify-out/.graphify_python) -c "
import json
from pathlib import Path

cached = json.loads(Path('graphify-out/.graphify_cached.json').read_text(encoding='utf-8')) if Path('graphify-out/.graphify_cached.json').exists() else {'nodes':[],'edges':[],'hyperedges':[]}
new = json.loads(Path('graphify-out/.graphify_semantic_new.json').read_text(encoding='utf-8')) if Path('graphify-out/.graphify_semantic_new.json').exists() else {'nodes':[],'edges':[],'hyperedges':[]}

all_nodes = cached['nodes'] + new.get('nodes', [])
seen, deduped = set(), []
for n in all_nodes:
    if n['id'] not in seen:
        seen.add(n['id']); deduped.append(n)

Path('graphify-out/.graphify_semantic.json').write_text(json.dumps({
    'nodes': deduped,
    'edges': cached['edges'] + new.get('edges', []),
    'hyperedges': cached.get('hyperedges', []) + new.get('hyperedges', []),
    'input_tokens': new.get('input_tokens', 0),
    'output_tokens': new.get('output_tokens', 0),
}, ensure_ascii=False), encoding='utf-8')
print(f'Semântico: {len(deduped)} nós')
"
```

Fundir AST + semântico:

```bash
$(cat graphify-out/.graphify_python) -c "
import json
from pathlib import Path

ast = json.loads(Path('graphify-out/.graphify_ast.json').read_text(encoding='utf-8'))
sem = json.loads(Path('graphify-out/.graphify_semantic.json').read_text(encoding='utf-8'))

seen = {n['id'] for n in ast['nodes']}
merged_nodes = list(ast['nodes'])
for n in sem['nodes']:
    if n['id'] not in seen:
        merged_nodes.append(n); seen.add(n['id'])

Path('graphify-out/.graphify_extract.json').write_text(json.dumps({
    'nodes': merged_nodes,
    'edges': ast['edges'] + sem['edges'],
    'hyperedges': sem.get('hyperedges', []),
    'input_tokens': sem.get('input_tokens', 0),
    'output_tokens': sem.get('output_tokens', 0),
}, ensure_ascii=False), encoding='utf-8')
print(f'Fundido: {len(merged_nodes)} nós')
"
```

Agora o `build_merge`, que casa isso com o `graph.json` que já existia:

```bash
$(cat graphify-out/.graphify_python) -c "
import json
from pathlib import Path
from graphify.build import build_merge
from graphify.detect import save_manifest

new_extraction = json.loads(Path('graphify-out/.graphify_extract.json').read_text(encoding='utf-8'))
incremental = json.loads(Path('graphify-out/.graphify_incremental.json').read_text(encoding='utf-8'))
deleted = list(incremental.get('deleted_files', []))
prune = list(deleted) or None

G = build_merge(
    [new_extraction],
    graph_path='graphify-out/graph.json',
    prune_sources=prune,
    root='.',
    directed=False,
)
print(f'Fusão: {G.number_of_nodes()} nós, {G.number_of_edges()} arestas')

merged_out = {
    'nodes': [{'id': n, **d} for n, d in G.nodes(data=True)],
    'edges': [
        {**{k: val for k, val in d.items() if k not in ('_src', '_tgt', 'source', 'target')},
         'source': d.get('_src', u), 'target': d.get('_tgt', v)}
        for u, v, d in G.edges(data=True)
    ],
    'hyperedges': list(G.graph.get('hyperedges', [])),
    'input_tokens': new_extraction.get('input_tokens', 0),
    'output_tokens': new_extraction.get('output_tokens', 0),
}
Path('graphify-out/.graphify_extract.json').write_text(json.dumps(merged_out, ensure_ascii=False), encoding='utf-8')
"
```

⛔⛔ **`prune_sources` recebe SÓ os arquivos DELETADOS. Nunca os alterados.**
Arquivo alterado já é reconciliado sozinho pelo replace-on-re-extract (todo
`source_file` da extração nova é removido da base antes da fusão). Incluir
alterado na poda **APAGA justamente o que você acabou de extrair** — e como o
`root='.'` relativiza os caminhos pra mesma base, a poda acerta em cheio, calada.

⚠️ `root='.'` e `directed=False` **não são decoração**: sem `root`, nada é podado
e nó morto se acumula a cada rodada; sem `directed` correto, um grafo direcionado
é rebuildado sem direção e as arestas recíprocas colapsam.

### 3.8 — Agrupar, rotular e gerar o relatório

⚠️ **Reagrupar embaralha os números das comunidades.** O `.graphify_labels.json`
mapeia número → nome; se você reagrupar e regravar sem cuidado, **cada nome passa
a apontar pro grupo errado**. Por isso: antes de sobrescrever, guarde `nó → nome
da comunidade antiga`; depois de reagrupar, dê a cada comunidade nova o nome que
a **maioria** dos seus membros carregava.

```bash
$(cat graphify-out/.graphify_python) -c "
import json
from collections import Counter
from pathlib import Path
from graphify.build import build_from_json
from graphify.cluster import cluster, score_all
from graphify.analyze import god_nodes, surprising_connections, suggest_questions
from graphify.report import generate
from graphify.export import to_json

# ── herança de nome: nó → nome da comunidade ANTIGA (lido do backup do 3.0) ──
herdado = {}
old_p, lab_p = Path('graphify-out/.graphify_old.json'), Path('graphify-out/.graphify_labels.json')
if old_p.exists() and lab_p.exists():
    old = json.loads(old_p.read_text(encoding='utf-8'))
    labels_antigos = json.loads(lab_p.read_text(encoding='utf-8'))
    for n in old.get('nodes', []):
        nome = labels_antigos.get(str(n.get('community')))
        if nome:
            herdado[n['id']] = nome

extraction = json.loads(Path('graphify-out/.graphify_extract.json').read_text(encoding='utf-8'))
detection  = json.loads(Path('graphify-out/.graphify_detect.json').read_text(encoding='utf-8'))

G = build_from_json(extraction, root='.', directed=False)
if G.number_of_nodes() == 0:
    print('ERRO: extração vazia — nenhum nó. NÃO sobrescrever o grafo bom.')
    raise SystemExit(1)

communities = cluster(G)
cohesion = score_all(G, communities)
gods = god_nodes(G)
surprises = surprising_connections(G, communities)

# ── cada comunidade nova herda o nome da MAIORIA dos seus membros ──
labels = {}
for cid, membros in communities.items():
    votos = Counter(herdado[m] for m in membros if m in herdado)
    labels[cid] = votos.most_common(1)[0][0] if votos else f'Comunidade {cid}'

questions = suggest_questions(G, communities, labels)
tokens = {'input': extraction.get('input_tokens', 0), 'output': extraction.get('output_tokens', 0)}

wrote = to_json(G, communities, 'graphify-out/graph.json')
if not wrote:
    print('PAROU: o graphify recusou ENCOLHER o graph.json (guarda #479). Vá pro passo 3.9.')
    raise SystemExit(1)

Path('graphify-out/GRAPH_REPORT.md').write_text(
    generate(G, communities, cohesion, labels, gods, surprises, detection, tokens, '.', suggested_questions=questions),
    encoding='utf-8')
Path('graphify-out/.graphify_labels.json').write_text(
    json.dumps({str(k): v for k, v in labels.items()}, ensure_ascii=False), encoding='utf-8')
Path('graphify-out/.graphify_analysis.json').write_text(json.dumps({
    'communities': {str(k): v for k, v in communities.items()},
    'cohesion': {str(k): v for k, v in cohesion.items()},
    'gods': gods, 'surprises': surprises, 'questions': questions,
}, ensure_ascii=False), encoding='utf-8')
print(f'Grafo: {G.number_of_nodes()} nós, {G.number_of_edges()} arestas, {len(communities)} comunidades')
"
```

Comunidade que caiu no genérico `Comunidade N` (nasceu agora, sem membro antigo):
olhe os rótulos dos nós dela e escreva um nome de 2 a 5 palavras em PT-BR, depois
regrave o `.graphify_labels.json`.

Depois, regenere o HTML: `graphify export html`

---

### 3.9 — ⛔⛔ A GUARDA DE ENCOLHIMENTO — a armadilha mais cara desta skill

Quando o grafo novo tem **menos nós** que o antigo, o graphify **recusa gravar**
(guarda #479). Ele oferece duas saídas: rebuild completo, ou `force=True`.

⛔⛔ **`force` é o caminho de menor esforço e PERDE DADO EM SILÊNCIO. Não use sem
diagnosticar.**

## ⛔⛔ NÃO DECIDA NA CABEÇA — RODE ISTO

```bash
node scripts/grafo-veredito.mjs
```

| Saída | Significa | O que fazer |
|---|---|---|
| `✅ LEGITIMO` (exit 0) | Toda perda vem de arquivo que ESTA leva releu ou apagou | **Grave.** Aqui `force=True` é legítimo — a guarda do `build_merge` não sabe o que este script sabe |
| `❌ INEXPLICADO` (exit 1) | Sumiu verbete de arquivo que ninguém tocou | ⛔ **NÃO use `force`.** Rebuild completo (abaixo) |
| `⚠️ exit 2` | Faltou arquivo pra decidir | **Pare.** Rode a Fase 3 antes. Não chute |

⛔⛔ **Este comando substitui o julgamento — não é "uma ajuda a mais".** Se você
se pegar lendo a lista e formando opinião própria sobre o que "provavelmente"
aconteceu, parou de seguir a skill.

### Por que virou comando (leia, é o que evita repetir)

A guarda disparou **3 vezes em 2 dias**, e nas 3 alguém parou o trabalho pra
decidir — uma delas o **dono**, que não codifica.

⛔ **E numa delas a explicação usada pra decidir estava ERRADA.** Circulou aqui a
tese de que *"o dedup fuzzy colapsa rótulo genérico entre arquivos —
`Objeto`, `Campos`, `Endpoints`"*. **O código não sustenta isso:** em `dedup.py`,
o passe exato particiona por `source_file` (só funde dentro do mesmo arquivo) e o
passe difuso bloqueia rótulo idêntico entre arquivos. Medido no cache deste
repositório, as colisões de identificador entre arquivos eram **17**, e nenhuma
era rótulo genérico — eram a mesma função citada em dois `.md` (ex.:
`<funcaoCentral>` no `lib/<modulo>/CLAUDE.md` e no `CLAUDE.md` da raiz),
que é fusão **correta**.

⚠️ **A moral não é "a tese estava errada"** — é que uma explicação plausível
inventada no meio de uma decisão passa por verdade e ninguém confere. Por isso a
decisão saiu da prosa e virou `exit code`.

**De onde veio a regra do script** (não é heurística minha): o próprio graphify
tem **duas** guardas de encolhimento — `watch._check_shrink`, que sabe quais
arquivos foram relidos nesta rodada e só recusa perda **inexplicada**, e
`build.build_merge`, que só compara o total de nós e levanta `ValueError`. O
runbook usa a segunda. O script faz a pergunta da primeira.

⚠️ **A correção não foi feita dentro do pacote** porque ele é instalado global
(`uv tool`) e vale nos outros projetos do dono — a primeira atualização apagaria
o conserto sem avisar.

**Se quiser ver o detalhe por arquivo** (o script já imprime, isto é só o cru):

```bash
$(cat graphify-out/.graphify_python) -c "
import json
from collections import defaultdict
from pathlib import Path

antigo = json.loads(Path('graphify-out/.graphify_old.json').read_text(encoding='utf-8'))
novo   = json.loads(Path('graphify-out/.graphify_extract.json').read_text(encoding='utf-8'))

velhos = {n['id']: n for n in antigo.get('nodes', [])}
novos  = {n['id'] for n in novo.get('nodes', [])}

sumiram, nasceram = set(velhos) - novos, novos - set(velhos)
print(f'sumiram: {len(sumiram)}   nasceram: {len(nasceram)}   saldo: {len(nasceram)-len(sumiram)}')

por_arquivo = defaultdict(list)
for i in sumiram:
    por_arquivo[velhos[i].get('source_file', '(sem arquivo)')].append(velhos[i].get('label', i))
for arq, ids in sorted(por_arquivo.items(), key=lambda kv: -len(kv[1])):
    print(f'  {len(ids):>4}  {arq}')
    print(f'        {\", \".join(ids[:8])}')
"
```

Agora decida pelo **veredito**, não pelo saldo:

| O que o diagnóstico mostra | Decisão |
|---|---|
| A perda vem **só dos arquivos que o lote mexeu** | Perda legítima (o texto encolheu mesmo). Pode gravar |
| Aparece **arquivo que o lote não tocou** | ⛔ **NÃO use `force`.** Faça **rebuild completo** |

**Rebuild completo costuma custar ZERO token** — o cache semântico já tem tudo
(medido: 119 de 137 arquivos vieram do cache, 0 tokens). O medo de "vai custar
caro" é o que empurra pro `force`, e é infundado.

Rebuild: rode o pipeline cheio do graphify (`/graphify .`), que refaz detect + AST
+ cache semântico + cluster do zero, sem `build_merge` por cima de um grafo velho.

### ⛔⛔ A conta que quase descartou o rebuild — leia antes de concluir "vai perder dado"

Em 15/08 o rebuild parecia **destrutivo**: o cache semântico devolvia 727 nós
enquanto o `graph.json` acumulado tinha 2.230 "não-AST". A leitura óbvia — e
ERRADA — foi *"o cache perdeu 1.503 nós, reconstruir joga fora dado real"*.

**O mapa tem duas metades com custos e naturezas diferentes:**

| Metade | Quem produz | Custo | Onde vive |
|---|---|---|---|
| Leitura dos TEXTOS (`.md`) | subagente (LLM) | caro | **cache**, por hash de conteúdo |
| Leitura do CÓDIGO (AST) | parser | grátis, segundos | regenerado a cada rodada |

A diferença entre cache e grafo **não é perda: é a metade que se regenera
sozinha**, mais os nós de **versões ANTIGAS** dos mesmos textos, que o
`build_merge` foi empilhando ao longo de semanas. Prova de que sobra versão
velha: o cache tinha **164 entradas para 108 arquivos** `.md`.

**Meça a premissa em vez de deduzir:**

```bash
ls graphify-out/cache/semantic | wc -l      # textos já lidos (cache)
git ls-files "*.md" | wc -l                 # textos que existem
```

| Números | Decisão |
|---|---|
| **Próximos** (cache ≥ arquivos) | **RECONSTRUA.** É grátis e é a opção limpa — o cache cobre o corpus inteiro |
| **Distantes** (cache muito menor) | Aí sim a reconstrução exigiria releitura paga. Aceite a fusão do incremental |

⚠️ **`force=True` num REBUILD COMPLETO é legítimo** e não tem nada a ver com o
`force` que a skill proíbe. O proibido é forçar por cima de um `--update` que
encolheu sem diagnóstico. Num rebuild que já leu **todo** o corpus, o
"encolhimento" que a guarda vê é o lixo acumulado saindo — foi assim que o grafo
saiu de 14.745 nós inchados para 13.337 verdadeiros.

⚠️ **Efeito colateral do rebuild, avise o dono:** o agrupamento é refeito do
zero e fica mais fragmentado (91 → 475 comunidades aqui), porque os nós de
versão velha funcionavam como pontes. A herança de nome só alcança as
comunidades que sobreviveram; **nomeie à mão as ~25 maiores** e deixe as de
menos de 5 nós no genérico — nomear 400 é trabalho sem leitor.

### ✅ A ORIGEM foi corrigida em 15/08 — e a causa não era a que se dizia

⚠️ **Este bloco afirmava que a causa era o "dedup fuzzy fundindo rótulo genérico
em português".** Era falso, e circulou por dois dias como se fosse diagnóstico.
Ver a seção 3.9 pra medição — o `dedup.py` particiona por arquivo no passe exato
e bloqueia rótulo idêntico entre arquivos no difuso.

**A causa real:** o runbook chama `build.build_merge`, cuja guarda só compara o
total de nós. O pacote tem uma guarda melhor (`watch._check_shrink`), que sabe
quais arquivos foram relidos e só recusa perda **inexplicada** — mas ela não está
nesse caminho. Ou seja: a guarda escalava pra humano até quando a perda era
óbvia e legítima.

**O conserto:** `scripts/grafo-veredito.mjs` faz a pergunta da guarda boa e
responde em `exit code`. A decisão manual daqui **deixou de existir** — o que
sobrou é obedecer o veredito.

### 3.10 — Manifesto, custo e limpeza

⚠️ **Não pule o manifesto.** Sem ele, a próxima rodada compara com um estado
velho e reporta nó-fantasma. `root='.'` deixa as chaves relativas — sem isso,
qualquer clone ou movimentação faz o `--update` seguinte errar **todos** os
arquivos do cache.

```bash
$(cat graphify-out/.graphify_python) -c "
import json
from datetime import datetime, timezone
from pathlib import Path
from graphify.detect import save_manifest

detect = json.loads(Path('graphify-out/.graphify_detect.json').read_text(encoding='utf-8'))
save_manifest(detect.get('all_files') or detect['files'], root='.')

extract = json.loads(Path('graphify-out/.graphify_extract.json').read_text(encoding='utf-8'))
inp, out = extract.get('input_tokens', 0), extract.get('output_tokens', 0)

cost_path = Path('graphify-out/cost.json')
cost = json.loads(cost_path.read_text(encoding='utf-8')) if cost_path.exists() else {'runs': [], 'total_input_tokens': 0, 'total_output_tokens': 0}
cost['runs'].append({'date': datetime.now(timezone.utc).isoformat(), 'input_tokens': inp, 'output_tokens': out, 'files': detect.get('total_files', 0)})
cost['total_input_tokens'] += inp
cost['total_output_tokens'] += out
cost_path.write_text(json.dumps(cost, indent=2, ensure_ascii=False), encoding='utf-8')
print(f'Esta rodada: {inp:,} tokens de entrada, {out:,} de saída')
"
```

```bash
rm -f graphify-out/.graphify_detect.json graphify-out/.graphify_extract.json \
      graphify-out/.graphify_ast.json graphify-out/.graphify_semantic.json \
      graphify-out/.graphify_semantic_new.json graphify-out/.graphify_cached.json \
      graphify-out/.graphify_uncached.txt graphify-out/.graphify_analysis.json \
      graphify-out/.graphify_incremental.json graphify-out/.graphify_old.json
find graphify-out -maxdepth 1 -name '.graphify_chunk_*.json' -delete 2>/dev/null
```

---

## Fase 4 — Portões, só do que VOCÊ escreveu

O código já passou pelos portões da `push` e já está no remoto sendo verificado
pelo CI. Aqui você só precisa provar que **a doc que você acabou de escrever** não
derruba nada:

```bash
npm run check         # Biome lint + format com fix — `.md` mal formatado derruba o CI
npm run fatos         # os blocos ```fato``` que você escreveu ou mexeu
```

⛔ **Não rode `npx tsc --noEmit` nem `npm run test` "por garantia"** enquanto o CI
está rodando o mesmo código: gasta relógio e, pior, um vermelho aqui vai te fazer
diagnosticar duas vezes a mesma coisa. **Se o CI ficar vermelho, quem manda é a
`push`** — ela para, e esta skill para junto, sem commitar.

⚠️ **Escreveu bloco `fato` novo?** Ele roda no CI. Um `esperado` errado derruba a
`main` no push SEGUINTE, quando ninguém vai lembrar de onde veio.

---

## Fase 5 — Commitar a doc — e NÃO pushar

⛔⛔ **Este commit é SÓ de doc e grafo.** O trabalho já subiu. Se aparecer código
no que você vai commitar, **pare**: ou é trabalho de outra sessão que entrou na
mesa, ou você editou algo que não devia.

### ⛔⛔ O índice do git é COMPARTILHADO com outras sessões de IA

Outras sessões e worktrees usam o mesmo índice. Um `git add -A` seu leva junto o
trabalho pela metade de outra sessão — já aconteceu aqui.

| ⛔ NUNCA | ✅ Sempre |
|---|---|
| `git add -A` | `git add -- <caminho1> <caminho2>` |
| `git add .` | pathspec explícito, arquivo por arquivo |
| `git commit -a` | `git commit -F <arquivo> -- <caminhos>` |

**Confira o que está staged ANTES do commit:**

```bash
git diff --cached --name-only
```

Se aparecer arquivo que não é seu, **pare e tire do índice** (`git rm --cached`
não serve; use `git reset HEAD -- <arquivo>`, que só mexe no índice e **não toca
na árvore de trabalho**).

⛔ **Nunca use comando que reescreve a árvore de trabalho** pra "limpar" o índice
— o hook `git-que-apaga-arvore.mjs` barra, e ele está certo: em 20/08 um comando
desses levou 152 arquivos de seis frentes que ninguém tinha commitado.

**O commit** — só os `CLAUDE.md` e docs que você editou:

```bash
GIT_LITERAL_PATHSPECS=1 git commit -F <arquivo-de-mensagem> -- <caminho1> <caminho2>
```

- `GIT_LITERAL_PATHSPECS=1` porque este repo tem caminho com colchete
  (`app/[slug]/...`) — sem isso o git trata `[slug]` como glob e
  o arquivo **não entra**, calado.
- `-F <arquivo>` (mensagem num arquivo temporário, no scratchpad) em vez de `-m`
  com aspas — mensagem multi-linha em PT-BR com acento e crase quebra no shell.

**Mensagem:** PT-BR, prefixo `docs(<módulos>):`, e o corpo diz **o que a doc passou
a explicar**, com o intervalo que a originou. Ex.:
`docs(modulo-a,modulo-b): o porquê da decisão X — reconcilia 7448f228..a1b2c3d4`

### ⛔ NUNCA `--no-verify`

O `pre-commit` hoje é **só Biome + gitleaks** (varredura de segredo) — e
`--no-verify` desliga os dois. Biome reclamou? `npm run check`. Gitleaks apitou?
Isso é A LINHA: **para e devolve pro dono**.

### ⛔⛔ NÃO pushe este commit

**É o desenho, não esquecimento.** O commit de doc fica local e sobe **no próximo
push**, junto com o trabalho seguinte. Pushar aqui dispara um segundo CI em cima
de um `.md`, gastando 10 minutos de fila pra provar que um texto não quebra build.

⛔ **Não commite `graphify-out/`.** O grafo é local.

---

## Fase 6 — Veredito (devolvido pra `push`, que fala com o dono)

| Situação | O que dizer |
|---|---|
| Reconciliou e commitou | **"Doc e grafo em dia."** O hash, os módulos cuja doc mudou (e **o que ela passou a explicar**), o que o grafo re-extraiu (nós antes → depois, tokens), e **"sobe no próximo push"** |
| O lote não pedia doc | **"Nada a reconciliar."** O intervalo conferido e por que saiu limpo (só cosmético / só teste / faixa isenta) |
| Parou por não saber o porquê | **"Não commitei a doc — preciso que você me diga X."** A pergunta específica, não "me explica o módulo" |
| Parou por encolhimento do grafo em arquivo alheio | **"Não commitei a doc."** Quais arquivos perderam nó sem terem sido tocados; a saída é rebuild completo, **nunca** `force` |
| O CI ficou vermelho no meio | **"Parei a reconciliação."** O CI vermelho é assunto da `push`; a doc fica pra próxima rodada, e nada foi commitado |

⛔ **Quando você para, a doc fica solta no worktree** — diga isso, pra ninguém
achar que ficou salva em algum lugar.

Não diga "atualizei a doc" se só passou o texto a limpo. Diga **o que** a doc
passou a explicar que antes não explicava.

## ⛔⛔ Riscos e limites — o preço aceito deste desenho

| O que sumiu | Consequência |
|---|---|
| O portão do `pre-commit` que barrava commit sem doc | Ninguém mais cobra a doc mecanicamente. **Quem cobra é você** |
| O `graphify update` automático no hook | Se esta skill não escrever no grafo, **ninguém escreve** |
| A doc entrando no MESMO commit do código | Ela entra **um push depois**. Quem ler o remoto entre os dois vê código na frente da doc — ⛒ **e o dono aceitou isso com todas as letras em 31/08: _"ngm usa o remoto ainda. o que vale é o que tá em desenvolvimento na maquina."_** A doc que importa é a do worktree, e essa fica em dia na mesma hora |

⛔ **Isso não é defeito — é a consequência aceita da decisão do dono.** A garantia
agora é **comportamental, não mecânica**. Não existe segunda chance vindo de outro
lugar.

## O que esta skill NÃO faz

- **Não commita código.** Só doc e grafo. Código é assunto do dono.
- **Não pusha.** O commit dela pega carona no próximo push.
- **Não é porta de commit.** `/commit` não existe mais neste repositório.
- **Não vai de commit em commit.** Uma rodada, o lote inteiro.
- **Não escreve um diário do `git log` no `CLAUDE.md`.** Estado final + porquê.
- **Não escreve código** pra passar num portão (ver A LINHA).
- **Não inventa justificativa de negócio.** Pergunta.
- **Não commita o que não é dela.** Pathspec explícito, sempre.
- **Não commita `graphify-out/`.** O grafo é local.
- **Não usa `force` na guarda de encolhimento** sem diagnóstico que prove que a
  perda veio só dos arquivos do lote.
