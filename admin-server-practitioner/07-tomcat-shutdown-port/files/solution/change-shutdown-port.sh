#!/usr/bin/env bash
# change-shutdown-port.sh - the solution for "Change the SHUTDOWN Port & Command".
# Moves Tomcat's shutdown port from 8005 to 8015, binds it to 127.0.0.1, and
# replaces the well-known SHUTDOWN command with a random one.
#
# Run it with sudo:  sudo bash change-shutdown-port.sh
set -euo pipefail

TOMCAT=/opt/pentaho/server/pentaho-server/tomcat
[ "$(id -u)" -eq 0 ] || { echo "Run this with sudo." >&2; exit 1; }
COMMAND=$(openssl rand -hex 16)

echo "1. Stop the Pentaho Server (it still listens on the old port)"
systemctl stop pentaho-server

echo "2. Change the <Server> element in server.xml"
python3 - "$TOMCAT/conf/server.xml" "$COMMAND" <<'PY'
import re, sys
path, command = sys.argv[1], sys.argv[2]
xml = open(path, encoding="utf-8").read()
xml, n = re.subn(r'<Server\b[^>]*>', f'<Server port="8015" address="127.0.0.1" shutdown="{command}">', xml, count=1)
if n != 1:
    sys.exit("no <Server> element found")
open(path, "w", encoding="utf-8").write(xml)
PY
chmod 640 "$TOMCAT/conf/server.xml"

echo "3. Start the Pentaho Server and wait for the login page"
systemctl start pentaho-server
until curl -sf -o /dev/null --max-time 3 http://localhost:8080/pentaho/Login; do sleep 5; done
ss -ltn | grep -E ':80(05|15)\b' || true
