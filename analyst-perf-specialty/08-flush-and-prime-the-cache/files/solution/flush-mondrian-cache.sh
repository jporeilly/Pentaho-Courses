#!/usr/bin/env bash
# flush-mondrian-cache.sh - flushes the Pentaho Server's Mondrian schema cache
# over HTTP, the same refresh as Tools > Refresh > Mondrian Schema Cache in the
# User Console. Run it as the last step of a data load.
#
# Run from a terminal. It asks for an administrator's user name and password;
# nothing is stored in the script.
#   bash flush-mondrian-cache.sh
#   bash flush-mondrian-cache.sh http://localhost:8080/pentaho

SERVER="${1:-http://localhost:8080/pentaho}"
URI="$SERVER/api/system/refresh/mondrianSchemaCache"

read -r -p "Pentaho administrator: " PUSER
read -r -s -p "Password: " PPASS
echo

# HTTP Basic authentication on the request; curl reads the sign-in from stdin
# so it never shows in the process list.
CODE=$(printf 'user = "%s:%s"\n' "$PUSER" "$PPASS" | \
       curl -s -o /dev/null -w '%{http_code}' -K - "$URI")
echo "$CODE $URI"
[ "$CODE" = 200 ]
