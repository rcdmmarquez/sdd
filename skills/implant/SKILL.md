---
name: implant
description: Invocada SOMENTE pelo comando /implant ou pela skill `sdd` — não dispare sozinha. É o 3º passo do fluxo (/spec → /plan → /implant): recebe um PLANO já escrito e o executa fase a fase — implementadores Sonnet (até 3 em paralelo) → portões → checagem CI + banco do zero → UMA rodada de review adversarial multi-agente Opus por dimensão (+ tester na mesma janela) → o próprio Opus corrige todos os achados → avança pra próxima fase, fim de loop. No fim, um segundo e último review adversarial sobre a implantação INTEIRA. Não escreve spec nem plano; se faltarem, para e manda rodar /spec e /plan.
---

# /implant — executar o plano em loop até evidência

**Posição no fluxo:** `/spec` → `/plan` → **`/implant`** → `/code-review` → commit → push.

⛔⛔ **Esta skill vem do pacote `sdd` (`~/.claude/sdd`)** (instalado no nível do usuário), não de um repositório. Ela vale
em qualquer projeto — e por isso **não presume nenhum comando, nenhuma pasta e nenhum arquivo de
doc**. Quem descobre isso é a Fase 0, abaixo, medindo o projeto onde ela foi invocada.

## ⛔ FASE 0 — medir o projeto ANTES de qualquer coisa (30 segundos)

Nada nesta skill roda antes disto. Descubra, **medindo**, e escreva o resultado no relatório de
abertura ao dono:

| O que descobrir | Como | Se não existir |
|---|---|---|
| **As instruções do projeto** | `ls CLAUDE.md AGENTS.md .cursorrules 2>/dev/null`, e leia o que achar | siga só esta skill |
| **Os PORTÕES** — os comandos que dizem "não quebrei nada" | leia os `scripts` do `package.json` (ou `Makefile`, `justfile`, `pyproject.toml`, `cargo`); o `CLAUDE.md` costuma nomeá-los | ⛔ **pergunte ao dono qual é o portão.** Não invente comando, e não declare nada verde sem um |
| **Onde moram SPEC e plano** | o `CLAUDE.md`, senão `ls docs/specs docs/plans` | pergunte ao dono onde ele quer |
| **Onde mora o registro de progresso** | idem | use `docs/handover/progresso-<frente>.md` e diga que escolheu isso |
| **Se o projeto tem suíte de testes e como ela roda** | `npm test`/`pytest`/`cargo test`… + leia quantos **pulam** | sem suíte, toda prova vira execução manual declarada |
| **Se os agentes de papel estão disponíveis** | vêm do pacote `sdd` (`~/.claude/sdd`): `implementador`, `revisor`, `tester` | pare: sem eles o loop não existe — rode `~/.claude/sdd/instalar.sh` |

⛒ **Exemplo real, do projeto onde esta skill nasceu (projeto de origem):** portões focais são
`npx tsc --noEmit`, `npm run check`, os testes do módulo e `npm run fatos`; integração é
`npm run test` + `npm run build` + `o advisor de segurança do banco` se tocou banco; spec em
`docs/specs/AAAA-MM-DD-<frente>-design.md`, plano em `docs/plans/`, progresso em
`docs/handover/<NN-modulo>/progresso-<frente>.md`. ⛔ **Isso é EXEMPLO, não default** — em outro
projeto, medir a Fase 0 e usar o que ela devolveu.

⛒ Onde este arquivo escrever um comando concreto (`npx tsc --noEmit`, `npm run check`, `npm run
fatos`, `npm run test`, `npm run build`), leia **"o portão equivalente que a Fase 0 encontrou"**.

## ⛔ Pré-condição — sem isto, /implant não começa

| Precisa existir | Onde | Se não existir |
|---|---|---|
| **SPEC** com lista de asserções verificáveis | onde a Fase 0 achou (no projeto de origem: `docs/specs/AAAA-MM-DD-<frente>-design.md`) | pare: "rode `/spec` primeiro" |
| **Plano** em lotes por risco, com brief por lote e prova declarada por asserção | onde a Fase 0 achou (no projeto de origem: `docs/plans/AAAA-MM-DD-<frente>.md`) | pare: "rode `/plan` primeiro" |
| **Bloco `goal`** no topo do plano | primeira seção do plano | pare: "o plano não declara o GOAL — rode `/plan`". ⛔ **Não escreva o GOAL você mesmo**: goal inventado pelo executor é exatamente a deriva que ele existe pra impedir |

