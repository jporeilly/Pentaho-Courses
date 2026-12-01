#!/usr/bin/env bash
# disable-home-widgets.sh - the solution for "Disable Home Perspective Widgets".
# Hides the Getting Started, Recents and Favorites widgets on the classic User
# Console's Home page (disabled_widgets in the Home perspective's
# config.properties).
#
# Run it with sudo:  sudo bash disable-home-widgets.sh
set -euo pipefail

CONFIG=/opt/pentaho/server/pentaho-server/tomcat/webapps/pentaho/mantle/home/properties/config.properties
[ "$(id -u)" -eq 0 ] || { echo "Run this with sudo." >&2; exit 1; }

echo "1. Stop the Pentaho Server"
systemctl stop pentaho-server

echo "2. Set disabled_widgets"
sed -i 's#^disabled_widgets=.*#disabled_widgets=getting-started,recents,favorites#' "$CONFIG"
grep -n '^disabled_widgets=' "$CONFIG"

echo "3. Start the Pentaho Server and wait for the login page"
systemctl start pentaho-server
until curl -sf -o /dev/null --max-time 3 http://localhost:8080/pentaho/Login; do sleep 5; done
echo "ready"
