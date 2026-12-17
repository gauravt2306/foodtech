#!/bin/bash
set -euo pipefail

export DEBIAN_FRONTEND=noninteractive

if ! command -v psql >/dev/null 2>&1; then
  apt-get update -qq
  apt-get install -y -qq postgresql postgresql-contrib curl
else
  apt-get install -y -qq curl >/dev/null
fi

apt-get install -y -qq debian-keyring debian-archive-keyring apt-transport-https curl gnupg
install -d -m 0755 /usr/share/keyrings
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' \
  | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' \
  | tee /etc/apt/sources.list.d/caddy-stable.list >/dev/null
apt-get update -qq
apt-get install -y -qq caddy

systemctl enable --now postgresql

ENV_FILE=/etc/foodtech-api.env
DB_PASSWORD=""
JWT_SECRET=""
QR_SECRET=""

if [[ -f "$ENV_FILE" ]]; then
  DB_PASSWORD="$(sed -n 's/^PostgreSql__ConnectionString=.*Password=\([^;]*\).*$/\1/p' "$ENV_FILE" | head -n 1)"
  JWT_SECRET="$(sed -n 's/^Jwt__Secret=\(.*\)$/\1/p' "$ENV_FILE" | head -n 1)"
  QR_SECRET="$(sed -n 's/^QR__SecretKey=\(.*\)$/\1/p' "$ENV_FILE" | head -n 1)"
fi

[[ -n "$DB_PASSWORD" ]] || DB_PASSWORD="$(openssl rand -hex 24)"
[[ -n "$JWT_SECRET" ]] || JWT_SECRET="$(openssl rand -hex 48)"
[[ -n "$QR_SECRET" ]] || QR_SECRET="$(openssl rand -hex 24)"

if ! sudo -u postgres psql -tAc "SELECT 1 FROM pg_roles WHERE rolname='foodtech'" | grep -q 1; then
  sudo -u postgres psql -v ON_ERROR_STOP=1 -c "CREATE ROLE foodtech LOGIN PASSWORD '$DB_PASSWORD';"
else
  sudo -u postgres psql -v ON_ERROR_STOP=1 -c "ALTER ROLE foodtech WITH LOGIN PASSWORD '$DB_PASSWORD';"
fi

if ! sudo -u postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname='foodtech'" | grep -q 1; then
  sudo -u postgres createdb -O foodtech foodtech
fi

TEMP_ENV="$(mktemp)"
cat > "$TEMP_ENV" <<EOF
ASPNETCORE_ENVIRONMENT=Production
ASPNETCORE_URLS=http://127.0.0.1:8080
PostgreSql__ConnectionString=Host=127.0.0.1;Port=5432;Database=foodtech;Username=foodtech;Password=$DB_PASSWORD;SSL Mode=Disable
Jwt__Secret=$JWT_SECRET
Jwt__Issuer=foodtech-api
Jwt__Audience=foodtech-app
Jwt__AccessTokenExpiryMinutes=60
QR__SecretKey=$QR_SECRET
EOF
install -m 600 -o root -g root "$TEMP_ENV" "$ENV_FILE"
rm -f "$TEMP_ENV"

cat > /etc/caddy/Caddyfile <<'EOF'
34.71.197.103.sslip.io {
    reverse_proxy 127.0.0.1:8080
}
EOF
caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
systemctl enable --now caddy
systemctl reload caddy
