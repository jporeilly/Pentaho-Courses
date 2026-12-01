# PDI Client

<div class="pcm-intro">
Developers build transformations and jobs in Spoon, the Pentaho Data Integration (PDI) client; administrators decide what it can connect to and where its work and its logs go. This module sets up the PDI client the way a team needs it: database drivers, shared connections, the repository connection, machine-wide variables, logging to database tables, version history and purging.
</div>

## What You'll Learn <!-- no-step -->

* Where the PDI client keeps drivers, connections, repositories and variables
* How to share a database connection and a repository connection between files and tools
* How to send every run's log to the `pentaho_dilogs` tables
* How to keep and then trim version history in the repository

::: tabs

### 1. Where the PDI Client Keeps Things

<div align="center">
<figure>
<img src="../_assets/images/pdi-client-files.png" alt="Diagram: the PDI client (Spoon, Pan, Kitchen) loads JDBC drivers from lib and reads three files in ~/.kettle at start: kettle.properties (global variables, which name the pentaho_dilogs logging tables), shared.xml (System connections to the hibernate database, such as pg_hibernate and live_logging_info) and repositories.xml (the pentaho-server repository connection to the Pentaho Server)" width="800">
<figcaption>What the PDI client reads at start, and what each file connects it to</figcaption>
</figure>
</div>

| What | Where | Workshop |
| --- | --- | --- |
| JDBC drivers | `~/Pentaho/design-tools/data-integration/lib` | 26 |
| System (shared) database connections | `~/.kettle/shared.xml` | 27 |
| Repository definitions | `~/.kettle/repositories.xml` | 28 |
| Variables for every job and transformation | `~/.kettle/kettle.properties` | 29, 30 |
| Version history settings | the server's `repository.spring.properties` | 31 |
| Version purging | `purge-utility.sh` in the PDI client folder | 32 |

`~/.kettle` is `$KETTLE_HOME/.kettle` when `KETTLE_HOME` is set. On the lab machine the server runs as the same `pentaho` user, so it reads the same `.kettle` folder.

### 2. Spoon, Pan and Kitchen

Spoon is the designer. Pan runs a transformation and Kitchen a job, from a terminal or a scheduler, with the same drivers, connections and variables. The workshops do each change in Spoon where a developer would, then prove it with Pan or Kitchen, the way a production scheduler runs it.

> **Note:** On Ubuntu 24.04, Spoon shows a **Missing libwebkitgtk package** message at start: Ubuntu 24.04 no longer packages `libwebkitgtk-1.0`. Select **Close**. The dialogs this module uses (database connections, the Repository Manager and Explorer, the `kettle.properties` editor) work without it.

### 3. Order Matters

Create the System connections in [Database Connections](../27-pdi-database-connections/guide.md) before you connect Spoon to the repository in [Repository Connection](../28-pdi-repository-connection/guide.md): while Spoon is connected, new connections go into the repository instead of `shared.xml`. And turn on version history in [Version Control & Comments](../31-pdi-version-control/guide.md) before you practice [Purging the Repository](../32-pdi-purging/guide.md), so there are versions to purge.

### 4. On a Windows 11 Laptop

In this course the PDI client runs on the server's own Ubuntu machine, so every workshop can reach the server at `localhost`. On most teams it runs on each developer's Windows 11 laptop instead. The workflow is the same there: the same Spoon dialogs, the same three files and the same Pan, Kitchen and purge options. What changes is where things are, the commands around them, and that the laptop is a separate machine from the server.

| On the lab VM (Ubuntu) | On a Windows 11 laptop |
| --- | --- |
| `~/Pentaho/design-tools/data-integration` | the folder you unzipped the PDI client into, such as `C:\Pentaho\design-tools\data-integration` |
| `./spoon.sh`, `./pan.sh`, `./kitchen.sh`, `./purge-utility.sh` | `Spoon.bat`, `Pan.bat`, `Kitchen.bat`, `purge-utility.bat`, with the same options |
| `~/.kettle` | `%USERPROFILE%\.kettle`, such as `C:\Users\<you>\.kettle` |
| `nano`, `grep`, `cp` | Notepad, and `Select-String` and `Copy-Item` in PowerShell |
| `localhost` in connections and the repository URL | the server's host name or address |

Three things the lab VM gives you for free have to be set up for a laptop:

* **The database must accept the laptop.** The connections in [Database Connections](../27-pdi-database-connections/guide.md) and [PDI Logging](../30-pdi-logging/guide.md) open the server's PostgreSQL directly. On the lab VM it listens on `127.0.0.1` only. For a laptop, add the server's address to `listen_addresses` in `postgresql.conf` (for example `listen_addresses = 'localhost,<server address>'`) and restart PostgreSQL, check that `pg_hba.conf` has a `host` line covering the developers' network (the Installation course's accepts any address), and open port `5432` in the server's firewall. Repository content does not need this: it goes through the Pentaho Server on `8080` or `8443`.
* **The certificate must name the server's address.** The certificate from [Enable SSL/TLS](../04-tomcat-ssl-tls/guide.md) names only `localhost` and `127.0.0.1`, so a laptop that connects by the server's name or address is refused (`No subject alternative names matching ...`) even when it trusts the certificate. Add the name and address to the `-ext` option when you generate it, such as `-ext "SAN=dns:localhost,dns:pentaho01.example.com,ip:127.0.0.1,ip:10.0.0.5"`.
* **The laptop's Java must trust the certificate.** Once HTTPS is enforced, the PDI client checks the server's certificate (`PKIX path building failed` until it trusts it). On Ubuntu, `update-ca-certificates` adds it to the store Java reads (the capstone does this). On Windows, import it into the `cacerts` of the Java the PDI client runs on, in an administrator PowerShell: `& "$env:PENTAHO_JAVA_HOME\bin\keytool.exe" -importcert -alias pentaho-server -file pentaho-server.crt -keystore "$env:PENTAHO_JAVA_HOME\lib\security\cacerts" -storepass changeit`. Use that store rather than a `-Djavax.net.ssl.trustStore` option: `purge-utility.bat` does not read `PENTAHO_DI_JAVA_OPTIONS`.
* **The terminal checks run on the server.** `psql` and the course's `versions.sh` are not on a laptop. Run those over SSH on the server, or use Spoon's **Database Explorer** and **Version History** instead.

Each workshop in this module ends with an **On a Windows 11 Laptop** section listing its own differences. They were tested with the PDI 11.0.0.3 client on Windows 11 against the lab server.

:::

<div class="pcm-embed-card" data-href="https://docs.pentaho.com/pdia-data-integration/collaborating-with-pdi" data-title="Collaborating with PDI"></div>
