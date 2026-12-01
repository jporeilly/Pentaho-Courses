#!/usr/bin/env bash
# setenv.sh - the solution for "Increase Memory Limits".
# Copy it to /opt/pentaho/server/pentaho-server/tomcat/bin/setenv.sh, owned by
# the pentaho user. Tomcat's catalina.sh reads it at every start, after
# start-pentaho.sh has set CATALINA_OPTS, so these settings come last, and the
# JVM takes the last -Xms and -Xmx it is given.
#
# Initial heap 4 GB, maximum heap 8 GB, a heap dump in tomcat/logs if the
# heap ever runs out, and every garbage collection in tomcat/logs/gc.log
# (at most five files of 10 MB).
CATALINA_OPTS="$CATALINA_OPTS -Xms4g -Xmx8g -XX:+HeapDumpOnOutOfMemoryError -XX:HeapDumpPath=$CATALINA_BASE/logs -Xlog:gc:file=$CATALINA_BASE/logs/gc.log:time,uptime:filecount=5,filesize=10m"
export CATALINA_OPTS
