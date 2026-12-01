#!/usr/bin/env bash
# data-sources.sh - the solution for "Settings & Data Sources", through the
# REST API the Manage Data Sources dialog calls (/pentaho/plugin/data-access).
#   * creates the JDBC connection pg_hibernate: PostgreSQL, localhost:5432,
#     database hibernate, user hibuser
#   * deletes the Steel Wheels data sources left after "Remove Sample Data":
#     the SteelWheels and SampleData analyses, the steel-wheels metadata model
#     and the SampleData connection
#   * lists what is left
#
# Run it as yourself (no sudo):  bash data-sources.sh
# It logs in as admin/password; set PENTAHO_ADMIN / PENTAHO_PASSWORD if yours differ.
set -euo pipefail

D=http://localhost:8080/pentaho/plugin/data-access/api/datasource
C=http://localhost:8080/pentaho/plugin/data-access/api/connection
AUTH="${PENTAHO_ADMIN:-admin}:${PENTAHO_PASSWORD:-password}"
code() { curl -s -o /dev/null -w "%{http_code}" -u "$AUTH" "$@"; }
list() { curl -sf -u "$AUTH" -H "Accept: application/json" "$D/$1"; }

echo "1. The JDBC connection pg_hibernate"
if list jdbc/connection | grep -q '"pg_hibernate"'; then
  echo "   already there"
else
  CONN='{"name":"pg_hibernate","accessType":"NATIVE","hostname":"localhost","databaseName":"hibernate",
    "databasePort":"5432","attributes":{"PORT_NUMBER":"5432"},"username":"hibuser","password":"password",
    "databaseType":{"name":"PostgreSQL","shortName":"POSTGRESQL","defaultDatabasePort":5432},
    "usingConnectionPool":true,"initialPoolSize":0,"maximumPoolSize":20}'
  echo "   test:   $(curl -s -u "$AUTH" -X PUT -H 'Content-Type: application/json' --data "$CONN" "$C/test")"
  echo "   create: HTTP $(code -X POST -H 'Content-Type: application/json' --data "$CONN" "$C/add")"
fi

echo "2. Delete the Steel Wheels data sources"
for a in SteelWheels SampleData; do
  list analysis/ids | grep -q "\"$a\"" && echo "   analysis $a: HTTP $(code -X POST "$D/analysis/$a/remove")"
done
list metadata/ids | grep -q '"steel-wheels.xmi"' && echo "   metadata steel-wheels: HTTP $(code -X POST "$D/metadata/steel-wheels.xmi/remove")"
list jdbc/connection | grep -q '"SampleData"' && echo "   connection SampleData: HTTP $(code -X DELETE "$C/deletebyname?name=SampleData")"

echo "3. What is left"
echo "   JDBC:     $(list jdbc/connection)"
echo "   Metadata: $(list metadata/ids)"
echo "   Analysis: $(list analysis/ids)"
