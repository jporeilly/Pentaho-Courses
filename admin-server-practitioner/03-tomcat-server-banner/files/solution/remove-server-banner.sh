#!/usr/bin/env bash
# remove-server-banner.sh - the solution for "Remove the Server Banner".
# Replaces the name and version Tomcat reports about itself, and keeps the
# error pages from showing the server's identity or exception details.
#
# Run it with sudo:  sudo bash remove-server-banner.sh
set -euo pipefail

TOMCAT=/opt/pentaho/server/pentaho-server/tomcat
[ "$(id -u)" -eq 0 ] || { echo "Run this with sudo." >&2; exit 1; }

echo "1. Stop the Pentaho Server"
systemctl stop pentaho-server

echo "2. Override Tomcat's ServerInfo.properties"
install -d -o pentaho -g pentaho "$TOMCAT/lib/org/apache/catalina/util"
cat > "$TOMCAT/lib/org/apache/catalina/util/ServerInfo.properties" <<'EOF'
server.info=Pentaho Server
server.number=0.0.0.0
server.built=
EOF
chown pentaho:pentaho "$TOMCAT/lib/org/apache/catalina/util/ServerInfo.properties"

echo "3. Hide the server's identity and the report on error pages"
python3 - "$TOMCAT/conf/server.xml" <<'PY'
import re, sys
path = sys.argv[1]
xml = open(path, encoding="utf-8").read()
def fix(m):
    tag = m.group(0)
    for attr in ("showServerInfo", "showReport"):
        if re.search(rf'\b{attr}="', tag):
            tag = re.sub(rf'\b{attr}="[^"]*"', f'{attr}="false"', tag)
        else:
            tag = tag.replace("ErrorReportValve\"", f"ErrorReportValve\"\n               {attr}=\"false\"", 1)
    return tag
new, n = re.subn(r'<Valve className="org\.apache\.catalina\.valves\.ErrorReportValve"[^>]*>', fix, xml)
if n != 1:
    sys.exit(f"expected one ErrorReportValve, found {n}")
open(path, "w", encoding="utf-8").write(new)
PY

echo "4. Start the Pentaho Server and wait for the login page"
systemctl start pentaho-server
until curl -sf -o /dev/null --max-time 3 http://localhost:8080/pentaho/Login; do sleep 5; done
echo "ready"
"$TOMCAT/bin/version.sh" 2>/dev/null | grep "Server version" || true