Se o dono passou o nome da frente, ache os dois por `ls docs/specs docs/plans`. Se passou o caminho,
use-o. Se o plano existe mas **não tem prova declarada por asserção**, devolva ao `/plan` — não complete por conta própria; o plano é do passo 2.

## ⛔ O GOAL — a âncora que o loop persegue até fechar

O plano abre com **um** bloco `goal`, escrito pelo `/plan`. Ele é a frase que o loop persegue e a
régua contra a qual toda rodada é medida. Formato, exatamente três linhas:

```goal
resultado: <UMA frase, no observável — o que passa a ser POSSÍVEL FAZER quando isto fechar>
pronto quando: <a evidência ÚNICA que fecha — qual asserção da SPEC, com guarda verde ou tela usada>
⛔ NÃO é este goal: <o vizinho tentador, nomeado — o que fica de fora mesmo parecendo natural>
```

⛔ **`resultado` é escrito no que a PESSOA passa a conseguir fazer, nunca no que vai ser codado.**
"o cliente agenda pelo site e o horário some da agenda na hora" é goal;
"implementar a tabela `bookings` e a rota pública" é lista de tarefa disfarçada de goal — e lista
de tarefa não detecta deriva, porque toda tarefa a mais parece progresso.

⛔ **A terceira linha é a que faz o bloco funcionar.** Sem ela o loop não tem como distinguir
"trabalho que falta" de "trabalho que apareceu no caminho": as duas coisas se parecem por dentro, e é
por isso que a deriva não dói enquanto acontece.

**Como o GOAL entra no loop:**

| Momento | O que fazer com o GOAL |
|---|---|
| Passo 0, ao anunciar ao dono | leia o bloco em voz alta no relatório, junto com o número de lotes |
| Antes de abrir cada lote | uma frase: **em que este lote aproxima o `resultado`**. Não soube responder → o lote não é deste goal: pare e devolva ao dono |
| Achado de Revisor ou Tester | conserta igual — achado não vira escopo novo. Se o conserto exige coisa fora do `resultado`, é pergunta ao dono |
| "apareceu algo que dá pra fazer junto" | ⛔ bate na terceira linha do bloco. Se está lá, não faz. Se não está lá mas também não serve ao `resultado`, **anote no progresso e siga** — não implemente |
| Encerrar | ⛔ **só fecha pelo `pronto quando`**, com a evidência colada. Todos os lotes verdes e o `pronto quando` não demonstrado = **não está pronto**, e o relatório diz isso com essas palavras |

⛔ **O GOAL não muda no meio do `/implant`.** Se a execução mostrar que ele estava errado, isso é
informação boa e é **pergunta ao dono** — quem reescreve o goal é o `/plan`, numa rodada nova. Goal
que se reescreve sozinho durante a execução sempre termina descrevendo o que já foi feito.

## O que /implant faz — e só isso

Executa o plano. Não redesenha, não amplia escopo, não escreve SPEC. Se durante os lotes aparecer
algo que a SPEC não cobre, isso vira **pergunta ao dono** ("a SPEC não diz X — decide?") ou vira
**asserção nova na SPEC** aprovada por ele — nunca implementação silenciosa.

## Papéis → o que é neste harness

| Papel | Quem | Como |
|---|---|---|
| **Dono** | o usuário | decide produto, autoriza efeito externo e migration destrutiva, valida no navegador |
| **Orquestrador** | **você**, nesta sessão, em **Opus** | lê spec + plano, dispara as fatias, roda portões, dispara o review adversarial, **corrige os achados com a própria mão**, mantém progresso, encerra |
| **Implementador** | `Agent(subagent_type:'implementador')` — `agents/implementador.md` do pacote sdd (`~/.claude/sdd`), **Sonnet** | um brief por chamada; implementa, provas mutantes, portões focais, **limitações**. Até **3 em paralelo** |
| **Revisor** | `Agent(subagent_type:'revisor')` — `agents/revisor.md` do pacote sdd (`~/.claude/sdd`), **Opus, sem Edit/Write** | recebe SPEC + diff + testes + **uma dimensão**, nunca a defesa; tenta refutar; achados com reprodução |
| **Tester** | `Agent(subagent_type:'tester')` — `agents/tester.md` do pacote sdd (`~/.claude/sdd`), **sem Edit/Write, com navegador** | **usa a tela** sob UMA perspectiva; recebe SPEC + URL + credencial, nunca o diff; achados com passos + screenshot |

