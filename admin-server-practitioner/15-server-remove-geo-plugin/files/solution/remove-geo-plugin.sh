#!/usr/bin/env bash
# remove-geo-plugin.sh - the solution for "Remove the Geo Plugin".
# Moves the Geo Service plugin (pentaho-solutions/system/pentaho-geo) out of
# the server to /opt/pentaho/removed-plugins, where you can put it back from.
#
# Run it with sudo:  sudo bash remove-geo-plugin.sh
set -euo pipefail

SYSTEM=/opt/pentaho/server/pentaho-server/pentaho-solutions/system
KEEP=/opt/pentaho/removed-plugins
[ "$(id -u)" -eq 0 ] || { echo "Run this with sudo." >&2; exit 1; }

echo "1. Stop the Pentaho Server"
systemctl stop pentaho-server

echo "2. Move pentaho-geo to $KEEP"
install -d -o pentaho -g pentaho "$KEEP"
[ -d "$SYSTEM/pentaho-geo" ] && mv "$SYSTEM/pentaho-geo" "$KEEP/"
ls "$KEEP"

echo "3. Start the Pentaho Server and wait for the login page"
systemctl start pentaho-server
until curl -sf -o /dev/null --max-time 3 http://localhost:8080/pentaho/Login; do sleep 5; done
curl -s -u "${PENTAHO_ADMIN:-admin}:${PENTAHO_PASSWORD:-password}" http://localhost:8080/pentaho/api/plugin-manager/ids \
  | grep -q '"pentaho-geo"' && echo "   pentaho-geo is still registered" || echo "   pentaho-geo is no longer registered"
