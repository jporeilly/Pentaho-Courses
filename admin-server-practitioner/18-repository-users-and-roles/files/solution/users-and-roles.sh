#!/usr/bin/env bash
# users-and-roles.sh - the solution for "Users & Roles", through the same REST
# API the Administration perspective calls (/pentaho/api/userroledao).
#   * creates the role "Sales Analyst" with Read Content, Execute and
#     Schedule Content
#   * creates the user analyst1 (password Analyst#2026) in that role
#   * gives the sample user suzy a new password (Suzy#2026); the API wants the
#     administrator's own password with it
#   * deletes the sample user tiffany
#
# Run it as yourself (no sudo):  bash users-and-roles.sh
# It logs in as admin/password; set PENTAHO_ADMIN / PENTAHO_PASSWORD if yours differ.
set -euo pipefail

B=http://localhost:8080/pentaho/api/userroledao
AUTH="${PENTAHO_ADMIN:-admin}:${PENTAHO_PASSWORD:-password}"
api() { curl -s -o /dev/null -w "%{http_code}" -u "$AUTH" "$@"; }
users() { curl -sf -u "$AUTH" -H "Accept: application/json" "$B/users"; }

echo "1. Role 'Sales Analyst'"
if curl -sf -u "$AUTH" -H "Accept: application/json" "$B/roles" | grep -q '"Sales Analyst"'; then
  echo "   already there"
else
  echo "   create: HTTP $(api -X PUT "$B/createRole?roleName=Sales%20Analyst")"
fi

echo "2. Its operation permissions: Read Content, Execute, Schedule Content"
echo "   set: HTTP $(api -X PUT -H 'Content-Type: application/json' "$B/roleAssignments" \
  --data '{"assignments":[{"roleName":"Sales Analyst","logicalRoles":["org.pentaho.repository.read","org.pentaho.repository.execute","org.pentaho.scheduler.manage"]}]}')"

echo "3. User analyst1 in the Sales Analyst role"
if users | grep -q '"analyst1"'; then
  echo "   already there"
else
  echo "   create: HTTP $(api -X PUT -H 'Content-Type: application/json' "$B/createUser" \
    --data '{"userName":"analyst1","password":"Analyst#2026"}')"
fi
echo "   assign: HTTP $(api -X PUT "$B/assignRoleToUser?userName=analyst1&roleNames=Sales%20Analyst")"

echo "4. A new password for suzy"
if users | grep -q '"suzy"'; then
  echo "   update: HTTP $(api -X PUT -H 'Content-Type: application/json' "$B/updatePassword" \
    --data "{\"userName\":\"suzy\",\"password\":\"Suzy#2026\",\"administratorPassword\":\"${PENTAHO_PASSWORD:-password}\"}")"
fi

echo "5. Delete tiffany"
if users | grep -q '"tiffany"'; then
  echo "   delete: HTTP $(api -X PUT "$B/deleteUsers?userNames=tiffany")"
fi

echo "Users now: $(users)"
echo "analyst1's roles: $(curl -sf -u "$AUTH" -H 'Accept: application/json' "$B/userRoles?userName=analyst1")"