### ⛔⛔ A ORDEM DO LOOP — palavras do dono (04/09/2026). NÃO parafraseie

Ele mudou o loop depois de medir o desfecho do anterior: um loop rodou até "tudo certo" na visão
dele, o dono rodou `/code-review` e **achou uma penca de erros e bugs**. Palavras dele:

> "os loops rodam com implementação > revisão > correção > revisão > correção... o loop tá
> demorando horrores para avançar porque fica catando pelo em ovo e coisa que nem faz sentido ficar
> alinhando. Resultado: demora pra porra, gasta muito e o ganho deve ser coisa de 0 a 1%"
>
> "Quero que a nova ordem seja: 1. Implementar sonnet5. Sempre que possível (se for fácil e nao
> houver risco), usar multiagent. no máximo 3 multiagents. 2. Ao finalizar a implementação, quero
> /code-review multi-agent opus5 com analise adversarial do que o sonnet5 implementou. 3. o próprio
> OPUS5 corrige todos os achados. 4. Avança para a próxima fase = fim de loop."
>
> "Ao finalizar todas as frentes, rodaremos /code-review DE NOVO, mas em tudo."

⛔ **O que isso REVOGA, explicitamente:**

| Regra antiga | Estado |
|---|---|
| "Revisor reprova → volta pro Implementador → Revisor revisa o lote inteiro de novo, até APROVADO" | ⛔ **MORTA.** É **uma** rodada de revisão por fase. `REPROVADO` não reabre revisão — os achados são corrigidos e a fase avança |
| "Implementador e Revisor rodam os DOIS em Sonnet" (ordem de 20/08) | ⛔ **MORTA.** Implementador em **Sonnet**, Revisor em **Opus** — e medido em 04/09 os dois arquivos de papel estavam em `model: opus`, ou seja a regra antiga nem estava valendo |
| "Você NÃO implementa" | ⛔ **MORTA para o passo de correção.** Quem corrige os achados do review é **você, o Opus desta sessão**, com o contexto inteiro da frente na mão. Continua valendo pra escrever o lote do zero: isso é do Implementador |
| Testers em loop próprio ("não passou → conserta → testers de novo") | ⛔ **MORTA.** Tester roda **junto** com o review adversarial, na mesma janela, e o achado dele entra no MESMO pacote de correção. Sem rodada dedicada |

### ⛒ O risco de tirar a segunda rodada, e os quatro mecanismos que o derrubam

⛔ **O risco:** quem corrige um achado escreve o conserto com a **forma do mutante de quem o achou**
— fecha o ataque dele e reabre o do vizinho. Sem segunda rodada de revisão, ninguém veria.

⛒ **A defesa não é opinião de agente — é execução, e por isso custa ~zero token:**

| # | Mecanismo | Por que derruba o risco |
|---|---|---|
| **1** | ⛔ **A guarda vem ANTES do conserto** (Prove-It, `CLAUDE.md`). Todo achado crítico/importante vira primeiro um teste que **falha agora**, com o vermelho colado; só então o conserto | ⛒ O conserto passa a ser medido pelo **mutante do revisor**, não pelo meu. Sem isso, "corrigi" é opinião |
| **2** | ⛔ **O revisor entrega o DEFEITO e a GUARDA, nunca a solução** (`agents/revisor.md` do pacote sdd (`~/.claude/sdd`)) | ⛒ É o que impede o conserto de herdar a forma do ataque dele. "Basta trocar X por Y" é o sinal — se aparecer no relatório do revisor, **ignore a sugestão** e escreva a guarda |
| **3** | ⛒ **A suíte da frente ACUMULA e roda inteira a cada fase** — não só as guardas do módulo tocado: todas as guardas criadas nas fases anteriores desta frente | ⛒ **É isto que pega o vizinho reaberto**, e pega em segundos. Reabrir um defeito já consertado deixa de ser invisível: fica vermelho |
| **4** | ⛒ **Achado fechado sem guarda NÃO é achado fechado** | Ou vira guarda, ou entra **nomeado** no bloco 3 do progresso (`O que NÃO foi validado`). ⛔ Não existe terceira opção — foi assim que o loop antigo chegou em "tudo certo" com bug dentro |

