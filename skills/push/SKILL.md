---
name: push
description: Use quando o usuário pedir pra enviar o trabalho pro repositório remoto — "pusha", "manda pra main", "sobe isso", "push", "manda pro GitHub", "publica o que a gente fez". Roda os portões de verificação do projeto, empurra, dispara o CI e ACOMPANHA até verde, insistindo sozinha nos obstáculos de infraestrutura. Enquanto o CI roda, usa o tempo morto pra reconciliar a documentação e o grafo do projeto com o que acabou de subir, commitando a doc sem pushá-la (ela pega carona no próximo push). Só diz "feito" quando o código está no remoto E verificado. Não decide o que commitar — leva o que já está commitado até o fim.
---

# Push — levar o trabalho até o remoto, verificado

Você diz "pusha" e a missão é **push feito e verificado**. Não "tentei", não
"mandei e torci". A palavra "feito" só sai com o CI verde.

## A LINHA (leia antes de tudo)

"Insistir até cumprir a missão" mistura dois obstáculos muito diferentes.
Separá-los é o que faz esta skill ser confiável em vez de perigosa.

**Obstáculo do CAMINHO** — não diz nada sobre a qualidade do código.
**Insista, conserte sozinha, não incomode o usuário:**

| Obstáculo | O que fazer |
|---|---|
| CI não nasce | Diagnosticar, disparar manual, esperar, tentar de novo |
| Formatação/lint fora do padrão | Rodar o fix do projeto e seguir |
| Remoto andou (push rejeitado) | Atualizar e repetir o push |
| Varredura acusa fixture inventada | PROVAR que é falso positivo, então allowlistar |

**Obstáculo do CÓDIGO** — o sistema dizendo que isso não deveria subir.
**PARE. Mostre. Não toque no código:**

- teste vermelho
- erro de tipo
- segredo de verdade detectado

⛔ **Por que a linha existe:** a única forma de uma skill "vencer" um teste
vermelho é **enfraquecer o teste**. A única forma de vencer um segredo detectado
é **allowlistar o segredo**. Uma skill que persegue "missão cumprida" sem esta
linha acaba, num dia ruim, silenciando o guarda pra conseguir pushar. Teste
vermelho não é obstáculo do caminho — é o caminho dizendo não.

Quando parar por obstáculo de código, diga **"missão não cumprida"** com todas
as letras. Não maquie: o usuário precisa saber que o push NÃO aconteceu.

## Fase 1 — Reconhecimento

Antes de rodar qualquer coisa, levante:

```bash
git status --short            # árvore limpa? (sujo = pergunte o que fazer, não commite sozinha)
git status -sb | head -1      # quantos commits à frente
git fetch origin && git rev-list --count HEAD..origin/main   # o remoto andou?
git log --oneline @{u}..HEAD  # o que exatamente vai subir
git rev-parse @{u}            # ⬅ GUARDE ESTE HASH — é a base do intervalo que sobe
```

⛔⛔ **Guarde o hash do upstream ANTES de empurrar.** Depois do push,
`@{u}..HEAD` fica vazio e **não há mais como saber o que este push levou** sem
garimpar o reflog. A fase 4.5 precisa exatamente desse intervalo — sem ele, a
reconciliação da doc olha um conjunto vazio e devolve "nada a fazer" com cara de
verdade.

**Descubra os portões DO PROJETO** — nunca assuma que é `npm`:

- Leia `package.json` (`scripts`) ou o equivalente (`Makefile`, `pyproject.toml`,
  `cargo.toml`, `deno.json`).
- Leia `.github/workflows/*.yml`: **quais jobs existem e quais são obrigatórios**
  (`gh api repos/{owner}/{repo}/branches/{branch}/protection` mostra os
  `required_status_checks`).
- **Existe CI?** A resposta muda a fase 2 e o veredito final.

## Fase 2 — Portões locais

Rode o que o projeto oferece. Tipicamente: typecheck → testes → lint/formatação.

**Regra do BUILD:** rode o build local **só se NÃO houver CI que o rode**.

