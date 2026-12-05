---
name: pre-push
description: Invocada SOMENTE pelo comando /pre-push ou pela skill `sdd`. Roda UMA vez, sobre tudo que está commitado e ainda não pushado, o que o CI roda depois; localiza cada vermelho, devolve à sessão que commitou aquilo, e só libera o push quando tudo fecha. Sem narração.
---

# /pre-push — o portão do push, uma rodada para a mesa inteira

⛔⛔ **Ela roda UMA VEZ, sobre o que já está COMMITADO e ainda não foi pushado.**
Lugar dela, ordem do dono (16/09/2026):

```
1. cada frente: implantação + revisão + correções
2. cada frente: /code-review + correções
3. cada frente COMMITA o seu pedaço          ← rápido, sem rodar nada pesado
4. UMA sessão roda /pre-push sobre a leva     ← AQUI
5. push
```

⛒ **Por que não é mais uma rodada por frente.** Foi o desenho original e ele não
sobrevive à aritmética: com 4 frentes na mesma máquina, "cada uma roda a sua"
vira 4 rodadas completas. Serializadas, são ~80 minutos de fila; ⛔ **em
paralelo, a máquina trava** — medido em 16/09/2026 num Mac de 16 GB: dois
`tsc --noEmit` do mesmo projeto ao mesmo tempo somaram 1,4 GB, e nem eram builds.
⛒ Uma rodada para a leva inteira custa o tempo de **uma**.

⛒ **E o que se perdia ao juntar as frentes — "de quem é este vermelho?" — o git
responde de graça, desde que cada frente tenha commitado o seu pedaço.** Um
commit tem autor, escopo e mensagem; `git log -S` aponta a linha para o commit
que a escreveu. Era exatamente essa resposta que faltava quando tudo vivia solto
no disco compartilhado.

⚠️ **O preço, declarado:** o defeito entra no histórico local antes de alguém
vê-lo. Desfazer é um commit a mais — e ⛒ **ele nunca chega ao remoto**, que é o
que importa.

## Por que ela existe — o defeito medido que a criou

Revisão **lê**; o CI **executa**. Um conserto dentro de um módulo quebrou um
teste de **outro** módulo, que ninguém tinha motivo de rodar: o commit saiu
limpo, passou por revisão adversarial e por `/code-review`, e o vermelho só
apareceu no push, ~21 minutos depois.

⛒ **Nenhuma quantidade de leitura pega isso.** Revisor não roda a casa toda, e
não deve — o que falta não é olho, é EXECUÇÃO.

⛔ **Ela não substitui revisão nenhuma, e é CORRETIVA por natureza:** pega o
defeito no fim da esteira, não impede que ele nasça. Quem impede que nasça é o
que acontece durante a implantação.

## ⛔ Sem narração

Ordem do dono: *"a skill avalia se tem erro que vai degradar o push, lista todos
os erros e corrige. Sem narração ou explicações."*

Não anuncie fases, não descreva o que vai rodar, não conte o que rodou. A única
saída é o relatório da Fase 6, mais as mensagens que você manda às outras
sessões. Enquanto ela trabalha, silêncio.

---

## Fase 0 — descobrir o que o CI DESTE repositório roda

⛔ **A skill é global. Ela não sabe nada sobre este projeto até medir.** Não
presuma `npm`, não presuma `pytest`, não invente comando.

A fonte da verdade é, nesta ordem:

```bash
ls .github/workflows/ .gitlab-ci.yml .circleci/ 2>/dev/null
cat .github/workflows/*.yml 2>/dev/null          # ⬅ os comandos REAIS, um a um
cat package.json 2>/dev/null                      # ou Makefile / pyproject.toml / cargo.toml
ls CLAUDE.md AGENTS.md .cursorrules 2>/dev/null   # regras que proíbem rodar algo
```

⛒ **O que vale é o comando escrito no workflow, não o que o `package.json`
sugere.** Já houve repositório em que o CI roda `npm run test -- --shard=1/2` e
rodar `npm run test` local não reproduz o mesmo conjunto.

| Situação | O que fazer |
|---|---|
| O projeto não tem CI | rode o que o `CLAUDE.md`/`package.json` define, e diga que **não há CI pra espelhar** |
| O projeto PROÍBE rodar um portão local (RAM, custo, credencial) | ⛔ **não rode, e não finja.** Entra no relatório como *"não rodado, por regra do projeto: <motivo>"* — pendência declarada, nunca item verde |
| Um portão precisa de serviço externo que não está de pé | suba se o projeto documenta como; senão, declare não rodado |

