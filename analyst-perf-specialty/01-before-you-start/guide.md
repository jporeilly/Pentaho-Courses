# Before You Start

<div class="pcm-intro">

How this course runs and what the lab gives you: an Ubuntu 24.04 machine with Pentaho Server 11.0.0.3 (SP3), the Steel Wheels sample data in MySQL, and DBeaver to run SQL against it. The workshops make one Analyzer report slow on purpose, find out why, and make it fast again, so you edit server files, run SQL against the sample data and time reports in the User Console. Read this page once before the first workshop, and come back to it whenever you need a path or a connection.

</div>

**What You'll Learn**

* **The lab machine** - where the Pentaho Server, its logs and its configuration files live, and how to stop and start it.
* **The sample data and the slow cube** - the MySQL `sampledata` database, DBeaver's connection to it, and the 599,200-row fact table the course builds.
* **Editing server files safely** - back up, edit, restart, check: the rhythm of every workshop.
* **Measuring fairly** - cold and warm runs, and the timings sheet you keep from the first profile to the capstone.

<div align="center">
<figure>
<img src="../_assets/images/lab-machine.png" alt="The Ubuntu lab machine: Google Chrome runs the Pentaho User Console and Analyzer at localhost:8080; the Pentaho Server's Mondrian engine reads the Steel Wheels sample data in MySQL on port 3306 through the SampleDataMySQL data source and writes mondrian_sql.log and mondrian_mdx.log in the server's logs folder; DBeaver connects to the same MySQL sampledata database as pentaho_admin to build the course's tables and indexes; the terminal edits mondrian.properties and log4j2.xml and restarts the server with systemctl" width="800">
<figcaption>The lab machine: one Ubuntu machine, three tools, one database</figcaption>
</figure>
</div>

Everything the course touches is on the one machine. You work in three places: **Google Chrome**, for the User Console and Analyzer; **DBeaver**, for the SQL that builds and indexes the course's tables; and a **terminal**, for the server's files and logs. The Pentaho Server and DBeaver read the same MySQL database, so a table you build in DBeaver is there for the next Analyzer report.

:::: tabs

### 1. The Lab Machine

> **Note:**
>
> #### **The Lab Machine**
>
> Everything runs on one Ubuntu 24.04 machine: the Pentaho Server, the MySQL database that holds the sample data, DBeaver, and Google Chrome, where you use the User Console. `localhost` always means that machine.

| What | Where |
| ---- | ----- |
| Pentaho Server 11.0.0.3 (SP3) | `/opt/pentaho/server/pentaho-server` |
| User Console | `http://localhost:8080/pentaho` |
| Server log | `/opt/pentaho/server/pentaho-server/logs/pentaho.log` |
| Mondrian's logs (from [Mondrian SQL and MDX Logging](../04-mondrian-sql-and-mdx-logging/guide.md)) | `/opt/pentaho/server/pentaho-server/logs/mondrian_sql.log` and `mondrian_mdx.log` |
| Mondrian's settings | `/opt/pentaho/server/pentaho-server/pentaho-solutions/system/mondrian/mondrian.properties` |
| The server's logging settings | `/opt/pentaho/server/pentaho-server/tomcat/webapps/pentaho/WEB-INF/classes/log4j2.xml` |
| The sample data | MySQL 8, database `sampledata`, on `localhost:3306` |
| Your working folder | `~/Workshop-PERF-Specialty`: your timings sheet, and `capstone/` |

Sign in to the User Console as `admin`, password `password`. The workshops need an administrator: only an administrator sees Analyzer's **Administration** menu, imports a schema and refreshes the server's caches.

<button data-launch="puc">Log into Pentaho User Console</button>

The Pentaho Server runs as the `pentaho-server` service, and reads `mondrian.properties` and `log4j2.xml` only when it starts. Open a terminal (**Ctrl+Alt+T**) and stop and start it with:

```bash
sudo systemctl stop pentaho-server
sudo systemctl start pentaho-server
```

The server takes about a minute to start. The User Console's sign-in page is the sign that it is ready; when it does not appear, look at the end of `pentaho.log` first:

```bash
tail -n 40 /opt/pentaho/server/pentaho-server/logs/pentaho.log
```

