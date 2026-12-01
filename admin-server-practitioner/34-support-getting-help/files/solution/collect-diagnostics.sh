#!/usr/bin/env bash
# collect-diagnostics.sh - the solution for "Getting Help".
# Gathers what Pentaho Support asks for first into one archive you can attach
# to a ticket: versions, the machine, the service, recent logs and the main
# configuration files, with passwords and other secrets masked.
#
# Run it with sudo (it reads the server's logs and configuration):
#   sudo bash collect-diagnostics.sh
# The archive is written to the folder you run it from.
set -uo pipefail

SERVER=/opt/pentaho/server/pentaho-server
TOMCAT=$SERVER/tomcat
PDI=${PDI_HOME:-/home/pentaho/Pentaho/design-tools/data-integration}
STAMP=$(date +%Y%m%d-%H%M%S)
OUT=pentaho-diagnostics-$(hostname -s)-$STAMP
WORK=$(mktemp -d)/$OUT
mkdir -p "$WORK/logs" "$WORK/config"

mask() {  # copy a config file, masking password-like values
  local src=$1 dst=$2
  [ -f "$src" ] || return 0
  sed -E \
    -e 's/(password|passwd|secret|keystorePass|certificateKeystorePassword|shutdown)(="|=|>)[^"<[:space:]]*/\1\2********/Ig' \
    -e 's/(Encrypted )[0-9a-f]+/\1********/g' "$src" > "$dst"
}

{
  echo "Collected: $(date -Is) on $(hostname -f)"
  echo
  echo "== Pentaho"
  ls "$TOMCAT/webapps/pentaho/WEB-INF/lib" 2>/dev/null | grep -m1 '^pentaho-platform-core-' | sed -E 's/^pentaho-platform-core-(.*)\.jar$/Server version: \1/'
  echo "Login page: HTTP $(curl -s -o /dev/null -m 10 -w '%{http_code}' http://localhost:8080/pentaho/Login)"
  ls "$SERVER"/*.post_upgrade 2>/dev/null | sed 's/^/Unmerged upgrade file: /'
  echo
  echo "== Java"
  java -version 2>&1
  grep -E '^(PENTAHO_JAVA_HOME|PENTAHO_LICENSE_INFORMATION_PATH)=' /etc/environment
  echo
  echo "== Tomcat"
  "$TOMCAT/bin/version.sh" 2>/dev/null | grep -E 'Server version|JVM Version' || true
  echo
  echo "== Operating system"
  lsb_release -ds 2>/dev/null; uname -r
  nproc | sed 's/^/CPU cores: /'
  free -h | sed -n 1,2p
  df -h / /opt "$TOMCAT/logs" 2>/dev/null | sort -u
  echo
  echo "== Service"
  systemctl status pentaho-server --no-pager 2>&1 | sed -n 1,6p
  echo
  echo "== Listening ports"
  ss -ltnp 2>/dev/null | grep -E 'java|postgres' || ss -ltn
  echo
  echo "== Server process options"
  PID=$(systemctl show -p MainPID --value pentaho-server)
  [ "${PID:-0}" != 0 ] && tr '\0' '\n' < "/proc/$PID/cmdline" | grep -E '^-X|^-D(pentaho|java\.locale|file\.encoding)'
} > "$WORK/summary.txt" 2>&1

# the last 5,000 lines of each current log
for f in pentaho.log catalina.out "catalina.$(date +%F).log" "localhost_access.$(date +%F).log" pdi.log; do
  [ -f "$TOMCAT/logs/$f" ] && tail -n 5000 "$TOMCAT/logs/$f" > "$WORK/logs/$f"
done
journalctl -u pentaho-server --since "2 days ago" --no-pager > "$WORK/logs/journal-pentaho-server.txt" 2>&1

# configuration, masked
mask "$TOMCAT/conf/server.xml"                                   "$WORK/config/server.xml"
mask "$TOMCAT/conf/context.xml"                                  "$WORK/config/tomcat-context.xml"
mask "$TOMCAT/webapps/pentaho/META-INF/context.xml"              "$WORK/config/pentaho-context.xml"
mask "$TOMCAT/webapps/pentaho/WEB-INF/classes/log4j2.xml"        "$WORK/config/log4j2.xml"
mask "$TOMCAT/bin/setenv.sh"                                     "$WORK/config/setenv.sh"
mask "$SERVER/pentaho-solutions/system/server.properties"        "$WORK/config/server.properties"
mask "$SERVER/pentaho-solutions/system/security.properties"      "$WORK/config/security.properties"
mask "$SERVER/pentaho-solutions/system/repository.spring.properties" "$WORK/config/repository.spring.properties"

tar -czf "$OUT.tar.gz" -C "$(dirname "$WORK")" "$OUT"
rm -rf "$(dirname "$WORK")"
echo "Wrote $(pwd)/$OUT.tar.gz ($(du -h "$OUT.tar.gz" | cut -f1))"
