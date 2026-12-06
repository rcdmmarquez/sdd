---
description: Quebra a spec em tasks com critério de aceite (brainstorming embutido)
---

Invoque a skill `planning-and-task-breakdown`.

## Passo 0 — brainstorming

**Rode `superpowers:brainstorming` antes de decompor**, salvo se já tiver rolado nesta conversa. Explore a intenção e as alternativas primeiro; só então quebre em tasks. Decompor cedo demais congela a primeira ideia.

## Onde salvar

⛔ A skill original salva `tasks/plan.md` e `tasks/todo.md`. Antes:

- **Leia o `CLAUDE.md` / `docs/README.md` do projeto.** Se ele define onde plano mora (ex.: `docs/plans/AAAA-MM-DD-nome.md`), o projeto vence.
- ⛔ **Não crie `tasks/todo.md` nem arquivo de checklist.** Caixinha `- [ ]` em disco apodrece: ninguém volta pra marcar, e a doc passa a mentir sobre o que falta. A lista viva de tasks mora **na sessão** (TaskCreate/TaskUpdate).

## ⛔ O plano ABRE com o bloco `goal` (primeira seção, sempre)

```goal
resultado: <UMA frase, no observável — o que a PESSOA passa a conseguir fazer quando isto fechar>
pronto quando: <a evidência ÚNICA que fecha — qual asserção da spec, com guarda verde ou tela usada>
⛔ NÃO é este goal: <o vizinho tentador, nomeado — o que fica de fora mesmo parecendo natural>
```

- `resultado` se escreve no que a pessoa consegue fazer, nunca no que vai ser codado ("implementar a tabela X" é lista de tarefa disfarçada).
- A terceira linha é a que detecta deriva. Sem ela, "trabalho que apareceu no caminho" parece progresso.
- Só o `/plan` escreve o goal. O `/implant` não o reescreve; se estiver errado, volta pro dono.
- Se o `CLAUDE.md` do projeto define um formato de goal diferente, o projeto vence.

## Como quebrar

1. Modo leitura — nenhuma mudança de código no `/plan`
2. **Fatos medidos primeiro.** Todo fato do repositório que o plano usa entra numa seção `## Fatos medidos`, cada um com o comando que o mediu (grep, `git log -S`, consulta). Salve na hora em que medir, não no fim — o que fica só no contexto se perde na compactação. Fato inferido não entra como premissa: vira o primeiro passo do plano ("medir X")
3. Grafo de dependência entre as partes
4. Fatia **vertical** (um caminho completo por task), nunca por camada
5. Cada task carrega **critério de aceite** e **como verificar**
6. ⛔ **Antes de ordenar as fatias, declare a PROVA de cada asserção da spec** — qual guarda (teste nomeado) ou qual execução (tela usada, consulta) a fecha. Asserção sem prova declarada não entra em fatia: asserção que ninguém sabe provar é escopo que ninguém entendeu
7. Marque quais tasks são de risco — banco, permissão, dinheiro, autenticação, fila, IA, mensagem. Risco define a **ordem dos lotes** dentro do `/implant` (risco alto primeiro, cada lote com Implementador + Revisor) — não um comando à parte. Se o projeto tiver `/implant`, é ele quem executa; `/build-banco` é caminho legado
8. Checkpoint entre fases, pro dono revisar
9. **Feche com `## Próximo passo`**: UMA ação, a primeira que o `/implant` executa. O `/implant` mantém essa seção viva no arquivo de progresso, trocando-a a cada fase — é o que permite retomar depois de compactação ou de a máquina cair

## Conferência final — o teste das 5 perguntas

Antes de apresentar, o plano escrito (não o contexto) tem que responder sozinho:

| Pergunta | Onde está a resposta |
|---|---|
| Qual o objetivo? | bloco `goal` → `resultado` |
| Quando acaba? | bloco `goal` → `pronto quando` |
| O que já sei, e como sei? | `## Fatos medidos` |
| Para onde vou? | fases e fatias, com a prova de cada asserção |
| O que faço agora? | `## Próximo passo` |

Uma resposta que só existe na sua cabeça não conta: a próxima sessão não vai ter.

Apresente o plano antes de escrever qualquer linha de código.

> ⛔ **Regra do dono (10/10/2026): NUNCA estime tempo de trabalho** — nem horas, nem faixa, nem "sessões". Palavras dele: *"sempre vem errado... tu acabou de me passar 12h de trabalho corrido e com ctz em 1 ou 2 h tá pronto"*. Tamanho de tarefa se mede em arquivos/escopo, nunca em tempo.
