#!/usr/bin/env node
/**
 * HOOK UserPromptSubmit — todo PEDIDO DE IMPLANTAÇÃO recebe o contrato SDD no
 * próprio turno, proporcional ao risco. É o que transforma o "loop até
 * evidência" em COMPORTAMENTO, e não em skill que alguém precisa lembrar de
 * chamar.
 *
 * ⛔ POR QUE ISTO EXISTE (18/08/2026) — decisão do dono, palavras dele:
 *
 *   "esse acionamento de implementação em loop não é pra ser skill, é pra ser
 *    comportamento... a não ser que tu só consiga garantir qualidade com skill"
 *
 * Skill é texto que só carrega quando o agente lembra de invocar; CLAUDE.md
 * é texto carregado no início e que decai ao longo da sessão — os dois já
 * falharam aqui. Hook é o único mecanismo deste harness que entrega a regra
 * NO MOMENTO em que o pedido chega, sem depender de memória nem de boa
 * vontade. Por isso o loop mora aqui.
 *
 * O que ele faz: detecta pedido de implantação (verbo de construir/mudar/
 * corrigir + substantivo de código/feature) e injeta o contrato — completo
 * pra frente de risco (dinheiro, mensagem, IA, fila, RLS, auth, "corrija
 * tudo"), curto pro resto. Não injeta em pergunta, conversa ou pedido de
 * leitura.
 *
 * ⚠️ Vai dar falso positivo ("cria uma conta no provedor de pagamento" não é implantação de
 * código). O custo é um bloco de texto a mais num turno; o custo do falso
 * negativo foi três módulos que nunca chegaram a "concluído".
 */
import { readFileSync } from "node:fs";

let entrada = {};
try {
	entrada = JSON.parse(readFileSync(0, "utf8") || "{}");
} catch {
	process.exit(0);
}
const prompt = String(entrada.prompt ?? "");

