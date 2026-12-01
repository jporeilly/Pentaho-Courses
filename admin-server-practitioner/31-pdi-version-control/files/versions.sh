#!/usr/bin/env bash
# versions.sh [repository path] - lists a repository file's versions, with their
# dates, authors and comments, through the unifiedRepository web service the PDI
# client's Repository Explorer uses (getVersionSummaries).
#   bash versions.sh /public/Sales/tr_regional_sales.ktr
# It logs in as admin/password; set PENTAHO_ADMIN / PENTAHO_PASSWORD if yours differ.
set -euo pipefail
P=${1:-/public/Sales/tr_regional_sales.ktr}
B=http://localhost:8080/pentaho
AUTH="${PENTAHO_ADMIN:-admin}:${PENTAHO_PASSWORD:-password}"
id=$(curl -sf -u "$AUTH" -H 'Accept: application/json' "$B/api/repo/files/$(echo "$P" | tr / :)/properties" | python3 -c 'import json,sys; print(json.load(sys.stdin)["id"])')
curl -sf -u "$AUTH" -H 'Content-Type: text/xml; charset=utf-8' "$B/webservices/unifiedRepository" --data "<?xml version='1.0'?>
<S:Envelope xmlns:S='http://schemas.xmlsoap.org/soap/envelope/'><S:Body>
<ns2:getVersionSummaries xmlns:ns2='http://jaxws.webservices.unified.repository2.platform.pentaho.org/'><arg0>$id</arg0></ns2:getVersionSummaries>
</S:Body></S:Envelope>" | python3 -c '
import re, sys
x = sys.stdin.read()
items = re.findall(r"<return>(.*?)</return>", x, re.S)
print(f"{len(items)} version" + ("" if len(items) == 1 else "s"))
for it in items:
    get = lambda t: (re.search(rf"<{t}>(.*?)</{t}>", it, re.S) or [None, ""])[1]
    vid, when, who, msg = get("id"), get("date")[:19], get("author"), get("message")
    print(f"  {vid:<6} {when}  {who:<8} {msg}")
' || true
