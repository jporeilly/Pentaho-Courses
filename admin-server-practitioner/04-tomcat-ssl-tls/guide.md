# Enable SSL/TLS

> **Warning:**
>
> #### Workshop - Enable SSL/TLS
>
> Give the Pentaho Server an HTTPS connector on port `8443`, with a certificate for `localhost` and only the TLS versions that are still safe. Without it, every password typed into the login page crosses the network in clear text.
>
> **What you'll do**
>
> * Create a key pair and a self-signed certificate in a PKCS12 keystore
> * Add an HTTPS connector to `server.xml` with an `<SSLHostConfig>`
> * Allow TLS 1.2 and 1.3 only, and prove TLS 1.1 is refused
> * Trust the TLS certificate in `curl` instead of switching checks off
>
> **Prerequisites:** [Remove the Server Banner](../03-tomcat-server-banner/guide.md)
>
> **Estimated time:** 20 minutes

<figure>

<figcaption class="pcm-video-caption">Walkthrough: coming soon</figcaption>

</figure>

---

> **Note:**
>
> #### A self-signed certificate for the lab, a CA's in production
>
> The lab signs its own certificate, so browsers warn about it and tools must be told to trust it. In production you put a certificate from your certificate authority (CA) into the same keystore; the connector does not change. Port `8080` keeps answering on HTTP until [Enforce HTTPS](../05-tomcat-enforce-https/guide.md).

:::: tabs

### 1. Create the Keystore

1. Stop the Pentaho Server:

```bash
sudo systemctl stop pentaho-server
```

2. Create a folder for the keystore that only the `pentaho` user can read:

```bash
sudo install -d -o pentaho -g pentaho -m 750 /opt/pentaho/server/pentaho-server/tomcat/ssl
```

3. Generate the key pair and the self-signed certificate with the Java `keytool`, as the `pentaho` user. The Subject Alternative Name (SAN) extension names `localhost` and `127.0.0.1`, which is what browsers and `curl` match:

```bash
sudo -u pentaho keytool -genkeypair -alias tomcat -keyalg RSA -keysize 2048 -validity 365 \
  -storetype PKCS12 -keystore /opt/pentaho/server/pentaho-server/tomcat/ssl/keystore.p12 -storepass changeit \
  -dname "CN=localhost, OU=Pentaho Academy, O=Lab" -ext "SAN=dns:localhost,ip:127.0.0.1"
```

> **Success:** Checkpoint: `Generating 2,048 bit RSA key pair and self-signed certificate (SHA384withRSA) with a validity of 365 days`, then `for: CN=localhost, OU=Pentaho Academy, O=Lab`.

4. Export the TLS certificate, so clients can be told to trust it:

```bash
sudo -u pentaho keytool -exportcert -rfc -alias tomcat \
  -keystore /opt/pentaho/server/pentaho-server/tomcat/ssl/keystore.p12 -storepass changeit \
  -file /opt/pentaho/server/pentaho-server/tomcat/ssl/pentaho-server.crt
```

> **Success:** Checkpoint: `Certificate stored in file </opt/pentaho/server/pentaho-server/tomcat/ssl/pentaho-server.crt>`.

<div align="center">
<figure>
<img src="../_assets/images/adm-04-keystore.png" alt="Terminal: keystore.p12 and pentaho-server.crt in tomcat/ssl, and keytool listing the tomcat PrivateKeyEntry" width="800">
<figcaption>The keystore and the exported certificate</figcaption>
</figure>
</div>

### 2. Add the HTTPS Connector

1. Open `server.xml`:

```bash
sudo nano /opt/pentaho/server/pentaho-server/tomcat/conf/server.xml
```

2. Straight after the end (`/>`) of the active HTTP connector on port `8080`, add this connector, and save the file. Leave the commented-out 8443 example further down as it is.

```xml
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
</Connector>
```

> **Under the hood:**
>
> #### Tomcat 10.1 reads TLS settings from SSLHostConfig, not the connector
>
> Each TLS host of a connector is an `<SSLHostConfig>`, and its key a nested `<Certificate>`; a relative `certificateKeystoreFile` is resolved against the Tomcat folder. The commented-out example in `server.xml` still uses the old `keystoreFile`, `keystorePass` and `sslProtocol` attributes. Tomcat ignores each with a `failed to set property` warning, and the connector then fails with `No SSLHostConfig element was found`. `relaxedPathChars`, `relaxedQueryChars` and `maxHttpHeaderSize` copy the HTTP connector's, because the User Console sends characters in its URLs that Tomcat otherwise rejects.
>
> **Why it matters:** with the old attributes the server still starts, on HTTP only, and HTTPS fails with nothing but warnings in `catalina.out`.