// Comando de skill explícito já traz o próprio procedimento — não duplica.
if (/^\s*\//.test(prompt)) process.exit(0);

/** Verbos de fazer + objeto de código. Os dois têm que aparecer. */
const VERBO_DE_FAZER =
	/\b(implant|implement|constr[uó]|cri(a|e|ar)|faz(er|)|adicion|coloc|bot(a|e|ar)|corrig|consert|arrum|ajust|mud(a|e|ar)|troc(a|e|ar)|refator|reescrev|migr|integr|conect|lig(a|ue|ar)|entreg|termin|finaliz|deix(a|e|ar) (pronto|funcionando)|resolv|fech(a|e|ar))\w*/i;
const OBJETO_DE_CODIGO =
	/\b(feature|funcionalidade|m[óo]dulo|tela|p[áa]gina|bot[ãa]o|componente|tabela|coluna|migration|migra[çc][ãa]o|rota|endpoint|api|webhook|fila|job|cron|agente|automa[çc][ãa]o|fluxo|hook|action|query|guarda|teste|bug|erro|defeito|regra|valida[çc][ãa]o|permiss[ãa]o|rls|login|cadastro|checkout|cobran[çc]a|assinatura|licen[çc]a|whatsapp|e-?mail|relat[óo]rio|dashboard|kanban|inbox|conversa|c[óo]digo)\b/i;

if (!(VERBO_DE_FAZER.test(prompt) && OBJETO_DE_CODIGO.test(prompt))) process.exit(0);

/**
 * Risco alto = loop completo (Implementador por fase + UMA rodada de revisão adversarial por fase + review final).
 * A lista é a do framework loop de implantação, seção "Quando usar", mais os eixos que
 * já custaram produção aqui (auth, RLS, dinheiro).
 */
const RISCO_ALTO =
	/\b(dinheiro|cobran|pagament|assinatura|licen[çc]a|estorno|pre[çc]o|plano|billing|mensag|whatsapp|inbox|conversa|agente|ia\b|llm|prompt|automa[çc]|fluxo|fila|outbox|job|cron|retry|webhook|banco|migration|migra[çc]|rls|policy|permiss|credencial|auth|login|senha|sess[ãa]o|token|seguran|isolamento|multi-?tenant|tenant|corrig(e|ir) tudo|deix(a|e|ar) pronto|revis(a|e|ar) (tudo|profund)|ponta a ponta)\b/i;

const alto = RISCO_ALTO.test(prompt);

const cabeca = alto
	? "⛔ PEDIDO DE IMPLANTAÇÃO — RISCO ALTO. Loop completo, sem exceção e sem limite de rodadas:"
	: "⛔ PEDIDO DE IMPLANTAÇÃO — risco baixo. Ciclo curto, mas com as MESMAS regras de prova:";

const comum = [
	"A sequência técnica é definir escopo/provas → implementar → revisar → commit/push, quando autorizados.",
	"A autorização explícita para a sequência vale até concluir o escopo: NÃO peça nova aprovação",
	"nem exija repetir comandos a cada etapa. Registre a autorização e siga; não amplie o escopo autorizado.",
	"Spec e plano formais só quando o dono solicitar; ajustes e restaurações autorizados não param por formalidade.",
	"O que vale em todos eles:",
	"0. MEDIR antes de qualquer coisa: grep / git log -S / language server / rodar guarda. Doc é pista, não fonte.",
	"   Diferencie 'não encontrei (escopo X)' de 'não existe'. Toda afirmação carrega medido/inferido/li em.",
	"   ⛔ VERDE DE TESTE DECLARA ONDE RODA: 'verde no CI' ou 'verde local com <VAR>, NÃO roda em CI' (= pendência).",
	"   Ao rodar suíte, LEIA e diga o número de skipped junto com o de passed — teste que pulou não passou.",
	"1. Quando solicitado, /spec → onde o projeto guarda specs (ex.: docs/specs/AAAA-MM-DD-<nome>-design.md) — LISTA DE ASSERÇÕES verificáveis",
	"   (sucesso, falha, retry, concorrência, dado legado). Fato de repositório carrega o comando que o mede (bloco ```fato``` se o projeto tiver).",
	"   Respeite aprovação já dada para o escopo; só aguarde confirmação se o dono pediu essa parada.",
	"2. Quando solicitado, /plan detalha as provas por asserção. Mesmo sem documento formal, declare a prova",
	"   (qual guarda ou execução) ANTES de codar e organize os lotes por risco;",
	"   brief por lote. ⛔ NUNCA estime tempo de trabalho (ordem do dono, 10/10).",
];

const loopAlto = [
	"3. /implant → executa FASE A FASE dentro do escopo autorizado; segue o plano quando houver.",
	"   Ausência de spec/plano formal não bloqueia trabalho autorizado: declare escopo e provas e execute.",
	"   Fases em ORDEM DE RISCO (posse, fencing, idempotência, fila, isolamento, observabilidade ANTES de UI).",
	"4. FASE: Agent(subagent_type:'implementador') ← brief. Até 3 EM PARALELO numa mensagem só, e SÓ quando as",
	"   fatias são independentes (arquivos disjuntos, sem migration, sem tocar o mesmo mecanismo). Banco/dinheiro/",
	"   auth/fila/RLS = UMA por vez. Devolve contrato ✅/❌ com evidência + provas mutantes + LIMITAÇÕES.",
	"   Você roda os portões focais (tsc, check, testes do módulo, fatos) — não confia — e conserta vermelho AGORA.",
	"5. REVIEW ADVERSARIAL — UMA rodada por fase, multi-agente, em PARALELO numa mensagem só:",
	"   Agent(subagent_type:'revisor') × N, cada um com UMA dimensão, cegos entre si, com escopo/provas + diff +",
	"   testes (SPEC/plano se solicitados), NUNCA a defesa. Dimensões: (1) correção/concorrência/falha·retry (2) segurança·RLS·multi-tenant",
	"   (3) contrato: atendeu o escopo aprovado? (4) qualidade das guardas: mutante que SOBREVIVE, guarda vazia/muda.",
	"   Se mexeu em tela, Agent(subagent_type:'tester') vai JUNTO na mesma mensagem (SPEC + URL + credencial",
	"   autorizada, nunca o diff) → achados com passos + screenshot + PASSOU/NÃO PASSOU, no MESMO pacote de",
	"   correção. ⛔ Este É o code-review da frente: confere código E aderência a plano+spec.",
	"6. CORRIGIR: VOCÊ, com o contexto inteiro, junta os achados num pacote só. Para cada crítico/importante:",
	"   (a) ⛔ GUARDA PRIMEIRO — escreva e rode: TEM que ficar VERMELHA agora, cole o vermelho (guarda que nasce",
	"   verde é guarda vazia, reescreva); (b) só então o conserto — ⛔ se o revisor sugeriu solução, IGNORE-A e",
	"   escreva a sua olhando a guarda (a dele tem a forma do mutante dele); (c) guarda verde, saída colada.",
	"   'menor' de estilo NÃO conserta — anota. ⛔ Achado fechado SEM guarda entra NOMEADO em 'O que NÃO foi",
	"   validado'. ⛔ NÃO abra segunda rodada de revisão na mesma fase. Fechar a fase = guardas novas + ⛒ a SUÍTE",
	"   ACUMULADA da frente (todas as guardas das fases anteriores — é o que pega o vizinho reaberto) + portões.",
	"7. INTEGRAR: suíte completa (LEIA os skipped), build, advisors se tocou banco. Depois o SEGUNDO e ÚLTIMO",
	"   review adversarial, sobre a implantação INTEIRA (diff da frente toda), mesmo padrão + uma dimensão só dele:",
	"   a COSTURA ENTRE FASES (o que nenhum review de fase podia ver). Você corrige com a mesma ordem do item 6.",
	"8. ENCERRAR só pelo `pronto quando` do goal + PLACAR DE CALIBRAÇÃO no progresso (dos achados crítico/",
	"   importante do review FINAL, quantos estavam dentro de fase já revisada = escaparam). Registro em",
	"   onde o projeto guarda handover (ex.: docs/handover/<NN-modulo>/progresso-<nome>.md) — UM arquivo sobrescrito, e ele É o handover da frente:",
	"   estado (mesa/banco/commit) · achados por fase · ⛔ O QUE NÃO FOI VALIDADO (portão que não rodou, nomeado) ·",
	"   COMANDOS literais de retomada · armadilhas deste ambiente · autorizações vivas do dono · regras da mesa",
	"   (worktree compartilhado: o que NÃO reverter). Tudo isso com STATUS POR CATEGORIA:",
	"   concluído e revisado · implementado, aguardando revisão · em correção · bloqueado · não iniciado ·",
	"   dependência externa. 'Feito' sem categoria não existe. Spec/plano/progresso morrem quando sobe.",
];

const loopBaixo = [
	"3. Implementar em fatia que fecha sozinha (escopo e prova declarada são obrigatórios, mesmo sem SPEC formal).",
	"   Achado de review vira GUARDA antes do fix.",
	"4. Portões: tsc, check, testes tocados, fatos. Cole a saída — 'passou' sem saída não vale.",
	"5. UMA rodada de revisão adversarial no diff antes de dizer pronto, se tocou lógica: Agent(subagent_type:'revisor'),",
	"   1 a 2 dimensões em paralelo. Se mudou tela, Agent(subagent_type:'tester') na MESMA mensagem, perspectiva leigo,",
	"   na URL com credencial autorizada, ANTES do dono olhar → PASSOU/NÃO PASSOU. Você corrige os achados e",
	"   avança — ⛔ sem segunda rodada de revisão no mesmo diff.",
	"6. Relatório com STATUS POR CATEGORIA (concluído e revisado / implementado, aguardando revisão / em correção /",
	"   bloqueado / dependência externa) + O QUE NÃO FOI VALIDADO, nomeado. O hook Stop barra 'pronto/feito' sem portão.",
];

const rodape = [
	"⛔ Pare por decisão de produto em aberto, migration destrutiva ainda não autorizada, segredo/config só dele,",
	"efeito externo ou custo recorrente novo fora do escopo aprovado. Deploy sem autorização não pode ser feito; se o dono reservou o deploy para si, não publique.",
	"Aprovação anterior vale para a ação coberta; mudança de risco/escopo exige nova decisão. Dificuldade técnica não trava.",
	"⛔ Não commite nem pushe sem pedido; o pedido pode estar na autorização anterior da sequência, sem repeti-lo.",
	"⛔ Papéis e skills vêm do pacote sdd (`~/.claude/sdd`) (valem em qualquer projeto e conta):",
	"agentes implementador (Sonnet) · revisor (Opus, sem Edit) · tester — do pacote sdd (`~/.claude/sdd`).",
	"⛔ NUNCA passe model: na chamada do Agent — sobrepõe o arquivo do papel.",
	"Porta explícita da orquestração completa: /implant <frente>; fluxo inteiro: /sdd.",
];

const contexto = [cabeca, ...comum, ...(alto ? loopAlto : loopBaixo), ...rodape].join("\n");

process.stdout.write(
	JSON.stringify({
		hookSpecificOutput: { hookEventName: "UserPromptSubmit", additionalContext: contexto },
	}),
);
