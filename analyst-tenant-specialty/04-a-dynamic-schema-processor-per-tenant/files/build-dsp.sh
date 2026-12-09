#!/usr/bin/env bash
# build-dsp.sh - compiles TenantSchemaProcessor.java into tenant-dsp.jar.
#
# Run it from the folder it sits in. It compiles against the jars the
# Pentaho Server already carries, so the class matches the server's own
# Mondrian and Pentaho platform versions.
#
#   PENTAHO_LIB  the server's WEB-INF/lib folder (override it if your
#                server is installed somewhere else)
#   JAVA_HOME    a JDK 17 or later (javac and jar). The Pentaho Server's
#                own Java, /opt/pentaho/java, is one, and is used when
#                JAVA_HOME is not set.

set -euo pipefail
cd "$(dirname "$0")"

PENTAHO_LIB="${PENTAHO_LIB:-/opt/pentaho/server/pentaho-server/tomcat/webapps/pentaho/WEB-INF/lib}"
JAVA_HOME="${JAVA_HOME:-/opt/pentaho/java}"
JAVAC="$JAVA_HOME/bin/javac"
JAR="$JAVA_HOME/bin/jar"

if [[ ! -d "$PENTAHO_LIB" ]]; then
  echo "Cannot find the Pentaho Server libraries in $PENTAHO_LIB"
  echo "Set PENTAHO_LIB to the server's tomcat/webapps/pentaho/WEB-INF/lib folder."
  exit 1
fi
if [[ ! -x "$JAVAC" ]]; then
  echo "Cannot find javac in $JAVA_HOME/bin"
  echo "Set JAVA_HOME to a JDK 17 or later."
  exit 1
fi

rm -rf build
mkdir build

echo "Compiling TenantSchemaProcessor ..."
"$JAVAC" --release 17 -proc:none -cp "$PENTAHO_LIB/*" -d build \
  src/com/pentaho/training/tenant/TenantSchemaProcessor.java

"$JAR" cf tenant-dsp.jar -C build .

echo "Built tenant-dsp.jar"
