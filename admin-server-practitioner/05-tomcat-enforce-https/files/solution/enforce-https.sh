#!/usr/bin/env bash
# enforce-https.sh - the solution for "Enforce HTTPS".
# Adds a CONFIDENTIAL transport guarantee for every URL of every application
# to Tomcat's conf/web.xml, so an HTTP request is redirected to the HTTPS
# connector (port 8443), and tells the Pentaho Server its address is HTTPS.
# Needs the 8443 connector from enable-ssl.sh. Undo it with relax-https.sh.
#
# Run it with sudo:  sudo bash enforce-https.sh
set -euo pipefail

SERVER=/opt/pentaho/server/pentaho-server
TOMCAT=$SERVER/tomcat
[ "$(id -u)" -eq 0 ] || { echo "Run this with sudo." >&2; exit 1; }
grep -q 'port="8443"' "$TOMCAT/conf/server.xml" || { echo "No 8443 connector: run enable-ssl.sh first." >&2; exit 1; }

echo "1. Stop the Pentaho Server"
systemctl stop pentaho-server

echo "2. Add the CONFIDENTIAL constraint to conf/web.xml"
if ! grep -q "Enforce HTTPS" "$TOMCAT/conf/web.xml"; then
  python3 - "$TOMCAT/conf/web.xml" <<'PY'
import sys
path = sys.argv[1]
xml = open(path, encoding="utf-8").read()
block = '''
  <!-- Enforce HTTPS: every URL of every application needs a confidential transport -->
  <security-constraint>
    <web-resource-collection>
      <web-resource-name>Enforce HTTPS</web-resource-name>
      <url-pattern>/*</url-pattern>
    </web-resource-collection>
    <user-data-constraint>
      <transport-guarantee>CONFIDENTIAL</transport-guarantee>
    </user-data-constraint>
  </security-constraint>

</web-app>'''
i = xml.rindex("</web-app>")
open(path, "w", encoding="utf-8").write(xml[:i] + block.lstrip("\n") + xml[i + len("</web-app>"):])
PY
fi

echo "3. Set the server URL to HTTPS"
sed -i -e "s#^fully-qualified-server-url=.*#fully-qualified-server-url=https://localhost:8443/pentaho/#" \
       -e "s#^alternative-fully-qualified-server-urls=.*#alternative-fully-qualified-server-urls=https://127.0.0.1:8443/pentaho/#" \
    "$SERVER/pentaho-solutions/system/server.properties"

echo "4. Start the Pentaho Server and wait for the login page"
systemctl start pentaho-server
until curl -sf -o /dev/null --max-time 3 -k https://localhost:8443/pentaho/Login; do sleep 5; done
curl -s -o /dev/null -w "HTTP login page: %{http_code} -> %{redirect_url}\n" http://localhost:8080/pentaho/Login
