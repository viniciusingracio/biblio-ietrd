#!/usr/bin/env bash
# Cria os Secrets e o certificado direto no cluster, com valores aleatórios.
# Nada é gravado no repositório nem mostrado na tela. O que já existe é mantido.
set -euo pipefail
umask 077
export KUBECONFIG="${KUBECONFIG:-$HOME/.kube/config}"
NS=biblio
HOST=biblio.localhost
cd "$(dirname "$0")"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

existe() { [ -n "$(kubectl -n "$NS" get secret "$1" --ignore-not-found -o name)" ]; }

kubectl apply -f namespace.yaml

# As duas senhas do banco precisam combinar, por isso os dois Secrets nascem juntos.
if existe mariadb && existe biblio-app; then
  echo "Secrets mariadb e biblio-app já existem: mantidos."
elif existe mariadb || existe biblio-app; then
  echo "Só um dos Secrets (mariadb, biblio-app) existe. Resolva antes de continuar." >&2
  exit 1
else
  openssl rand -hex 24 | tr -d '\n' > "$TMP/password"
  openssl rand -hex 24 | tr -d '\n' > "$TMP/root-password"
  openssl rand -hex 32 | tr -d '\n' > "$TMP/SESSION_SECRET"
  printf '%08d' "$(( 0x$(openssl rand -hex 6) % 100000000 ))" > "$TMP/INITIAL_PIN"
  printf 'mysql://biblioteca:%s@mariadb:3306/biblioteca' "$(cat "$TMP/password")" > "$TMP/DATABASE_URL"
  kubectl -n "$NS" create secret generic mariadb \
    --from-file="$TMP/password" --from-file="$TMP/root-password"
  kubectl -n "$NS" create secret generic biblio-app \
    --from-file="$TMP/DATABASE_URL" --from-file="$TMP/SESSION_SECRET" --from-file="$TMP/INITIAL_PIN"
fi

if existe biblio-tls; then
  echo "Secret biblio-tls já existe: mantido."
else
  cat > "$TMP/cert.cnf" <<CNF
[req]
prompt = no
distinguished_name = dn
x509_extensions = ext
[dn]
CN = $HOST
[ext]
subjectAltName = DNS:$HOST
basicConstraints = critical,CA:FALSE
keyUsage = critical,digitalSignature
extendedKeyUsage = serverAuth
CNF
  openssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 -nodes -days 365 \
    -config "$TMP/cert.cnf" -keyout "$TMP/tls.key" -out "$TMP/tls.crt" 2>/dev/null
  kubectl -n "$NS" create secret tls biblio-tls --cert="$TMP/tls.crt" --key="$TMP/tls.key"
fi
