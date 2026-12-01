#!/usr/bin/env bash
# install-mysql-driver.sh - the solution for "JDBC Drivers".
# Copies the MySQL Connector/J driver from ~/Downloads/Database Drivers into
# the PDI client's lib folder, then runs tr_check_jdbc_drivers.ktr with Pan to
# show which drivers PDI can now load. Close Spoon first: it reads lib at start.
#
# Run it as yourself (no sudo):  bash install-mysql-driver.sh
set -euo pipefail

PDI=$HOME/Pentaho/design-tools/data-integration
JAR=$(ls "$HOME/Downloads/Database Drivers"/mysql-connector-j-*.jar | head -1)
HERE=$(cd "$(dirname "$0")" && pwd)

echo "1. Copy $(basename "$JAR") into $PDI/lib"
cp -v "$JAR" "$PDI/lib/"

echo "2. Which drivers can PDI load now?"
cd "$PDI"
./pan.sh -file="$HERE/tr_check_jdbc_drivers.ktr" 2>/dev/null | grep -E ' - (database|status) = ' | paste - - | sed 's/.* database = //; s/\t.* status = / -> /'
