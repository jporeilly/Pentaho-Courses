# Change the Web Application Name & Port

> **Warning:**
>
> #### Workshop - Change the Web Application Name & Port
>
> Move the Pentaho User Console from `http://localhost:8080/pentaho` to `http://localhost:8090/analytics`, prove it answers there, then put it back. Every address a scanner or a curious user guesses first is the default one, and every other workshop in this course expects the default, so you learn the change and then undo it.
>
> **What you'll do**
>
> * Change the HTTP connector's port in `server.xml`
> * Rename the web application, which is what sets its context path
> * Update the `ROOT` redirect and the server's own URL in `server.properties`
> * Restore the default address for the rest of the course
>
> **Prerequisites:** The running Pentaho Server checked in [Before You Start](../00-before-you-start/guide.md), and a terminal with `sudo`
>
> **Estimated time:** 15 minutes

<figure>

<figcaption class="pcm-video-caption">Walkthrough: coming soon</figcaption>

</figure>

---

> **Note:**
>
> #### Four files decide the address
>
> The port lives in Tomcat's `server.xml`. The context path is the folder name under `tomcat/webapps`. `ROOT/index.jsp` sends `http://localhost:8090/` on to the console. And `server.properties` tells the Pentaho Server its own address, which it uses for links, redirects and scheduled content. Change one without the others and the console half works. Every path below is under `/opt/pentaho/server/pentaho-server`.

:::: tabs

### 1. Stop the Server and Change the Port

1. Stop the Pentaho Server:

```bash
sudo systemctl stop pentaho-server
```

2. Open `server.xml`:

```bash
sudo nano /opt/pentaho/server/pentaho-server/tomcat/conf/server.xml
```

3. Find the active HTTP connector, the first `<Connector>` that is not inside `<!-- ... -->`, and set `port` to `8090`. Leave the commented-out connector further down alone: it also says `8080`, and Tomcat ignores it.

```xml
<Connector URIEncoding="UTF-8"
   port="8090" protocol="HTTP/1.1"
   connectionTimeout="20000"
   redirectPort="8443"
   relaxedPathChars="[]|"
   relaxedQueryChars="^{}[]|&amp;"
   maxHttpHeaderSize="65536"
/>
```

4. Press `Ctrl+O`, `Enter` to save, and `Ctrl+X` to close `nano`.

<div align="center">
<figure>
<img src="../_assets/images/adm-02-connector-port.png" alt="nano showing server.xml's active HTTP Connector with port 8080, protocol HTTP/1.1, connectionTimeout and redirectPort 8443" width="800">
<figcaption>The active HTTP connector in server.xml, the port to change</figcaption>
</figure>
</div>

### 2. Rename the Web Application

1. Rename the web application folder from `pentaho` to `analytics`:

```bash
sudo mv /opt/pentaho/server/pentaho-server/tomcat/webapps/pentaho \
        /opt/pentaho/server/pentaho-server/tomcat/webapps/analytics
```

2. Open the application's `context.xml`:

```bash
sudo nano /opt/pentaho/server/pentaho-server/tomcat/webapps/analytics/META-INF/context.xml
```

3. In the opening `<Context>` tag, change both attributes to the new name, and save the file. Change only that line: the `<Resource>` elements inside the `<Context>` element are the server's database connections.

```xml
<Context path="/analytics" docbase="webapps/analytics/">
```

> **Under the hood:**
>
> #### Tomcat takes the context path from the folder name
>
> A web application under `tomcat/webapps` is served at the path of its folder: the folder `analytics` is `/analytics`. Tomcat ignores `path` and `docbase` in an application's own `META-INF/context.xml`, and says so at every start (`failed to set property [docbase]` in `catalina.out`); you change them only so the file does not contradict the folder.
>
> **Why it matters:** the rename is the change that counts. Edit `context.xml` and forget the `mv`, and the console stays at `/pentaho`.

<div align="center">
<figure>
<img src="../_assets/images/adm-02-context-xml.png" alt="nano showing the application's META-INF/context.xml: the Context element with path /pentaho and docbase webapps/pentaho/, then the jdbc/Hibernate resource" width="800">
<figcaption>The Context tag to rename; the Resource elements below it stay</figcaption>
</figure>
</div>

### 3. Update the Redirect and the Server URL

1. Open the `ROOT` application's start page:

```bash
sudo nano /opt/pentaho/server/pentaho-server/tomcat/webapps/ROOT/index.jsp
```

2. Change the meta refresh to the new path, and save the file:

```html
<meta http-equiv="refresh" content="0;URL=/analytics">
```

3. Open `server.properties`:

```bash
sudo nano /opt/pentaho/server/pentaho-server/pentaho-solutions/system/server.properties
```

4. Set the server's own URLs to the new port and path, and save the file:

