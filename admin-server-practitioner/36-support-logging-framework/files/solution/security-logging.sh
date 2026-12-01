#!/usr/bin/env bash
# security-logging.sh on|off - the solution for "Logging Framework".
#   on   sends Spring Security's authentication messages (DEBUG) to their own
#        file, tomcat/logs/security.log, through the server's log4j2.xml
#   off  takes it out again
# log4j2 re-reads the file within 30 seconds; no restart.
#
# Run it with sudo:  sudo bash security-logging.sh on   (or off)
set -euo pipefail

LOG4J2=/opt/pentaho/server/pentaho-server/tomcat/webapps/pentaho/WEB-INF/classes/log4j2.xml
MODE=${1:-}
[ "$(id -u)" -eq 0 ] || { echo "Run this with sudo." >&2; exit 1; }
[[ "$MODE" == on || "$MODE" == off ]] || { echo "usage: sudo bash $0 on|off" >&2; exit 1; }
[ -e "$LOG4J2.before-security-logging" ] || cp "$LOG4J2" "$LOG4J2.before-security-logging"

python3 - "$LOG4J2" "$MODE" <<'PY'
import re, sys
path, mode = sys.argv[1], sys.argv[2]
xml = open(path, encoding="utf-8").read()
xml = re.sub(r"\n[ \t]*<!-- SECURITY LOGGING START -->.*?<!-- SECURITY LOGGING END -->", "", xml, flags=re.S)
if mode == "on":
    appender = """
        <!-- SECURITY LOGGING START -->
        <RollingFile name="SECURITYLOG" fileName="../logs/security.log" filePattern="../logs/security.log.%i">
            <PatternLayout>
                <Pattern>%d %-5p [%c] %m%n</Pattern>
            </PatternLayout>
            <Policies>
                <SizeBasedTriggeringPolicy size="10 MB" />
            </Policies>
            <DefaultRolloverStrategy max="3" />
        </RollingFile>
        <!-- SECURITY LOGGING END -->"""
    logger = """
        <!-- SECURITY LOGGING START -->
        <Logger name="org.springframework.security.web.authentication" level="DEBUG" additivity="false">
            <appender-ref ref="SECURITYLOG"/>
        </Logger>
        <Logger name="org.springframework.security.authentication" level="DEBUG" additivity="false">
            <appender-ref ref="SECURITYLOG"/>
        </Logger>
        <!-- SECURITY LOGGING END -->"""
    xml = xml.replace("    </Appenders>", appender + "\n    </Appenders>", 1)
    xml = xml.replace("    <Loggers>", "    <Loggers>" + logger, 1)
open(path, "w", encoding="utf-8").write(xml)
PY
chown pentaho:pentaho "$LOG4J2"
echo "security logging $MODE; log4j2 applies it within 30 seconds."
