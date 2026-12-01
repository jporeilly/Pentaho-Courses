#!/usr/bin/env bash
# enable-ssl.sh - the solution for "Enable SSL/TLS".
# Creates a self-signed certificate for localhost in a PKCS12 keystore and adds
# an HTTPS connector on port 8443 that accepts TLS 1.2 and 1.3 only. Port 8080
# keeps answering on HTTP.
#
# Run it with sudo:  sudo bash enable-ssl.sh
set -euo pipefail

TOMCAT=/opt/pentaho/server/pentaho-server/tomcat
SSL=$TOMCAT/ssl
[ "$(id -u)" -eq 0 ] || { echo "Run this with sudo." >&2; exit 1; }
set -a; . /etc/environment; set +a
KEYTOOL="$PENTAHO_JAVA_HOME/bin/keytool"

echo "1. Stop the Pentaho Server"
systemctl stop pentaho-server

echo "2. Create the keystore and export the certificate"
install -d -o pentaho -g pentaho -m 750 "$SSL"
if [ ! -f "$SSL/keystore.p12" ]; then
  sudo -u pentaho "$KEYTOOL" -genkeypair -alias tomcat -keyalg RSA -keysize 2048 -validity 365 \
    -storetype PKCS12 -keystore "$SSL/keystore.p12" -storepass changeit \
    -dname "CN=localhost, OU=Pentaho Academy, O=Lab" -ext "SAN=dns:localhost,ip:127.0.0.1"
fi
sudo -u pentaho "$KEYTOOL" -exportcert -rfc -alias tomcat -keystore "$SSL/keystore.p12" \
  -storepass changeit -file "$SSL/pentaho-server.crt"
chmod 640 "$SSL/keystore.p12"

echo "3. Add the HTTPS connector to server.xml"
python3 - "$TOMCAT/conf/server.xml" <<'PY'
import re, sys
path = sys.argv[1]
xml = open(path, encoding="utf-8").read()
comments = [m.span() for m in re.finditer(r"<!--.*?-->", xml, re.S)]
inside = lambda i: any(a <= i < b for a, b in comments)
active = [m for m in re.finditer(r"<Connector\b[^>]*>", xml, re.S) if not inside(m.start())]
if any('port="8443"' in m.group(0) for m in active):
    print("   an active 8443 connector is already there")
    sys.exit(0)
http = next(m for m in active if 'protocol="HTTP/1.1"' in m.group(0))
connector = '''

    <!-- HTTPS on 8443: TLS 1.2 and 1.3 only (Enable SSL/TLS workshop) -->
    <Connector URIEncoding="UTF-8"
               port="8443"
               protocol="org.apache.coyote.http11.Http11NioProtocol"
               maxThreads="150"
               SSLEnabled="true"
               scheme="https"
               secure="true"
               relaxedPathChars="[]|"
               relaxedQueryChars="^{}[]|&amp;"
               maxHttpHeaderSize="65536">
      <SSLHostConfig protocols="TLSv1.2+TLSv1.3">
        <Certificate certificateKeystoreFile="ssl/keystore.p12"
                     certificateKeystorePassword="changeit"
                     certificateKeystoreType="PKCS12"
                     type="RSA" />
      </SSLHostConfig>
    </Connector>'''
xml = xml[:http.end()] + connector + xml[http.end():]
open(path, "w", encoding="utf-8").write(xml)
PY

echo "4. Start the Pentaho Server and wait for the login page"
systemctl start pentaho-server
until curl -sf -o /dev/null --max-time 3 http://localhost:8080/pentaho/Login; do sleep 5; done
curl -s -o /dev/null -w "HTTPS login page: %{http_code}\n" --cacert "$SSL/pentaho-server.crt" https://localhost:8443/pentaho/Login
