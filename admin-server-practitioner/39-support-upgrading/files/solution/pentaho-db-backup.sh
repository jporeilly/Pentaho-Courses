#!/usr/bin/env bash
# pentaho-db-backup.sh - the nightly backup from "Upgrading the Pentaho Server", step 5.
# Dumps the three repository databases (jackrabbit, quartz, hibernate) while the
# server runs, into /var/backups/pentaho, and deletes dumps older than 14 days.
#
# It runs as the pentaho user and connects as the PostgreSQL user "pentaho",
# whose password it reads from ~/.pgpass (mode 600), never from this file:
#   localhost:5432:*:pentaho:<the pentaho database password>
# Install and schedule it:
#   sudo install -m 755 pentaho-db-backup.sh /usr/local/bin/
#   sudo install -d -o pentaho -g pentaho -m 750 /var/backups/pentaho
#   echo '30 1 * * * pentaho /usr/local/bin/pentaho-db-backup.sh' | sudo tee /etc/cron.d/pentaho-db-backup
set -euo pipefail

DEST=${BACKUP_DIR:-/var/backups/pentaho}
KEEP_DAYS=${KEEP_DAYS:-14}
STAMP=$(date +%Y%m%d-%H%M)
umask 027   # the dumps hold the whole repository: readable by pentaho only

for db in jackrabbit quartz hibernate; do
  # -w: never prompt for a password; fail instead, as cron has no one to ask.
  # Write to .part and rename on success, so a failed dump never looks like a backup.
  pg_dump -w -h localhost -U pentaho -Fc -f "$DEST/$db-$STAMP.dump.part" "$db" \
    || { rm -f "$DEST/$db-$STAMP.dump.part"; echo "pg_dump $db failed" >&2; exit 1; }
  mv "$DEST/$db-$STAMP.dump.part" "$DEST/$db-$STAMP.dump"
done
find "$DEST" -maxdepth 1 -name '*.dump' -mtime +"$KEEP_DAYS" -delete
echo "dumps kept: $(find "$DEST" -maxdepth 1 -name '*.dump' | wc -l)"
