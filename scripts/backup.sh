#!/usr/bin/env bash
# Run from the repository root with COMPOSE_FILE / COMPOSE_ENV_FILES set.
set -euo pipefail
umask 077
destination=${1:?Usage: scripts/backup.sh NEW_BACKUP_DIRECTORY}
[[ ! -e "$destination" ]] || { echo "Backup destination already exists" >&2; exit 1; }
mkdir -p "$(dirname "$destination")"
stage=$(mktemp -d "${destination}.partial.XXXXXX")
app_was_running=false
if [[ -n "$(docker compose ps --status running -q app)" ]]; then app_was_running=true; fi
finish() {
  if "$app_was_running"; then docker compose start app >/dev/null || exit 1; fi
}
trap finish EXIT
if "$app_was_running"; then docker compose stop app >/dev/null; fi

docker compose exec -T db pg_dump --no-owner --no-acl --format=custom \
  --username=personal_site --dbname=personal_site > "$stage/database.dump"
docker compose run --no-deps --rm -T --entrypoint tar app \
  -C /app/media -czf - . > "$stage/media.tar.gz"
(cd "$stage" && sha256sum database.dump media.tar.gz > SHA256SUMS)
mv -T -- "$stage" "$destination"
printf 'Backup ready at %s\n' "$destination"
