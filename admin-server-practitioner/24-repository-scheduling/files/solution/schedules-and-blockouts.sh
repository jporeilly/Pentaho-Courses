#!/usr/bin/env bash
# schedules-and-blockouts.sh - the solution for "Schedules & Blockout Times", through
# the REST API the Schedules perspective calls (/pentaho/plugin/scheduler-plugin).
#   * lists every schedule on the server, with its owner, state and next run
#   * creates the user leaver1 (role Sales Analyst) and, as leaver1, schedules
#     /public/Sales/tr_regional_sales.ktr every day at 02:00
#   * deletes leaver1, shows the schedule is still there, and deletes it
#   * adds the daily 01:00 blockout, two hours long, unless one exists
#
# Run it as yourself (no sudo):  bash schedules-and-blockouts.sh
# It logs in as admin/password; set PENTAHO_ADMIN / PENTAHO_PASSWORD if yours differ.
# It needs /public/Sales/tr_regional_sales.ktr from "Upload & Download Content".
set -euo pipefail

P=http://localhost:8080/pentaho
S=$P/plugin/scheduler-plugin/api/scheduler
AUTH="${PENTAHO_ADMIN:-admin}:${PENTAHO_PASSWORD:-password}"
LEAVER='leaver1'
LEAVER_PW='Leaver#2026x'

list() {
  curl -sf -u "$AUTH" -H 'Accept: application/json' "$S/getJobs" | python3 -c '
import json, sys
for j in json.load(sys.stdin).get("job", []):
    print("  ", j["userName"], "|", j["jobName"], "|", j["state"], "|", j["nextRun"])'
}
# A job id holds tab characters, so build the JSON body with Python, never by hand.
leaver_job() {
  curl -sf -u "$AUTH" -H 'Accept: application/json' "$S/getJobs" | python3 -c '
import json, sys
ids = [j["jobId"] for j in json.load(sys.stdin).get("job", []) if j["userName"] == sys.argv[1]]
print(json.dumps({"jobId": ids[0]}) if ids else "")' "$LEAVER"
}

echo "1. Every schedule on the server"
list

echo "2. $LEAVER schedules a transformation"
curl -s -o /dev/null -u "$AUTH" -X PUT -H 'Content-Type: application/json' \
  --data "{\"userName\":\"$LEAVER\",\"password\":\"$LEAVER_PW\"}" "$P/api/userroledao/createUser"
curl -s -o /dev/null -u "$AUTH" -X PUT "$P/api/userroledao/assignRoleToUser?userName=$LEAVER&roleNames=Sales%20Analyst"
if [ -z "$(leaver_job)" ]; then
  curl -sf -u "$LEAVER:$LEAVER_PW" -X POST -H 'Content-Type: application/json' -H 'Accept: text/plain' \
    --data "{\"inputFile\":\"/public/Sales/tr_regional_sales.ktr\",\"jobName\":\"Regional sales nightly\",\"outputFile\":\"/home/$LEAVER\",\"cronJobTrigger\":{\"cronString\":\"0 0 2 * * ?\"}}" \
    "$S/job" | tr '\t' ' '
  echo
fi

echo "3. $LEAVER leaves: delete the user, then the schedule it left behind"
curl -s -o /dev/null -u "$AUTH" -X PUT "$P/api/userroledao/deleteUsers?userNames=$LEAVER"
list | grep "$LEAVER" || true
BODY=$(leaver_job)
if [ -n "$BODY" ]; then
  echo "   removing: $(curl -s -u "$AUTH" -X DELETE -H 'Content-Type: application/json' -H 'Accept: text/plain' --data "$BODY" "$S/removeJob")"
fi

echo "4. The nightly maintenance blockout, 01:00 for two hours"
if [ "$(curl -s -u "$AUTH" -H 'Accept: text/plain' "$S/blockout/hasblockouts")" = "true" ]; then
  echo "   a blockout already exists"
else
  curl -sf -u "$AUTH" -X POST -H 'Content-Type: application/json' -H 'Accept: application/json' \
    --data '{"jobName":"Nightly maintenance","duration":7200000,"cronJobTrigger":{"cronString":"0 0 1 * * ?"}}' \
    "$S/blockout/add" | tr '\t' ' '
  echo
fi
curl -sf -u "$AUTH" -H 'Accept: application/json' "$S/blockout/blockoutjobs" | python3 -c '
import json, sys
for j in json.load(sys.stdin).get("job", []):
    t = j["jobTrigger"]
    print("   blockout:", t.get("cronDescription") or t.get("cronString"), "for", int(t["duration"]) // 60000, "minutes")'