⛒ **Onde isso muda o passo 1e:** a ordem é **guarda vermelha → conserto → guarda verde → suíte
acumulada da frente verde**. Colar o vermelho antes e o verde depois é a prova; "consertei" sem os
dois não conta.

### ⛒ O placar de calibração — a única forma de saber se este desenho funciona

⛔ Ninguém mediu **por que** o loop antigo entregou "tudo certo" com bug dentro; a suspeita
(revisor por lote não enxerga a costura entre lotes) é **inferida**, e inferido não vira decisão.
Então o `/implant` **mede**, de graça, uma linha no progresso ao fim da frente:

```
placar: <N> achados crítico/importante no review FINAL — destes, <M> estavam dentro de uma fase
        que o review DA FASE já tinha revisado (= escaparam), <N−M> só existiam na costura entre fases.
```

⛒ `M` alto em duas frentes seguidas = o review por fase está fraco e o desenho precisa mudar (mais
dimensões, ou diff maior por revisor). `M` perto de zero = ⛒ o review por fase está fazendo o
trabalho, e o custo de rodada extra seria desperdício — que é exatamente a hipótese do dono, agora
com número em vez de sensação.

⛔⛔ **NUNCA passe `model:` na chamada do `Agent`.** O parâmetro **sobrepõe** o `model:` do arquivo
do papel. Quem decide o modelo é `agents/*.md` do pacote sdd (`~/.claude/sdd`) — trocar lá é decisão do dono.

## O loop — UMA rodada de revisão por fase

