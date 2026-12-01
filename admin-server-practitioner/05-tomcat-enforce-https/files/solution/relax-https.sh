#!/usr/bin/env bash
# relax-https.sh - undoes enforce-https.sh for the rest of the course: removes
# the CONFIDENTIAL constraint from conf/web.xml and sets the server URL back to
# http://localhost:8080/pentaho/. The HTTPS connector on 8443 stays.
#
# Run it with sudo:  sudo bash relax-https.sh
set -euo pipefail

SERVER=/opt/pentaho/server/pentaho-server
TOMCAT=$SERVER/tomcat
[ "$(id -u)" -eq 0 ] || { echo "Run this with sudo." >&2; exit 1; }

echo "1. Stop the Pentaho Server"
systemctl stop pentaho-server

echo "2. Remove the CONFIDENTIAL constraint from conf/web.xml"
python3 - "$TOMCAT/conf/web.xml" <<'PY'
import re, sys
path = sys.argv[1]
xml = open(path, encoding="utf-8").read()
xml = re.sub(r"\n?\s*<!-- Enforce HTTPS:[^\n]*-->\s*<security-constraint>.*?</security-constraint>\n?", "\n", xml, flags=re.S)
open(path, "w", encoding="utf-8").write(xml)
PY

echo "3. Set the server URL back to HTTP"
sed -i -e "s#^fully-qualified-server-url=.*#fully-qualified-server-url=http://localhost:8080/pentaho/#" \
       -e "s#^alternative-fully-qualified-server-urls=.*#alternative-fully-qualified-server-urls=http://127.0.0.1:8080/pentaho/#" \
    "$SERVER/pentaho-solutions/system/server.properties"

echo "4. Start the Pentaho Server and wait for the login page"
systemctl start pentaho-server
until curl -sf -o /dev/null --max-time 3 http://localhost:8080/pentaho/Login; do sleep 5; done
echo "ready: http://localhost:8080/pentaho/Login answers 200"
