#!/usr/bin/env bash
# license-report.sh - the solution for "Licenses".
# Reads the same list the Licenses page shows (/pentaho/api/licenseManager/
# getLicenses) and prints each product with the days left until it expires,
# warning at 60 days or fewer. Read-only: it changes nothing. Schedule it (cron)
# and you hear about an expiry before your users do.
#
# Run it as yourself (no sudo):  bash license-report.sh
# It logs in as admin/password; set PENTAHO_ADMIN / PENTAHO_PASSWORD if yours differ.
set -euo pipefail

AUTH="${PENTAHO_ADMIN:-admin}:${PENTAHO_PASSWORD:-password}"
curl -sf -u "$AUTH" -H "Accept: application/json" \
  http://localhost:8080/pentaho/api/licenseManager/getLicenses/ | python3 -c '
import datetime, json, sys
today = datetime.date.today()
rows = json.load(sys.stdin)
print(f"{len(rows)} licensed products, checked {today}")
for r in sorted(rows, key=lambda r: r["subject"]):
    ends = datetime.datetime.strptime(r["notAfter"], "%m/%d/%Y").date()
    left = (ends - today).days
    flag = "EXPIRED" if left < 0 else ("WARNING" if left <= 60 else "ok")
    subject, kind = r["subject"], r["versionPattern"]
    print(f"  {subject:<26} {kind:<13} ends {ends}  {left:>5} days  {flag}")
'

echo "License information file the server reads (do not edit it):"
ps -o args= -C java | tr " " "\n" | grep -m1 "pentaho.license.information.file" || echo "  (server not running)"
