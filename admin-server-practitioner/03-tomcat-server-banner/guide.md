# Remove the Server Banner

> **Warning:**
>
> #### Workshop - Remove the Server Banner
>
> Find out what the Pentaho Server says about itself to anyone who asks, then stop it naming the web server and its version. A version number in an error page tells an attacker which published vulnerabilities to try first.
>
> **What you'll do**
>
> * Read the server's response headers and error pages with `curl`
> * Turn the server information on to see the banner it can show
> * Replace Tomcat's name and version with `ServerInfo.properties`
> * Hide the server information and the error report on every error page
>
> **Prerequisites:** [Change the Web Application Name & Port](../02-tomcat-name-and-port/guide.md), with the server back on `http://localhost:8080/pentaho`
>
> **Estimated time:** 15 minutes

<figure>

<figcaption class="pcm-video-caption">Walkthrough: coming soon</figcaption>

</figure>

---

> **Note:**
>
> #### Where a Tomcat server gives itself away
>
> A web server can name itself in three places: the `Server` response header, the footer of its error pages, and the details of an error report. Look at all three before you change anything, so you know which ones a scan of your server would find.

:::: tabs

### 1. Look at What the Server Reveals

1. Read the headers of the login page:

```bash
curl -sI http://localhost:8080/pentaho/Login
```

> **Success:** Checkpoint: `HTTP/1.1 200`, a `Set-Cookie: JSESSIONID=...` line, `Content-Type` and `Date`, and no `Server:` line.

2. Ask for a page that does not exist, outside the Pentaho application:

```bash
curl -s http://localhost:8080/doesnotexist
```

> **Success:** Checkpoint: an `HTTP Status 404 – Not Found` page with a **Message** and a **Description**, and no Tomcat version in it.

<div align="center">
<figure>
<img src="../_assets/images/adm-03-headers.png" alt="Terminal: the login page's headers (200, Set-Cookie, Content-Type, Date, no Server header) and a 404 page with no server name" width="800">
<figcaption>No Server header, and an error page that names nothing</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### Tomcat 10.1 sends no Server header, and Pentaho hides the version on error pages
>
> Since Tomcat 9 the HTTP connector sends a `Server` header only when its `server` attribute is set, and Pentaho's `server.xml` does not set it. Error pages come from the `ErrorReportValve` in `server.xml`, where Pentaho sets `showServerInfo="false"`, so the page has no footer naming the server. Setting `server="..."` on the connector would *add* a header, so leave it out.
>
> **Why it matters:** a scanner gets nothing from the defaults. The next step shows what one line in `server.xml` puts back.

### 2. See the Banner

1. Stop the Pentaho Server:

```bash
sudo systemctl stop pentaho-server
```

2. Open `server.xml`:

```bash
sudo nano /opt/pentaho/server/pentaho-server/tomcat/conf/server.xml
```

<div align="center">
<figure>
<img src="../_assets/images/adm-03-valve-shipped.png" alt="nano showing the ErrorReportValve in the shipped server.xml with showServerInfo=&quot;false&quot;" width="800">
<figcaption>The ErrorReportValve as shipped, before you set showServerInfo to true</figcaption>
</figure>
</div>

3. Near the end of the file, set `showServerInfo` on the `ErrorReportValve` to `true`, and save the file:

```xml
<Valve className="org.apache.catalina.valves.ErrorReportValve"
       showServerInfo="true"
/>
```

4. Start the server, wait for the login page, and ask for the missing page again:

```bash
sudo systemctl start pentaho-server
until curl -sf -o /dev/null http://localhost:8080/pentaho/Login; do sleep 5; done
curl -s http://localhost:8080/doesnotexist | grep -o '<h3>.*</h3>'
```

> **Success:** Checkpoint: `<h3>Apache Tomcat/10.1.57</h3>`, the web server and its exact version.

### 3. Replace Tomcat's Name and Version

1. Stop the server:

```bash
sudo systemctl stop pentaho-server
```