```
0. LER        spec + plano. Anunciar ao dono: o bloco `goal` inteiro, N fases,
              o que o plano declara como "sem prova neste ambiente".

1. FASE n  (uma fase = um lote do plano, ou os lotes que fecham juntos)

   a. ÂNCORA         uma frase: em que esta fase aproxima o `resultado` do goal. Não soube → pare.

   b. IMPLEMENTAR    Agent(subagent_type:'implementador') ← brief do plano.
                     ⛒ Até **3 em paralelo**, numa mensagem só, SÓ quando as fatias são
                     independentes: arquivos disjuntos, sem migration, sem tocar o mesmo mecanismo.
                     ⛔ Uma só (sequencial) quando houver banco, dinheiro, auth, fila, RLS, ou dois
                     briefs que editam o mesmo arquivo — paralelo aí gera conflito de mesa, que
                     custa mais do que economiza.
                     Cada um devolve: arquivos · contrato ✅/❌ com evidência · provas mutantes ·
                     LIMITAÇÕES.

   c. PORTÕES        VOCÊ roda, não confia: npx tsc --noEmit · npm run check · testes do módulo ·
                     npm run fatos. Cole a saída. Vermelho aqui você conserta AGORA — não manda
                     código quebrado pro review.

   c2. CI + BANCO    ⛔ **Ordem do dono (10/12/2026).** Execute
       DO ZERO       `~/.claude/sdd/referencias/checagem-ci-e-banco-do-zero.md` sobre os arquivos DESTA fase: cada passo de cada workflow do repositório — este diff o
                     deixaria vermelho? (formatação, partição do tsc, guardas de repositório, suíte
                     `-pg` fora da lista do workflow, migration que só aplica na produção, privilégio
                     do service_role, ordem de timestamp…). Cole a tabela do passo 4 de lá.
                     Vermelho = conserto AGORA, como em c. `não rodado`/`inferido por leitura` ficam
                     escritos assim e vão pro bloco 3 do progresso.

   d. REVIEW         **Uma rodada, multi-agente, adversarial, Opus, em PARALELO** — numa mensagem só:
      ADVERSARIAL    Agent(subagent_type:'revisor') × N, cada um com UMA dimensão, cegos entre si,
                     recebendo SPEC + plano + diff + testes, NUNCA a defesa do implementador.
                     As dimensões, por padrão (corte as que não se aplicam à fase):
                       1) correção, concorrência, caso de falha e retry
                       2) segurança, RLS, isolamento multi-tenant, vazamento de segredo
                       3) ⛒ contrato: a implementação atende a SPEC e o plano? o que ficou faltando?
                       4) qualidade das guardas: mutante que SOBREVIVE, guarda vazia, guarda muda
                     (CI e banco do zero NÃO são dimensão de revisor: já foram checados em c2.)
                     Se a fase mexeu em tela: Agent(subagent_type:'tester') vai JUNTO, na mesma
                     mensagem, com SPEC + URL + credencial autorizada — nunca o diff.
                     ⛔ Este é o `/code-review` DA FRENTE: ele confere código E se a implementação
                     atendeu plano+spec.

   e. CORRIGIR       ⛒ **VOCÊ, Opus, com o contexto inteiro.** Junte os achados dos N revisores +
                     do Tester num pacote só, ordene por severidade, e para cada crítico/importante:
                       e1) ⛔ **escreva a GUARDA primeiro e rode-a: ela TEM que ficar vermelha agora.**
                           Cole o vermelho. Guarda que já nasce verde não está medindo o achado —
                           reescreva-a (é guarda vazia; ver CLAUDE.md, "A guarda VAZIA").
                       e2) só então o conserto. ⛔ Se o revisor sugeriu uma solução, IGNORE-A e
                           escreva a sua olhando a guarda — a solução dele tem a forma do mutante dele.
                       e3) guarda verde, com a saída colada.
                     `menor` que é preferência de estilo: NÃO conserta, anota no progresso.
                     Achado que exige coisa fora do `resultado` do goal → pergunta ao dono.
                     Achado que dois revisores contradizem → você decide, MEDINDO, e escreve o porquê.
                     ⛔ Achado crítico/importante que você fechou SEM guarda entra nomeado no bloco 3
                     do progresso (`O que NÃO foi validado`). Não existe terceira opção.

   f. FECHAR A FASE  rode, nesta ordem: (1) as guardas novas desta fase, (2) ⛒ **a suíte ACUMULADA
                     da frente** — todas as guardas criadas nas fases anteriores desta frente, não
                     só as do módulo tocado (é isto que pega o vizinho reaberto), (3) os portões de c.
                     Verde → sobrescreve o progresso (com o `Próximo passo:` trocado pela 1ª ação da fase seguinte) e **avança pra próxima fase. Fim de loop.**
                     ⛔ Não abre segunda rodada de revisão na mesma fase.
                     ⛒ Vermelho na suíte acumulada NÃO é rodada nova de revisão: é conserto direto,
                     e a linha vermelha já diz qual mecanismo você reabriu.

2. INTEGRAR   npm run test (e LEIA quantos pularam) · npm run build (não com o dev no ar) ·
              o advisor de segurança do banco se tocou banco.
              ⛔ + a checagem CI + BANCO DO ZERO (mesmo arquivo de 1c2) sobre o diff INTEIRO da
              frente — a fase via só o pedaço dela; suíte -pg, migration e partição do tsc se
              cruzam entre fases. Se a frente tem migration, peça ao dono a aplicação da fila num
              banco vazio (é a única prova MEDIDA); sem o ok dele, escreva `inferido por leitura`.

3. REVIEW     ⛒ **O segundo e ÚLTIMO — sobre TODA a implantação, não sobre a última fase.**
   FINAL      Mesmo padrão: revisores Opus adversariais em paralelo, por dimensão, cegos entre si,
              recebendo o diff INTEIRO da frente (`git diff <commit-base>..`) + SPEC + plano.
              ⛒ Uma dimensão é EXCLUSIVA deste passo: **a costura entre fases** — o que nenhum
              review de fase podia enxergar porque estava do outro lado da fronteira do diff dele.
              Depois VOCÊ, Opus, corrige todos os achados com o mesmo critério de 1e.
              ⛒ Se o dono digitar "workflow" ou "ultracode", este passo pode rodar como Workflow
              (fan-out determinístico com verificação por achado) em vez de `Agent` em paralelo —
              ⛔ mas só com ele pedindo, porque Workflow custa muito mais.

4. ENCERRAR   só pelo `pronto quando` do goal, com a evidência COLADA. Escreva o **placar de
              calibração** no progresso (quantos achados do review final escaparam do review de fase). Todas as fases verdes e
              `pronto quando` não demonstrado = NÃO está pronto — diga com essas palavras.
              Porquê no CLAUDE.md do módulo. Spec/plano/progresso APAGADOS quando sobe.
```

