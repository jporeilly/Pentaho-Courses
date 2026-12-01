# Enforce HTTPS

> **Warning:**
>
> #### Workshop - Enforce HTTPS
>
> An HTTPS connector protects only the people who choose it. Here you make Tomcat send every HTTP request to HTTPS, for every application on the server, and point the Pentaho Server's own address at HTTPS. Then you relax it again for the rest of the course, because the PDI client and the command-line tools in later modules connect to `http://localhost:8080`. The capstone turns it on for good.
>
> **What you'll do**
>
> * Add a `CONFIDENTIAL` transport guarantee to Tomcat's `conf/web.xml`
> * Set the server's URL in `server.properties` to HTTPS
> * Prove that HTTP requests are redirected to port `8443`
> * Relax the rule again for the later modules
>
> **Prerequisites:** [Enable SSL/TLS](../04-tomcat-ssl-tls/guide.md): the connector on port `8443`
>
> **Estimated time:** 15 minutes

<figure>

<figcaption class="pcm-video-caption">Walkthrough: coming soon</figcaption>

</figure>

---

> **Note:**
>
> #### Two settings make the redirect
>
> The HTTP connector's `redirectPort="8443"` says *where* HTTPS lives; it is already in `server.xml`. A security constraint with `<transport-guarantee>CONFIDENTIAL</transport-guarantee>` says *which* requests must use it. Put the constraint in Tomcat's own `conf/web.xml` and it applies to every application, `ROOT` included.

<div align="center">
<figure>
<img src="../_assets/images/https-redirect.png" alt="Diagram: 1, the browser asks for http://localhost:8080/pentaho; 2, the HTTP connector, told by conf/web.xml that every URL needs CONFIDENTIAL transport, answers 302 with a Location on port 8443 (its redirectPort); 3, the browser repeats the request over TLS to the HTTPS connector with keystore.p12; 4, the decrypted request reaches the pentaho application, whose server.properties holds its HTTPS address" width="800">
<figcaption>How Tomcat turns an HTTP request into an HTTPS one</figcaption>
</figure>
</div>

:::: tabs

### 1. Add the Transport Guarantee

1. Stop the Pentaho Server:

```bash
sudo systemctl stop pentaho-server
```

2. Open Tomcat's default deployment descriptor:

```bash
sudo nano /opt/pentaho/server/pentaho-server/tomcat/conf/web.xml
```

3. Press `Alt+/` to go to the end of the file. Immediately before the closing `</web-app>`, add this block, and save the file:

```xml
  <!-- Enforce HTTPS: every URL of every application needs a confidential transport -->
  <security-constraint>
    <web-resource-collection>
      <web-resource-name>Enforce HTTPS</web-resource-name>
      <url-pattern>/*</url-pattern>
    </web-resource-collection>
    <user-data-constraint>
      <transport-guarantee>CONFIDENTIAL</transport-guarantee>
    </user-data-constraint>
  </security-constraint>
```

4. Open `server.properties`:

```bash
sudo nano /opt/pentaho/server/pentaho-server/pentaho-solutions/system/server.properties
```

5. Set the server's own URLs to HTTPS, and save the file:

```properties
fully-qualified-server-url=https://localhost:8443/pentaho/
alternative-fully-qualified-server-urls=https://127.0.0.1:8443/pentaho/
```

<div align="center">
<figure>
<img src="../_assets/images/adm-05-constraint.png" alt="nano at the end of tomcat/conf/web.xml showing the Enforce HTTPS security-constraint with url-pattern /* and transport-guarantee CONFIDENTIAL" width="800">
<figcaption>The constraint at the end of tomcat/conf/web.xml</figcaption>
</figure>
</div>

### 2. Test the Redirect

1. Start the server, and wait for the HTTPS login page:

```bash
sudo systemctl start pentaho-server
until curl -sf --cacert /opt/pentaho/server/pentaho-server/tomcat/ssl/pentaho-server.crt -o /dev/null https://localhost:8443/pentaho/Login; do sleep 5; done; echo ready
```

2. Ask three addresses over plain HTTP:

```bash
curl -sI http://localhost:8080/ | grep -i -E '^HTTP|^location'
curl -sI http://localhost:8080/pentaho/Login | grep -i -E '^HTTP|^location'
curl -sI http://localhost:8080/pentaho/api/repo/files/:public/children | grep -i -E '^HTTP|^location'
```

> **Success:** Checkpoint: each answers `HTTP/1.1 302` with a `Location` on `https://localhost:8443/`: the bare address, `/pentaho/Login`, and the REST path, which keeps its full path.

3. In a browser, open `http://localhost:8080/pentaho` and log in as `admin` / `password`.

> **Success:** Checkpoint: the address bar ends up on `https://localhost:8443/pentaho/...`, behind the certificate warning from [Enable SSL/TLS](../04-tomcat-ssl-tls/guide.md).

<div align="center">
<figure>
<img src="../_assets/images/adm-05-redirects.png" alt="Terminal: HTTP/1.1 302 with Location https://localhost:8443/ and https://localhost:8443/pentaho/Login" width="800">
<figcaption>Plain HTTP redirected to the HTTPS port</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### Tomcat redirects before Spring Security sees the request
>
> Tomcat checks the transport guarantee of a security constraint before it hands the request to the application. A plain HTTP request that needs `CONFIDENTIAL` gets a 302 to the same path on the connector's `redirectPort`, so the login form, the REST API and every plugin page are covered without any Pentaho setting. `server.properties` is the other half: the server builds the links in emails, scheduled content and the PDI client's repository from `fully-qualified-server-url`, so it must name the HTTPS address too.
>
> **Why it matters:** a constraint in `conf/web.xml` also survives an upgrade that replaces `webapps/pentaho/WEB-INF/web.xml`.

### 3. Relax It for the Later Modules

The PDI client, the purge utility and the import and export scripts in later modules connect to `http://localhost:8080/pentaho`. With HTTPS enforced they would need your self-signed certificate in Java's truststore. Keep the HTTPS connector, and take the redirect out until the capstone:

1. Stop the server, remove the `Enforce HTTPS` block from `conf/web.xml`, and set the two URLs in `server.properties` back to `http://localhost:8080/pentaho/` and `http://127.0.0.1:8080/pentaho/`; then start the server and wait for the login page. Or download the solution's relax script from **Lab Files** below and run it; it does exactly that:

```bash
sudo bash ~/Downloads/relax-https.sh
```

2. Check plain HTTP again:

```bash
curl -sI http://localhost:8080/pentaho/Login | head -1
grep -c CONFIDENTIAL /opt/pentaho/server/pentaho-server/tomcat/conf/web.xml
```

> **Success:** Checkpoint: `HTTP/1.1 200` and `0`: HTTP answers again, and `https://localhost:8443/pentaho` still works beside it.

<div align="center">
<figure>
<img src="../_assets/images/adm-05-relaxed.png" alt="Terminal: HTTP/1.1 200 from the login page and 0 CONFIDENTIAL lines in conf/web.xml" width="800">
<figcaption>HTTP answers again after the relax</figcaption>
</figure>
</div>

::::

## Lab Files

Click a file to download. It saves to your **Downloads** folder, where this lab's commands expect it.

### Solution <!-- no-step -->

The change and its relaxation as two scripts. `enforce-https.sh` adds the constraint, sets the HTTPS server URL and restarts the server; `relax-https.sh` takes both back out. Run them with `sudo bash ~/Downloads/enforce-https.sh` and `sudo bash ~/Downloads/relax-https.sh`.

[enforce-https.sh](./files/solution/enforce-https.sh)

[relax-https.sh](./files/solution/relax-https.sh)
