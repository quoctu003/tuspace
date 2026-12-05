#!/bin/sh
# Stop the app so SQLite, profile, uploads and key ring form one consistent backup.
set -eu
cd "$(dirname "$0")/.."
umask 077
backup_name="tuspace-private-$(date -u +%Y%m%dT%H%M%SZ).tar.gz"
mkdir -p backups
compose() { docker compose --env-file deployment/.env "$@"; }
compose stop app
trap 'compose start app' EXIT HUP INT TERM
compose run --rm --no-deps -T --entrypoint tar app -C /data -czf - . > "backups/$backup_name"
test -s "backups/$backup_name"
printf 'Private backup saved: backups/%s\n' "$backup_name"
