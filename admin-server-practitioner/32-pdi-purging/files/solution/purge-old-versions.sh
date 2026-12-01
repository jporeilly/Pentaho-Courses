#!/usr/bin/env bash
# purge-old-versions.sh - the solution for "Purging the Repository".
# Lists the versions of /public/Sales/tr_regional_sales.ktr, runs the PDI
# client's purge utility to keep only the newest version of every
# transformation and job, and lists the versions again. Purging is permanent.
#
# Run it as yourself (no sudo):  bash purge-old-versions.sh
# It logs in as admin/password; set PENTAHO_ADMIN / PENTAHO_PASSWORD if yours differ.
set -euo pipefail

PDI=$HOME/Pentaho/design-tools/data-integration
URL=http://localhost:8080/pentaho
USER_NAME="${PENTAHO_ADMIN:-admin}"
PASSWORD="${PENTAHO_PASSWORD:-password}"
HERE=$(cd "$(dirname "$0")" && pwd)
LOG=$HOME/purge-utility.log

echo "1. Versions before:"
bash "$HERE/versions.sh" /public/Sales/tr_regional_sales.ktr

echo "2. Purge: keep the newest version of every file"
cd "$PDI"
./purge-utility.sh -url="$URL" -user="$USER_NAME" -password="$PASSWORD" \
  -versionCount=1 -logLevel=INFO -logFileName="$LOG" 2>&1 | grep -E 'Operation completed|ERROR' || true

echo "3. Versions after:"
bash "$HERE/versions.sh" /public/Sales/tr_regional_sales.ktr
