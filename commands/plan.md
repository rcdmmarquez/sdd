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

## Como quebrar

1. Modo leitura — nenhuma mudança de código no `/plan`
2. Grafo de dependência entre as partes
3. Fatia **vertical** (um caminho completo por task), nunca por camada
4. Cada task carrega **critério de aceite** e **como verificar**
5. Marque quais tasks são de risco — banco, permissão, dinheiro, autenticação, fila, IA, mensagem. Risco define a **ordem dos lotes** dentro do `/implant` (risco alto primeiro, cada lote com Implementador + Revisor) — não um comando à parte. Se o projeto tiver `/implant`, é ele quem executa; `/build-banco` é caminho legado
6. Checkpoint entre fases, pro dono revisar

Apresente o plano antes de escrever qualquer linha de código.

> ⛔ **Regra do dono (10/10/2026): NUNCA estime tempo de trabalho** — nem horas, nem faixa, nem "sessões". Palavras dele: *"sempre vem errado... tu acabou de me passar 12h de trabalho corrido e com ctz em 1 ou 2 h tá pronto"*. Tamanho de tarefa se mede em arquivos/escopo, nunca em tempo.
