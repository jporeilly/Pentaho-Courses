#!/usr/bin/env bash
# enable-versioning.sh - the solution for "Version Control & Comments".
# Turns on version history and version comments for the Pentaho Repository
# (repository.spring.properties) and restarts the server. Close Spoon first.
#
# Run it with sudo:  sudo bash enable-versioning.sh
set -euo pipefail

PROPS=/opt/pentaho/server/pentaho-server/pentaho-solutions/system/repository.spring.properties
[ "$(id -u)" -eq 0 ] || { echo "Run this with sudo." >&2; exit 1; }

echo "1. Stop the Pentaho Server"
systemctl stop pentaho-server

echo "2. Turn on versioning and comments"
sed -i -e 's/^versioningEnabled=.*/versioningEnabled=true/' \
       -e 's/^versionCommentsEnabled=.*/versionCommentsEnabled=true/' "$PROPS"
grep -E '^version(ing|Comments)Enabled=' "$PROPS"

echo "3. Start the Pentaho Server and wait for the login page"
systemctl start pentaho-server
until curl -sf -o /dev/null --max-time 3 http://localhost:8080/pentaho/Login; do sleep 5; done
echo "ready"
