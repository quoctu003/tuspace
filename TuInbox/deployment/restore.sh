#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
archive="${1:?Usage: sh deployment/restore.sh /absolute/path/to/private-backup.tar.gz}"
test -f "$archive"
printf 'Restore into an EMPTY app volume only. Type RESTORE to continue: '
read -r confirm
test "$confirm" = RESTORE
compose() { docker compose --env-file deployment/.env "$@"; }
compose stop app
# Refuse overwriting a populated database; do not delete an existing volume.
compose run --rm --no-deps -T --entrypoint sh app -c 'test ! -e /data/inbox.db && test ! -e /data/site-private.json'
compose run --rm --no-deps -T --entrypoint tar app -C /data -xzf - < "$archive"
compose up -d
printf 'Restore completed. Check /health and sign in.\n'
