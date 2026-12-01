#!/usr/bin/env bash
# advanced-logging.sh on|off - the solution for "Advanced Logging".
#   on   adds three log files to the server's log4j2.xml:
#          tomcat/logs/mondrian_mdx.log  the MDX every Analyzer report sends (mondrian.mdx)
#          tomcat/logs/mondrian_sql.log  the SQL Mondrian runs for it (mondrian.sql)
#          tomcat/logs/report_sql.log    the SQL reports and metadata models run
#   off  takes them out again.
# log4j2 re-reads the file within 30 seconds; no restart. Debug logging is
# verbose and can show data values: switch it off when you have your answer.
#
# Run it with sudo:  sudo bash advanced-logging.sh on   (or off)
set -euo pipefail

LOG4J2=/opt/pentaho/server/pentaho-server/tomcat/webapps/pentaho/WEB-INF/classes/log4j2.xml
MODE=${1:-}
[ "$(id -u)" -eq 0 ] || { echo "Run this with sudo." >&2; exit 1; }
[[ "$MODE" == on || "$MODE" == off ]] || { echo "usage: sudo bash $0 on|off" >&2; exit 1; }
[ -e "$LOG4J2.before-advanced-logging" ] || cp "$LOG4J2" "$LOG4J2.before-advanced-logging"

python3 - "$LOG4J2" "$MODE" <<'PY'
import re, sys
path, mode = sys.argv[1], sys.argv[2]
xml = open(path, encoding="utf-8").read()
# remove an earlier "on", so the script can run twice
xml = re.sub(r"\n[ \t]*<!-- ADVANCED LOGGING START -->.*?<!-- ADVANCED LOGGING END -->", "", xml, flags=re.S)
if mode == "on":
    def appender(name, file):
        return f'''        <RollingFile name="{name}" fileName="../logs/{file}" filePattern="../logs/{file}.%i">
            <PatternLayout>
                <Pattern>%d %-5p [%c] %m%n</Pattern>
            </PatternLayout>
            <Policies>
                <SizeBasedTriggeringPolicy size="10 MB" />
            </Policies>
            <DefaultRolloverStrategy max="1" />
        </RollingFile>
'''
    appenders = ("\n        <!-- ADVANCED LOGGING START -->\n" + appender("MDXLOG", "mondrian_mdx.log")
                 + appender("SQLLOG", "mondrian_sql.log") + appender("REPORTSQL", "report_sql.log")
                 + "        <!-- ADVANCED LOGGING END -->")
    loggers = """
        <!-- ADVANCED LOGGING START -->
        <Logger name="mondrian.mdx" level="DEBUG" additivity="false">
            <appender-ref ref="MDXLOG"/>
        </Logger>
        <Logger name="mondrian.sql" level="DEBUG" additivity="false">
            <appender-ref ref="SQLLOG"/>
        </Logger>
        <Logger name="org.pentaho.reporting.engine.classic.core.modules.misc.datafactory.sql" level="DEBUG" additivity="false">
            <appender-ref ref="REPORTSQL"/>
        </Logger>
        <Logger name="org.pentaho.metadata.query.impl.sql.SqlGenerator" level="TRACE" additivity="false">
            <appender-ref ref="REPORTSQL"/>
        </Logger>
        <!-- ADVANCED LOGGING END -->"""
    xml = xml.replace("    </Appenders>", appenders + "\n    </Appenders>", 1)
    xml = xml.replace("    <Loggers>", "    <Loggers>" + loggers, 1)
open(path, "w", encoding="utf-8").write(xml)
PY
chown pentaho:pentaho "$LOG4J2"
echo "advanced logging $MODE; log4j2 applies it within 30 seconds."
grep -c 'ADVANCED LOGGING START' "$LOG4J2" | sed 's/^/marker blocks in log4j2.xml: /'