<div align="center">
<figure>
<img src="../_assets/images/bys-terminal-systemctl.png" alt="A terminal on the lab machine: sudo systemctl stop pentaho-server and sudo systemctl start pentaho-server, then systemctl status pentaho-server reporting active (exited), then tail of pentaho.log ending with the server's startup lines" width="800">
<figcaption>Stopping and starting the Pentaho Server from a terminal</figcaption>
</figure>
</div>

### 2. The Sample Data and the Slow Cube

> **Note:**
>
> #### **The Sample Data and the Slow Cube**
>
> The Steel Wheels sample data is small: its fact table, `ORDERFACT`, holds 2,996 order lines, and every Analyzer report on it is fast. To have something worth tuning, the course copies it 200 times into a fact table with no indexes, and points a copy of the Steel Wheels cube at it.

The sample data is the **`sampledata`** database in **MySQL 8**, on port `3306`: the same Steel Wheels tables the Pentaho Server ships, in a database the size of a real one. Two connections reach it:

| Who | Connection | Signs in as |
| --- | ---------- | ----------- |
| The Pentaho Server (Mondrian) | The **SampleDataMySQL** data source, in **Manage Data Sources** | `pentaho_admin` |
| You, in DBeaver | **Steel Wheels (MySQL)**, already set up in the Database Navigator | `pentaho_admin` |

Both sign in as `pentaho_admin`, password `password`, which may create tables and indexes in `sampledata`. DBeaver Community is in the dock: open it, expand **Steel Wheels (MySQL)** in the **Database Navigator**, and the tables appear.

<div align="center">
<figure>
<img src="../_assets/images/bys-dbeaver-connected.png" alt="DBeaver Community on the lab machine with the Steel Wheels (MySQL) connection expanded in the Database Navigator, showing the sampledata database and its tables, CUSTOMER_W_TER, DIM_TIME, ORDERFACT and PRODUCTS among them" width="800">
<figcaption>DBeaver's Steel Wheels (MySQL) connection, expanded to the sample tables</figcaption>
</figure>
</div>

To run a script in DBeaver, the way every workshop does: select **File > Open File...** and choose the `.sql` file from your **Downloads** folder. A file opened this way has no connection yet, and its tab reads `<none>`: select the active data source box in the toolbar (`< N/A >`, or press **Ctrl+9**), select **Steel Wheels (MySQL)** and select **Select**. Then click in the editor and run the whole script with **Alt+X**. A script that drops a table makes DBeaver ask first: select **Yes To All**. The results of each query open in their own tab under the editor.

<div align="center">
<figure>
<img src="../_assets/images/bys-dbeaver-select-source.png" alt="DBeaver's Select Data Source dialog listing DBeaver Sample Database (SQLite) and Steel Wheels (MySQL), with None and Select buttons" width="302">
<figcaption>Choosing the connection a script runs on</figcaption>
</figure>
</div>

What the course builds on top of the sample data:

| Object | What it is | Built in |
| ------ | ---------- | -------- |
| `ORDERFACT_BIG` | 599,200 rows: 200 copies of `ORDERFACT`, no indexes | [Profile a Slow Analyzer Report](../05-profile-a-slow-analyzer-report/guide.md) |
| `SteelWheelsSlow: SlowSales` | The Steel Wheels cube on `ORDERFACT_BIG` | [Profile a Slow Analyzer Report](../05-profile-a-slow-analyzer-report/guide.md) |
| Two aggregate tables | `PERF_AGG_TERR_LINE_YEAR` and `AGG_CUST_QTR_ORDERFACT_BIG` | [Design Aggregate Tables](../10-design-aggregate-tables/guide.md) |
| Six indexes | On the fact table's foreign keys and the dimensions' level columns | [Indexes and the Star Schema](../11-indexes-and-the-star-schema/guide.md) |
| `ORDERFACT_REVIEW` and `SteelWheelsReview` | The capstone's own slow cube, 898,800 rows | [Capstone: Make a Slow Cube Fast](../12-capstone-make-a-slow-cube-fast/guide.md) |

Because every row is copied the same number of times, every figure is the Steel Wheels figure times 200. APAC's Sales of $1,281,706 in the Steel Wheels cube is $256,341,178 in the slow cube. That is how you check that a tuned cube still gives the right answer.

