#!/usr/bin/env bash
# Verificação completa, em container: tipos, lint, cores, build e testes. As etapas rodam em paralelo.
# Uso: ./scripts/check.sh [api|front]
# O e2e da API usa o serviço db-teste, um banco na memória que sobe e some aqui. O de desenvolvimento não é tocado.
set -uo pipefail
cd "$(dirname "$0")/.."

alvo="${1:-tudo}"
case "$alvo" in tudo | api | front) ;; *) echo "Uso: $0 [api|front]" >&2; exit 2 ;; esac

docker compose config -q 2>/dev/null || { docker compose config -q; exit 1; }

logs=$(mktemp -d)
ao_sair() {
  rm -rf "$logs"
  [ "$alvo" = front ] || docker compose --profile teste rm -sf db-teste >/dev/null 2>&1
}
trap ao_sair EXIT
nomes=()
pids=()

etapa() { # etapa <nome> <serviço> <comando> [opções do docker compose run]
  local nome="$1" servico="$2" comando="$3"
  shift 3
  docker compose run --rm -T --no-deps -e CI=true "$@" "$servico" sh -c "$comando" >"$logs/$nome" 2>&1 </dev/null &
  nomes+=("$nome")
  pids+=($!)
}

if [ "$alvo" != front ]; then
  docker compose --profile teste up -d --wait db-teste >"$logs/db-teste" 2>&1 ||
    { cat "$logs/db-teste" >&2; echo "O banco de teste não subiu" >&2; exit 1; }
  etapa api-tipos api "npx tsc --noEmit --incremental false"
  etapa api-lint api 'npx eslint "{src,test}/**/*.ts"' # sem o --fix do "npm run lint", que altera arquivos
  etapa api-testes api "npm test"
  etapa api-e2e api "npm run test:e2e" -e DB_HOST=db-teste -e DB_NAME=banco_teste
fi
if [ "$alvo" != api ]; then
  etapa front-lint manager "npx eslint --ext .js,.jsx --max-warnings 0 src"
  # Cor escrita direto no componente: hexadecimal, função ou nome. As telas usam os tokens de src/index.css.
  etapa front-cores manager '
    grep -rnEi --include="*.css" --include="*.js" --include="*.jsx" --exclude="*.test.js" \
      -e "#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})([^0-9a-z_-]|\$)" -e "(rgb|hsl|hwb|lab|lch|oklab|oklch)a?\(" \
      -e "(color|background|border[a-z-]*|outline|shadow|fill|stroke)[\"]?: *[^;]*\b(white|black|red|green|blue|yellow|orange|gray|grey|brown|gold|pink|purple)\b" \
      src/components
    case $? in 0) echo "Cor fixa: use um token de src/index.css"; exit 1 ;; 1) exit 0 ;; *) exit 2 ;; esac'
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
