---
name: planning-and-task-breakdown
description: Quebra uma spec em tasks ordenadas com critério de aceite. Invocada SOMENTE pelo comando /plan ou pela skill `sdd` — não dispare sozinha.
---

# Planning and Task Breakdown

## Overview

> ⛔ **Regra do dono (10/10/2026): NUNCA estime tempo de trabalho** — nem horas, nem faixa, nem "sessões". Palavras dele: *"sempre vem errado... tu acabou de me passar 12h de trabalho corrido e com ctz em 1 ou 2 h tá pronto"*. Tamanho de tarefa se mede em arquivos/escopo, nunca em tempo.

Decompose work into small, verifiable tasks with explicit acceptance criteria. Good task breakdown is the difference between an agent that completes work reliably and one that produces a tangled mess. Every task should be small enough to implement, test, and verify in a single focused session.

## When to Use

- You have a spec and need to break it into implementable units
- A task feels too large or vague to start
- Work needs to be parallelized across multiple agents or sessions
- You need to communicate scope to a human
- The implementation order isn't obvious

**When NOT to use:** Single-file changes with obvious scope, or when the spec already contains well-defined tasks.

## The Planning Process

### Step 1: Enter Plan Mode

Before writing any code, operate in read-only mode:

- Read the spec and relevant codebase sections
- Identify existing patterns and conventions
- Map dependencies between components
- Note risks and unknowns

**Do NOT write code during planning.** The output is ONE plan document (where it lives: see "Output Files"), not implementation. ⛔ No `tasks/todo.md`, no checklist file.

Every repository fact you rely on goes into the plan's `## Fatos medidos` section **as you measure it**, with the command that produced it. A fact you only inferred is not a premise: it becomes the plan's first step ("measure X").

### Step 2: Identify the Dependency Graph

Map what depends on what:

```
Database schema
    │
    ├── API models/types
    │       │
    │       ├── API endpoints
    │       │       │
    │       │       └── Frontend API client
    │       │               │
    │       │               └── UI components
    │       │
    │       └── Validation logic
    │
    └── Seed data / migrations
```

Implementation order follows the dependency graph bottom-up: build foundations first.

### Step 3: Slice Vertically

Instead of building all the database, then all the API, then all the UI — build one complete feature path at a time:

**Bad (horizontal slicing):**
```
Task 1: Build entire database schema
Task 2: Build all API endpoints
Task 3: Build all UI components
Task 4: Connect everything
```

**Good (vertical slicing):**
```
Task 1: User can create an account (schema + API + UI for registration)
Task 2: User can log in (auth schema + API + UI for login)
Task 3: User can create a task (task schema + API + UI for creation)
Task 4: User can view task list (query + API + UI for list view)
```

Each vertical slice delivers working, testable functionality.

### Step 4: Write Tasks

Each task follows this structure:

```markdown
## Task [N]: [Short descriptive title]

**Description:** One paragraph explaining what this task accomplishes.

**Acceptance criteria:**
- [Specific, testable condition]
- [Specific, testable condition]

**Proof (declared BEFORE ordering the slices):** for each spec assertion this task closes, the named guard (test) or the execution (screen used, query run) that proves it. An assertion with no declared proof does not enter a slice.

**Verification:**
- Tests pass: [the repository's focused-test command]
- Build succeeds: [the repository's build command]
- Manual check: [description of what to verify]

**Dependencies:** [Task numbers this depends on, or "None"]

**Files likely touched:**
- `src/path/to/file.ts`
- `tests/path/to/test.ts`

**Estimated scope:** [Small: 1-2 files | Medium: 3-5 files | Large: 5+ files]
```

### Step 5: Order and Checkpoint

Arrange tasks so that:

1. Dependencies are satisfied (build foundation first)
2. Each task leaves the system in a working state
3. Verification checkpoints occur after every 2-3 tasks
4. High-risk tasks are early (fail fast)

Add explicit checkpoints:

```markdown
## Checkpoint: After Tasks 1-3
- All tests pass
- Application builds without errors
- Core user flow works end-to-end
- Review with human before proceeding
```

## Task Sizing Guidelines

| Size | Files | Scope | Example |
|------|-------|-------|---------|
| **XS** | 1 | Single function or config change | Add a validation rule |
| **S** | 1-2 | One component or endpoint | Add a new API endpoint |
| **M** | 3-5 | One feature slice | User registration flow |
| **L** | 5-8 | Multi-component feature | Search with filtering and pagination |
| **XL** | 8+ | **Too large — break it down further** | — |

