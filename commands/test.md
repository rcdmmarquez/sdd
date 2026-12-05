---
description: Testa por cenário o que acabou de ser implantado, pro bug aparecer no código antes de aparecer na tela
---

Invoque a skill `testes-de-cenario`.

## Os dois modos

### Modo cenário (o padrão)

Rodado **depois** de uma implantação, pra fazer o defeito surgir no código em vez de na interface. Sobre o que acabou de ser escrito, cubra:

| Eixo | O que cobrir |
|---|---|
| Caminho feliz | O comportamento que a task prometeu |
| Fronteira | Zero, um, vazio, nulo, o limite exato — não o "perto do limite" |
| Erro | Entrada inválida, permissão negada, registro inexistente |
| Isolamento | A mesma operação vista por **outro usuário/conta/tenant** — tem que ser recusada |
| Fuso | Se tem data, teste no horário que cruza a virada do dia em UTC |
| Dinheiro | Se tem valor, teste com **mais de uma unidade** — multiplicador quebrado só aparece assim |

⚠️ Teste que passa de primeira sem você ter visto falhar não prova nada: quebre o código de propósito, confirme que o teste acusa, desfaça.

### Modo Prove-It (bug)

Chegou bug: **não comece pelo fix.**
1. Teste que reproduz o bug
2. Confirme que ele **FALHA**
3. Só então o fix
4. Confirme que passa
5. Suite inteira, contra regressão

## Ressalva — este comando não é o portão

`/test` roda a suite, **não** os portões do projeto (typecheck, build, lint). Rode-os por fora antes de dizer "feito" — os comandos estão no `CLAUDE.md`. E se a mudança é visível na tela, teste automatizado não substitui abrir e olhar.