⛔ **O que NÃO é motivo pra segunda rodada de revisão:** achado de estilo, nome de variável,
comentário, "podia estar mais bonito", alinhamento com um padrão que a SPEC não exige. ⛒ Foi disso
que o loop antigo morreu — e o custo real não é o token, é que o dono esperou horas por um ganho de
0 a 1% enquanto o defeito de verdade só apareceu no `/code-review` dele.

⛔ **O que É motivo pra parar e devolver ao dono, em qualquer ponto:** duas políticas de produto
legítimas · migration destrutiva · efeito externo novo · custo recorrente · segredo só dele · a SPEC
não cobre o caso. Problema técnico difícil continua NÃO sendo motivo.

## O passo TESTAR — agora dentro do review, não depois dele

O Tester roda **na mesma mensagem** dos revisores adversariais (passo 1d), quando a fase mexeu em
tela. Ele não tem loop próprio: o achado dele entra no mesmo pacote de correção do passo 1e.

| Precisa | Se faltar |
|---|---|
| dev server no ar (o da pasta; ⛔ não suba outro, e não suba sem o dono pedir) | peça ao dono |
| conta e credencial de teste **autorizadas pelo dono neste turno** | pergunte — não reutilize autorização de outra frente |
| a SPEC com as promessas da tela em forma de asserção | sem SPEC o Tester não tem roteiro |

⛔ Perspectiva **hostil** nunca aponta pra produção, nem pra canal de mensagem real (e-mail, SMS, telefone), nem pra conta
que não seja de teste. ⛔ Uma perspectiva por fase (a que a fase pede: leigo se é fluxo novo,
sem-credencial se é permissão/plano, hostil se é entrada pública) — não as quatro. O Tester **não**
substitui a inspeção visual do dono: ele a antecede, pra que o dono receba a tela já sem o óbvio.

## Registro de progresso — o único artefato que /implant cria, e é ele que passa a sessão adiante

o caminho que a Fase 0 definiu (no projeto de origem: `docs/handover/<NN-modulo>/progresso-<frente>.md`) — **um arquivo, sobrescrito**, nunca datado, nunca
append. Morre quando a frente sobe.

⛔ **Ele é também o handover.** Não existe "escrever o handover depois": sessão nova pega esta frente
por este arquivo, e frente que atravessa sessão sem ele volta do zero. Sete blocos, todos obrigatórios:

| Bloco | O que vai nele | Por que existe |
|---|---|---|
| **0. GOAL** | o bloco `goal` do plano, **copiado literal**, mais uma linha: quanto do `pronto quando` já está demonstrado | ⛔ sessão que retoma sem o goal recomeça perseguindo a lista de tarefa, e a lista sempre parece que está andando |
| **1. Estado** | data · último commit · a mesa (`git status -sb` + contagem) · banco (migrations pendentes) · produção tocada ou não | quem retoma precisa saber onde pisa antes de mexer |
| **2. Por lote** | status (só as categorias abaixo) + achados do Revisor e dos Testers: aberto / fechado com o teste / não-reproduzível | é o estado do loop |
| **3. ⛔ O que NÃO foi validado** | lista NOMEADA de portão que não rodou (build, browser, provedor real, suíte completa, advisors) | ⛔ **é o bloco mais importante do arquivo.** Doc que só conta vitória faz a sessão seguinte declarar pronto o que ninguém mediu |
| **4. Retomada exata** | primeira linha: **`Próximo passo:` UMA ação** (nasce do `## Próximo passo` do plano e é TROCADA a cada fase fechada); depois os COMANDOS, literais, por trilha — não a descrição deles | ⛔ sem o próximo passo, quem retoma depois de compactação ou de a máquina cair lê o estado inteiro e ainda não sabe o que fazer primeiro. Comando colável economiza a redescoberta inteira |
| **5. Armadilhas deste ambiente** | o que quebrou de um jeito que nenhum comando revela (`npm run types` truncou o arquivo; reset concorrente derrubou o PostgREST; o CLI falha em telemetria e isso NÃO é falha do banco) | não-derivável puro — é o que só quem apanhou sabe |
| **6. Autorizações vivas do dono** | o que ele já liberou pra homologação: número, conta, canal, volume, e as regras de uso | senão a sessão seguinte pede tudo de novo, ou pior, assume |
| **7. Regras da mesa** | se o worktree é compartilhado: o que NÃO reverter, de quem é cada arquivo | ⛔ `git checkout --`/`reset`/`clean` numa mesa compartilhada apaga trabalho de outra sessão |

