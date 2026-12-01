#!/usr/bin/env bash
# secure-cookies.sh - the solution for "Secure & HttpOnly Cookies".
# Marks the User Console's session cookie HttpOnly and Secure (web.xml
# <cookie-config>) and gives every cookie SameSite=Lax (conf/context.xml
# CookieProcessor).
#
# Run it with sudo:  sudo bash secure-cookies.sh
set -euo pipefail

TOMCAT=/opt/pentaho/server/pentaho-server/tomcat
[ "$(id -u)" -eq 0 ] || { echo "Run this with sudo." >&2; exit 1; }

echo "1. Stop the Pentaho Server"
systemctl stop pentaho-server

echo "2. Add <cookie-config> to the session-config in WEB-INF/web.xml"
python3 - "$TOMCAT/webapps/pentaho/WEB-INF/web.xml" <<'PY'
import re, sys
path = sys.argv[1]
xml = open(path, encoding="utf-8").read()
if "<cookie-config>" not in xml:
    xml, n = re.subn(r"(<session-timeout>\d+</session-timeout>)",
                     r"\1\n    <cookie-config>\n      <http-only>true</http-only>\n      <secure>true</secure>\n    </cookie-config>",
                     xml, count=1)
    if n != 1:
        sys.exit("no <session-timeout> found")
open(path, "w", encoding="utf-8").write(xml)
PY

echo "3. Add a CookieProcessor with SameSite=Lax to conf/context.xml"
python3 - "$TOMCAT/conf/context.xml" <<'PY'
import re, sys
path = sys.argv[1]
xml = open(path, encoding="utf-8").read()
comments = [m.span() for m in re.finditer(r"<!--.*?-->", xml, re.S)]
active = [m for m in re.finditer(r"<CookieProcessor\b[^>]*>", xml) if not any(a <= m.start() < b for a, b in comments)]
if not active:
    i = xml.rindex("</Context>")
    xml = xml[:i] + '    <CookieProcessor sameSiteCookies="lax" />\n' + xml[i:]
open(path, "w", encoding="utf-8").write(xml)
PY

echo "4. Start the Pentaho Server and wait for the login page"
systemctl start pentaho-server
until curl -sf -o /dev/null --max-time 3 http://localhost:8080/pentaho/Login; do sleep 5; done
curl -sI http://localhost:8080/pentaho/Login | grep -i '^set-cookie'
