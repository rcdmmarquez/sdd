# SDD — Spec-Driven Development para Claude Code

Diga o que quer construir. O `/sdd` conduz do zero até o ar: quebra em frentes, escreve a spec,
planeja, implanta, revisa, testa e sobe — parando só no que é decisão sua.

## Instalar (cole no Claude Code)

```
/plugin marketplace add https://github.com/rcdmmarquez/sdd
/plugin install sdd@sdd
/plugin install superpowers@claude-plugins-official
```

(o `superpowers` é usado no brainstorming e no TDD). Atualizar depois: `/plugin marketplace update sdd`.

## Usar

```
/sdd quero construir um app de agendamento para clínicas
```

Retomar numa sessão nova: `/sdd continuar`.

## O fluxo

```mermaid
flowchart TD
    A(["/sdd quero construir X"]) --> P0

    subgraph F0["0 · Preparar"]
        P0["Lê o projeto ou cria do zero<br/>escolhe a stack<br/>portões de verificação verdes"]
    end

    P0 --> M["1 · Mapa de frentes<br/>fatias que você usa uma a uma"]
    M --> C1{{"✅ Você aprova<br/>ordem e corte"}}
    C1 -- ajustar --> M
    C1 -- ok --> S

    subgraph F2["2 · Para cada frente"]
        direction TB
        S["/spec<br/>asserções verificáveis"] --> C2{{"✅ Você aprova<br/>a spec"}}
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
        PP["/pre-push<br/>roda o que o CI roda"] --> C3{{"✅ Você aprova<br/>o push"}}
        C3 -- sim --> PU["push<br/>acompanha o CI até verde<br/>e atualiza a doc"]
    end

    PU --> Z(["no ar"])

    classDef voce fill:#EE710E,stroke:#EE710E,color:#fff
    class C1,C2,C3 voce
```

Laranja = onde você decide. O resto roda sozinho, e o estado fica em `docs/sdd/estado.md`
(`/sdd continuar` retoma de onde parou).

## O que acontece

| Fase | O que faz | Você aprova? |
|---|---|---|
| 0. Preparar | Lê o projeto (ou cria do zero), escolhe a stack, deixa os portões de verificação verdes | — |
| 1. Mapa | Quebra o objetivo em frentes que você consegue usar uma a uma | ✅ a ordem e o corte |
| 2. Cada frente | spec → plano → implantação (com revisão adversarial) → code review → testes → commit | ✅ só a spec |
| 3. Entrega | Roda o que o CI roda e sobe pro repositório | ✅ o push |

O estado fica em `docs/sdd/estado.md`.

## Os passos avulsos

Cada passo também roda sozinho:

| Comando | O que faz |
|---|---|
| `/spec` | Spec como lista de asserções verificáveis |
| `/plan` | Plano que abre com o bloco `goal`, em fatias com prova declarada |
| `/implant` | Executa o plano fase a fase: implementador → portões → revisão adversarial → correção |
| `/build-banco` | Implanta uma fatia de risco (banco, permissão, dinheiro, auth) |
| `/test` | Testes de cenário sobre o que entrou |
| `/pre-push` → `push` | Roda o que o CI roda, sobe, acompanha o CI e reconcilia a doc |

Agentes incluídos: `implementador`, `revisor`, `tester`.