⛔ Sem `- [ ]` como estado vivo. Estado = asserção da SPEC com guarda verde.

## ⛔ Verde de teste declara ONDE roda — senão é `inferido`, não `medido`

Um handover desta frente afirmou "PG 6/6" e "os testes cobrem ordem adversarial, late receipt…". Era
verdade — **e inútil**: medido, os três `*-pg.test.ts` se auto-pulam sem a URL do banco local, e
nenhum workflow do CI passava essa variável. O plpgsql da frente inteira nunca tinha rodado em portão
nenhum. Ninguém mentiu; a frase só não dizia **onde** aquele verde acontecia.

Toda vez que você escrever que um teste passou — no progresso, no relatório ao dono, num brief —
escreva junto **como ele roda**:

| Forma | Como escrever |
|---|---|
| roda no portão do CI | `verde no CI` |
| roda só com env/banco exportado à mão | `verde local com <VARIÁVEL>; NÃO roda em CI` ← isto é uma **pendência**, não uma prova |
| se auto-pula sem declarar | não é verde, é **guarda muda** — `tests/guardas-nao-mudas.test.ts` |

⛔ Contar teste que pulou como teste que passou é o defeito. Ao rodar a suíte, **leia o número de
`skipped`** e diga-o junto com o de `passed`.

## Status — o único vocabulário aceito

`concluído e revisado` · `implementado, aguardando revisão` · `em correção` · `bloqueado` ·
`não iniciado` · `dependência externa`. **"Feito" sem categoria não existe** — o hook
`feito-sem-portao.mjs` barra "pronto/feito" sem portão rodado.

## Quando parar e devolver ao dono

Duas políticas de produto legítimas · risco de perda de dado · migration destrutiva · destinatário
ou efeito externo novo · custo recorrente · segredo/config que só ele controla · **a SPEC não cobre
o caso**. Problema técnico difícil não é motivo — esgote teste, leitura, alternativa e Revisor antes.

## Sobrevivendo à compactação

SPEC, plano e progresso estão no repositório. Depois de compactar: **releia o bloco `goal`
primeiro** — ele é a primeira coisa que a compactação come e a última que você percebe que perdeu.
Depois o progresso — **a linha `Próximo passo:` do bloco 4 é por onde você recomeça** —, `git status -sb`
+ as guardas do módulo, e **continue do último estado registrado**. Não recomece; não declare pronto por não lembrar o que faltava.

## Não faça

- Não escreva SPEC nem plano — é `/spec` e `/plan`.
- Não commite nem pushe — o dono decide (commit à mão, e a skill `push`).
- ⛔ Não feche fase nem frente sem a checagem CI + banco do zero (1c2 e 2) colada.
- Não toque em arquivo que já estava modificado na mesa e não é da frente — pergunte de quem é.
- ⛔ Não abra segunda rodada de revisão na mesma fase. Uma rodada, corrige, avança.
- ⛔ Não escreva o lote você mesmo — isso é do Implementador. Você só escreve o **conserto** dos
  achados do review (e, no passo 1c, o conserto de portão vermelho).
- ⛔ Não escreva nem reescreva o bloco `goal` — ele é do `/plan`. Plano sem goal volta pro `/plan`.
- ⛔ Não feche a frente por "todos os lotes aprovados". Fecha pelo `pronto quando`, com evidência.
