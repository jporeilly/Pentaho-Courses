#!/usr/bin/env bash
# add-kettle-properties.sh - the solution for "kettle.properties".
# Adds LAB_ENVIRONMENT and SUPPORT_EMAIL to ~/.kettle/kettle.properties (once),
# then runs tr_show_variables.ktr with Pan, first with the default KETTLE_HOME
# and then with KETTLE_HOME pointing at a second, empty home, to show which
# file PDI reads.
#
# Run it as yourself (no sudo):  bash add-kettle-properties.sh
set -euo pipefail

PDI=$HOME/Pentaho/design-tools/data-integration
PROPS=$HOME/.kettle/kettle.properties
HERE=$(cd "$(dirname "$0")" && pwd)
show() { ./pan.sh -file="$HERE/tr_show_variables.ktr" 2>/dev/null | grep -E ' - (lab_environment|support_email|kettle_home) = ' | sed 's/.* - /   /'; }

echo "1. Add the two variables to $PROPS"
grep -q '^LAB_ENVIRONMENT=' "$PROPS" || printf '\n# Admin course - set once for every job and transformation\nLAB_ENVIRONMENT=training\nSUPPORT_EMAIL=pentaho-support@lab.local\n' >> "$PROPS"
grep -E '^(LAB_ENVIRONMENT|SUPPORT_EMAIL)=' "$PROPS"

cd "$PDI"
echo "2. With the default KETTLE_HOME (your home folder):"
show

echo "3. With KETTLE_HOME=/tmp/kettle-home-test (a different, empty .kettle):"
mkdir -p /tmp/kettle-home-test
KETTLE_HOME=/tmp/kettle-home-test show
