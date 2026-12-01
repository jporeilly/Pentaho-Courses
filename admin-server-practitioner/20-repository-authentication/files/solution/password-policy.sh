#!/usr/bin/env bash
# password-policy.sh - the solution for "Authentication Method".
# Leaves the authentication provider on the Pentaho repository (jackrabbit) and
# turns on the User Console's password rules in security.properties: at least
# 10 characters, with at least one special character.
#
# Run it with sudo:  sudo bash password-policy.sh
set -euo pipefail

PROPS=/opt/pentaho/server/pentaho-server/pentaho-solutions/system/security.properties
[ "$(id -u)" -eq 0 ] || { echo "Run this with sudo." >&2; exit 1; }

echo "1. The authentication provider:"
grep '^provider=' "$PROPS"

echo "2. Stop the Pentaho Server"
systemctl stop pentaho-server

echo "3. Set the password rules"
sed -i -e 's/^PUC_USER_PASSWORD_LENGTH=.*/PUC_USER_PASSWORD_LENGTH=10/' \
       -e 's/^PUC_USER_PASSWORD_REQUIRE_SPECIAL_CHARACTER=.*/PUC_USER_PASSWORD_REQUIRE_SPECIAL_CHARACTER=true/' "$PROPS"
grep '^PUC_USER_PASSWORD' "$PROPS"

echo "4. Start the Pentaho Server and wait for the login page"
systemctl start pentaho-server
until curl -sf -o /dev/null --max-time 3 http://localhost:8080/pentaho/Login; do sleep 5; done
echo "ready"
