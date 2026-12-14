# Before You Start

> **Note:**
>
> Welcome! This first lab shows you how to work with this guide and
> checks that the Pentaho Server is running on this Ubuntu machine.
> Five minutes here makes every later lab smoother.

## Meet your lab guide

This panel stays beside your tools for the whole workshop:

- **Float or dock** — drag the title bar to move the window anywhere
  (any monitor), or use the dock button to pin it to the right edge of
  the screen so maximised apps make room for it.
- **The sidebar** lists every section and lab. A <span data-icon="video"></span> badge means the lab
  includes a video; the `~15 min` tag is a time estimate.
- Use the **font-size** and **reading-mode** controls in the toolbar if
  you're on a small VM screen.

## Track your progress

Each workshop's steps sit in a numbered row at the top of the lab, one
dot per step. Work through them in order: the button at the end of a
step names the next one, and moving on puts a check mark on the step
you leave. Your progress is saved on this machine and survives
restarts, so you can pick up exactly where you left off. (This page has
no steps: tracking starts in the first workshop.)

## Copy code with one click

Every code block has a **copy button** — hover over the block and click
it, then paste into your tool. Try it:

```sql
SELECT 'hello from the lab guide' AS greeting;
```

## Set up your environment

Launch your main tool straight from the guide:

<button data-launch="puc">Start the Pentaho User Console</button>

If it is already open from a previous session, the button focuses
the running window instead of starting a second copy.

<div align="center">
<figure>
<img src="../_assets/images/lab-setup.png" alt="Your machine needs only a browser: the User Console opens the CDE editor and the CTools dashboards run in it, each component calling doQuery on the CTools plugins (CDE, CDF, CDA, CCC, CGG) inside the Pentaho Server at localhost:8080; the plugins reach the HSQLDB sampledata database on port 9001 by name through the SampleData connection in Manage Data Sources, and systemctl start pentaho-server brings it all up together" width="800">
<figcaption>Your browser, the Pentaho Server with the CTools plugins, and the sample data</figcaption>
</figure>
</div>

Read the diagram from the left. Your machine needs only a browser: the User Console opens the CDE editor through **Create New**, and the dashboards you build run in the same browser, each component asking the server for its data with a `doQuery` request. On the server, the CTools plugins reach the data by a connection's name, **SampleData** in **Manage Data Sources**, and the server opens the HSQLDB `sampledata` database on port 9001 behind it. The bar at the bottom is the one command that brings all of it up together, so there is nothing else to start.

### Do you need to set anything up?

:::: tabs

### I'm using a lab VM

Nothing to install. Everything is already on the machine, and the
Pentaho Server starts by itself with it.

> **Note:** **Give the Pentaho Server time to load.** It starts its
> repository database first and then needs **3 to 5 minutes** to finish,
> so it will not answer the moment you sign in. **Check your
> environment**, directly below these tabs, shows **Starting up** while it
> loads and turns green by itself. **Please don't click anything or
> restart anything while it says so**: that only makes the server start
> again from the beginning.

If something looks wrong later, tell your instructor rather than
reinstalling anything.

### I'm installing on my own machine

Everything here is a **one-off setup** for your own Ubuntu 24.04 machine. Work through
the tabs in order — the last one is a reference card of ports and
logins, for when you come back to it later.

> **Note:** This course needs no containers, no MySQL and no desktop
> design tool — the CTools (CDE, CDF, CDA and the CCC charts) are
> plugins that live **inside the Pentaho Server**, and every dashboard
> in this course is built in the browser.

::: tabs

### 1. Start the Pentaho Server

This course expects a Pentaho Server 11 installed in
`/opt/pentaho/server/pentaho-server`, with the PostgreSQL database that
holds its repository, both running as services (the Installation course
sets a machine up this way). You start them rather than install anything.
The server brings up the User Console, the sample data and the CTools
plugins together.

1. Open a terminal and start the repository database, then the server:

   ```bash
   sudo systemctl start postgresql
   sudo systemctl start pentaho-server
   ```

2. Wait for it to finish booting. It takes 3 to 5 minutes after the
   database is up; nothing needs to stay open while it loads.

3. Confirm it is up by browsing to **http://localhost:8080/pentaho**.
   You should get a sign-in page.

To shut it down later, run `sudo systemctl stop pentaho-server`.

<details>
<summary>Troubleshooting</summary>

**The browser cannot reach localhost:8080.** The server is still
starting, or it stopped. `systemctl status pentaho-server` says which;
while it loads, watch for `Server startup in ... ms` at the end of
the log:

```bash
tail -f /opt/pentaho/server/pentaho-server/tomcat/logs/catalina.out
```

**It starts but never finishes.** The repository database is down.
Check `systemctl status postgresql`, start it, then restart the server
with `sudo systemctl restart pentaho-server`.

**"Port 8080 already in use".** Something else has the port, often a
second Pentaho Server or another Tomcat. `sudo ss -ltnp 'sport = :8080'`
names it; stop it, or change the port in `tomcat/conf/server.xml`.

