# Tomcat Hardening & Configuration

<div class="pcm-intro">
The Pentaho Server is a web application running inside Apache Tomcat 10.1, and Tomcat is the first thing a user, a scanner or an attacker meets. This module secures and tunes it before the server goes anywhere near production: its address, what it says about itself, transport security, cookies, its shutdown port, its memory, and the applications it runs.
</div>

## What You'll Learn <!-- no-step -->

* Where Tomcat's settings live in the Pentaho Server archive, and which files you own
* How to change the address users reach, and what else has to follow
* How to serve HTTPS, make it the only way in, and protect the session cookie
* How to close the shutdown port to casual use, size the heap, and audit deployed applications

<div align="center">
<figure>
<img src="../_assets/images/course-map.png" alt="The server you configure in this course: the browser reaches Tomcat over HTTP or HTTPS (module 1), Tomcat hosts the Pentaho Server (module 2), which stores users, content and data sources in the Pentaho Repository (module 3); the PDI client connects to the repository (module 4); logs and audit feed the support work of module 5" width="800">
<figcaption>The server you configure in this course, and the module that covers each part</figcaption>
</figure>
</div>

::: tabs

### 1. Where Tomcat Lives

<div align="center">
<figure>
<img src="../_assets/images/server-anatomy.png" alt="Diagram: a browser reaches Tomcat's HTTP connector on 8080 and HTTPS connector on 8443, and a stop command reaches the shutdown port 8005 on 127.0.0.1; both connectors hand requests to the pentaho web application beside pentaho-style and ROOT, which connects to the PostgreSQL databases jackrabbit (the repository), hibernate (settings, audit, logs, Operations Mart) and quartz (schedules)" width="800">
<figcaption>The parts of the server this course configures</figcaption>
</figure>
</div>

Every path in this module is under `/opt/pentaho/server/pentaho-server/tomcat`:

| File or folder | What it decides | Workshops |
| --- | --- | --- |
| `conf/server.xml` | Ports, connectors (HTTP, HTTPS), the shutdown port, valves such as the access log and error pages | 2, 3, 4, 7 |
| `conf/web.xml` | Defaults for every application, including security constraints | 5 |
| `conf/context.xml` | Defaults for every application's context, such as the cookie processor | 6 |
| `bin/setenv.sh` | Local JVM options; no Pentaho package ships it | 8 |
| `webapps/` | The deployed applications: `pentaho`, `pentaho-style`, `ROOT`, `sw-style` | 2, 9 |
| `webapps/pentaho/WEB-INF/web.xml` | The Pentaho application's own settings, such as the session cookie | 6 |

### 2. How the Workshops Fit Together

The workshops build on each other in order, and each ends with the server answering on `http://localhost:8080/pentaho`, which the rest of the course and the guide's own checks rely on. Two changes are undone at the end of their workshop for that reason: the new address in [Change the Web Application Name & Port](../02-tomcat-name-and-port/guide.md), which the course keeps at `/pentaho`, and the HTTPS redirect in [Enforce HTTPS](../05-tomcat-enforce-https/guide.md).

### 3. Working Safely

* Stop the server before you edit `server.xml` (`sudo systemctl stop pentaho-server`), and start it after (`sudo systemctl start pentaho-server`). A start takes about a minute; the workshops wait for the login page with an `until curl ...` loop.
* Edit as root with `sudo nano`, which keeps each file's owner; create new files as the `pentaho` user (`sudo -u pentaho ...`) so the server can read them.
* If the server does not come back, read the end of `tomcat/logs/catalina.out`: a typing mistake in an XML file is reported there with its line number.

:::

<div class="pcm-embed-card" data-href="https://docs.pentaho.com/pdia-admin/secure-the-pentaho-system" data-title="Secure the Pentaho system"></div>
