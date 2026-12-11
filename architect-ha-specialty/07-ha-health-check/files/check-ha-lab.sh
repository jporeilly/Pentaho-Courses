#!/usr/bin/env bash
# check-ha-lab.sh - the High Availability workshop's final health check.
#
# Run it on the lab machine, as yourself (not with sudo), once every host
# is back up after the failure scenarios:
#
#   bash ~/Downloads/check-ha-lab.sh
#
# It asks each part of the stack the same questions the workshop's
# checkpoints asked, and changes nothing on any host: every probe is a
# read. It prints one line per probe and writes the same lines to
# ~/ha-lab-check.txt, which Run checks in the course reads.
#
# Exit status: 0 when every probe passes, 1 otherwise.

set -u

REPORT="$HOME/ha-lab-check.txt"
VIP=10.0.1.100
NODE1=10.0.1.10
NODE2=10.0.1.11
MASTER=10.0.1.40
SLAVES="10.0.1.41:9002 10.0.1.42:9002"

if [ "$(id -u)" -eq 0 ]; then
    echo "Run this as yourself, not with sudo: it signs in to the hosts with your ssh key." >&2
    exit 2
fi

SSH=(ssh -o BatchMode=yes -o ConnectTimeout=5)
CURL=(curl -s -m 10)
LINES=()
FAILED=0
TOTAL=0

# record <id> <ok:0|1> <detail>
record() {
    TOTAL=$((TOTAL + 1))
    if [ "$2" -eq 0 ]; then
        LINES+=("$1: PASS - $3")
    else
        LINES+=("$1: FAIL - $3")
        FAILED=$((FAILED + 1))
    fi
    printf '%s\n' "${LINES[-1]}"
}

status_of() { "${CURL[@]}" -o /dev/null -w '%{http_code}' "$@" 2>/dev/null || true; }

# 1-3. The sign-in page, through the VIP and from each node directly.
for probe in "vip-login $VIP pentaho through the VIP" \
             "node-01-login $NODE1:8080 pentaho-node-01" \
             "node-02-login $NODE2:8080 pentaho-node-02"; do
    set -- $probe
    id=$1 addr=$2; shift 2
    code=$(status_of "http://$addr/pentaho/Login")
    [ "$code" = 200 ]; record "$id" $? "$* answers the sign-in page with ${code:-no answer}"
done

# 4. HAProxy sees both nodes UP (its statistics page, as CSV).
up=$("${CURL[@]}" -u admin:ha-stats "http://$VIP:8888/stats;csv" 2>/dev/null \
     | awk -F, '$1=="pentaho_back" && $2 ~ /^pentaho-node-0[12]$/ && $18 ~ /^UP/ {print $2}' | sort | tr '\n' ' ')
[ "$up" = "pentaho-node-01 pentaho-node-02 " ]; record balancer-backends $? "HAProxy's pentaho_back has UP: ${up:-neither node}"

# 5. Exactly one balancer holds the VIP: no split brain, no lost address.
holders=""
for h in lb-01 lb-02; do
    "${SSH[@]}" "$h" "ip -4 addr show eth0" 2>/dev/null | grep -q "inet $VIP/" && holders="$holders$h "
done
n=$(printf '%s' "$holders" | wc -w)
[ "$n" -eq 1 ]; record vip-one-holder $? "balancers holding $VIP: ${holders:-none}"

# 6. The repository is shared: node 2 lists the folders the failure
#    scenarios wrote through node 1 (part 1) and through the VIP (part 4).
#    A busy node can take a while over a repository call: three tries.
list_public() {
    curl -s -m 30 -u admin:password "http://$1:8080/pentaho/api/repo/files/:public/children" 2>/dev/null \
        | grep -o '<name>[^<]*</name>' | sort | tr '\n' ' '
}
missing="ha-while-node2-down ha-db-back " list=""
for try in 1 2 3; do
    list=$(list_public "$NODE2")
    missing=""
    for f in ha-while-node2-down ha-db-back; do
        case "$list" in *"<name>$f</name>"*) ;; *) missing="$missing$f " ;; esac
    done
    [ -z "$missing" ] && break
    [ "$try" -lt 3 ] && sleep 5
done
[ -z "$missing" ]; record repository-shared $? "$(if [ -z "$list" ]; then echo "pentaho-node-02 did not list /public"
    else echo "pentaho-node-02 lists ha-while-node2-down and ha-db-back${missing:+ (missing: $missing)}"; fi)"

