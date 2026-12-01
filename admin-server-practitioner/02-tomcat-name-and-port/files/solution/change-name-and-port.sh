#!/usr/bin/env bash
# change-name-and-port.sh - the solution for "Change the Web Application Name & Port".
# Serves the Pentaho Server at http://localhost:8090/analytics instead of
# http://localhost:8080/pentaho. Undo it with restore-name-and-port.sh.
#
# Run it with sudo:  sudo bash change-name-and-port.sh
set -euo pipefail

NAME=analytics
PORT=8090
SERVER=/opt/pentaho/server/pentaho-server
TOMCAT=$SERVER/tomcat

[ "$(id -u)" -eq 0 ] || { echo "Run this with sudo." >&2; exit 1; }
[ -d "$TOMCAT/webapps/pentaho" ] || { echo "No webapps/pentaho: already renamed?" >&2; exit 1; }

echo "1. Stop the Pentaho Server"
systemctl stop pentaho-server

echo "2. Change the HTTP connector's port to $PORT in server.xml"
python3 - "$TOMCAT/conf/server.xml" "$PORT" <<'PY'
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
else:
    sys.exit("no active HTTP/1.1 connector found")
open(path, "w", encoding="utf-8").write(xml)
PY

echo "3. Rename the web application folder to $NAME"
mv "$TOMCAT/webapps/pentaho" "$TOMCAT/webapps/$NAME"
sed -i "s#<Context path=\"/pentaho\" docbase=\"webapps/pentaho/\">#<Context path=\"/$NAME\" docbase=\"webapps/$NAME/\">#" \
    "$TOMCAT/webapps/$NAME/META-INF/context.xml"

echo "4. Point the ROOT redirect at /$NAME"
sed -i "s#URL=/pentaho\"#URL=/$NAME\"#" "$TOMCAT/webapps/ROOT/index.jsp"

echo "5. Update the server URL in server.properties"
sed -i -e "s#^fully-qualified-server-url=.*#fully-qualified-server-url=http://localhost:$PORT/$NAME/#" \
       -e "s#^alternative-fully-qualified-server-urls=.*#alternative-fully-qualified-server-urls=http://127.0.0.1:$PORT/$NAME/#" \
    "$SERVER/pentaho-solutions/system/server.properties"

echo "6. Start the Pentaho Server and wait for the login page"
systemctl start pentaho-server
for _ in $(seq 1 100); do
  code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 3 "http://localhost:$PORT/$NAME/Login" || true)
  [ "$code" = 200 ] && break
  sleep 3
done
echo "http://localhost:$PORT/$NAME/Login answers $code"
