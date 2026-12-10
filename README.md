# SDD — Spec-Driven Development para Claude Code

Diga o que quer construir. O `/sdd` conduz do zero até o ar: quebra em frentes, escreve a spec,
planeja, implanta, revisa, testa e sobe — parando só no que é decisão sua.

## Instalar (no terminal)

```
git clone https://github.com/rcdmmarquez/sdd ~/.claude/sdd && ~/.claude/sdd/instalar.sh
```

Liga as skills, comandos e agentes no nível do usuário **sem prefixo** (`/spec`, `/plan`, `/implant`,
`/push`, `/pre-push`, `/sdd`…). ⛔ Não é plugin de propósito: plugin força o nome `sdd:<skill>`.
Os hooks (`hooks/*.mjs`) entram à mão no `~/.claude/settings.json`: `pedido-de-implantacao.mjs` e
`code-review-ci-banco.mjs` em `UserPromptSubmit`, `feito-sem-portao.mjs` em `Stop`.
Precisa também de `/plugin install superpowers@claude-plugins-official` (brainstorming e TDD).
Atualizar depois: `git -C ~/.claude/sdd pull`.
Vale em qualquer projeto e em qualquer conta logada nesta máquina.

## Usar

```
/sdd quero construir um app de agendamento para clínicas
```

Retomar numa sessão nova: `/sdd continuar`.

| Fase | O que faz | Você aprova? |
|---|---|---|
| 0. Preparar | Lê o projeto (ou cria do zero), escolhe a stack, deixa os portões de verificação verdes | — |
| 1. Mapa | Quebra o objetivo em frentes que você consegue usar uma a uma | a ordem e o corte |
| 2. Cada frente | spec → plano → implantação (com revisão adversarial) → code review → testes → commit | só a spec |
| 3. Entrega | Roda o que o CI roda e sobe pro repositório | o push |

O estado fica em `docs/sdd/estado.md`.

## O fluxo

| Passo | Etapa | O que faz | Você aprova? |
|---|---|---|---|
| 0 | Preparar | Lê o projeto (ou cria do zero), escolhe a stack, deixa os portões verdes | — |
| 1 | Mapa | Quebra o objetivo em frentes que você usa uma a uma | ordem e corte |
| 2 | `/spec` | Spec da frente como lista de asserções verificáveis | a spec |
| 3 | `/plan` | Plano que abre com o bloco `goal`, em fatias por risco com prova declarada | — |
| 4 | `/implant` | Executa o plano fase a fase: implementador → portões → revisão adversarial → correção, até o "pronto quando" | — |
| 5 | `/code-review` | Olhar final sobre a frente; achado aceito vira teste antes do conserto | — |
| 6 | `/test` | Testes de cenário sobre o que entrou | — |
| 7 | Commit | Um por frente, com os portões verdes. Falta frente? Volta pro passo 2 | — |
| 8 | `/pre-push` | Roda o que o CI roda sobre tudo que ainda não subiu | — |
| 9 | `push` | Sobe, acompanha o CI até verde e atualiza a doc no tempo morto | o push |

### Fluxo desenhado

```mermaid
flowchart TD
    A(["/sdd quero construir X"]) --> P0

    subgraph F0["0 · Preparar"]
        P0["Lê o projeto ou cria do zero<br/>escolhe a stack<br/>portões de verificação verdes"]
    end

    P0 --> M["1 · Mapa de frentes<br/>fatias que você usa uma a uma"]
    M --> C1{{"Você aprova<br/>ordem e corte"}}
    C1 -- ajustar --> M
    C1 -- ok --> S

    subgraph F2["2 · Para cada frente"]
        direction TB
        S["/spec<br/>asserções verificáveis"] --> C2{{"Você aprova<br/>a spec"}}
        C2 -- ajustar --> S
        C2 -- ok --> PL["/plan<br/>goal + fatias com prova"]
        PL --> IM["/implant<br/>implementador → portões →<br/>revisão adversarial → correção"]
        IM --> CR["/code-review<br/>achado vira teste antes do fix"]
        CR --> T["/test<br/>testes de cenário"]
        T --> CM["commit da frente<br/>portões verdes"]
    end

    CM --> N{"falta frente?"}
    N -- sim --> S
    N -- não --> PP

    subgraph F3["3 · Entrega"]
        PP["/pre-push<br/>roda o que o CI roda"] --> C3{{"Você aprova<br/>o push"}}
        C3 -- sim --> PU["push<br/>acompanha o CI até verde<br/>e atualiza a doc"]
    end

    PU --> Z(["no ar"])

    classDef voce fill:#EE710E,stroke:#EE710E,color:#fff
    class C1,C2,C3 voce
```