> **Note:** MySQL on this machine keeps table names exactly as written (`lower_case_table_names=0`, Linux's default): `ORDERFACT_BIG` and `orderfact_big` are different tables. Type them in capitals, as the scripts do. Mondrian matches aggregate tables by name, so this matters in [Design Aggregate Tables](../10-design-aggregate-tables/guide.md).

### 3. Editing Server Files Safely

> **Note:**
>
> #### **Editing Server Files Safely**
>
> Most workshops change a file the Pentaho Server reads at start-up. The rhythm is always the same: stop, back up, edit, start, check.

| File | What it controls | Changed in |
| ---- | ---------------- | ---------- |
| `log4j2.xml` | Which Mondrian loggers write, and to which files | Mondrian SQL and MDX Logging, Design Aggregate Tables |
| `mondrian.properties` | The cache, the query limits and the use of aggregate tables | Tune the Mondrian Cache, Design Aggregate Tables |
| A schema `.xml` | The cube, and the aggregate tables it declares | Design Aggregate Tables, the capstone |

The server's files belong to the `pentaho` user you are signed in as, so you edit them without `sudo`. Before you change one, copy it to a `.bak` beside it. For example:

```bash
cd /opt/pentaho/server/pentaho-server/pentaho-solutions/system/mondrian
cp -p mondrian.properties mondrian.properties.bak
```

The workshops edit in the terminal with **nano**: `nano mondrian.properties` opens the file, and the keys you need are listed along the bottom of the screen. **Ctrl+W** finds text, **Ctrl+K** cuts the line the cursor is on, **Ctrl+Shift+V** pastes what you copied from this guide, **Ctrl+O** then **Enter** saves, and **Ctrl+X** closes nano. A change that stops the server from starting is then one copy away from undone. A schema is different: you change it in the User Console by importing a new version, and the old version is the file you imported last.

### 4. Measuring Fairly

> **Note:**
>
> #### **Measuring Fairly**
>
> A tuning claim is only as good as the measurement behind it. The course times every report the same way, so that a before and an after can be compared.

* **Open saved reports with Edit.** In **Browse Files**, select the report and, under **File Actions**, select **Edit**. Analyzer's **Administration** menu, with **Log** and **Clear Cache**, is only in edit mode; **Open** shows the report in view mode, without it.
* **Cold run.** Clear Mondrian's cache first (Analyzer's **More actions and options > Administration > Clear Cache**), so every cell comes from the database. This is what the first user after a data load sees.
* **Warm run.** Run the same report again without clearing. Mondrian answers from its cache, and the database does no work.
* **Three runs each.** The first run after a restart also pays for loading the schema. Take the middle of three runs, and note it.
* **One change at a time.** Change one thing, measure, and write it down before the next change. Otherwise you cannot say which change helped.

Keep your figures in `timings.csv`, which [Profile a Slow Analyzer Report](../05-profile-a-slow-analyzer-report/guide.md) ships: one row per run, with the total time, the slowest SQL statement and the table it read. The capstone asks for the same sheet, for its own cube.

::::

## Make your working folder <!-- no-step -->

Lab files download to your **Downloads** folder when you select them under a workshop's **Lab Files**. Your own work, the timings sheet and the capstone, lives in one folder of its own. Make it now:

```bash
mkdir -p ~/Workshop-PERF-Specialty/capstone/solution ~/Workshop-PERF-Specialty/capstone/out
```

The capstone's checks read `~/Workshop-PERF-Specialty/capstone/solution`, so keep that name exactly.

## Check your environment <!-- no-step -->

This panel probes the machine live: the Pentaho Server and its repository database, the Java it runs on, MySQL's Steel Wheels, the MySQL driver in the server, DBeaver, and Mondrian's SQL log. Each row reports one of four states:

* **<span class="pcm-c-ok">Green</span>**: the check passed; that piece is present and answering.
* **<span class="pcm-c-warn">Amber</span>**: usable, but worth tidying before the session.
* **<span class="pcm-c-danger">Red</span>**: it will block a lab, and the row tells you the exact fix.
* **<span class="pcm-c-muted">Grey</span>**: skipped. **Mondrian SQL log** stays grey until you switch the log on in [Mondrian SQL and MDX Logging](../04-mondrian-sql-and-mdx-logging/guide.md).

A row with a turning circle and **Starting up** is not broken: the Pentaho Server is still loading, and the list checks again by itself every few seconds. Wait for it. Only when a row is **red** is something wrong, and the row names the command that fixes it.

<div data-env-check="ubuntu-server"></div>

---

> **Tip:** Next, where the seconds go between selecting a field in Analyzer and seeing the numbers: [Where Analytics Time Goes](../02-where-analytics-time-goes/guide.md).
