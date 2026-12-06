#!/usr/bin/env node
/**
 * HOOK Stop — barra resposta que declara PRONTO / FEITO / CONCLUÍDO / ENTREGUE
 * sem que nenhum portão tenha rodado no turno.
 *
 * ⛔ POR QUE ISTO EXISTE (18/08/2026)
 *
 * A queixa do dono, literal: "feat que sobe em deploy e não funciona". O
 * `CLAUDE.md` já dizia "não afirme funciona sem evidência" — texto, e texto
 * já falhou aqui. Este hook é a versão mecânica: se a resposta contém
 * palavra de conclusão e o turno não tem `tsc`, `vitest`/`npm run test`,
 * lint, testes ou build do projeto, ela não sai.
 *
 * ⚠️ O QUE ELE PROVA E O QUE NÃO PROVA:
 *
 *  • Prova que um portão RODOU. Não lê o resultado — se rodou e ficou
 *    vermelho, é a régua de honestidade do agente (e o Revisor) que pega. Ler
 *    stdout de tool_result aqui seria frágil e o hook viraria parser.
 *  • Não distingue "feito" de produto de "feito" de conversa ("feito, apaguei
 *    o arquivo temporário"). Falso positivo é aceito: a saída é reescrever
 *    sem a palavra, ou marcar `(sem portão — não é código)`.
 *
 * ⛔ Nunca barra por falha de infra (transcript ilegível → exit 0), nem duas
 * vezes no mesmo turno (`stop_hook_active`).
 */
import { readFileSync } from "node:fs";

let entrada = {};
try {
	entrada = JSON.parse(readFileSync(0, "utf8") || "{}");
} catch {
	process.exit(0);
}
if (entrada.stop_hook_active) process.exit(0);
const caminho = entrada.transcript_path;
if (!caminho) process.exit(0);

let linhas;
try {
	linhas = readFileSync(caminho, "utf8")
		.split("\n")
		.filter((l) => l.startsWith("{"))
		.map((l) => {
			try {
				return JSON.parse(l);
			} catch {
				return null;
			}
		})
		.filter(Boolean);
} catch {
	process.exit(0);
}

let inicio = -1;
for (let i = linhas.length - 1; i >= 0; i--) {
	const d = linhas[i];
	if (d.type === "user" && !d.isSidechain && typeof d.message?.content === "string") {
		inicio = i;
		break;
	}
}
if (inicio < 0) process.exit(0);

/** Portões comuns (qualquer stack) — qualquer um deles no turno satisfaz. */
const PORTAO = /\b(npx\s+tsc|tsc\s+(--noEmit|-p|-b)|vue-tsc|npx\s+(vitest|jest|biome|eslint|playwright)|(npm|pnpm|yarn|bun)\s+(run\s+)?(test|check|build|lint|typecheck|fatos)\b|pytest|python\s+-m\s+pytest|ruff\s+check|mypy|cargo\s+(test|build|check|clippy)|go\s+(test|build|vet)|mvn\s+(test|verify)|gradle\w*\s+(test|build)|dotnet\s+(test|build)|rspec|phpunit|make\s+(test|check|build)|node\s+scripts\/verificar-fatos)/;

let rodouPortao = false;
let houveEscrita = false;
const textos = [];
for (const d of linhas.slice(inicio + 1)) {
	if (d.isSidechain || d.type !== "assistant") continue;
	for (const b of d.message?.content ?? []) {
		if (b.type === "tool_use") {
			const n = String(b.name);
			if (n === "Bash" && PORTAO.test(String(b.input?.command ?? ""))) rodouPortao = true;
			if (n === "Edit" || n === "Write" || n === "NotebookEdit") houveEscrita = true;
			// Subagente Implementador roda os portões por dentro; o orquestrador ainda
			// tem que rodar os dele — mas um Agent no turno indica loop, não
			// afirmação solta. Conta como escrita, não como portão.
			if (n === "Agent") houveEscrita = true;
		}
		if (b.type === "text" && b.text) textos.push(b.text);
	}
}

// Só interessa quando o turno ESCREVEU algo (código, doc, config) e depois
// declarou pronto. Resposta de conversa que diz "feito" sem ter tocado nada
// não é o caso — seria falso positivo puro.
if (!houveEscrita) process.exit(0);
if (rodouPortao) process.exit(0);

const resposta = textos.join("\n");

const DECLAROU_PRONTO =
	/\b(pronto|feito|conclu[íi]d[oa]|entregue|finalizad[oa]|implantad[oa]|implementad[oa]|resolvid[oa]|corrigid[oa]|funciona(ndo)?|est[áa] (no ar|ok|verde|passando)|tudo (verde|certo|ok))\b/i;
// As categorias de status do framework são a forma HONESTA de reportar —
// "implementado, aguardando revisão" contém "implementado" e não pode ser
// barrada. Quem usa o vocabulário certo passa.
const RESSALVA =
	/\b(sem port[ãa]o|n[ãa]o rodei|n[ãa]o verifiquei|falta (rodar|verificar|testar)|ainda n[ãa]o (rodei|testei|verifiquei)|n[ãa]o [ée] c[óo]digo|aguardando revis[ãa]o|em corre[çc][ãa]o|bloqueado|depend[êe]ncia externa|n[ãa]o iniciado)\b/i;

if (!DECLAROU_PRONTO.test(resposta)) process.exit(0);
if (RESSALVA.test(resposta)) process.exit(0);

const m = resposta.match(DECLAROU_PRONTO);
const trecho = m ? resposta.slice(Math.max(0, m.index - 50), m.index + 60).replace(/\s+/g, " ") : "";

const motivo = [
	"⛔ DECLAROU PRONTO SEM RODAR PORTÃO NESTE TURNO.",
	`O turno escreveu arquivo e a resposta diz “…${trecho}…”, mas nenhum portão rodou depois do prompt`,
	"do dono (typecheck / lint / testes / build do projeto). É exatamente 'feat que sobe e",
	"não funciona'.",
	"Faça UMA das duas coisas e responda de novo:",
	"  1. RODE os portões pertinentes e COLE a saída junto da conclusão; ou",
	"  2. REESCREVA sem declarar pronto — use as categorias: implementado, aguardando revisão / em correção /",
	"     bloqueado — ou marque explicitamente `(sem portão — não é código)`.",
].join("\n");

process.stdout.write(JSON.stringify({ decision: "block", reason: motivo }));