Laranja = onde você decide. O resto roda sozinho.

## Parte por parte

### 0 · Preparar o terreno

```mermaid
flowchart TD
    A(["/sdd quero construir X"]) --> E{"já existe<br/>docs/sdd/estado.md?"}
    E -- sim --> RET["retoma do passo registrado<br/>(o git vence o arquivo)"]
    E -- não --> V{"projeto vazio?"}
    V -- sim --> B["brainstorming do produto<br/>quem usa · problema · mínimo que vale"]
    B --> ST["escolhe a stack mais simples<br/>e registra o porquê"]
    ST --> SK["cria o esqueleto + git init"]
    V -- não --> LE["lê stack, scripts e CI<br/>que o projeto JÁ usa"]
    SK --> CL["seção SDD no CLAUDE.md<br/>caminhos + portões medidos"]
    LE --> CL
    CL --> G{"portões verdes?"}
    G -- não --> FX["conserta"] --> G
    G -- sim --> OK(["pronto para o mapa"])
```

### 1 · Mapa de frentes

```mermaid
flowchart TD
    O["objetivo"] --> Q["quebra em frentes VERTICAIS<br/>(tela + lógica + dado)<br/>nunca em camadas"]
    Q --> OR["ordena: caminho mínimo usável<br/>→ o que enriquece → acessório"]
    OR --> SV["salva docs/sdd/mapa.md"]
    SV --> C{{"você aprova<br/>ordem e corte"}}
    C -- ajustar --> Q
    C -- ok --> F(["primeira frente"])
    classDef voce fill:#EE710E,stroke:#EE710E,color:#fff
    class C voce
```

### 2a · Spec e plano (por frente)

```mermaid
flowchart TD
    S["/spec<br/>lista de asserções verificáveis<br/>sucesso · falha · retry · borda"] --> D["dúvida técnica?<br/>decide e registra como<br/>decisão reversível"]
    D --> C{{"você aprova a spec<br/>o que entra e o que fica de fora"}}
    C -- ajustar --> S
    C -- ok --> P["/plan"]
    P --> GO["bloco goal<br/>resultado · pronto quando · NÃO é este goal"]
    GO --> FT["fatias por risco<br/>cada asserção com a prova declarada"]
    FT --> I(["/implant"])
    classDef voce fill:#EE710E,stroke:#EE710E,color:#fff
    class C voce
```

### 2b · `/implant` — o loop por fase

Uma rodada de revisão por fase, nunca "revisa de novo até aprovar".

```mermaid
flowchart TD
    L["lê spec + plano<br/>anuncia o goal"] --> F["FASE n"]
    F --> AN{"esta fase aproxima<br/>o goal?"}
    AN -- não --> STOP["para e pergunta"]
    AN -- sim --> PAR{"fatias independentes?<br/>sem banco · dinheiro · auth"}
    PAR -- sim --> IP["até 3 implementadores<br/>em paralelo"]
    PAR -- não --> IS["1 implementador<br/>por vez"]
    IP --> PT["portões<br/>tipos · lint · testes do módulo"]
    IS --> PT
    PT -- vermelho --> CZ["conserta agora"] --> PT
    PT -- verde --> RV["revisão adversarial em paralelo<br/>1 revisor por dimensão, cegos entre si"]
    RV --> D1["correção · concorrência · falha"]
    RV --> D2["segurança · isolamento"]
    RV --> D3["atende a spec?"]
    RV --> D4["as guardas pegam o defeito?"]
    RV --> TS["tester usa a tela<br/>(se mexeu em tela)"]
    D1 & D2 & D3 & D4 & TS --> PK["um pacote de achados"]
    PK --> GV["para cada achado:<br/>1. escreve o teste → TEM que ficar vermelho<br/>2. conserta<br/>3. teste verde"]
    GV --> SA{"suíte acumulada<br/>da frente verde?"}
    SA -- não --> GV
    SA -- sim --> MAIS{"tem outra fase?"}
    MAIS -- sim --> F
    MAIS -- não --> INT["integra: suíte inteira + build"]
    INT --> RF["revisão FINAL sobre a frente inteira<br/>+ a costura entre fases"]
    RF --> GV2["corrige do mesmo jeito<br/>(teste vermelho → conserto → verde)"]
    GV2 --> PQ{"o 'pronto quando'<br/>bateu, com evidência?"}
    PQ -- não --> F
    PQ -- sim --> FIM(["frente implantada"])
```

