#!/usr/bin/env bash
# Hook PreToolUse (Bash): o push é passo manual. O Claude prepara os comandos e para.
# Bloqueia `git push` mesmo com opções globais no meio (git -C <pasta> push).
# Não bloqueia comandos que só mencionam "push" (git log --grep=push).
# Sem jq ou sem JSON válido, não bloqueia.
set -euo pipefail

comando=$(jq -r '.tool_input.command // ""' 2>/dev/null || true)
[ -z "$comando" ] && exit 0

if printf '%s' "$comando" | grep -Eq '(^|[^A-Za-z_-])git([[:space:]]+-{1,2}[^[:space:]]+([[:space:]]+[^[:space:]-][^[:space:]]*)?)*[[:space:]]+push([^A-Za-z_-]|$)'; then
  jq -cn '{hookSpecificOutput: {hookEventName: "PreToolUse", permissionDecision: "deny",
    permissionDecisionReason: "O push é manual neste projeto. Entregue o comando para o dev rodar no terminal."}}'
fi
exit 0
