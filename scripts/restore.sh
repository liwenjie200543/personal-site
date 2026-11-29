#!/usr/bin/env bash
# Restore only into a fresh project with a healthy database and no active app.
set -euo pipefail
source_dir=${1:?Usage: scripts/restore.sh BACKUP_DIRECTORY}
(cd "$source_dir" && sha256sum --strict -c SHA256SUMS)
[[ -z "$(docker compose ps --status running -q app)" ]] || { echo "Stop the target application before restore" >&2; exit 1; }
relations=$(docker compose exec -T db psql -XAt --username=personal_site --dbname=personal_site \
  -c "SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('r','v','m','p','S','f')")
[[ "$relations" == 0 ]] || { echo "Target database is not empty" >&2; exit 1; }
docker compose run --no-deps --rm -T --entrypoint sh app -ec \
  'test -z "$(find /app/media -mindepth 1 -print -quit)"' || { echo "Target media volume is not empty" >&2; exit 1; }

docker compose exec -T db pg_restore --single-transaction --exit-on-error \
  --no-owner --no-acl --username=personal_site --dbname=personal_site < "$source_dir/database.dump"
docker compose run --no-deps --rm -T --entrypoint tar app \
  -C /app/media -xzf - < "$source_dir/media.tar.gz"
echo "Restore complete. Validate this isolated project before switching traffic."
