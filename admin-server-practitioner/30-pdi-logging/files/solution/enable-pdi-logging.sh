#!/usr/bin/env bash
# enable-pdi-logging.sh - the solution for "PDI Logging".
#   * installs shared.xml (pg_hibernate + live_logging_info) in ~/.kettle,
#     keeping a copy of any shared.xml already there
#   * appends kettle-logging.properties to ~/.kettle/kettle.properties (once)
#   * runs tr_regional_sales.ktr with Pan and counts the rows it logged in
#     the pentaho_dilogs tables of the hibernate database
#
# Run it as yourself (no sudo), from the folder you downloaded the files to:
#   bash enable-pdi-logging.sh
set -euo pipefail

PDI=$HOME/Pentaho/design-tools/data-integration
KETTLE=$HOME/.kettle
HERE=$(cd "$(dirname "$0")" && pwd)
KTR=${KTR:-$HOME/Downloads/tr_regional_sales.ktr}

echo "1. shared.xml"
if [ -f "$KETTLE/shared.xml" ] && ! grep -q '<name>live_logging_info</name>' "$KETTLE/shared.xml"; then
  cp "$KETTLE/shared.xml" "$KETTLE/shared.xml.before-logging"
fi
grep -q '<name>live_logging_info</name>' "$KETTLE/shared.xml" 2>/dev/null || cp "$HERE/shared.xml" "$KETTLE/shared.xml"
grep -o '<name>[a-z_]*</name>' "$KETTLE/shared.xml"

echo "2. The logging variables"
grep -q '^KETTLE_TRANS_LOG_DB=' "$KETTLE/kettle.properties" || { echo; cat "$HERE/kettle-logging.properties"; } >> "$KETTLE/kettle.properties"
grep -c '^KETTLE_.*_LOG_' "$KETTLE/kettle.properties" | sed 's/^/   logging variables set: /'

echo "3. Run $KTR"
cd "$PDI"
./pan.sh -file="$KTR" 2>/dev/null | grep -E 'Finished processing|ERROR' || true

echo "4. Rows logged in pentaho_dilogs"
PGPASSWORD=password psql -h localhost -U hibuser -d hibernate -At -c "
  SELECT 'trans_logs   ' || count(*) FROM pentaho_dilogs.trans_logs   WHERE transname = 'tr_regional_sales'
  UNION ALL SELECT 'step_logs    ' || count(*) FROM pentaho_dilogs.step_logs    WHERE transname = 'tr_regional_sales'
  UNION ALL SELECT 'channel_logs ' || count(*) FROM pentaho_dilogs.channel_logs WHERE object_name = 'tr_regional_sales'"