<div align="center">
<figure>
<img src="../_assets/images/adm-04-connector.png" alt="nano showing the 8443 Connector with SSLEnabled true, scheme https, an SSLHostConfig with protocols TLSv1.2+TLSv1.3 and a Certificate from ssl/keystore.p12" width="800">
<figcaption>The HTTPS connector, with its SSLHostConfig and Certificate</figcaption>
</figure>
</div>

### 3. Start the Server and Test

1. Start the server and wait for the login page:

```bash
sudo systemctl start pentaho-server
until curl -sf -o /dev/null http://localhost:8080/pentaho/Login; do sleep 5; done
grep -h "https-jsse-nio-8443" /opt/pentaho/server/pentaho-server/tomcat/logs/catalina.out | tail -1
```

> **Success:** Checkpoint: `Starting ProtocolHandler ["https-jsse-nio-8443"]`.

2. Ask the HTTPS login page, first as `curl` does by default, then trusting your certificate:

```bash
curl -s -o /dev/null -w '%{http_code} %{errormsg}\n' https://localhost:8443/pentaho/Login
curl -s -o /dev/null -w '%{http_code}\n' \
  --cacert /opt/pentaho/server/pentaho-server/tomcat/ssl/pentaho-server.crt https://localhost:8443/pentaho/Login
```

> **Success:** Checkpoint: `000 SSL certificate problem: self-signed certificate`, then `200`.

<div align="center">
<figure>
<img src="../_assets/images/adm-04-trust.png" alt="Terminal: curl answering 000 SSL certificate problem: self-signed certificate, then 200 with --cacert pentaho-server.crt" width="800">
<figcaption>Untrusted without --cacert, trusted with it</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### --cacert trusts one TLS certificate; -k trusts every one
>
> `curl -k` switches certificate checking off, so it would also talk to a server pretending to be yours. `--cacert` adds your certificate as the only trusted authority for that command, so the connection is checked exactly as it would be against a CA-signed certificate. Java clients such as the PDI client do the same with a truststore.
>
> **Why it matters:** "add `-k` until it works" is how a man-in-the-middle goes unnoticed. Test the way production clients connect.

3. Check which TLS versions the connector accepts:

```bash
echo | openssl s_client -connect localhost:8443 -tls1_1 -cipher 'DEFAULT@SECLEVEL=0' 2>&1 | grep -E 'alert|Cipher is'
echo | openssl s_client -connect localhost:8443 -tls1_2 2>&1 | grep 'Cipher is'
```

> **Success:** Checkpoint: `tlsv1 alert protocol version` and `New, (NONE), Cipher is (NONE)` for TLS 1.1: the server refused it. Ubuntu's OpenSSL will not even offer TLS 1.1 at its default security level, which is why the command lowers it with `-cipher 'DEFAULT@SECLEVEL=0'`; without that the refusal would come from your own client. Then `New, TLSv1.2, Cipher is ECDHE-RSA-AES256-GCM-SHA384` for TLS 1.2.

<div align="center">
<figure>
<img src="../_assets/images/adm-04-tls-tests.png" alt="Terminal: openssl with TLS 1.1 gets tlsv1 alert protocol version and Cipher is (NONE); with TLS 1.2 it gets ECDHE-RSA-AES256-GCM-SHA384" width="800">
<figcaption>TLS 1.1 refused by the server, TLS 1.2 accepted</figcaption>
</figure>
</div>

4. Read the TLS certificate the server presents:

```bash
echo | openssl s_client -connect localhost:8443 2>/dev/null | openssl x509 -noout -subject -ext subjectAltName -enddate
```

> **Success:** Checkpoint: `subject=O = Lab, OU = Pentaho Academy, CN = localhost`, `DNS:localhost, IP Address:127.0.0.1`, and a `notAfter` date one year from today.

5. In a browser, open `https://localhost:8443/pentaho`. Accept the warning about the self-signed certificate, and log in as `admin` / `password`.

> **Success:** Checkpoint: the User Console opens over HTTPS, and the browser shows the connection as not trusted because nothing signed your certificate.

::::

## Lab Files

Click a file to download. It saves to your **Downloads** folder, where this lab's commands expect it.

### Solution <!-- no-step -->

The finished change as a script: it creates the keystore (once), exports the certificate, adds the 8443 connector (once) and restarts the server. Run it with `sudo bash ~/Downloads/enable-ssl.sh`.

[enable-ssl.sh](./files/solution/enable-ssl.sh)
