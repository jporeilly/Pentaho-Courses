#!/usr/bin/env bash
# remove-sample-data.sh - the solution for "Remove Sample Data".
# Stops the HSQLDB sample database and the SystemStatusFilter (web.xml), moves
# the sample database folder (data/) and the imported sample zips out of the
# server, and moves the Steel Wheels and plugin-samples folders to the
# repository's trash. The Pentaho Operations Mart folder stays: the Support
# module uses it. Everything moved is kept under /opt/pentaho/removed-samples.
#
# Run it with sudo:  sudo bash remove-sample-data.sh
# The repository step logs in as admin/password; set PENTAHO_ADMIN and
# PENTAHO_PASSWORD first if yours differ.
set -euo pipefail

SERVER=/opt/pentaho/server/pentaho-server
WEBXML=$SERVER/tomcat/webapps/pentaho/WEB-INF/web.xml
KEEP=/opt/pentaho/removed-samples
USER_PASS="${PENTAHO_ADMIN:-admin}:${PENTAHO_PASSWORD:-password}"
API=http://localhost:8080/pentaho/api/repo/files
[ "$(id -u)" -eq 0 ] || { echo "Run this with sudo." >&2; exit 1; }

echo "1. Stop the Pentaho Server"
systemctl stop pentaho-server

echo "2. Remove the HSQLDB blocks and the SystemStatusFilter from web.xml"
[ -e "$WEBXML.before-sample-removal" ] || cp "$WEBXML" "$WEBXML.before-sample-removal"
python3 - "$WEBXML" <<'PY'
import re, sys
path = sys.argv[1]
xml = open(path, encoding="utf-8").read()
patterns = [
    r"[ \t]*<!-- \[BEGIN HSQLDB DATABASES\] -->.*?<!-- \[END HSQLDB DATABASES\] -->\n",
    r"[ \t]*<!-- \[BEGIN HSQLDB STARTER\] -->.*?<!-- \[END HSQLDB STARTER\] -->\n",
    r"[ \t]*<filter>\s*<filter-name>SystemStatusFilter</filter-name>.*?</filter>\n",
    r"[ \t]*<filter-mapping>\s*<filter-name>SystemStatusFilter</filter-name>.*?</filter-mapping>\n",
]
for p in patterns:
    xml, n = re.subn(p, "", xml, count=1, flags=re.S)
    print(f"   removed {n}: {p[:60]}")
open(path, "w", encoding="utf-8").write(xml)
PY

echo "3. Move data/ and the sample zips to $KEEP"
install -d -o pentaho -g pentaho "$KEEP" "$KEEP/default-content"
[ -d "$SERVER/data" ] && mv "$SERVER/data" "$KEEP/"
for z in "$SERVER"/pentaho-solutions/system/default-content/*samples*; do
  [ -e "$z" ] && mv "$z" "$KEEP/default-content/"
done
ls "$KEEP" "$KEEP/default-content"

echo "4. Start the Pentaho Server and wait for the login page"
systemctl start pentaho-server
until curl -sf -o /dev/null --max-time 3 http://localhost:8080/pentaho/Login; do sleep 5; done

echo "5. Move /public/Steel Wheels and /public/plugin-samples to the trash"
ids=$(curl -sf -u "$USER_PASS" -H "Accept: application/json" "$API/:public/children?showHidden=true" | python3 -c '
import json, sys
for f in json.load(sys.stdin).get("repositoryFileDto", []):
    if f["name"] in ("Steel Wheels", "plugin-samples"):
        print(f["id"])' | paste -sd, -)
if [ -n "$ids" ]; then
  curl -sf -u "$USER_PASS" -X PUT -H "Content-Type: text/plain" --data "$ids" "$API/delete" -o /dev/null -w "   trash: HTTP %{http_code}\n"
fi
curl -sf -u "$USER_PASS" -H "Accept: application/json" "$API/:public/children?showHidden=true" | python3 -c '
import json, sys
print("   /public now holds:", ", ".join(f["name"] for f in json.load(sys.stdin).get("repositoryFileDto", [])))'
ss -ltn | grep -q ':9001 ' && echo "   WARNING: something still listens on 9001" || echo "   nothing listens on 9001"
