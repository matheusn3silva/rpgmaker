#!/usr/bin/env bash
# Atualiza a produção com a última versão da branch main (ou BRANCH=...).
# Rode na pasta da PRODUÇÃO (não na pasta onde você programa):  bash deploy/update.sh
set -euo pipefail
source "$(dirname "$0")/lib.sh"
check_env

BRANCH=${BRANCH:-main}
# Esta pasta só deve receber o que está publicado; alterações locais seriam perdidas no checkout.
if ! git diff --quiet || ! git diff --cached --quiet; then
  echo "Há alterações não commitadas nesta pasta. Use uma pasta só para a produção (veja DEPLOY.md)."
  exit 1
fi

echo "==> Baixando a versão nova ($BRANCH)"
git fetch origin "$BRANCH"
git checkout "$BRANCH"
git pull --ff-only origin "$BRANCH"

echo "==> Reconstruindo e subindo (entrada: $PROFILE; as migrations rodam sozinhas no start do backend)"
$COMPOSE up -d --build --remove-orphans

echo "==> Limpando imagens antigas"
docker image prune -f >/dev/null

$COMPOSE ps