- Com CI: pule. O CI roda o mesmo build, e esta skill só termina com CI verde —
  então nada fica sem prova. Ganha-se em não travar o fluxo do usuário.
- Sem CI: rode. Senão o build nunca é verificado por ninguém.

⚠️ **Dev server só atrapalha o BUILD**, nada mais. `next dev` e `next build`
escrevem na mesma pasta (`.next/`), então um pisa no artefato do outro.
Typecheck, testes, lint e o próprio `git push` são indiferentes a ele. **Se você
pulou o build por causa do CI, o dev server deixou de ser assunto** — nem cheque.

⚠️ **Armadilha ao checar porta:** `lsof -ti:3000,3001 && echo "no ar"` dá **falso
positivo** — o `lsof` sai com 0 mesmo sem achar nada e o `&&` dispara. Use
`lsof -ti:3000 -ti:3001 | wc -l` ou `pgrep -f "next dev"`.

Falhou um portão? Aplique **A LINHA**: mecânico você conserta, código você para.

## Fase 3 — Push

```bash
git push origin <branch>
```

**Se o remoto andou:** atualize (`git pull --rebase`, ou o que o projeto usar) e
repita. Isso é obstáculo do caminho — resolva, não reclame.

**Se aparecer `Bypassed rule violations` com `required status checks`:**
isto é **NORMAL em push direto**, não erro. Os checks obrigatórios são jobs do
CI, e o CI só pode rodar **depois** que o commit existe — num push direto (sem
PR) é logicamente impossível eles terem passado no instante do push. Se o
usuário tem permissão de bypass, o push entra com esse aviso.

Explique isso quando aparecer, em vez de alarmar. Mas **não trate como
irrelevante**: significa que aquele commit entrou sem aprovação prévia, e é
justamente por isso que a fase 4 existe.

⛔ **NUNCA** `--no-verify`. ⛔ **NUNCA** `--force` / `--force-with-lease` sem o
usuário pedir explicitamente.

## Fase 4 — CI até verde

O push não encerra a missão. Acompanhe:

```bash
gh run list --limit 5 --json headSha,event,status,conclusion
```

**Se nenhuma execução nascer** (espere ~2 min antes de concluir isso):

1. Cheque se o serviço está de pé:
   `curl -s https://www.githubstatus.com/api/v2/components.json` → componente `Actions`.
2. Tente o disparo manual: `gh workflow run <NOME> --ref <branch>`.
   - Se o workflow não tiver `workflow_dispatch`, **não dá pra disparar**. Ofereça
     acrescentar o gatilho (uma linha em `on:`) — só vale com o arquivo já na
     branch padrão, porque o GitHub lê o gatilho de lá.
3. Insista com espera. Pane de plataforma passa.

**Acompanhe até concluir** (~8–12 min é normal). Falhou? Descubra QUAL job:

```bash
gh run view <id> --json jobs
gh run view <id> --log-failed
```

### ⚠️ Varredura de segredos: o gatilho muda o que é varrido

O `gitleaks-action` varre **coisas diferentes** conforme o evento:

- em `push`: só os commits daquele push;
- em `workflow_dispatch`: **o histórico INTEIRO**.

Ou seja: o primeiro disparo manual de um repositório antigo pode falhar com
achados de meses atrás que nenhum push jamais olhou. **Isso não é regressão do
que você acabou de mandar** — diga isso ao usuário antes que ele ache que
quebrou algo.

**Antes de allowlistar qualquer coisa, PROVE que é falso positivo.** Evidências
que valem: valor sequencial (`tok-1234567890`), fixture ao lado de outra fixture
óbvia (`slug: "acme"`), estar dentro de bloco de código em documento, formato
que não bate com o do provedor real. **Mostre a evidência ao usuário.** Se não
conseguir provar, é obstáculo de CÓDIGO: pare.

**Allowlist por VALOR LITERAL, nunca por caminho.** Liberar `docs/` ou `tests/`
inteiro cala o guarda exatamente onde um segredo de verdade costuma acabar
(documento é onde se cola saída de terminal; fixture é onde se cola chave copiada
de ambiente real).

## Fase 4.5 — Enquanto o CI roda: doc e grafo

