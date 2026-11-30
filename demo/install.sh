#!/usr/bin/env bash
# Sets up the speculor live demo on this host (Ubuntu 24.04 with speculor installed from the .deb).
#
#   sudo bash install.sh            install or update
#   sudo bash install.sh --remove   remove the demo (speculor itself is left alone)
#
# What it installs:
#   /opt/speculor-demo/{api,probe,snap}.py, owned by root
#   user speculor-demo (system, no login): the API and the attempts run as this user
#   speculor-demo-snap.service (root: writes `speculor status --json` every 5 s for the API)
#   speculor-demo-api.service (127.0.0.1:8787)
#   Caddy, serving demo.speculor.pro with automatic HTTPS, if port 443 is free or already Caddy's
set -euo pipefail
cd "$(dirname "$0")"
[[ $EUID -eq 0 ]] || { echo "run as root: sudo bash $0" >&2; exit 1; }

if [[ ${1:-} == --remove ]]; then
  systemctl disable --now speculor-demo-api.service speculor-demo-snap.service 2>/dev/null || true
  rm -f /etc/systemd/system/speculor-demo-{api,snap}.service
  systemctl daemon-reload
  rm -rf /opt/speculor-demo /run/speculor-demo
  rm -f /etc/caddy/conf.d/speculor-demo.caddy
  systemctl reload caddy 2>/dev/null || true
  userdel speculor-demo 2>/dev/null || true
  echo "demo removed (speculor untouched)"
  exit 0
fi

command -v speculor >/dev/null || { echo "speculor is not installed" >&2; exit 1; }

id speculor-demo >/dev/null 2>&1 || useradd --system --no-create-home --home-dir /nonexistent --shell /usr/sbin/nologin speculor-demo
install -d -m 0755 /opt/speculor-demo
install -m 0755 api.py probe.py snap.py /opt/speculor-demo/
install -m 0644 speculor-demo-snap.service speculor-demo-api.service /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now speculor-demo-snap.service
systemctl restart speculor-demo-api.service 2>/dev/null || systemctl enable --now speculor-demo-api.service
systemctl enable speculor-demo-api.service >/dev/null 2>&1

# Caddy: demo.speculor.pro → the API. Its config gets an import line for conf.d if it lacks one.
if ! command -v caddy >/dev/null; then
  if ss -Hltn 'sport = :443' | grep -q .; then
    echo "port 443 is in use by something other than Caddy: proxy demo.speculor.pro/api/ to 127.0.0.1:8787 there" >&2
  else
    apt-get install -y -q caddy
  fi
fi
if command -v caddy >/dev/null; then
  install -d -m 0755 /etc/caddy/conf.d
  install -m 0644 Caddyfile /etc/caddy/conf.d/speculor-demo.caddy
  if ! grep -q 'import /etc/caddy/conf.d/\*' /etc/caddy/Caddyfile 2>/dev/null; then
    if grep -qE '^:80 *\{' /etc/caddy/Caddyfile 2>/dev/null && [[ $(grep -cvE '^\s*(#|$)' /etc/caddy/Caddyfile) -le 6 ]]; then
      # The package's placeholder site: replace it.
      cp /etc/caddy/Caddyfile /etc/caddy/Caddyfile.orig
      echo 'import /etc/caddy/conf.d/*' > /etc/caddy/Caddyfile
    else
      echo 'import /etc/caddy/conf.d/*' >> /etc/caddy/Caddyfile
    fi
  fi
  caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null
  systemctl reload caddy || systemctl restart caddy
fi

sleep 2
echo
echo "local check:"
curl -fsS http://127.0.0.1:8787/api/health && echo
mode=$(python3 -c 'import json;print(json.load(open("/run/speculor-demo/status.json"))["status"].get("mode","?"))' 2>/dev/null || echo "?")
echo "speculor mode: $mode"
[[ $mode == enforcing ]] || echo "tries stay off until speculor enforces (see demo/README.md)"
echo "public check (after DNS points demo.speculor.pro here): curl -s https://demo.speculor.pro/api/health"