**It stops straight away.** The server could not find a usable Java.
It checks `PENTAHO_JAVA_HOME` first, then `JAVA_HOME`: check
`echo $PENTAHO_JAVA_HOME` and `java -version` (Pentaho 11 needs Java 21),
and see `set-pentaho-env.sh` in the server folder for what it expects.

**Sample data is missing.** The bundled HSQLDB `sampledata` starts
with the server on port 9001. If the server started but dashboards
cannot find their data, stop the server, make sure nothing else owns
9001, and start it again.

</details>

### 2. Sign in and find the CTools

1. Open the User Console — use the button at the top of this page, or
   browse to **http://localhost:8080/pentaho**.

2. Sign in as **`admin`** with the password **`password`** — use
   `admin` for every lab in this course.

3. Confirm the CTools are present: **Create New** should offer
   **CDE Dashboard**. The labs also use CDA data sources and CCC
   charts from inside the editor.

<details>
<summary>Troubleshooting</summary>

**Create New shows no CDE Dashboard.** That is how Pentaho 11 ships:
the CTools plugins are installed, but their User Console entries are
commented out. The [Getting Started](../01-getting-started/guide.md)
page's **Enable CDE & CDA** tab shows the three files and what to
uncomment; then restart the server with
`sudo systemctl restart pentaho-server`. The **CDE in the User Console**
row in the panel below checks it.

**Dashboards render blank after edits.** Clear the server's CDE cache
from Tools ▸ Refresh ▸ CDA cache / repository cache, then reload.

</details>

### 3. Lab files

Each workshop's files are under **Lab Files** at the end of its page:
select one and it saves to your **Downloads** folder. They are
repository files (`.cda`, `.xcdf`, `.html`, zipped dashboards), not
programs: you open one by uploading it to the User Console, and each
lab gives the steps.

The capstone is the one place that needs a folder of its own, because
its accreditation checks read your files from
`~/Workshop-CT-Associate/capstone`. Make it now:

```bash
mkdir -p ~/Workshop-CT-Associate/capstone/solution
```

### 4. Ports and logins

Everything this course uses, in one place. All of it is local to your
machine.

| Service               | Address                                   | Username       | Password   |
| --------------------- | ----------------------------------------- | -------------- | ---------- |
| Pentaho User Console  | http://localhost:8080/pentaho             | `admin`        | `password` |
| HSQLDB `sampledata`   | `jdbc:hsqldb:hsql://localhost/sampledata` | `pentaho_user` | `password` |
| Ollama — the Chat tab | `127.0.0.1:11434`                         | *none*         | *none*     |

The Steel Wheels sample data lives in the bundled HSQLDB and starts
with the server — the CDA data sources in these labs reach it through
the server's own connections.

> **Caution:** These are the stock Pentaho workshop credentials and are
> widely known. Change them on any server that is reachable beyond
> your own machine.

:::

When the last tab is done, **Check your environment** directly below these
tabs should be all green. Nothing else is required.

::::

## Check your environment

This panel probes the machine live — the Pentaho Server, the User
Console, the repository database behind it, the Java it runs on, and
whether CDE and CDA are switched on in the User Console — whichever tab
above you chose. Each row reports one of four states:

* **<span class="pcm-c-ok">Green</span>** — the check passed; that piece is present and answering.
* **<span class="pcm-c-warn">Amber</span>** — usable, but worth tidying before the session.
* **<span class="pcm-c-danger">Red</span>** — it will block a lab, and the row tells you the exact fix.
* **<span class="pcm-c-muted">Grey</span>** — skipped, because this course doesn't use it.

The row that matters most is **Pentaho Server (8080)**: every lab runs in
the User Console. It is green only once the sign-in page really answers.

A row with a turning circle and **Starting up** is not broken: the
Pentaho Server is still loading (3 to 5 minutes), and the list checks
again by itself every few seconds. Wait for it. Only when a row is
**red** is something wrong, and the row names the command that fixes it.

<div data-env-check="ubuntu-server"></div>

## Check the capstone folder

There is nothing to unpack for the workshops: every lab's files
download from its own **Lab Files** section when you want them. Your own
work never lives on disk either: you build it in the User Console and
save it to **Public > CTools-Dashboard** on the server.

The capstone is the exception. Its checks read your finished dashboard
from this folder, so confirm it exists before you start:

```text
~/Workshop-CT-Associate
└── capstone
    └── solution        your Order-Operations folder, downloaded from the User Console
```

If `ls ~/Workshop-CT-Associate/capstone` does not list `solution`, run
the `mkdir` command from **3. Lab files** above.

## Ask the AI assistant

The **Chat** tab in the bottom panel answers questions about Pentaho,
grounded in the official docs — ask it anything from "what does this
step do?" to "why did my transformation fail?". It runs on a local
model, so it works even when the VM is offline.

## How this course is organized

Each section starts with an **overview page** (<span data-icon="page"></span> — background reading,
no checkboxes) followed by **hands-on workshops** (<span data-icon="workshop"></span> — tracked steps).
Head to the first section whenever you're ready.

---

> **Tip:** You can revisit this lab any time from the sidebar.