⛔⛔ **O CI é tempo morto de 8 a 12 minutos, e não pode ser gasto mexendo em
código** — qualquer edição agora invalida o que está sendo verificado lá. É a
janela certa pra pagar a documentação, e é decisão do dono deste projeto
(31/08/2026) que ela seja paga **aqui**, não no commit:

> "As atualizações de documentação saem de commit e vão pra skill push. Quando?
> Quando o push tá acompanhando CI, mandando o agente ou um subagente organizar a
> documentação e os grafos. Ao finalizar, commita de novo. E só no próximo push o
> doc de atualização sobe junto."

**O procedimento, sempre nesta ordem:**

1. **Dispare o acompanhamento do CI primeiro** (fase 4). Ele roda sozinho; você
   não fica parada olhando.
2. **Invoque a skill `reconciliar-doc-e-grafo`** (do pacote `sdd` (`~/.claude/sdd`)).
   ⛔ **Ela mesma decide se este projeto tem com o que reconciliar** — a Fase 0
   dela mede, e manda não fazer nada quando o projeto não tem convenção de doc.
   Não decida isso por ela, e ⛔ não invente um processo de documentação que
   ninguém pediu caso ela devolva "nada a fazer".
3. **Passe o intervalo** que você guardou na fase 1: `<hash-do-upstream>..HEAD`.
   Sem ele a reconciliação enxerga um conjunto vazio.
4. **Ela termina num commit só de doc, que você NÃO pusha.** Ele fica local e sobe
   no próximo push, de carona.
5. **Volte a olhar o CI** e siga pra fase 5.

⛔ **Se o CI ficar vermelho no meio da reconciliação: pare a reconciliação.**
Vermelho é assunto seu (A LINHA), e a doc pode estar descrevendo código que vai
mudar. Nada de doc é commitado nesse caso.

⛔ **NÃO pushe o commit de doc.** Isso é o desenho, não esquecimento: pushar aqui
enfileira um segundo CI de 10 minutos pra provar que um `.md` não quebra build. A
dívida — remoto com código na frente da doc até o próximo push — é conhecida e
aceita pelo dono.

⚠️ **A árvore fica suja durante esta fase.** Se outra sessão estiver na mesma
pasta, isso é normal; o commit de doc leva **pathspec explícito, só `.md`**.

## Fase 5 — Veredito

Só existem três desfechos, e cada um tem sua frase:

| Situação | O que dizer |
|---|---|
| CI verde | **"Feito."** Commits, hash, e o que ficou verde |
| Sem CI no projeto | **"Pushado. Portões locais verdes — este projeto não tem CI pra confirmar."** Nunca chame de verificado |
| Parou por obstáculo de código | **"Missão não cumprida."** O que quebrou, onde, e que o push NÃO aconteceu |
| CI travado por pane | **"Pushado, CI pendente."** O diagnóstico + o comando exato pra retomar |

**Diga sempre o que aconteceu com a doc**, junto do veredito: "doc e grafo
reconciliados, commit `<hash>` local — sobe no próximo push", ou "o projeto não
tem skill de reconciliação, nada de doc foi tocado", ou "parei a reconciliação
porque o CI ficou vermelho". Commit local que ninguém mencionou vira surpresa no
`git status` da próxima sessão.

**Nunca diga "feito" sem o verde.** Se rodou só na máquina local, diga isso —
"passou aqui" e "passou no CI" não são a mesma frase, e projetos já tiveram build
verde local e vermelho no ambiente limpo.

## O que esta skill NÃO faz

- **Não decide o que commitar.** Ela leva o que JÁ está commitado até o fim. Se a
  árvore estiver suja, pergunte — não commite por conta própria. "O que entra no
  commit" é julgamento; "o que verificar" é receita.
- **Não conserta código** pra conseguir pushar (ver A LINHA).
- **Não pusha o commit de doc da fase 4.5.** Ele é local por desenho — pega carona
  no próximo push.
- **Não implanta.** Push ≠ deploy. Em muitos projetos o deploy é manual — diga
  isso ao usuário no veredito se for o caso, pra ele não achar que já está no ar.
