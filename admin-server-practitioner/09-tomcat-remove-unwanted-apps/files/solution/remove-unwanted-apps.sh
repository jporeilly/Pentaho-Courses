#!/usr/bin/env bash
# remove-unwanted-apps.sh - the solution for "Remove Unwanted Applications".
# Reports what Tomcat deploys, then moves the Steel Wheels sample style
# application (sw-style) out of tomcat/webapps into /opt/pentaho/removed-webapps,
# where you can put it back from.
#
# Run it with sudo:  sudo bash remove-unwanted-apps.sh
set -euo pipefail

TOMCAT=/opt/pentaho/server/pentaho-server/tomcat
KEEP=/opt/pentaho/removed-webapps
[ "$(id -u)" -eq 0 ] || { echo "Run this with sudo." >&2; exit 1; }

echo "1. The applications Tomcat deploys:"
ls "$TOMCAT/webapps"
for app in docs examples manager host-manager; do
  [ -e "$TOMCAT/webapps/$app" ] && echo "   WARNING: Tomcat's $app application is deployed" || echo "   $app: not deployed"
done

echo "2. Stop the Pentaho Server"
systemctl stop pentaho-server

echo "3. Move sw-style out of webapps"
install -d -o pentaho -g pentaho "$KEEP"
if [ -d "$TOMCAT/webapps/sw-style" ]; then
  mv "$TOMCAT/webapps/sw-style" "$KEEP/"
fi
ls "$KEEP"

echo "4. Start the Pentaho Server and wait for the login page"
systemctl start pentaho-server
until curl -sf -o /dev/null --max-time 3 http://localhost:8080/pentaho/Login; do sleep 5; done
ls "$TOMCAT/webapps"
