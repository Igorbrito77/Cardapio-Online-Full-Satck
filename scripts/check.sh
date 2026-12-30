#!/usr/bin/env bash
# Verificação completa, em container: tipos, lint, cores, build e testes. As etapas rodam em paralelo.
# Uso: ./scripts/check.sh [api|front]
# O e2e da API usa o serviço db-teste, um banco na memória que sobe e some aqui. O de desenvolvimento não é tocado.
set -uo pipefail
cd "$(dirname "$0")/.."

alvo="${1:-tudo}"
case "$alvo" in tudo | api | front) ;; *) echo "Uso: $0 [api|front]" >&2; exit 2 ;; esac

docker compose config -q 2>/dev/null || { docker compose config -q; exit 1; }

# Roda no container do front (grep do busybox). Acha hexadecimal, rgb()/hsl() e nome de cor do CSS em propriedade de cor.
read -r -d '' FRONT_CORES <<'FIM'
NOMES='aliceblue|antiquewhite|aqua|aquamarine|azure|beige|bisque|black|blanchedalmond|blue|blueviolet|brown|burlywood|cadetblue|chartreuse|chocolate|coral|cornflowerblue|cornsilk|crimson|cyan|darkblue|darkcyan|darkgoldenrod|darkgray|darkgreen|darkgrey|darkkhaki|darkmagenta|darkolivegreen|darkorange|darkorchid|darkred|darksalmon|darkseagreen|darkslateblue|darkslategray|darkslategrey|darkturquoise|darkviolet|deeppink|deepskyblue|dimgray|dimgrey|dodgerblue|firebrick|floralwhite|forestgreen|fuchsia|gainsboro|ghostwhite|gold|goldenrod|gray|green|greenyellow|grey|honeydew|hotpink|indianred|indigo|ivory|khaki|lavender|lavenderblush|lawngreen|lemonchiffon|lightblue|lightcoral|lightcyan|lightgoldenrodyellow|lightgray|lightgreen|lightgrey|lightpink|lightsalmon|lightseagreen|lightskyblue|lightslategray|lightslategrey|lightsteelblue|lightyellow|lime|limegreen|linen|magenta|maroon|mediumaquamarine|mediumblue|mediumorchid|mediumpurple|mediumseagreen|mediumslateblue|mediumspringgreen|mediumturquoise|mediumvioletred|midnightblue|mintcream|mistyrose|moccasin|navajowhite|navy|oldlace|olive|olivedrab|orange|orangered|orchid|palegoldenrod|palegreen|paleturquoise|palevioletred|papayawhip|peachpuff|peru|pink|plum|powderblue|purple|rebeccapurple|red|rosybrown|royalblue|saddlebrown|salmon|sandybrown|seagreen|seashell|sienna|silver|skyblue|slateblue|slategray|slategrey|snow|springgreen|steelblue|tan|teal|thistle|tomato|turquoise|violet|wheat|white|whitesmoke|yellow|yellowgreen'
FORA="(.*[^a-z-])?($NOMES)([^a-z-]|\$)"
: >/tmp/achados
for padrao in \
  '#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})([^0-9a-z_-]|$)' \
  '(rgb|hsl|hwb|lab|lch|oklab|oklch)a?\(' \
  "(color|background|border|outline|shadow|fill|stroke)[a-z-]*[^[:alnum:]-]{0,2}[[:space:]]*[:=]$FORA" \
  "drop-shadow\($FORA"; do
  grep -rnEi --include='*.css' --include='*.js' --include='*.jsx' --exclude='*.test.js' -e "$padrao" src/components >>/tmp/achados
  [ $? -ge 2 ] && exit 2
done
if [ -s /tmp/achados ]; then cat /tmp/achados; echo 'Cor fixa: use um token de src/index.css'; exit 1; fi
FIM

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
  # Cor escrita direto nos componentes: as telas usam os tokens de src/index.css. Não vê valor em outra linha nem fora
  # de src/components.
  etapa front-cores manager "$FRONT_CORES"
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
