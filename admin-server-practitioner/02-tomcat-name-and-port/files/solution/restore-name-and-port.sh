#!/usr/bin/env bash
# restore-name-and-port.sh - puts the Pentaho Server back at
# http://localhost:8080/pentaho after change-name-and-port.sh.
#
# Run it with sudo:  sudo bash restore-name-and-port.sh
set -euo pipefail

NAME=analytics
SERVER=/opt/pentaho/server/pentaho-server
TOMCAT=$SERVER/tomcat

[ "$(id -u)" -eq 0 ] || { echo "Run this with sudo." >&2; exit 1; }
[ -d "$TOMCAT/webapps/$NAME" ] || { echo "No webapps/$NAME: nothing to restore." >&2; exit 1; }

echo "1. Stop the Pentaho Server"
systemctl stop pentaho-server

echo "2. Put the HTTP connector back on port 8080"
python3 - "$TOMCAT/conf/server.xml" 8080 <<'PY'
import re, sys
path, port = sys.argv[1], sys.argv[2]
xml = open(path, encoding="utf-8").read()
comments = [m.span() for m in re.finditer(r"<!--.*?-->", xml, re.S)]
inside = lambda i: any(a <= i < b for a, b in comments)
for m in re.finditer(r"<Connector\b[^>]*>", xml, re.S):
    if not inside(m.start()) and 'protocol="HTTP/1.1"' in m.group(0):
        tag = re.sub(r'\bport="\d+"', f'port="{port}"', m.group(0), count=1)
        xml = xml[:m.start()] + tag + xml[m.end():]
        break
open(path, "w", encoding="utf-8").write(xml)
PY

echo "3. Rename the web application folder back to pentaho"
mv "$TOMCAT/webapps/$NAME" "$TOMCAT/webapps/pentaho"
sed -i "s#<Context path=\"/$NAME\" docbase=\"webapps/$NAME/\">#<Context path=\"/pentaho\" docbase=\"webapps/pentaho/\">#" \
    "$TOMCAT/webapps/pentaho/META-INF/context.xml"
sed -i "s#URL=/$NAME\"#URL=/pentaho\"#" "$TOMCAT/webapps/ROOT/index.jsp"
sed -i -e "s#^fully-qualified-server-url=.*#fully-qualified-server-url=http://localhost:8080/pentaho/#" \
       -e "s#^alternative-fully-qualified-server-urls=.*#alternative-fully-qualified-server-urls=http://127.0.0.1:8080/pentaho/#" \
    "$SERVER/pentaho-solutions/system/server.properties"

echo "4. Start the Pentaho Server and wait for the login page"
systemctl start pentaho-server
for _ in $(seq 1 100); do
  code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 3 http://localhost:8080/pentaho/Login || true)
  [ "$code" = 200 ] && break
  sleep 3
done
echo "http://localhost:8080/pentaho/Login answers $code"
