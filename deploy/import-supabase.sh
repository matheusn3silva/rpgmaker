#!/usr/bin/env bash
# Traz os dados da produção antiga (Supabase) para a máquina nova: banco + fotos.
# Rode UMA vez, na VM, na pasta do projeto, com o banco novo ainda vazio:
#
#   SUPABASE_DB_URL='postgresql://...' SUPABASE_URL='https://<projeto>.supabase.co' bash deploy/import-supabase.sh
#
# SUPABASE_DB_URL: Supabase → Project Settings → Database → Connection string (URI, "Session pooler" ou direta).
# SUPABASE_URL:    Supabase → Project Settings → API → Project URL.
# Os valores ficam só nesta execução (não são salvos em arquivo).
# Se alguma foto falhar, rode de novo só a parte das fotos: ONLY_PHOTOS=1 SUPABASE_URL=... bash deploy/import-supabase.sh
set -euo pipefail
cd "$(dirname "$0")/.."

[ "${ONLY_PHOTOS:-}" = "1" ] || : "${SUPABASE_DB_URL:?Informe SUPABASE_DB_URL (connection string do Postgres do Supabase)}"
: "${SUPABASE_URL:?Informe SUPABASE_URL (https://<projeto>.supabase.co)}"
[ -f .env.prod ] || { echo "Falta o .env.prod (copie de .env.prod.example)"; exit 1; }
# Lê só o que precisa do .env.prod (ele não é um script: "RPG Maker <...>" quebraria um "source")
env_get() { grep -E "^$1=" .env.prod | tail -n 1 | cut -d= -f2- | sed -e 's/^["'"'"']//' -e 's/["'"'"']$//'; }
DOMAIN=$(env_get DOMAIN)
POSTGRES_USER=$(env_get POSTGRES_USER)
POSTGRES_DB=$(env_get POSTGRES_DB)
: "${DOMAIN:?Defina DOMAIN no .env.prod}" "${POSTGRES_USER:?Defina POSTGRES_USER no .env.prod}" "${POSTGRES_DB:?Defina POSTGRES_DB no .env.prod}"

COMPOSE="docker compose -f docker-compose.prod.yml --env-file .env.prod"
psql_new() { $COMPOSE exec -T db psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=0 "$@"; }

mkdir -p data/uploads data/backups data/import

if [ "${ONLY_PHOTOS:-}" != "1" ]; then
echo "==> Subindo só o banco novo"
$COMPOSE up -d db
until $COMPOSE exec -T db pg_isready -U "$POSTGRES_USER" -d "$POSTGRES_DB" >/dev/null 2>&1; do sleep 2; done

# Proteção: não importa por cima de dados que já existem
EXISTING=$(psql_new -tAc "SELECT to_regclass('public.\"User\"') IS NOT NULL" | tr -d '[:space:]')
if [ "$EXISTING" = "t" ] && [ "${FORCE:-}" != "1" ]; then
  echo "O banco novo já tem dados (tabela User existe). Nada foi alterado."
  echo "Se tiver certeza de que quer importar mesmo assim, rode de novo com FORCE=1."
  exit 1
fi

echo "==> Copiando o banco do Supabase (só o schema public: as tabelas do app)"
# pg_dump 17 lê servidores 15, 16 e 17 (o Supabase pode estar em qualquer um deles)
docker run --rm postgres:17-alpine pg_dump "$SUPABASE_DB_URL" --schema=public --no-owner --no-acl \
  | sed -e '/^SET transaction_timeout/d' -e 's/^CREATE SCHEMA public;/-- (schema public já existe)/' \
  > data/import/supabase.sql
echo "    $(wc -l < data/import/supabase.sql) linhas em data/import/supabase.sql"

echo "==> Restaurando no banco novo"
psql_new -q -o /dev/null < data/import/supabase.sql 2> data/import/restore.log || true
RESTORE_ERRORS=$(grep -c ERROR data/import/restore.log || true)
echo "    erros na restauração: ${RESTORE_ERRORS:-0} (detalhes em data/import/restore.log)"

echo "==> Subindo o app (o backend aplica as migrations novas sozinho)"
$COMPOSE up -d --build
EXPECTED=$(find backend/prisma/migrations -mindepth 1 -maxdepth 1 -type d | wc -l)
for _ in $(seq 1 90); do
  DONE=$(psql_new -tAc 'SELECT count(*) FROM "_prisma_migrations" WHERE finished_at IS NOT NULL' 2>/dev/null | tr -d '[:space:]' || echo 0)
  [ "${DONE:-0}" -ge "$EXPECTED" ] && break
  sleep 5
done
echo "    migrations aplicadas: ${DONE:-0} de $EXPECTED"
fi

echo "==> Copiando as fotos do Supabase para o disco"
OLD_PREFIX="${SUPABASE_URL%/}/storage/v1/object/public/rpg-assets/"
NEW_PREFIX="https://api.${DOMAIN}/uploads/"
QUERY="
  SELECT 'Character', 'photoUrl', \"photoUrl\" FROM \"Character\" WHERE \"photoUrl\" LIKE '${OLD_PREFIX}%'
  UNION ALL SELECT 'Creature', 'imageUrl', \"imageUrl\" FROM \"Creature\" WHERE \"imageUrl\" LIKE '${OLD_PREFIX}%'
  UNION ALL SELECT 'GameTable', 'backgroundUrl', \"backgroundUrl\" FROM \"GameTable\" WHERE \"backgroundUrl\" LIKE '${OLD_PREFIX}%'"
copied=0; failed=0
while IFS='|' read -r table column url; do
  [ -n "$url" ] || continue
  path="${url#"$OLD_PREFIX"}"; path="${path%%\?*}"
  if curl -fsSL --create-dirs -o "data/uploads/$path" "$url"; then
    new_url="${NEW_PREFIX}${path}"
    psql_new -qc "UPDATE \"$table\" SET \"$column\" = '${new_url//\'/\'\'}' WHERE \"$column\" = '${url//\'/\'\'}'" </dev/null
    copied=$((copied + 1))
  else
    echo "    não consegui baixar: $url (o endereço antigo foi mantido)"
    failed=$((failed + 1))
  fi
done < <(psql_new -tA -F '|' -c "$QUERY")
echo "    fotos copiadas: $copied, com erro: $failed"

echo
echo "Importação concluída. Confira o site em https://${DOMAIN}"
echo "O arquivo data/import/supabase.sql tem dados pessoais: apague quando estiver tudo certo."
