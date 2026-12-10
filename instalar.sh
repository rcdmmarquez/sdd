#!/bin/sh
# Liga o pacote sdd no nível do usuário SEM prefixo: /spec /plan /implant /push /pre-push /sdd …
# Fonte única: ~/.claude/sdd. Os links apontam pra cá; editar aqui vale na hora.
# Hooks: registrados em ~/.claude/settings.json (pedido-de-implantacao, code-review-ci-banco, feito-sem-portao).
set -eu
R="$HOME/.claude/sdd"
for d in "$R"/skills/*/; do n=$(basename "$d"); ln -sfn "$d" "$HOME/.claude/skills/$n"; done
for f in "$R"/commands/*.md; do ln -sf "$f" "$HOME/.claude/commands/$(basename "$f")"; done
for f in "$R"/agents/*.md; do ln -sf "$f" "$HOME/.claude/agents/$(basename "$f")"; done
echo "sdd ligado: $(ls "$R"/skills | wc -l | tr -d ' ') skills, $(ls "$R"/commands | wc -l | tr -d ' ') comandos, $(ls "$R"/agents | wc -l | tr -d ' ') agentes"
