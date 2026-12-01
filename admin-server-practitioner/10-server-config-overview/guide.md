# Pentaho Server Configuration

<div class="pcm-intro">
Some of the Pentaho Server's behavior is set in the User Console's Administration perspective; much of it is not. This module covers the settings you change by hand in files: what the login pages offer, what the Home page shows, the sample content and database every archive ships with, an optional plugin, and how the server's log files grow.
</div>

## What You'll Learn <!-- no-step -->

* Which files in `pentaho-solutions/system` and `webapps/pentaho` control the login pages and the Home page
* How to remove sample content and data completely, and keep a way back
* How to remove a platform plugin you do not use
* How log4j2 rotates and compresses the server's log, and reloads its configuration while the server runs
* How `logrotate` keeps `catalina.out`, which nothing else rotates, in check

::: tabs

### 1. Where the Settings Live

<div align="center">
<figure>
<img src="../_assets/images/config-files.png" alt="Diagram: the files each workshop changes, in three groups. Tomcat: conf/server.xml, conf/web.xml, conf/context.xml, bin/setenv.sh. The Pentaho web application: META-INF/context.xml, WEB-INF/web.xml, WEB-INF/classes/log4j2.xml, the Home config.properties. The platform: server.properties, pentaho.xml, security.properties, repository.spring.properties. Each box says what the file decides and which workshops change it" width="800">
<figcaption>Which file decides what, and the workshops that change it</figcaption>
</figure>
</div>

| File | What it decides | Workshops |
| --- | --- | --- |
| `pentaho-solutions/system/pentaho.xml` | System settings: the evaluator hint, the new login page, upload limits | 11, 12 |
| `tomcat/webapps/pentaho/jsp/PUCLogin.jsp` | The classic login page | 12 |
| `tomcat/webapps/pentaho/mantle/home/properties/config.properties` | The classic Home page's widgets | 13 |
| `tomcat/webapps/pentaho/WEB-INF/web.xml` | The sample database's start-up and the status filter | 14 |
| `pentaho-solutions/system/<plugin>/` | One folder per platform plugin | 15 |
| `tomcat/webapps/pentaho/WEB-INF/classes/log4j2.xml` | Where the server logs, at what level, and how files roll over | 16 |
| `/etc/logrotate.d/pentaho-server` | How often `catalina.out` is rotated, and how many copies are kept | 16 |

### 2. Two Kinds of Setting

* **System settings** in `pentaho-solutions/system` are read at start, and some can be re-read with **Tools > Refresh > System Settings** in the User Console. Service packs keep your copies and leave theirs beside them to merge.
* **Application files** under `tomcat/webapps/pentaho` belong to the deployed application. An upgrade replaces them, so every change there goes on your re-apply list, which [Upgrading the Pentaho Server](../39-support-upgrading/guide.md) builds.

### 3. Remove, Don't Delete

The workshops that take things away (sample data, the Geo plugin) move them to a folder under `/opt/pentaho` instead of deleting them. On a production change, a rollback that takes seconds is worth more than the disk space.

:::

<div class="pcm-embed-card" data-href="https://docs.pentaho.com/pdia-admin/manage-the-pentaho-system/manage-the-pentaho-server" data-title="Manage the Pentaho Server"></div>