If a task is L or larger, it should be broken into smaller tasks. An agent performs best on S and M tasks.

**When to break a task down further:**
- It touches more than ~5 files
- You cannot describe the acceptance criteria in 3 or fewer bullet points
- It touches two or more independent subsystems (e.g., auth and billing)
- You find yourself writing "and" in the task title (a sign it is two tasks)

## Output Files

- **One plan document.** Where it lives is the project's call: read the project's `CLAUDE.md` / `docs/README.md` first (e.g. `docs/plans/AAAA-MM-DD-nome.md`). Only if the project says nothing, use `docs/plans/AAAA-MM-DD-<name>.md`.
- ⛔ **No `tasks/todo.md` and no checklist file.** A `- [ ]` box on disk rots: nobody comes back to tick it, and the doc starts lying about what is left. The live task list lives **in the session** (TaskCreate/TaskUpdate); the status per phase lives in `/implant`'s progress file, never in the plan.

## Plan Document Template

````markdown
# Plano: [Feature/Project Name]

```goal
resultado: <UMA frase, no observável — o que a PESSOA passa a conseguir fazer>
pronto quando: <a evidência ÚNICA que fecha — qual asserção da spec, com guarda verde ou tela usada>
⛔ NÃO é este goal: <o vizinho tentador, nomeado>
```

## Fatos medidos
| Fato | Como foi medido |
|------|-----------------|
| [fact the plan relies on] | `[command]` → [result] |

## Decisões de arquitetura
- [Decision and rationale]

## Prova de cada asserção
| Asserção da spec | Prova (guarda nomeada ou execução) | Fatia |
|------------------|------------------------------------|-------|
| [A1] | `tests/x.test.ts` › "[test name]" | 1 |

## Fases

### Fase 1: [name] (risco: banco/permissão/... ou baixo)
- Fatia 1: [vertical slice] — aceite: [...] — prova: [...]
- Fatia 2: ...

**Checkpoint:** [what must be true before Phase 2 — tests, build, flow used]

### Fase 2: ...

## Riscos
| Risco | Impacto | Mitigação |
|-------|---------|-----------|
| [Risk] | [Alto/Médio/Baixo] | [Strategy] |

## Perguntas abertas (só negócio, pro dono)
- [Question]

## Próximo passo
[ONE action — the first thing `/implant` does. `/implant` keeps this alive in its progress file, replacing it every phase.]
````

## Parallelization Opportunities

When multiple agents or sessions are available:

- **Safe to parallelize:** Independent feature slices, tests for already-implemented features, documentation
- **Must be sequential:** Database migrations, shared state changes, dependency chains
- **Needs coordination:** Features that share an API contract (define the contract first, then parallelize)

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "I'll figure it out as I go" | That's how you end up with a tangled mess and rework. 10 minutes of planning saves hours. |
| "The tasks are obvious" | Write them down anyway. Explicit tasks surface hidden dependencies and forgotten edge cases. |
| "Planning is overhead" | Planning is the task. Implementation without a plan is just typing. |
| "I can hold it all in my head" | Context windows are finite. Written plans survive session boundaries and compaction. |

## Red Flags

- Starting implementation without a written task list
- Tasks that say "implement the feature" without acceptance criteria
- No verification steps in the plan
- All tasks are XL-sized
- No checkpoints between tasks
- Dependency order isn't considered

## Verification

Before starting implementation, confirm:

- The plan opens with the `goal` block, all three lines filled
- Every spec assertion has a declared proof, and sits in a slice
- Every task has acceptance criteria and a verification step
- Task dependencies are identified and ordered correctly (risk first)
- No task touches more than ~5 files
- Checkpoints exist between major phases
- The human has reviewed and approved the plan

**The 5-question test** — the written plan (not your context) must answer on its own:

| Question | Answer lives in |
|---|---|
| What's the goal? | `goal` → `resultado` |
| When is it done? | `goal` → `pronto quando` |
| What do I know, and how? | `## Fatos medidos` |
| Where am I going? | phases, slices, proof per assertion |
| What do I do now? | `## Próximo passo` |

An answer that only exists in your head does not count: the next session won't have it.

## See Also

Acceptance criteria are per-task and answer "did we build the right thing?". They sit on top of the project-wide Definition of Done, the standing bar every task clears before it counts as done. See `../../references/definition-of-done.md`.
