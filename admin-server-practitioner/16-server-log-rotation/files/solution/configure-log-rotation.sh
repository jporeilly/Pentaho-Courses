#!/usr/bin/env bash
# configure-log-rotation.sh - the solution for "Configure Log File Rotation (log4j2)".
# Changes the PENTAHOFILE appender in the server's log4j2.xml so pentaho.log
# rolls over every day AND whenever it reaches 10 MB, compresses each old file
# with gzip, keeps at most 10 a day, and deletes rolled files older than 30 days.
# log4j2 re-reads the file within 30 seconds (monitorInterval), so the server
# keeps running. A copy of the old file is kept as log4j2.xml.before-rotation.
#
# Run it with sudo:  sudo bash configure-log-rotation.sh
set -euo pipefail

LOG4J2=/opt/pentaho/server/pentaho-server/tomcat/webapps/pentaho/WEB-INF/classes/log4j2.xml
[ "$(id -u)" -eq 0 ] || { echo "Run this with sudo." >&2; exit 1; }

[ -e "$LOG4J2.before-rotation" ] || cp "$LOG4J2" "$LOG4J2.before-rotation"
python3 - "$LOG4J2" <<'PY'
import re, sys
path = sys.argv[1]
xml = open(path, encoding="utf-8").read()
appender = '''<RollingFile name="PENTAHOFILE" fileName="../logs/pentaho.log" filePattern="../logs/pentaho.%d{yyyy-MM-dd}.%i.log.gz">
            <PatternLayout>
                <!-- The default pattern: Date Priority [Category] Message\\n -->
                <Pattern>%d %-5p [%c] %m%n</Pattern>
            </PatternLayout>
            <Policies>
                <!-- roll over at midnight, and whenever the file reaches 10 MB -->
                <TimeBasedTriggeringPolicy />
                <SizeBasedTriggeringPolicy size="10 MB" />
            </Policies>
            <!-- at most 10 files a day; delete rolled files older than 30 days -->
            <DefaultRolloverStrategy max="10">
                <Delete basePath="../logs" maxDepth="1">
                    <IfFileName glob="pentaho.*.log.gz" />
                    <IfLastModified age="30d" />
                </Delete>
            </DefaultRolloverStrategy>
        </RollingFile>'''
new, n = re.subn(r'<RollingFile name="PENTAHOFILE".*?</RollingFile>', lambda m: appender, xml, count=1, flags=re.S)
if n != 1:
    sys.exit("PENTAHOFILE appender not found")
open(path, "w", encoding="utf-8").write(new)
PY
chown pentaho:pentaho "$LOG4J2"
grep -n -A3 'name="PENTAHOFILE"' "$LOG4J2"
echo "log4j2 picks the change up within 30 seconds; no restart needed."

# Step 5: catalina.out, which nothing else rotates. logrotate runs daily
# (logrotate.timer); copytruncate because Tomcat keeps the file open.
cat > /etc/logrotate.d/pentaho-server <<'EOF'
/opt/pentaho/server/pentaho-server/tomcat/logs/catalina.out {
    su pentaho pentaho
    weekly
    rotate 8
    compress
    missingok
    notifempty
    copytruncate
}
EOF
logrotate -d /etc/logrotate.d/pentaho-server >/dev/null 2>&1 && echo "catalina.out: rotated weekly, 8 compressed copies (/etc/logrotate.d/pentaho-server)"