# 7. Both nodes joined the cluster journal on db-01, and they show the same
#    repository: node 1 and node 2 list the same folders in /public. (The
#    journal's own table is no use here: a node's row in it can stay a few
#    revisions behind after a write that failed at start-up, though the node
#    has read every record.) A node reads the journal every few seconds, so a
#    change made a moment ago gets three chances to reach the other node.
members="" list1="" list2=""
for try in 1 2 3; do
    members=$("${SSH[@]}" db-01 "PGPASSWORD=password psql -h localhost -U jcr_user -d jackrabbit -tA -c \"SELECT journal_id FROM cl_j_local_revisions ORDER BY 1\"" 2>/dev/null | tr '\n' ' ')
    list1=$(list_public "$NODE1")
    list2=$(list_public "$NODE2")
    nodes=$(printf '%s' "$members" | wc -w)
    [ "$nodes" -ge 2 ] && [ -n "$list1" ] && [ "$list1" = "$list2" ] && break
    [ "$try" -lt 3 ] && sleep 5
done
[ "$nodes" -ge 2 ] && [ -n "$list1" ] && [ "$list1" = "$list2" ]
record journal-in-step $? "$(if [ -z "$members" ]; then echo "db-01 did not answer for the jackrabbit database"
    elif [ "$nodes" -lt 2 ]; then echo "only ${members% } in the cluster journal"
    elif [ -z "$list1" ]; then echo "pentaho-node-01 did not list /public"
    elif [ "$list1" != "$list2" ]; then echo "the nodes list different folders in /public"
    else echo "${members% } in the cluster journal; both nodes list the same $(printf '%s' "$list1" | grep -o '<name>' | wc -l) items in /public"; fi)"

# 8. Both nodes are in the clustered scheduler and checked in within the
#    last minute: a node that started while db-01 was down can run without
#    one, and then a scheduled job silently has nowhere to fail over to.
sched=$("${SSH[@]}" db-01 "PGPASSWORD=password psql -h localhost -U pentaho_user -d quartz -tA -c \"SELECT count(*) FROM qrtz6_scheduler_state WHERE last_checkin_time > (extract(epoch FROM now()) * 1000)::bigint - 60000\"" 2>/dev/null | tr -d '[:space:]')
[ "${sched:-0}" -ge 2 ] 2>/dev/null; record scheduler-cluster $? "nodes checked in to the clustered scheduler in the last minute: ${sched:-no answer}"

# 9. The Carte master is online.
"${CURL[@]}" -u cluster:cluster "http://$MASTER:9001/kettle/status/?xml=Y" 2>/dev/null | grep -q '<statusdesc>Online</statusdesc>'
record carte-master $? "carte-master at $MASTER:9001 is Online"

# 10. Both dynamic slaves are registered with the master and active.
slaves=$("${CURL[@]}" -u cluster:cluster "http://$MASTER:9001/kettle/getSlaves/" 2>/dev/null | python3 -c '
import sys, xml.etree.ElementTree as ET
try:
    root = ET.fromstring(sys.stdin.read())
except ET.ParseError:
    sys.exit(0)
for s in root.iter("SlaveServerDetection"):
    name = s.findtext("slaveserver/name") or ""
    print(name.split("[")[-1].rstrip("]"), s.findtext("active"))
' 2>/dev/null)
bad=""
for s in $SLAVES; do
    printf '%s\n' "$slaves" | grep -qx "$s Y" || bad="$bad$s "
done
[ -z "$bad" ]; record carte-slaves $? "active slaves: $(printf '%s\n' "$slaves" | awk '$2=="Y" {printf "%s%s", s, $1; s=", "}')${bad:+ (not active: $bad)}"

{
    echo "High Availability lab health check"
    echo "Run: $(date '+%Y-%m-%d %H:%M:%S %Z') on $(hostname)"
    echo
    printf '%s\n' "${LINES[@]}"
    echo
    if [ "$FAILED" -eq 0 ]; then
        echo "RESULT: PASSED, all $TOTAL probes"
    else
        echo "RESULT: FAILED, $FAILED of $TOTAL probes"
    fi
} > "$REPORT"

echo
tail -n 1 "$REPORT"
echo "Report: $REPORT"
[ "$FAILED" -eq 0 ]
