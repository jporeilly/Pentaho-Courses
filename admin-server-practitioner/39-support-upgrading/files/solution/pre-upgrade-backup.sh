#!/usr/bin/env bash
# pre-upgrade-backup.sh - the solution for "Upgrading the Pentaho Server".
# Takes the backup an upgrade needs, with the server stopped so the files and
# the databases match:
#   * the server folder (without logs, temp and work)
#   * the pentaho user's .kettle folder, metastore and license information file
#   * the three repository databases: jackrabbit, quartz and hibernate
# then starts the server again and lists what it wrote.
#
# Run it with sudo:  sudo bash pre-upgrade-backup.sh
# The databases are dumped as the PostgreSQL user "pentaho" (SecurePassword123
# in the Installation course); set PGPASSWORD if yours differs.
set -euo pipefail

BASE=/opt/pentaho/server
SERVER=$BASE/pentaho-server
DEST=${BACKUP_DIR:-/opt/pentaho/backups}/$(date +%Y%m%d-%H%M%S)
export PGPASSWORD=${PGPASSWORD:-SecurePassword123}
[ "$(id -u)" -eq 0 ] || { echo "Run this with sudo." >&2; exit 1; }

install -d -o pentaho -g pentaho -m 750 "$DEST"
echo "Backing up to $DEST"

echo "1. Record the versions"
{
  ls "$SERVER/tomcat/webapps/pentaho/WEB-INF/lib" | grep -m1 '^pentaho-platform-core-' | sed -E 's/^pentaho-platform-core-(.*)\.jar$/Server: \1/'
  java -version 2>&1 | head -1
  psql -h localhost -U pentaho -d postgres -Atc 'select version()'
} | tee "$DEST/versions.txt"

echo "2. Stop the Pentaho Server"
systemctl stop pentaho-server

echo "3. The server folder"
tar -czf "$DEST/pentaho-server.tar.gz" -C "$BASE" \
  --exclude='pentaho-server/tomcat/logs/*' --exclude='pentaho-server/tomcat/temp/*' \
  --exclude='pentaho-server/tomcat/work/*' pentaho-server

echo "4. The pentaho user's PDI settings, metastore and license information"
tar -czf "$DEST/pentaho-home.tar.gz" -C /home/pentaho .kettle .pentaho/metastore .pentaho/.elmLicInfo.plt

echo "5. The repository databases"
for db in jackrabbit quartz hibernate; do
  pg_dump -h localhost -U pentaho -Fc -f "$DEST/$db.dump" "$db"
done
chown -R pentaho:pentaho "$DEST"

echo "6. Start the Pentaho Server and wait for the login page"
systemctl start pentaho-server
until curl -sf -o /dev/null --max-time 3 http://localhost:8080/pentaho/Login; do sleep 5; done

echo "7. What was written"
ls -lh "$DEST"
for db in jackrabbit quartz hibernate; do
  echo "   $db.dump: $(pg_restore -l "$DEST/$db.dump" | grep -c ' TABLE DATA ') tables with data"
done
