#!/usr/bin/env bash
# http-and-thread-dumps.sh - the server-side half of "Advanced Logging".
#   * adds %D, the time each request took (microseconds in Tomcat 10.1), to
#     the access log pattern in server.xml
#   * restarts the server, shows that its standard output and error go to
#     catalina.out, and takes one thread dump (kill -3), which lands there
#
# Run it with sudo:  sudo bash http-and-thread-dumps.sh
set -euo pipefail

TOMCAT=/opt/pentaho/server/pentaho-server/tomcat
[ "$(id -u)" -eq 0 ] || { echo "Run this with sudo." >&2; exit 1; }

echo "1. Stop the Pentaho Server"
systemctl stop pentaho-server

echo "2. Access log pattern with %D"
sed -i 's#pattern="%h %l %u %t &quot;%r&quot; %s %b"#pattern="%h %l %u %t \&quot;%r\&quot; %s %b %D"#' "$TOMCAT/conf/server.xml"
grep -o 'pattern="[^"]*"' "$TOMCAT/conf/server.xml" | tail -1

echo "3. Start the Pentaho Server and wait for the login page"
systemctl start pentaho-server
until curl -sf -o /dev/null --max-time 3 http://localhost:8080/pentaho/Login; do sleep 5; done

echo "4. Where the server's standard output and error go"
PID=$(systemctl show -p MainPID --value pentaho-server)
echo "   1 -> $(readlink "/proc/$PID/fd/1")"
echo "   2 -> $(readlink "/proc/$PID/fd/2")"

echo "5. One thread dump"
before=$(wc -l < "$TOMCAT/logs/catalina.out")
kill -3 "$PID"; sleep 3
DUMP=$(tail -n +"$((before + 1))" "$TOMCAT/logs/catalina.out")
echo "   $(grep -m1 'Full thread dump' <<<"$DUMP" || echo 'no thread dump found')"
echo "   threads: $(grep -c '^"' <<<"$DUMP" || true)"
