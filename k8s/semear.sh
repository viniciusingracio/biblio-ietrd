#!/usr/bin/env bash
# Carrega os dados FICTÍCIOS de prisma/seed.ts no banco de teste do cluster.
# Precisa da imagem auxiliar: docker build --target build -t biblio-ietrd:seed .
set -euo pipefail
export KUBECONFIG="${KUBECONFIG:-$HOME/.kube/config}"
PORTA="${PORTA:-33306}"
LOG="$(mktemp)"
kubectl -n biblio port-forward --address 127.0.0.1 service/mariadb "$PORTA:3306" > "$LOG" 2>&1 &
TUNEL=$!
trap 'kill "$TUNEL" 2>/dev/null || true; rm -f "$LOG"' EXIT
for _ in $(seq 30); do
  grep -q "Forwarding from" "$LOG" && break
  kill -0 "$TUNEL" 2>/dev/null || { cat "$LOG" >&2; exit 1; }
  sleep 0.5
done
grep -q "Forwarding from" "$LOG" || { echo "O túnel para o banco não abriu." >&2; exit 1; }
DATABASE_URL="$(kubectl -n biblio get secret biblio-app -o jsonpath='{.data.DATABASE_URL}' | base64 -d \
  | sed "s#@mariadb:3306/#@127.0.0.1:$PORTA/#")"
export DATABASE_URL # repassada pelo ambiente, sem aparecer na linha de comando
docker run --rm --network host -e DATABASE_URL --entrypoint node_modules/.bin/tsx biblio-ietrd:seed prisma/seed.ts
