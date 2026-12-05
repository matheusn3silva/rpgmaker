#!/usr/bin/env bash
# Gera um PACOTE DE MUDANÇA com tudo o que é do app: o banco (dump) e as fotos/mapas.
# Use para trocar de máquina (PC → nuvem, nuvem → outra nuvem) ou como cópia de segurança completa.
#
#   bash deploy/export.sh            → data/export/rpgmaker-AAAA-MM-DD_HHMM/
#
# Leve a pasta gerada para a máquina nova e rode lá: bash deploy/restore.sh <pasta>
# O pacote tem dados pessoais (e-mails, hashes de senha): guarde em lugar seguro e apague depois.
set -euo pipefail
source "$(dirname "$0")/lib.sh"

OUT="data/export/rpgmaker-$(date +%F_%H%M)"
mkdir -p "$OUT"

echo "==> Banco"
$COMPOSE exec -T db pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --no-owner --no-acl | gzip > "$OUT/banco.sql.gz"

echo "==> Fotos e mapas"
tar -czf "$OUT/uploads.tar.gz" -C data uploads

echo "$DOMAIN" > "$OUT/DOMAIN"
echo
ls -lh "$OUT"
echo "Pacote pronto em $OUT"
