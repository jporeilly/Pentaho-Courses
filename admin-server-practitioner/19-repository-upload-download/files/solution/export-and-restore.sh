#!/usr/bin/env bash
# export-and-restore.sh - the command-line half of "Upload & Download Content".
# Exports the repository folder /public/Sales to ~/Sales-export.zip with the
# server's import-export.sh, moves the folder to the trash, and imports the zip
# back. Needs /public/Sales, with tr_regional_sales.ktr in it, from the
# workshop's Browse Files steps.
#
# Run it as yourself (no sudo):  bash export-and-restore.sh
# It logs in as admin/password; set PENTAHO_ADMIN / PENTAHO_PASSWORD if yours differ.
set -euo pipefail

SERVER=/opt/pentaho/server/pentaho-server
URL=http://localhost:8080/pentaho
USER_NAME="${PENTAHO_ADMIN:-admin}"
PASSWORD="${PENTAHO_PASSWORD:-password}"
ZIP=$HOME/Sales-export.zip
API=$URL/api/repo/files
cd "$SERVER"

echo "1. Export /public/Sales to $ZIP"
rm -f "$ZIP"
./import-export.sh --export --url="$URL" --username="$USER_NAME" --password="$PASSWORD" \
  --path=/public/Sales --file-path="$ZIP" --charset=UTF-8 --logfile="$HOME/import-export.log" 2>&1 | grep -v '^DEBUG\|^WARNING' || true
unzip -l "$ZIP"

echo "2. Move /public/Sales to the trash"
id=$(curl -sf -u "$USER_NAME:$PASSWORD" -H "Accept: application/json" "$API/:public/children" | python3 -c '
import json, sys
print(",".join(f["id"] for f in json.load(sys.stdin)["repositoryFileDto"] if f["name"] == "Sales"))')
curl -sf -u "$USER_NAME:$PASSWORD" -X PUT -H "Content-Type: text/plain" --data "$id" "$API/delete" -o /dev/null -w "   HTTP %{http_code}\n"

echo "3. Import the zip back into /public"
./import-export.sh --import --url="$URL" --username="$USER_NAME" --password="$PASSWORD" \
  --path=/public --file-path="$ZIP" --charset=UTF-8 --overwrite=true --permission=true --retainOwnership=true \
  --logfile="$HOME/import-export.log" 2>&1 | grep -E 'Import was|rror' || true

echo "4. /public/Sales now holds:"
curl -sf -u "$USER_NAME:$PASSWORD" -H "Accept: application/json" "$API/:public:Sales/children" | python3 -c '
import json, sys
print("  ", [f["name"] for f in (json.load(sys.stdin)["repositoryFileDto"] or [])])'
