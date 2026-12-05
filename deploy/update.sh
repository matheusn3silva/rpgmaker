#!/usr/bin/env bash
# Atualiza a produção com a última versão da branch main.
# Rode na VM, na pasta do projeto:  bash deploy/update.sh
set -euo pipefail
cd "$(dirname "$0")/.."

[ -f .env.prod ] || { echo "Falta o .env.prod (copie de .env.prod.example)"; exit 1; }
mkdir -p data/uploads data/backups

echo "==> Baixando a versão nova (main)"
git fetch origin main
git checkout main
git pull --ff-only origin main

echo "==> Reconstruindo e subindo (as migrations rodam sozinhas no start do backend)"
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build --remove-orphans

echo "==> Limpando imagens antigas"
docker image prune -f >/dev/null

docker compose -f docker-compose.prod.yml --env-file .env.prod ps
