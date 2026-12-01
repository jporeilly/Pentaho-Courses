#!/usr/bin/env bash
# classic-login-only.sh - the solution for "Login Autocomplete".
# Checks that the classic login page turns autocomplete off on both fields, and
# sets show-new-login-page to false in pentaho.xml, so the login page no longer
# offers the switch to the new login page, whose fields do not.
#
# Run it with sudo:  sudo bash classic-login-only.sh
set -euo pipefail

SERVER=/opt/pentaho/server/pentaho-server
XML=$SERVER/pentaho-solutions/system/pentaho.xml
JSP=$SERVER/tomcat/webapps/pentaho/jsp/PUCLogin.jsp
[ "$(id -u)" -eq 0 ] || { echo "Run this with sudo." >&2; exit 1; }

echo "1. The classic login page's fields:"
grep -c 'autocomplete="off"' "$JSP" | sed 's/^/   autocomplete="off" lines: /'

echo "2. Stop the Pentaho Server"
systemctl stop pentaho-server

echo "3. Set show-new-login-page to false"
sed -i 's#<show-new-login-page>true</show-new-login-page>#<show-new-login-page>false</show-new-login-page>#' "$XML"
grep -n '<show-new-login-page>' "$XML"

echo "4. Start the Pentaho Server and wait for the login page"
systemctl start pentaho-server
until curl -sf -o /dev/null --max-time 3 http://localhost:8080/pentaho/Login; do sleep 5; done
curl -s http://localhost:8080/pentaho/Login | grep -c 'redirectToNewLoginExperience()"' | sed 's/^/   switch buttons on the login page: /' || true