2. Create the folder for an override of Tomcat's `ServerInfo.properties`:

```bash
sudo -u pentaho mkdir -p /opt/pentaho/server/pentaho-server/tomcat/lib/org/apache/catalina/util
```

3. Create the file:

```bash
sudo -u pentaho nano /opt/pentaho/server/pentaho-server/tomcat/lib/org/apache/catalina/util/ServerInfo.properties
```

4. Add these three lines, and save the file:

```properties
server.info=Pentaho Server
server.number=0.0.0.0
server.built=
```

5. Start the server, wait for the login page, and ask for the missing page again:

```bash
sudo systemctl start pentaho-server
until curl -sf -o /dev/null http://localhost:8080/pentaho/Login; do sleep 5; done
curl -s http://localhost:8080/doesnotexist | grep -o '<h3>.*</h3>'
grep "Server version name" /opt/pentaho/server/pentaho-server/tomcat/logs/catalina.out | tail -1
```

> **Success:** Checkpoint: `<h3>Pentaho Server</h3>`, and the start in `catalina.out` logs `Server version name:   Pentaho Server`.

<div align="center">
<figure>
<img src="../_assets/images/adm-03-serverinfo.png" alt="Terminal: ServerInfo.properties with server.info=Pentaho Server, server.number=0.0.0.0, and the catalina.out line Server version name: Pentaho Server" width="800">
<figcaption>The override, and the name Tomcat now logs at start</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### A file in tomcat/lib wins over the copy inside catalina.jar
>
> Tomcat reads its name and version from `org/apache/catalina/util/ServerInfo.properties`, which ships inside `tomcat/lib/catalina.jar`. The server's common class loader searches the `tomcat/lib` folder itself before the jars in it, so your file is found first. `tomcat/bin/version.sh` runs with its own class path and still prints `Apache Tomcat/10.1.57`, so you and Pentaho Support can still read the real version.
>
> **Why it matters:** even if someone later sets `showServerInfo="true"` again, or an error path you did not test prints the server information, the version is no longer in it.

### 4. Hide the Server Information and the Report

1. Stop the server, and open `server.xml` again:

```bash
sudo systemctl stop pentaho-server
sudo nano /opt/pentaho/server/pentaho-server/tomcat/conf/server.xml
```

2. Set the `ErrorReportValve` back to `showServerInfo="false"`, add `showReport="false"`, and save the file:

```xml
<Valve className="org.apache.catalina.valves.ErrorReportValve"
       showReport="false"
       showServerInfo="false"
/>
```

3. Start the server, wait for the login page, and ask for the missing page:

```bash
sudo systemctl start pentaho-server
until curl -sf -o /dev/null http://localhost:8080/pentaho/Login; do sleep 5; done
curl -s http://localhost:8080/doesnotexist
```

> **Success:** Checkpoint: the page says only `HTTP Status 404 – Not Found`: no **Message**, no **Description**, no server name.

<div align="center">
<figure>
<img src="../_assets/images/adm-03-error-page.png" alt="Terminal: a 404 page holding only HTTP Status 404 – Not Found, and the valve with showReport and showServerInfo false" width="800">
<figcaption>A bare error page: no report, no server name</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### showReport removes the message and the stack trace
>
> With `showReport="false"` the valve writes the status line only. On a 500 error that is the difference between "HTTP Status 500" and a page holding the exception, its message and a stack trace that name the classes and libraries the server runs. The detail still goes to `catalina.out` and `pentaho.log`, where you read it.
>
> **Why it matters:** the people who see an error page are your users and anyone probing the server; the people who need the detail read the logs.

::::

## Lab Files

Click a file to download. It saves to your **Downloads** folder, where this lab's commands expect it.

### Solution <!-- no-step -->

The finished change as a script: it stops the server, writes `ServerInfo.properties`, sets `showReport` and `showServerInfo` to `false` and starts the server again. Run it with `sudo bash ~/Downloads/remove-server-banner.sh`.

[remove-server-banner.sh](./files/solution/remove-server-banner.sh)
