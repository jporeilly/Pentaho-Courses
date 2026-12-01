#!/usr/bin/env bash
# disable-evaluator-login.sh - the solution for 'Disable "Login as an Evaluator"'.
# Sets login-show-sample-users-hint to false in pentaho.xml, which removes the
# evaluator panel from the classic login page and the new login page.
#
# Run it with sudo:  sudo bash disable-evaluator-login.sh
set -euo pipefail

XML=/opt/pentaho/server/pentaho-server/pentaho-solutions/system/pentaho.xml
[ "$(id -u)" -eq 0 ] || { echo "Run this with sudo." >&2; exit 1; }

echo "1. Stop the Pentaho Server"
systemctl stop pentaho-server

echo "2. Set login-show-sample-users-hint to false"
sed -i 's#<login-show-sample-users-hint>true</login-show-sample-users-hint>#<login-show-sample-users-hint>false</login-show-sample-users-hint>#' "$XML"
grep -n '<login-show' "$XML"

echo "3. Start the Pentaho Server and wait for the login page"
systemctl start pentaho-server
until curl -sf -o /dev/null --max-time 3 http://localhost:8080/pentaho/Login; do sleep 5; done
curl -s http://localhost:8080/pentaho/plugin/login/api/v0/system-settings; echo
