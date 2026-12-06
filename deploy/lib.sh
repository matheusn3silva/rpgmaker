# Funções comuns dos scripts de deploy (carregado com "source", não rode direto).
# Funciona no Linux (nuvem) e no Git Bash do Windows (PC com Docker Desktop).

cd "$(dirname "${BASH_SOURCE[0]}")/.."

[ -f .env.prod ] || { echo "Falta o .env.prod (copie de .env.prod.example e preencha)"; exit 1; }

# Lê uma variável do .env.prod sem "source" (valores como "RPG Maker <...>" quebrariam o bash)
env_get() { { grep -E "^$1=" .env.prod || true; } | tail -n 1 | cut -d= -f2- | sed -e 's/\r$//' -e 's/^["'"'"']//' -e 's/["'"'"']$//'; }

COMPOSE="docker compose -f docker-compose.prod.yml --env-file .env.prod"
POSTGRES_USER=$(env_get POSTGRES_USER)
POSTGRES_DB=$(env_get POSTGRES_DB)
DOMAIN=$(env_get DOMAIN)
PROFILE=$(env_get COMPOSE_PROFILES)
BACKUP_DIR=$(env_get BACKUP_DIR); BACKUP_DIR=${BACKUP_DIR:-./data/backups}

psql_db() { $COMPOSE exec -T db psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=0 "$@"; }

wait_db() {
  $COMPOSE up -d db
  until $COMPOSE exec -T db pg_isready -U "$POSTGRES_USER" -d "$POSTGRES_DB" >/dev/null 2>&1; do sleep 2; done
}

# Confere o .env.prod antes de subir (as mensagens dizem o que falta)
check_env() {
  local missing=0
  for name in DOMAIN POSTGRES_USER POSTGRES_PASSWORD POSTGRES_DB JWT_SECRET COMPOSE_PROFILES; do
    [ -n "$(env_get "$name")" ] || { echo "Defina $name no .env.prod"; missing=1; }
  done
  case "$PROFILE" in
    tunnel) [ -n "$(env_get CLOUDFLARE_TUNNEL_TOKEN)" ] || { echo "Defina CLOUDFLARE_TUNNEL_TOKEN no .env.prod (entrada: tunnel)"; missing=1; } ;;
    caddy) [ -n "$(env_get ACME_EMAIL)" ] || { echo "Defina ACME_EMAIL no .env.prod (entrada: caddy)"; missing=1; } ;;
    "") ;;
    *) echo "COMPOSE_PROFILES precisa ser tunnel ou caddy (está: $PROFILE)"; missing=1 ;;
  esac
  [ "$missing" = 0 ] || exit 1
  mkdir -p data/uploads "$BACKUP_DIR"
}
