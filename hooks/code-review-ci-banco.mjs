#!/usr/bin/env node
/**
 * HOOK UserPromptSubmit — todo `/code-review` ganha a fase "CI + banco do zero".
 *
 * ⛔ Ordem do dono (10/12/2026): "em ambas [/code-review e /implant], tem que ter um momento de
 * checagem dos arquivos para ver se eles quebrariam/deixariam CI e banco do Zero em vermelho."
 *
 * O `/code-review` é skill EMBUTIDA do Claude Code — o texto dela não é editável. Hook é o único
 * jeito de acrescentar uma fase a ela que não dependa de alguém lembrar. O procedimento mora num
 * arquivo só (`referencias/checagem-ci-e-banco-do-zero.md`), o mesmo que o `/implant` usa: as duas
 * portas não podem derivar uma da outra.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

let entrada = {};
try {
	entrada = JSON.parse(readFileSync(0, "utf8") || "{}");
} catch {
	process.exit(0);
}
const prompt = String(entrada.prompt ?? "");

// Só o comando digitado: `/code-review` (com ou sem nível/alvo/bandeiras). `/code-review:code-review` (plugin oficial) também.
if (!/^\s*\/code-review(?::code-review)?(\s|$)/i.test(prompt)) process.exit(0);
// `ultra` roda na nuvem, fora desta sessão — a fase não teria onde rodar.
if (/^\s*\/code-review\S*\s+(?:\S+\s+)*ultra\b/i.test(prompt)) process.exit(0);

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const procedimento = path.join(raiz, "referencias", "checagem-ci-e-banco-do-zero.md");

const texto = `⛔ FASE OBRIGATÓRIA DESTE /code-review — CI + BANCO DO ZERO (ordem do dono, 10/12/2026).
Além da revisão de bugs, sobre o MESMO alvo: leia e execute ${procedimento}
(os arquivos mudados deixariam algum passo do CI ou do workflow "Banco do zero" vermelho? — formatação,
partição do typecheck, guardas de repositório, suíte -pg fora da lista do workflow, migration que só
aplica na produção, privilégio do service_role, ordem de timestamp, segredo no diff).
Cada vermelho vira ACHADO na mesma lista final (categoria "ci-vermelho" ou "banco-do-zero-vermelho"),
com o arquivo, o passo do workflow que cai e o comando que reproduz. O que não rodou sai como
"não rodado"/"inferido por leitura", nunca como verde. Portão pesado segue a regra de RAM/fila do projeto.`;

process.stdout.write(
	JSON.stringify({ hookSpecificOutput: { hookEventName: "UserPromptSubmit", additionalContext: texto } }),
);
