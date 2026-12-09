# Before You Start

<div class="pcm-intro">

How this course runs and what the lab gives you: an Ubuntu machine with a Pentaho Server 11.0.0.3 (SP3), the Steel Wheels sample data, Google Chrome, and a small web server of your own that plays the part of another application. Every workshop builds a page in that application and puts Pentaho content inside it. Read this page once before the first workshop, and come back to it whenever you lose track of which server is which.

</div>

**What You'll Learn**

* **The lab machine** - the Pentaho Server at `http://localhost:8080/pentaho`, and the host pages you serve at `http://localhost:8000`.
* **The workshop folder** - where each lab's files are in `~/Workshop-EMB-Specialty`, and where your capstone goes.
* **Serving a host page** - the `serve.py` script every workshop starts, and why the host page needs a server of its own.
* **What you need from earlier courses** - the Report Designer, Analyzer and CTools skills this course builds on.

:::: tabs

### 1. The Lab Machine

> **Note:**
>
> #### **The Lab Machine**
>
> Two web servers run on one Ubuntu 24.04 machine. The Pentaho Server serves the content; a small script serves the host application's pages. They differ only by port, and the port is what makes them two different origins to the browser.

| Service | Address | What it is |
| ------- | ------- | ---------- |
| Pentaho Server 11.0.0.3 (SP3) | `http://localhost:8080/pentaho` | Reports, Analyzer views and CDE dashboards, with the Steel Wheels sample data |
| The host application | `http://localhost:8000` | The pages you write, served from a lab folder by `serve.py` |

| What | Where |
| ---- | ----- |
| Pentaho Server | `/opt/pentaho/server/pentaho-server` |
| Server log | `/opt/pentaho/server/pentaho-server/logs/pentaho.log` |
| The server's settings, including CORS | `/opt/pentaho/server/pentaho-server/pentaho-solutions/system/pentaho.xml` |
| Your workshop folder | `~/Workshop-EMB-Specialty` |

The Pentaho Server runs as the `pentaho-server` service, and on a lab machine it is already running. Open a terminal (**Ctrl+Alt+T**) to check it, and to read the end of its log:

```bash
systemctl status pentaho-server --no-pager | head -4
tail -n 3 /opt/pentaho/server/pentaho-server/logs/pentaho.log
```

<div align="center">
<figure>
<img src="../_assets/images/l01-server-status.png" alt="A terminal: systemctl status pentaho-server shows pentaho-server.service, Pentaho Server 11, loaded and enabled, Active: active (exited), started by /opt/pentaho/ctlscript.sh start pentahoserver; then the last three lines of pentaho.log" width="800">
<figcaption>The Pentaho Server service, and its log</figcaption>
</figure>
</div>

The server reads `pentaho.xml` only when it starts. The workshops that change it restart the server with:

```bash
sudo systemctl restart pentaho-server
```

It takes about a minute; it is ready when `http://localhost:8080/pentaho` shows the sign-in page. When it does not appear, look at the end of `pentaho.log` first.

<button data-launch="puc">Log into Pentaho User Console</button>

The workshops sign in with two of the sample users:

| User | Password | Used for |
| ---- | -------- | -------- |
| `admin` | `password` | Uploading content, building dashboards, editing server settings |
| `suzy` | `password` | The host application's user, who only views content |

These are the stock sample sign-ins, and they are widely known. Change them on any server that other machines can reach.

Google Chrome is your main tool after the editor. The first time it opens, Chrome asks you to accept its terms: accept them, once. Open its developer tools with `F12`: the **Network** tab shows every request a host page makes to the Pentaho Server, with its headers and status, and the **Console** tab shows the error when a request is refused.

### 2. The Workshop Folder

> **Note:**
>
> #### **The Workshop Folder**
>
> Each workshop's files are in `~/Workshop-EMB-Specialty`, one folder per lab, grouped by module. A lab folder holds the starter files you edit, `serve.py`, and a `solution` folder with the finished version to compare against.

```text
~/Workshop-EMB-Specialty/
├── 02-embedding-reports/
│   ├── 04-embed-a-report-with-parameters/            report.html, serve.py; embed-inventory.prpt in solution/
│   └── 05-output-formats-and-rendering/              formats.html, serve.py
├── 03-embedding-analyzer-and-dashboards/
│   ├── 07-embed-an-analyzer-view/                    analyzer.html, serve.py
│   └── 08-embed-a-ctools-dashboard/                  dashboard.html, serve.py
├── 04-sign-on-and-styling/
│   ├── 10-pass-sign-on-from-the-host-application/    signon.html, serve.py, a decision template
│   └── 11-style-embedded-content-to-match/           styled.html, portal.css, serve.py
└── capstone/
    └── solution/                                     your capstone portal: its starter files
```

