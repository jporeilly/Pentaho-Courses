#!/usr/bin/env bash
# find-slowest-sql.sh - lists the slowest SQL statements in Mondrian's SQL log.
#
# Reads the mondrian_sql.log that Mondrian SQL and MDX Logging switches on,
# pairs each "executing sql [...]" line with its "exec+fetch N ms, R rows" line
# by the statement id at the start of the message, and prints the slowest first.
#
# Run from a terminal:
#   bash find-slowest-sql.sh
#   bash find-slowest-sql.sh 3
#   bash find-slowest-sql.sh 3 /opt/pentaho/server/pentaho-server/logs/mondrian_sql.log

TOP="${1:-5}"
LOG="${2:-/opt/pentaho/server/pentaho-server/logs/mondrian_sql.log}"

if [ ! -r "$LOG" ]; then
  echo "No SQL log at $LOG. Turn on the mondrian.sql logger first (Mondrian SQL and MDX Logging)." >&2
  exit 1
fi

awk '
  match($0, /\][ \t]+[0-9]+:[ \t]+/) {
    rest = substr($0, RSTART + RLENGTH)
    id = substr($0, RSTART, RLENGTH); gsub(/[^0-9]/, "", id)
    if (index(rest, "executing sql [") > 0) {
      sql[id] = rest
      sub(/: executing sql \[/, ": ", sql[id])
      sub(/\]$/, "", sql[id])
    } else if (match(rest, /exec\+fetch [0-9]+ ms, [0-9]+ rows/)) {
      split(substr(rest, RSTART, RLENGTH), f, " ")
      printf "%d\t%d\t%s\n", f[2], f[4], sql[id]
    }
  }
' "$LOG" | sort -t "$(printf '\t')" -k1,1nr | head -n "$TOP" | \
  awk -F '\t' '{ printf "Ms   : %s\nRows : %s\nSql  : %s\n\n", $1, $2, $3 }'
