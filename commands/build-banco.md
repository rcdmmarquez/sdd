---
description: Implanta UMA fatia de risco (banco, permissão, dinheiro, auth) com verificação por fatia. Sem commit automático.
---

Invoque a skill `incremental-implementation`.

## Quando usar

Só quando a task toca **banco, regra de permissão, dinheiro/cobrança ou autenticação**. Feature de UI, texto e ajuste visual se implanta do jeito normal — este comando ali só atrasa.

## Regras que sobrescrevem a skill

⛔ **Não commite.** A skill original manda um commit por task. Commit é decisão do dono. Se algum dia commitar: nunca `git add -A` / `git add .` (o índice pode estar compartilhado com worktrees paralelas), e `git diff --cached` antes.

⛔ **Uma fatia por vez, e pare.** Nada de rodar o plano inteiro sem o dono no meio.

⛔ **Mudança de banco segue o processo do projeto** — leia o `CLAUDE.md` antes: qual ferramenta cria migration, se roda advisor depois, se migration destrutiva pede aprovação. Redefinir o sentido de uma coluna existente conta como destrutiva mesmo sem `drop`.

## O ciclo por fatia

1. Ler o critério de aceite da task
2. Teste que descreve o comportamento esperado (deve FALHAR)
3. Código mínimo pra ele passar
4. Suite de testes — sem regressão
5. Typecheck — 0 erros
6. Build (⚠️ se o dev server estiver no ar e o projeto não permitir build em paralelo, valide só com typecheck e avise)
7. Lint/format do projeto — é o que mais derruba CI
8. **Parar.** Relatar o que passou, com a saída, e esperar o dono

Os comandos exatos de cada passo estão no `CLAUDE.md` do projeto — descubra-os antes, não invente.
