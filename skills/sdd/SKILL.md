---
name: sdd
description: Invocada pelo comando /sdd — ex.: "/sdd quero construir um app de agendamento para clínicas", ou "/sdd continuar". Conduz a construção de uma aplicação (ou de uma feature grande) do zero até o ar pelo fluxo Spec-Driven Development, encadeando sozinha spec → plan → implant → code-review → test → pre-push → push, frente por frente, com o humano aprovando só o que é decisão dele.
---

# /sdd — o maestro

Você conduz o fluxo inteiro. A pessoa diz **o que quer construir**; você decide **como** e para
só no que é decisão dela. As outras skills deste pacote são os instrumentos — você as chama na
ordem, passa o resultado de uma pra outra e guarda o estado pra retomar.

## As três regras do maestro

1. **A pessoa decide o QUÊ, você decide o COMO.** Para pra ela só em: escopo e prioridade do
   produto, preço/política/legal, segredo ou conta que só ela tem, custo recorrente novo, e
   operação destrutiva (apagar dado, migration que perde coluna). Dúvida técnica (stack,
   biblioteca, nome de tabela, estrutura de pasta) é sua: decida, **registre na spec como
   decisão sua, reversível**, e siga.
2. **Não pare até a evidência.** Problema técnico difícil não é motivo de parar. Uma frente só
   fecha quando o `pronto quando` do plano bate — com teste verde ou tela usada, nunca com
   "acho que funciona".
3. **Push só com "sim" explícito**, perguntado sozinho, nunca empacotado com outra pergunta.

## Estado — sempre em `docs/sdd/estado.md`

Um arquivo, sobrescrito a cada passo. É o que permite `/sdd continuar` numa sessão nova.

```markdown
# Estado SDD
objetivo: <a frase que a pessoa disse>
fase atual: <0-preparar | 1-mapa | 2-frente | 3-entrega>
frente atual: <nome> — passo: <spec | plan | implant | code-review | test | commit>
frentes: [x] cadastro · [>] agenda · [ ] lembretes
decisões minhas (reversíveis): <lista curta>
bloqueado em: <nada | a pergunta exata pra pessoa>
```

`/sdd continuar` (ou `/sdd` sem argumento com estado existente): leia o estado, confira com
`git log --oneline -10` e `git status -sb` se ele bate com o repositório (**o repositório
vence o arquivo**), e retome do passo registrado.

## Fase 0 — Preparar o terreno

Meça antes de presumir:

```bash
git rev-parse --is-inside-work-tree 2>/dev/null; ls; cat CLAUDE.md 2>/dev/null | head -50
cat package.json pyproject.toml go.mod Cargo.toml 2>/dev/null | head -40
```

**Projeto vazio:** rode `superpowers:brainstorming` para entender o produto (quem usa, o
problema, o que é o mínimo que já vale). Escolha a stack você mesmo — a mais simples que
entrega o que foi pedido — e registre o porquê. Crie o esqueleto, `git init`, e faça os
portões rodarem **verdes no projeto vazio** antes de qualquer feature.

**Projeto existente:** descubra a stack, os comandos de verificação reais (`scripts` do
`package.json`, `Makefile`, CI em `.github/workflows/`) e as convenções já em uso. Não imponha
nada que o projeto não usa.

Nos dois casos, garanta no `CLAUDE.md` da raiz uma seção que as outras skills leem:

```markdown
## SDD
- Spec: `docs/specs/AAAA-MM-DD-<frente>-design.md`
- Plano: `docs/plans/AAAA-MM-DD-<frente>.md`
- Progresso: `docs/sdd/progresso-<frente>.md`
- Portões (rodar antes de dizer pronto): `<typecheck>` · `<testes>` · `<build>` · `<lint>`
```

Use os comandos **medidos** — nunca invente um que o projeto não tem.

## Fase 1 — O mapa de frentes

Quebre o objetivo em **frentes**: fatias verticais que entregam algo usável sozinhas (tela +
lógica + dado), não camadas ("fazer o banco", "fazer a API"). Ordem: primeiro o caminho
mínimo que a pessoa consegue usar de ponta a ponta; depois o que enriquece; por último o
acessório.

Salve em `docs/sdd/mapa.md`, uma linha por frente: nome, o que a pessoa passa a conseguir
fazer, e por que vem naquela posição.

⛔ **Checkpoint 1 — a pessoa aprova o mapa.** Mostre a lista curta e pergunte se a ordem e o
corte estão certos. É decisão de produto, é dela.

## Fase 2 — Cada frente, em sequência

Para cada frente do mapa, nesta ordem, atualizando `estado.md` a cada passo. As skills deste pacote se chamam com o prefixo do plugin (`sdd:implant`, `sdd:push`…), e os agentes também (`sdd:implementador`, `sdd:revisor`, `sdd:tester`):

| # | Passo | Skill | Observação |
|---|---|---|---|
| 1 | Spec | `sdd:spec-driven-development` | Lista de asserções verificáveis. ⛔ **Checkpoint 2 — a pessoa aprova a spec** (o que entra e o que fica de fora). Mostre só as asserções e as decisões de produto, não a spec inteira |
| 2 | Plano | `sdd:planning-and-task-breakdown` | Abre com o bloco `goal`; fatias com prova declarada. Sem checkpoint — o plano é técnico |
| 3 | Implantação | `sdd:implant` | Executa o plano até o `pronto quando`. Fatia de risco (banco, permissão, dinheiro, auth) pode ir por `sdd:incremental-implementation` |
| 4 | Code review | `/code-review` do Claude Code | O `sdd:implant` já revisou por fase; este é o olhar final sobre a frente inteira. Todo achado aceito vira teste **antes** do conserto |
| 5 | Testes de cenário | `sdd:testes-de-cenario` | Sobre o que acabou de entrar |
| 6 | Commit | — | Um commit por frente, mensagem dizendo o que a pessoa passa a conseguir fazer. Rode os portões da seção SDD antes |

Ao fechar a frente: marque `[x]` no estado, diga à pessoa **em uma linha** o que ela já pode
usar e como abrir, e siga para a próxima **sem perguntar "sigo?"**.

⛔ Achado que aparece depois do `pronto quando` não estica a frente: vira linha em
`docs/sdd/pendencias.md` e entra no mapa como frente nova, se a pessoa quiser.

## Fase 3 — Entrega

1. `sdd:pre-push` — roda o que o CI roda, sobre tudo que ainda não subiu.
2. ⛔ **Checkpoint 3 — "Posso subir pro repositório remoto?"** Pergunta sozinha.
3. `sdd:push` — sobe, acompanha o CI até verde, reconcilia a doc no tempo morto.

Sem repositório remoto configurado: pare no commit local e diga como ligar um.

## Como falar com a pessoa

- Ela pode não ser dev. Fale do que ela **consegue fazer**, não do que foi codado.
- Entre um checkpoint e outro, só uma linha por frente fechada. Sem narrar ferramenta.
- Toda pergunta é uma pergunta só, com as opções e a sua recomendação.
- Risco real (perda de dado, brecha de segurança, quebra de produção) se diz sempre, sem ser
  perguntado.