```properties
fully-qualified-server-url=http://localhost:8090/analytics/
alternative-fully-qualified-server-urls=http://127.0.0.1:8090/analytics/
```

<div align="center">
<figure>
<img src="../_assets/images/adm-02-server-properties.png" alt="nano showing server.properties with fully-qualified-server-url and alternative-fully-qualified-server-urls" width="800">
<figcaption>The server's own URLs in server.properties</figcaption>
</figure>
</div>

### 4. Start the Server and Test

1. Start the Pentaho Server, and wait for its login page to answer (about a minute):

```bash
sudo systemctl start pentaho-server
until curl -sf -o /dev/null http://localhost:8090/analytics/Login; do sleep 5; done; echo ready
```

2. Ask the new address, the bare port, and the old address:

```bash
curl -sI http://localhost:8090/analytics/ | head -1
curl -s http://localhost:8090/ | grep refresh
curl -s -o /dev/null -w '%{http_code}\n' --max-time 3 http://localhost:8080/pentaho/Login
```

> **Success:** Checkpoint: `HTTP/1.1 401` (the console wants a login), `<meta http-equiv="refresh" content="0;URL=/analytics">`, and `000` for the old address: nothing listens on 8080 any more.

3. In a browser, open `http://localhost:8090` and log in as `admin` with the password `password`.

> **Success:** Checkpoint: the bare address redirects to `http://localhost:8090/analytics/...` and the User Console opens after you log in.

4. Look for the start script's copy error in the journal:

```bash
sudo journalctl -u pentaho-server --since "10 min ago" | grep "cp:"
```

> **Success:** Checkpoint: `cp: target '/opt/pentaho/server/pentaho-server/tomcat/webapps/pentaho/WEB-INF/lib/': No such file or directory`.

<div align="center">
<figure>
<img src="../_assets/images/adm-02-new-address.png" alt="Terminal: HTTP/1.1 401 from /analytics on port 8090, the ROOT page's meta refresh to /analytics, and 000 from the old address" width="800">
<figcaption>The console at its new address, and nothing on 8080</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### start-pentaho.sh still assumes the folder is called pentaho
>
> Before it starts Tomcat, `start-pentaho.sh` copies the license libraries into `tomcat/webapps/pentaho/WEB-INF/lib`. After the rename that folder does not exist, so the copy fails and the server starts with the libraries the application already holds. An upgrade or service pack also writes to `webapps/pentaho`, and would lay a second copy of the application beside yours.
>
> **Why it matters:** renaming the application is a change you carry through every upgrade. Many sites keep `/pentaho` on Tomcat and publish a friendlier path through a reverse proxy instead.

### 5. Put the Default Address Back

Every other workshop, and the checks in this guide, use `http://localhost:8080/pentaho`. Reverse the change:

1. Stop the server, put the port back to `8080` in `server.xml`, rename the folder back, and set `context.xml`, `ROOT/index.jsp` and `server.properties` back to `pentaho` and `8080`, in the same way as before; then start the server and wait for the login page. Or download the solution's restore script from **Lab Files** below and run it; it does exactly that:

```bash
sudo bash ~/Downloads/restore-name-and-port.sh
```

2. Check the default address:

```bash
curl -sI http://localhost:8080/pentaho/ | head -1
```

> **Success:** Checkpoint: `HTTP/1.1 401` on port `8080` again, and `http://localhost:8080` opens the console's login page.

<div align="center">
<figure>
<img src="../_assets/images/adm-02-restored.png" alt="Terminal: curl answers HTTP/1.1 401 on http://localhost:8080/pentaho/" width="800">
<figcaption>Back on the default address</figcaption>
</figure>
</div>

::::

## Troubleshooting <!-- no-step -->

<details>

<summary>The console answers 404 at the new path</summary>

The folder under `tomcat/webapps` still has its old name, or the server was not restarted. Run `ls /opt/pentaho/server/pentaho-server/tomcat/webapps`: the folder name is the path.

</details>

<details>

<summary>Nothing answers on the new port</summary>

You changed the commented-out connector. Run `sudo ss -ltnp | grep java` to see the ports Tomcat really listens on, and edit the `<Connector>` outside the `<!-- -->` comments.

</details>

## Lab Files

Click a file to download. It saves to your **Downloads** folder, where this lab's commands expect it.

### Solution <!-- no-step -->

The change and its undo as two scripts. Each stops the server, edits the four files, renames the folder and starts the server again. Run them with `sudo bash ~/Downloads/change-name-and-port.sh` and `sudo bash ~/Downloads/restore-name-and-port.sh`.

[change-name-and-port.sh](./files/solution/change-name-and-port.sh)

[restore-name-and-port.sh](./files/solution/restore-name-and-port.sh)
