---
description: Escreve a spec de uma feature antes de qualquer código
---

Invoque a skill `spec-driven-development`.

## Passo 0 — brainstorming

Se ainda não houve brainstorming nesta conversa sobre o que vai ser construído, **pare e rode `superpowers:brainstorming` primeiro**. Spec sem intenção explorada vira spec bonita da coisa errada.

## Onde salvar

⛔ A skill original manda salvar `SPEC.md` **na raiz do projeto**. Antes de obedecer, **leia o `CLAUDE.md` e o `docs/README.md` deste projeto**: se ele define onde spec mora (ex.: `docs/specs/AAAA-MM-DD-nome-design.md`) ou restringe `.md` na raiz, **o projeto vence**. Só caia na raiz quando o projeto não disser nada.

## O que a spec cobre

1. **Objetivo** — o problema em linguagem de quem pediu, não de quem implementa
2. **Critério de aceite** — por comportamento observável, nunca por arquivo tocado. É isto que fecha o loop de fix depois
3. **Estrutura** — quais módulos e rotas entram, seguindo a arquitetura que o projeto já tem
4. **Estilo** — o `CLAUDE.md` do projeto já define; só registre desvio, se houver
5. **Estratégia de teste** — o que vira teste automatizado e o que só se prova abrindo e usando
6. **Fronteiras** — o que a feature NUNCA faz. Se toca banco, permissão, dinheiro ou autenticação, cite aqui a regra do projeto que ela precisa respeitar

## Antes de fechar

Rode `git log --all --oneline -20` e procure onde o projeto guarda pendência e decisão fechada — a feature pode já ter sido entregue ou descartada de propósito.

Confirme a spec com o dono antes de partir pro `/plan`.

> ⛔ **Regra do dono (10/10/2026): NUNCA estime tempo de trabalho** — nem horas, nem faixa, nem "sessões". Palavras dele: *"sempre vem errado... tu acabou de me passar 12h de trabalho corrido e com ctz em 1 ou 2 h tá pronto"*. Tamanho de tarefa se mede em arquivos/escopo, nunca em tempo.