⛔⛔ **Descubra também os gatilhos:** um workflow que só roda quando certos
caminhos mudam tem uma lista de `paths`. Código protegido por uma prova que
**nenhum gatilho dispara** é prova que não existe — e isso é achado, não detalhe.

## Fase 1 — o ALVO: a leva commitada e não pushada

```bash
git fetch origin -q
git log --oneline @{u}..HEAD          # ⬅ ESTE é o alvo
git status --short                    # o que ficou solto (NÃO é o alvo)
```

⛒ **O alvo é o intervalo `@{u}..HEAD`.** O que está solto no disco não entra: é
trabalho em andamento de quem ainda está digitando, e julgá-lo produz vermelho
de ninguém.

| O que você achar | O que fazer |
|---|---|
| O intervalo está vazio | não há o que fazer: diga isso e pare |
| Há trabalho solto no disco | ⛒ **diga quais arquivos** no relatório, para o dono saber que aquilo não foi verificado |
| Um commit do intervalo é de outra frente | ⛒ normal e esperado — a leva é da mesa |

⚠️ **Rode sobre uma cópia limpa do `HEAD`**, não sobre a árvore compartilhada:

```bash
git worktree add --detach <dir-isolado> HEAD
```

⛒ Sem isso, o trabalho solto das outras sessões entra na rodada por acidente, e
você volta ao problema que este desenho resolve. ⛔ Em projeto com dependências
instaladas, ligue-as à cópia do jeito que o projeto aceita — um atalho de pasta
pode ser recusado pela ferramenta de build.

## ⛔⛔ Fase 2 — a máquina é de todo mundo: olhe antes de disparar

⛒ **Medido em 16/09/2026:** uma sessão rodou esta skill e o Mac do dono (16 GB)
entrou em pico — dois `tsc --noEmit` do mesmo projeto ao mesmo tempo, 767 MB e
597 MB, mais o servidor de desenvolvimento no ar. ⛒ Em outras ocasiões o pico
**matou sessões no meio**, e o que estava na árvore compartilhada sem commit
ficou órfão.

⛔ **Meça o que já está rodando. Não pergunte "posso?", olhe:**

```bash
ps aux | grep -E "tsc|vitest|jest|pytest|cargo|next-server" | grep -v grep
```

| O que encontrar | O que fazer |
|---|---|
| Nada pesado | ⛒ pode disparar |
| Typecheck ou suíte do mesmo projeto | ⛔ **espere.** Duas rodadas juntas é o que estoura |
| Outra sessão rodando ESTA skill | ⛔ espere — e diga ao dono que já há uma rodando |
| Servidor de desenvolvimento no ar | siga, mas conte com ele: sozinho já pesa centenas de MB |

⛒ **Avise a mesa** que vai começar e avise quando terminar. Uma linha basta — é o
que permite às outras não dispararem por cima. ⛔ Não peça permissão: informe.

## Fase 3 — rodar, e rodar só uma vez

- Portões **baratos primeiro** (formatação, tipos): falham em segundos e evitam
  gastar 20 minutos para descobrir uma vírgula.
- Depois a suíte **inteira** — ⛔ não a do módulo tocado: o defeito que esta skill
  existe para pegar está FORA dele.
- **Leia quantos testes PULARAM** e reporte junto com os que passaram. Teste que
  pulou não passou.
- Em segundo plano: o tempo é da máquina, não do dono. Não fique olhando.

⛔⛔ **A cópia isolada separa os ARQUIVOS, não os RECURSOS COMPARTILHADOS.** Se a
suíte escreve num banco, numa fila ou num diretório de artefatos, duas rodadas
continuam se atropelando lá. Uma por vez nesse trecho; se rodou junto mesmo
assim, ⛔ o vermelho dessa parte **não vale como veredito** — reporte como
interferência e não conserte nada com base nele.

## Fase 4 — localizar o dono de cada vermelho

Para cada falha, nesta ordem:

```bash
git log -S '<a linha que quebrou>' --oneline @{u}..HEAD   # quem escreveu isto
git log --format='%h %an %s' -1 <commit>                  # autor e assunto
git show --stat <commit>                                  # o escopo dele
```