To see it on the machine:

```bash
cd ~/Workshop-EMB-Specialty && find . -maxdepth 2 -type d | sort
```

<div align="center">
<figure>
<img src="../_assets/images/l01-workshop-tree.png" alt="A terminal listing the folders in ~/Workshop-EMB-Specialty: 02-embedding-reports with labs 04 and 05, 03-embedding-analyzer-and-dashboards with labs 07 and 08, 04-sign-on-and-styling with labs 10 and 11, and capstone/solution" width="800">
<figcaption>The workshop folder on the lab machine</figcaption>
</figure>
</div>

The capstone's starter files are already in `capstone/solution`, and the capstone's checks read that folder, so keep its name exactly.

The content the host pages show lives in one repository folder, **Public > Embed**, which the first report workshop creates. Every workshop after it adds to that folder, so keep what you save there.

### 3. Serving a Host Page

> **Note:**
>
> #### **Serving a Host Page**
>
> A host page opened from disk (`file:///home/...`) has no web origin of its own, and browsers treat its requests differently from a real web application's. Every workshop serves its page over HTTP instead, with `serve.py`, a short Python 3 script in the lab folder.

1. Open a terminal in the lab's folder. For the first report workshop:

```bash
cd ~/Workshop-EMB-Specialty/02-embedding-reports/04-embed-a-report-with-parameters
python3 serve.py
```

<div align="center">
<figure>
<img src="../_assets/images/l04-serve-started.png" alt="A terminal in the lab's folder after python3 serve.py, printing Serving, the lab folder's path, then at http://localhost:8000/ (Ctrl+C to stop)" width="800">
<figcaption>serve.py serving a lab folder on port 8000</figcaption>
</figure>
</div>

2. Leave the terminal open: the script serves the folder at `http://localhost:8000/` until you press **Ctrl+C**, and prints a line for every file it serves. Open a second terminal tab (**Ctrl+Shift+T**) for anything else.

The script serves only files from its own folder, answers only `GET` requests, and listens only on `localhost`. To serve another folder or port, add `--root` and `--port`:

```bash
python3 serve.py --port 8001 --root ~/Workshop-EMB-Specialty/capstone/solution
```

Only one server can use a port at a time. Stop the last workshop's server before you start the next one; if `serve.py` says `Address already in use`, one is still running.

### 4. What You Need From Earlier Courses

> **Note:**
>
> #### **What You Need From Earlier Courses**
>
> This is a Specialty course: it assumes the Analytics Developer courses before it. Nothing in them is repeated here, but each module leans on one.

| Module | Builds on | What you should be able to do |
| ------ | --------- | ----------------------------- |
| Embedding Reports | Report Designer | Read a report's parameters, and publish it to the server |
| Embedding Analyzer and Dashboards | BA Practitioner and CTools | Build and save an Analyzer view; build a CDE dashboard with a data source, a chart and a parameter |
| Sign-On and Styling | Integrating Authentication Mechanisms (optional) | Know what a security provider and single sign-on are |

You also edit a little HTML, CSS and JavaScript, in **Text Editor**. Every file you change ships with a finished copy in its `solution` folder, so you can compare line by line.

::::

## Check your environment <!-- no-step -->

This panel probes the machine live: the Pentaho Server and its repository database, the Java it runs on, Google Chrome, Python 3 for `serve.py`, the workshop folder, port `8000` for the host pages, and the server's CORS setting. Each row reports one of four states:

* **<span class="pcm-c-ok">Green</span>**: the check passed; that piece is present and answering.
* **<span class="pcm-c-warn">Amber</span>**: usable, but worth tidying before the session. **Host page port (8000)** turns amber while a `serve.py` is running.
* **<span class="pcm-c-danger">Red</span>**: it will block a lab, and the row tells you the exact fix.
* **<span class="pcm-c-muted">Grey</span>**: skipped. **CORS for the host page** stays grey until you switch it on in [Embed a CTools Dashboard](../08-embed-a-ctools-dashboard/guide.md).

A row with a turning circle and **Starting up** is not broken: the Pentaho Server is still loading, and the list checks again by itself every few seconds. Wait for it. Only when a row is **red** is something wrong, and the row names the command that fixes it.

<div data-env-check="ubuntu-server"></div>

---

> **Tip:** Next, the ways Pentaho 11 content can go into another application, and which one fits which job: [Embedding Options in Pentaho 11](../02-embedding-options-in-pentaho-11/guide.md).
