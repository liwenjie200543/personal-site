#!/usr/bin/env bash
# Invoked by the disposable GitHub Actions Compose project.
set -Eeuo pipefail
trap 'echo "Production check failed at line $LINENO" >&2' ERR
: "${RUNNER_TEMP:?Requires an isolated CI runner}"
: "${TLS_DIR:?Missing test certificate}"
: "${SITE_URL:?Missing HTTPS origin}"
project=${COMPOSE_PROJECT_NAME:?}
[[ "$project" == site-ci-* && "$SITE_URL" == https://localhost:* ]] || exit 1
state=$(mktemp -d "$RUNNER_TEMP/site-test.XXXXXX")
user_email=owner@example.test
password=$(openssl rand -hex 24)
echo "::add-mask::$password"

docker compose up --wait -d db
docker compose run --rm -T migrate
docker compose run --rm -T migrate pnpm seed:demo
docker compose up --wait -d app
# The first user exists before the proxy is started.
printf '%s\n%s\n' "$user_email" "$password" | bash scripts/create-admin.sh --stdin
docker compose up --wait -d nginx
https() { curl --retry 8 --retry-all-errors --retry-delay 2 --cacert "$TLS_DIR/fullchain.pem" -fsS "$@"; }
code=$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:$HTTP_PORT/about")
[[ "$code" == 308 ]]
https "$SITE_URL/" > "$state/home.html"
grep -q '/projects/personal-site' "$state/home.html"
grep -q '/blog/draft-to-publication' "$state/home.html"
https "$SITE_URL/images/workstation.webp" > "$state/workstation.webp"
cmp public/images/workstation.webp "$state/workstation.webp"
cover=$(https "$SITE_URL/api/projects?where%5Bslug%5D%5Bequals%5D=personal-site&depth=1" | jq -er '.docs[0].cover.url')
https "$SITE_URL${cover#"$SITE_URL"}" > "$state/cover.webp"
test -s "$state/cover.webp"
https "$SITE_URL/about" > "$state/about.html"
https "$SITE_URL/friends" > "$state/friends.html"
https -L "$SITE_URL/admin" > "$state/admin.html"
grep -iq payload "$state/admin.html"
for service in db app; do
  docker inspect "$(docker compose ps -q "$service")" --format '{{json .HostConfig.PortBindings}}' |
    jq -e 'length == 0' >/dev/null
done

jq -cn --arg email "$user_email" --arg password "$password" '{email:$email,password:$password}' > "$state/login.json"
token=$(https -H 'Content-Type: application/json' --data-binary "@$state/login.json" "$SITE_URL/api/users/login" | jq -er '.token')
echo "::add-mask::$token"
# Generate a valid image with the same image processor shipped in the runtime.
docker compose exec -T app node --input-type=module -e '
  import sharp from "sharp";
  const b = await sharp({create:{width:32,height:24,channels:3,background:"#729587"}}).png().toBuffer();
  process.stdout.write(b);' > "$state/source.png"
https -H "Authorization: JWT $token" -F 'file=@'"$state/source.png"';type=image/png' \
  -F '_payload={"alt":"CI restoration sample"}' "$SITE_URL/api/media" > "$state/media.json"
media_id=$(jq -er '.doc.id' "$state/media.json")
media_path=$(jq -er '.doc.url' "$state/media.json")
# Payload can return an absolute URL for the configured server origin.
media_path=${media_path#"$SITE_URL"}
https "$SITE_URL$media_path" > "$state/uploaded.png"
test -s "$state/uploaded.png"
check_data() {
  https "$SITE_URL/api/media/$media_id" | jq -e '.alt == "CI restoration sample"' >/dev/null
  https "$SITE_URL$media_path" > "$state/readback.png"
  cmp "$state/uploaded.png" "$state/readback.png"
  https -H 'Content-Type: application/json' --data-binary "@$state/login.json" "$SITE_URL/api/users/login" | jq -e '.user.email == "owner@example.test"' >/dev/null
}
docker compose down
docker compose up --wait -d db app nginx
check_data
bash scripts/backup.sh "$state/backup"
docker compose down
export COMPOSE_PROJECT_NAME="$project-restore"
docker compose up --wait -d db
bash scripts/restore.sh "$state/backup"
if bash scripts/restore.sh "$state/backup"; then echo 'Expected a non-empty restore to be rejected' >&2; exit 1; fi
docker compose up --wait -d app nginx
check_data
echo 'Production migration, proxy, persistence, and isolated restore checks passed.'
