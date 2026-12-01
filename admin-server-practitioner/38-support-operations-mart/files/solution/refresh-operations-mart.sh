#!/usr/bin/env bash
# refresh-operations-mart.sh - the solution for "BA & PDI Operations Mart".
#   PDI: runs the DI Ops Mart ETL jobs from the repository with Kitchen -
#        Fill_in_DIM_DATE_and_DIM_TIME (only while dim_date is empty), then
#        Update_Dimensions_then_Logging_Datamart
#   BA:  runs UpdateAuditData.xaction on the server, which loads the audit
#        records into the BA Operations Mart
#   then renders one report from each mart to HTML in your home folder.
# Needs the repository connection pentaho-server and the logging set-up from
# the PDI module.
#
# Run it as yourself (no sudo):  bash refresh-operations-mart.sh
# It logs in as admin/password; set PENTAHO_ADMIN / PENTAHO_PASSWORD if yours differ.
set -euo pipefail

PDI=$HOME/Pentaho/design-tools/data-integration
U="${PENTAHO_ADMIN:-admin}"; P="${PENTAHO_PASSWORD:-password}"
REPOS=http://localhost:8080/pentaho/api/repos
DIR="/public/pentaho-operations-mart/DI Ops Mart ETL"
sql() { PGPASSWORD=password psql -h localhost -U hibuser -d hibernate -Atc "$1"; }

cd "$PDI"
if [ "$(sql 'select count(*) from pentaho_operations_mart.dim_date')" = 0 ]; then
  echo "1. Fill the date and time dimensions (first time only)"
  ./kitchen.sh -rep=pentaho-server -user="$U" -pass="$P" -dir="$DIR" -job=Fill_in_DIM_DATE_and_DIM_TIME -level=Minimal 2>/dev/null | tail -1
else
  echo "1. Date and time dimensions already filled: $(sql 'select count(*) from pentaho_operations_mart.dim_date') dates"
fi

echo "2. Load the PDI logs into the DI Operations Mart"
./kitchen.sh -rep=pentaho-server -user="$U" -pass="$P" -dir="$DIR" -job=Update_Dimensions_then_Logging_Datamart -level=Minimal 2>/dev/null | tail -1
echo "   fact_execution rows: $(sql 'select count(*) from pentaho_operations_mart.fact_execution')"

echo "3. Load the server's audit records into the BA Operations Mart"
curl -sf -u "$U:$P" "$REPOS/:public:pentaho-operations-mart:update_audit_mart_data:UpdateAuditData.xaction/generatedContent" \
  | grep -o 'Action Successful' || echo "   UpdateAuditData did not report success"
echo "   fact_session rows: $(sql 'select count(*) from pentaho_operations_mart.fact_session')"

echo "4. One report from each mart"
curl -sf -u "$U:$P" -o "$HOME/ops-mart-content-usage.html" \
  "$REPOS/:public:pentaho-operations-mart:ba_server:content-usage-last-N.prpt/generatedContent?output-target=table/html;page-mode=stream"
curl -sf -u "$U:$P" -o "$HOME/ops-mart-last-run.html" \
  "$REPOS/:public:pentaho-operations-mart:di_server:Last_Run.prpt/generatedContent?output-target=table/html;page-mode=stream"
ls -l "$HOME"/ops-mart-*.html