⛒ **Se a busca por linha não resolver, bissecione o intervalo** — são poucos
commits, e cada passo é uma rodada só do teste que falhou, não da suíte inteira.

### ⛔⛔ "Rodei de novo e passou" NÃO é diagnóstico

⛒ É assim que bug de verdade vira "ah, é instável" e chega em produção. Para
chamar uma falha de sorteio, você precisa da **CAUSA**, nomeada:

- ✅ *"o valor comparado é sorteado e tem N% de chance de colidir — a mensagem de
  erro mostra a colisão"* → o conserto é tornar a asserção determinística, nunca
  rodar de novo.
- ✅ *"duas sessões escrevem no mesmo banco; passa isolado e falha em conjunto, e
  a linha que falta é a que a outra apagou"* → interferência de ambiente.
- ⛔ *"passou na segunda tentativa"* → **não é causa.** Continua defeito.

### A classificação

| Classe | Como se reconhece |
|---|---|
| **Da leva** | a linha que quebrou entrou num commit de `@{u}..HEAD` |
| **Herdado** | já estava vermelho em `@{u}` — confira rodando o mesmo teste lá |
| **Frágil** | causa de sorteio provada e nomeada |
| **Ambiente** | recurso compartilhado, provado |

## Fase 5 — devolver a quem tem o contexto

⛒ **Quem commitou aquilo sabe por que fez.** Você não. Devolver é mais rápido e
mais seguro que consertar por fora.

```bash
# descubra quem está vivo na máquina
ListAgents
```

| Situação | O que fazer |
|---|---|
| A sessão dona do commit está viva | **mande a ela**: o teste que caiu, a saída literal, o commit, e o comando exato para reproduzir. Peça que **corrija E COMMITE**, e que **avise de volta** |
| A sessão morreu, ou não responde | você conserta — e ⛒ **declara no relatório** que mexeu em frente alheia sem o contexto dela |
| Vermelho herdado (já estava em `@{u}`) | ⛔ não é da leva: reporte e não conserte |
| Frágil ou ambiente | reporte com a causa; conserto de teste frágil vai para a sessão dona dele |

⛔ **O conserto TEM que virar commit.** Conserto que fica no disco não é visto
pela rodada seguinte, e o ciclo trava sem ninguém entender por quê.

⛔ **Peça o aviso de volta explicitamente.** Sem isso o push fica esperando um
retorno que ninguém sabe que deve dar.

### Fase 5b — a segunda rodada é CURTA

⛒ Quando os consertos voltarem, ⛔ **não rode a casa toda de novo**: rode
primeiro **só o que estava vermelho**. 20 minutos viram 2. A rodada completa
acontece **uma vez**, no fim, quando nada mais está vermelho — e é ela que
libera o push.

### ⛔ A LINHA — o que esta skill JAMAIS faz para ficar verde

- não enfraquece asserção, não aumenta prazo para calar falha, não marca teste
  como pulado, não adiciona segredo a lista de exceção
- não usa `--no-verify`, não usa `--force`
- não apaga teste alheio
- ⛔ não conserta código de outra frente **calado**

⛒ A única forma de uma skill "vencer" um teste vermelho é enfraquecer o teste. Se
você se pegar editando a asserção para ela aceitar o que o código faz, **pare**:
é o defeito entrando pela porta da frente.

## Fase 6 — o relatório (a ÚNICA saída)

| Portão | Resultado | Observação |
|---|---|---|
| <comando exato do CI> | verde / vermelho / **não rodado** | quantos passaram, quantos **pularam** |

E uma linha por vermelho:

| Erro | Commit / autor | Classe | Para quem foi | Estado |
|---|---|---|---|---|
| arquivo + asserção | `abc1234` / frente X | da leva / herdado / frágil / ambiente | sessão Y / consertei eu | corrigido e commitado / aguardando / reportado |

Feche com **uma** das frases, literal:

- **"Pode pushar."** — todo portão que este projeto permite rodar está verde.
- **"Pode pushar, com pendência declarada: <o quê>."** — verde no que rodou, e o
  que não rodou está nomeado.
- **"Não pushe ainda."** — sobrou vermelho, e o relatório diz qual e com quem está.

⛔ Nunca diga "pode pushar" tendo pulado um portão sem dizer qual.
