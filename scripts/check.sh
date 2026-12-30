#!/usr/bin/env bash
# Verificação completa, em container: tipos, lint, build e testes. As etapas rodam em paralelo.
# Uso: ./scripts/check.sh [api|front]
# O e2e da API fica de fora: ele usaria o banco de desenvolvimento, porque ainda não há um de teste.
set -uo pipefail
cd "$(dirname "$0")/.."

alvo="${1:-tudo}"
case "$alvo" in tudo | api | front) ;; *) echo "Uso: $0 [api|front]" >&2; exit 2 ;; esac

docker compose config -q 2>/dev/null || { docker compose config -q; exit 1; }

logs=$(mktemp -d)
trap 'rm -rf "$logs"' EXIT
nomes=()
pids=()

etapa() { # etapa <nome> <serviço> <comando>
  docker compose run --rm -T --no-deps -e CI=true "$2" sh -c "$3" >"$logs/$1" 2>&1 </dev/null &
  nomes+=("$1")
  pids+=($!)
}

if [ "$alvo" != front ]; then
  etapa api-tipos api "npx tsc --noEmit --incremental false"
  etapa api-lint api 'npx eslint "src/**/*.ts"' # sem o --fix do "npm run lint", que altera arquivos
  etapa api-testes api "npm test"
fi
if [ "$alvo" != api ]; then
  etapa front-lint manager "npx eslint --ext .js,.jsx --max-warnings 0 src"
  etapa front-build manager "BUILD_PATH=/tmp/build npm run build" # fora da pasta montada, para não criar arquivo do root
  etapa front-testes manager "npm test"
fi

falhas=0
for i in "${!pids[@]}"; do
  if wait "${pids[$i]}"; then
    echo "OK     ${nomes[$i]}"
  else
    falhas=$((falhas + 1))
    echo "FALHOU ${nomes[$i]}"
    tail -n 40 "$logs/${nomes[$i]}" | sed 's/^/       /'
  fi
done
exit $((falhas > 0))