### 2c · `/code-review`, `/test` e commit

```mermaid
flowchart TD
    CR["/code-review<br/>olhar final sobre a frente"] --> A{"achou algo?"}
    A -- sim --> G["escreve o teste que reproduz<br/>→ vermelho"]
    G --> FX["conserta"]
    FX --> V["teste verde"]
    V --> A
    A -- não --> T["/test<br/>testes de cenário do que entrou"]
    T --> B{"bug apareceu?"}
    B -- sim --> PI["Prove-It: teste que reproduz<br/>ANTES do conserto"] --> FX2["conserta"] --> T
    B -- não --> PG{"portões da seção SDD<br/>verdes?"}
    PG -- não --> FX3["conserta"] --> PG
    PG -- sim --> CM["commit da frente<br/>diz o que você passa a conseguir fazer"]
    CM --> AV["1 linha pra você:<br/>o que já dá pra usar"]
    AV --> N{"falta frente<br/>no mapa?"}
    N -- sim --> S(["próxima frente → /spec"])
    N -- não --> E(["entrega"])
```

Achado que aparece depois do "pronto quando" não estica a frente: vai pra `docs/sdd/pendencias.md`
e vira frente nova, se você quiser.

### 3 · Entrega: `/pre-push` e `push`

```mermaid
flowchart TD
    PP["/pre-push<br/>descobre o que o CI deste repo roda"] --> AL["alvo: tudo commitado<br/>e ainda não enviado"]
    AL --> RU["roda uma vez<br/>baratos primeiro, depois a suíte inteira"]
    RU --> R{"vermelho?"}
    R -- sim --> DN["acha o commit dono<br/>do vermelho"]
    DN --> CO["corrige e commita"]
    CO --> RR["roda só o que estava vermelho"]
    RR --> R
    R -- não --> C{{"você aprova<br/>o push"}}
    C -- sim --> PU["push"]
    PU --> CI{"CI verde?"}
    CI -- "falhou: código" --> FX["conserta e sobe de novo"] --> CI
    CI -- "falhou: infraestrutura" --> RT["insiste / redispara"] --> CI
    CI -- verde --> Z(["no ar "])
    PU -.-> DOC["enquanto o CI roda:<br/>atualiza a doc<br/>(commit que vai no próximo push)"]
    classDef voce fill:#EE710E,stroke:#EE710E,color:#fff
    class C voce
```

### Retomar numa sessão nova

```mermaid
flowchart LR
    A(["/sdd continuar"]) --> B["lê docs/sdd/estado.md"]
    B --> C["confere com git log e git status<br/>(o repositório vence o arquivo)"]
    C --> D(["volta exatamente<br/>do passo registrado"])
```

## Os passos avulsos

Cada passo também roda sozinho:

| Comando | O que faz |
|---|---|
| `/spec` | Spec como lista de asserções verificáveis |
| `/plan` | Plano que abre com o bloco `goal`, registra os fatos medidos, declara a prova de cada asserção e termina com o próximo passo |
| `/implant` | Executa o plano fase a fase: implementador → portões → revisão adversarial → correção |
| `/build-banco` | Implanta uma fatia de risco (banco, permissão, dinheiro, auth) |
| `/test` | Testes de cenário sobre o que entrou |
| `/pre-push` → `push` | Roda o que o CI roda, sobe, acompanha o CI e reconcilia a doc |

Agentes incluídos: `implementador`, `revisor`, `tester`. Skills, comandos e agentes têm todos nome SEM prefixo (`implant`, `push`…).

Hooks incluídos: todo pedido de implantação recebe o contrato do fluxo no próprio turno (`pedido-de-implantacao`), e uma resposta que diz "pronto" sem ter rodado nenhum portão é barrada (`feito-sem-portao`).

## Sugestões

Achou um problema ou tem uma ideia? Abra uma [issue](https://github.com/rcdmmarquez/sdd/issues). Este repositório é mantido só pelo autor: pull requests não são aceitos.

## Licença

Uso permitido: baixar, instalar e usar. Modificar, redistribuir ou vender não é permitido. Veja [LICENSE](LICENSE).

Quatro skills são adaptadas de [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills), sob licença MIT: veja [NOTICE](NOTICE).
