#!/usr/bin/env bash
# Instala ou atualiza a aplicação. Uso: k8s/implantar.sh v2
# Ordem: banco pronto -> migrações (Job) -> atualização gradual dos pods.
# Se as migrações falharem, para aqui e os pods atuais continuam no ar.
set -euo pipefail
export KUBECONFIG="${KUBECONFIG:-$HOME/.kube/config}"
VERSAO="${1:-}"
if ! [[ "$VERSAO" =~ ^[a-z0-9]([a-z0-9.-]{0,40}[a-z0-9])?$ ]]; then
  echo "Uso: $0 <versão da imagem>, por exemplo: $0 v2" >&2
  exit 1
fi
cd "$(dirname "$0")"
JOB="migracao-$VERSAO"

kubectl apply -f namespace.yaml -f mariadb.yaml
kubectl -n biblio rollout status statefulset/mariadb --timeout=300s

kubectl -n biblio delete job "$JOB" --ignore-not-found --wait
sed "s/__VERSAO__/$VERSAO/g" migracao-job.yaml | kubectl apply -f -
while true; do
  fim="$(kubectl -n biblio get job "$JOB" -o jsonpath='{range .status.conditions[?(@.status=="True")]}{.type} {end}')"
  case " $fim" in
    *" Complete "*) break ;;
    *" Failed "*)
      echo "As migrações falharam; a aplicação não foi alterada." >&2
      kubectl -n biblio logs "job/$JOB" --tail=50 >&2 || true
      exit 1 ;;
  esac
  sleep 2
done
kubectl -n biblio logs "job/$JOB" --tail=5

sed -i -E "s/^( *newTag: )[^ ]+/\1$VERSAO/" kustomization.yaml
kubectl apply -k .
kubectl -n biblio rollout status deployment/biblio --timeout=300s
