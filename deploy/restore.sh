#!/usr/bin/env bash
# Restaura um pacote gerado pelo deploy/export.sh numa instalação nova (máquina nova).
#
#   bash deploy/restore.sh data/export/rpgmaker-AAAA-MM-DD_HHMM
#
# Por segurança, recusa se o banco já tiver dados (use FORCE=1 para APAGAR o banco atual e restaurar).
# Também aceita um backup diário só do banco: bash deploy/restore.sh data/backups/rpgmaker-AAAA-MM-DD.sql.gz
set -euo pipefail
SRC=${1:?Informe a pasta do pacote (ou um arquivo .sql.gz)}
SRC=$(cd "$(dirname "$SRC")" && pwd)/$(basename "$SRC")
source "$(dirname "$0")/lib.sh"
check_env

if [ -d "$SRC" ]; then DUMP="$SRC/banco.sql.gz"; UPLOADS="$SRC/uploads.tar.gz"; else DUMP="$SRC"; UPLOADS=""; fi
[ -f "$DUMP" ] || { echo "Não achei $DUMP"; exit 1; }

if [ -f "${SRC}/DOMAIN" ] && [ "$(cat "$SRC/DOMAIN")" != "$DOMAIN" ]; then
  echo "Atenção: o pacote é de $(cat "$SRC/DOMAIN") e este .env.prod usa $DOMAIN."
  echo "Os endereços das fotos ficam salvos com o domínio antigo. Use o mesmo DOMAIN."
  exit 1
fi

wait_db
EXISTING=$(psql_db -tAc "SELECT to_regclass('public.\"User\"') IS NOT NULL" | tr -d '[:space:]')
if [ "$EXISTING" = "t" ]; then
  if [ "${FORCE:-}" != "1" ]; then
    echo "O banco desta máquina já tem dados. Nada foi alterado."
    echo "Para APAGAR o banco atual e pôr o do pacote no lugar, rode de novo com FORCE=1."
    exit 1
  fi
  echo "==> Apagando o banco atual (FORCE=1)"
  $COMPOSE stop backend backup >/dev/null 2>&1 || true
  $COMPOSE exec -T db dropdb -U "$POSTGRES_USER" "$POSTGRES_DB"
  $COMPOSE exec -T db createdb -U "$POSTGRES_USER" "$POSTGRES_DB"
fi

echo "==> Restaurando o banco"
mkdir -p data/import
gunzip -c "$DUMP" | psql_db -q -o /dev/null 2> data/import/restore.log || true
echo "    erros na restauração: $(grep -c ERROR data/import/restore.log || true) (detalhes em data/import/restore.log)"

if [ -n "$UPLOADS" ] && [ -f "$UPLOADS" ]; then
  echo "==> Restaurando fotos e mapas"
  tar -xzf "$UPLOADS" -C data
fi

echo "==> Subindo o app"
$COMPOSE up -d --build
$COMPOSE ps
echo "Pronto. Confira https://$DOMAIN"
