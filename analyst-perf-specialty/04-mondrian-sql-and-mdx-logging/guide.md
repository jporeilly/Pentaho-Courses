# Mondrian SQL and MDX Logging

> **Warning:**
>
> #### Workshop - Mondrian SQL and MDX Logging
>
> Switch on the Pentaho Server's Mondrian logging, so every MDX query and every SQL statement Mondrian runs lands in a log file of its own with its execution time. Then run an Analyzer report on the Steel Wheels cube and read what it cost.
>
> **What you'll do**
>
> * Back up the server's `log4j2.xml`.
> * Switch on the SQL log and the MDX log that the server ships commented out: the `mondrian.sql` and `mondrian.mdx` loggers.
> * Run an Analyzer report and find its MDX and its SQL in the logs.
> * Run it again and see the cache answer instead of the database.
>
> **Prerequisites:** [Overview of Finding Slow Queries](../03-overview-of-finding-slow-queries/guide.md). The Pentaho Server installed as in [Before You Start](../01-before-you-start/guide.md), and the `admin` sign-in.
>
> **Estimated time:** 25 minutes

---

> **Note:**
>
> #### Mondrian SQL and MDX Logging
>
> Every change in this workshop is to one file, `log4j2.xml`, in `/opt/pentaho/server/pentaho-server/tomcat/webapps/pentaho/WEB-INF/classes`. Pentaho Server 11 ships the Mondrian logs in that file already, switched off inside comments: you switch them on. Stop the server before you edit the file and start it again afterwards.

:::: tabs

### 1. Back Up the Logging Settings

1. Open a terminal (**Ctrl+Alt+T**) and stop the Pentaho Server:

```bash
sudo systemctl stop pentaho-server
```

2. Go to the folder that holds `log4j2.xml`, and copy it to a backup beside it:

```bash
cd /opt/pentaho/server/pentaho-server/tomcat/webapps/pentaho/WEB-INF/classes
cp -p log4j2.xml log4j2.xml.bak
```

3. Find the Mondrian parts of the file:

```bash
grep -n -E "Mondrian|SQLLOG|MDXLOG|mondrian\.(sql|mdx)" log4j2.xml
```

> **Success:** Checkpoint: `log4j2.xml.bak` sits beside `log4j2.xml`, and `grep` lists two headings, **Special Log File specifically for Mondrian** and **Mondrian Log Levels**, with the `MDXLOG` and `SQLLOG` appenders and the `mondrian.mdx` and `mondrian.sql` loggers below them.

<div align="center">
<figure>
<img src="../_assets/images/l04-backup-grep.png" alt="A terminal: sudo systemctl stop pentaho-server, cd to the WEB-INF classes folder, cp -p log4j2.xml log4j2.xml.bak, then grep listing the line numbers of the Special Log File specifically for Mondrian heading, the MDXLOG and SQLLOG RollingFile appenders, the Mondrian Log Levels heading and the mondrian.mdx and mondrian.sql loggers" width="800">
<figcaption>The backup made, and the shipped Mondrian logging found by line number</figcaption>
</figure>
</div>

### 2. Switch On the SQL and MDX Logs

1. Open the file in nano:

```bash
nano log4j2.xml
```

2. Find the heading **Special Log File specifically for Mondrian**: press **Ctrl+W**, type `specifically for Mondrian` and press **Enter**. Below it, a comment, `<!--` on a line of its own, wraps three `RollingFile` appenders, `MONDRIAN`, `MDXLOG` and `SQLLOG`, and `-->` closes it after `SQLLOG`. Put the cursor on the `<!--` line and press **Ctrl+K** to cut it; do the same to the `-->` line after `SQLLOG`, and leave the three appenders.
3. Find the heading **Mondrian Log Levels** (**Ctrl+W**, `Mondrian Log Levels`). Below it, a comment wraps three loggers. Cut its `<!--` and `-->` lines with **Ctrl+K**, and then cut the first logger, the general one, all three of its lines:

```xml
<Logger name="mondrian" level="DEBUG" additivity="false">
    <appender-ref ref="MONDRIAN"/>
</Logger>
```

4. Check that what is left under **Mondrian Log Levels** is the two loggers this course reads, then save the file (**Ctrl+O**, **Enter**) and close nano (**Ctrl+X**):

```xml
<Logger name="mondrian.mdx" level="DEBUG" additivity="false">
    <appender-ref ref="MDXLOG"/>
</Logger>
<Logger name="mondrian.sql" level="DEBUG" additivity="false">
    <appender-ref ref="SQLLOG"/>
</Logger>
```

<div align="center">
<figure>
<img src="../_assets/images/l04-editor-loggers.png" alt="nano with log4j2.xml open at the Mondrian Log Levels heading: the comment markers are gone and the mondrian.mdx logger, sent to MDXLOG, and the mondrian.sql logger, sent to SQLLOG, are left at DEBUG, with the Analyzer Log Levels heading below still commented out" width="800">
<figcaption>log4j2.xml after the edit: the two Mondrian loggers switched on</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### A logger names what to log; an appender names where it goes
>
> Mondrian writes each SQL statement to the `mondrian.sql` logger and each MDX query to `mondrian.mdx`, at `debug` level. Inside the comment nothing listens at that level, so the messages are dropped. The `Logger` entries switch the two names to `debug` and send them to their own appenders, which write `mondrian_sql.log` and `mondrian_mdx.log` in the server's `logs` folder; `additivity="false"` keeps them out of `pentaho.log`. The general `mondrian` logger you deleted would write every step the engine takes to `mondrian.log`, thousands of lines a report; the `MONDRIAN` appender is harmless without it.
>
> **Why it matters:** the SQL log grows by several lines for every statement. Kept in its own file, it does not bury the server's own messages, and you can empty it between measurements.

### 3. Run a Report

1. Start the Pentaho Server, and wait for the User Console's sign-in page (2 to 4 minutes):

```bash
sudo systemctl start pentaho-server
```

2. Check that the two new logs exist:

```bash
ls -l /opt/pentaho/server/pentaho-server/logs/mondrian_*.log
```

> **Success:** Checkpoint: `mondrian_mdx.log` and `mondrian_sql.log` are listed. They stay empty until Mondrian runs its first query.

3. Sign in to the User Console as `admin`.

<button data-launch="puc">Log into Pentaho User Console</button>

4. Select **Create New > Analysis Report**. In the **Select Data Source** dialog, select **SteelWheels: SteelWheelsSales**, and select **OK**.
5. Drag **Territory** from **Available Fields** to the **Rows** drop zone of the **Layout** panel, and **Sales** to the **Measures** drop zone.

> **Success:** Checkpoint: four territories, with APAC $1,281,706, EMEA $5,008,224, Japan $503,958 and NA $3,852,061.

<div align="center">
<figure>
<img src="../_assets/images/l04-analyzer-territory.png" alt="Analyzer on the SteelWheels: SteelWheelsSales cube with Territory on Rows and Sales on Measures: APAC 1,281,706, EMEA 5,008,224, Japan 503,958 and NA 3,852,061" width="800">
<figcaption>Sales by territory on the Steel Wheels cube</figcaption>
</figure>
</div>

### 4. Read the Logs

1. In the terminal, show the end of the MDX log:

```bash
tail -n 20 /opt/pentaho/server/pentaho-server/logs/mondrian_mdx.log
```

> **Success:** Checkpoint: the last entries hold a `select` with `[Measures].[Sales]` on one axis and the Territory members on the other, `from [SteelWheelsSales]`, followed by a line with its execution time in milliseconds.

2. Show the end of the SQL log:

```bash
tail -n 30 /opt/pentaho/server/pentaho-server/logs/mondrian_sql.log
```

> **Success:** Checkpoint: a `SqlTupleReader` or member statement that selects `TERRITORY` from `CUSTOMER_W_TER`, and a `Segment.load` statement that selects `sum("ORDERFACT"."TOTALPRICE")` grouped by `TERRITORY`, each followed by its `exec` and `exec+fetch` lines. The names are in double quotes, not backticks: the stock Steel Wheels cube reads the server's own HSQLDB sample database, not MySQL.

<div align="center">
<figure>
<img src="../_assets/images/l04-sql-log.png" alt="A terminal showing the end of mondrian_sql.log: a Segment.load statement that selects TERRITORY and sum of TOTALPRICE from ORDERFACT joined to CUSTOMER_W_TER, grouped by TERRITORY, then its exec and exec+fetch lines with times in milliseconds and 4 rows" width="800">
<figcaption>The SQL log: the Segment.load behind the report, with its time and row count</figcaption>
</figure>
</div>

3. Write down the `exec+fetch` time and row count of the `Segment.load` statement.

> **Under the hood:**
>
> #### One MDX query became two kinds of SQL
>
> Mondrian first needed the members of the Territory level, so it read them from the dimension table, `CUSTOMER_W_TER`. Then it needed the Sales cells for those members, so it sent one `Segment.load`: a `GROUP BY` over the fact table that returned one row per territory. The member statement is about the dimension; the segment statement is about the facts, and it is the one that grows with the fact table.
>
> **Why it matters:** on a large cube, the `Segment.load` statements are where the time goes, and the ones that aggregate tables and indexes target.

### 5. Run It Again Warm

1. In Analyzer, drag **Quantity** to the **Measures** drop zone, then remove it again: right-click the **Quantity** column header and select **Remove**.
2. Show the end of the SQL log again, with the same command as in part 4.

> **Success:** Checkpoint: adding Quantity sent one new `Segment.load` for `QUANTITYORDERED`. Removing it sent no SQL at all.

3. Select **More actions and options > Administration > Clear Cache**, and select **OK**. Then drag **Quantity** back to **Measures**.

<div align="center">
<figure>
<img src="../_assets/images/l04-clear-cache.png" alt="Analyzer's More actions and options menu open on the Territory report, with Administration expanded to show Log, Clear Cache and the other administrator entries" width="800">
<figcaption>Analyzer's Administration menu: Log and Clear Cache, which every later workshop uses</figcaption>
</figure>
</div>

> **Success:** Checkpoint: with the cache cleared, the SQL log shows a new `Segment.load` again.

The report is now logged from end to end. Leave the logging on: every workshop from here reads `mondrian_sql.log`.

::::

## Troubleshooting <!-- no-step -->

<details>

<summary>The two log files are not created</summary>

The server did not accept the new `log4j2.xml`. Look at the end of `/opt/pentaho/server/pentaho-server/tomcat/logs/catalina.out` for a log4j2 configuration error: a comment marker left behind, or deleted with a line you meant to keep. Put the backup back with `cp -p log4j2.xml.bak log4j2.xml`, and make the edit again.

</details>

<details>

<summary>The SQL log stays empty while reports run</summary>

The report was answered from the cache, or the loggers are not at `debug`. Clear the cache with **More actions and options > Administration > Clear Cache** and run the report again. If the log is still empty, check that the `Logger` names are exactly `mondrian.sql` and `mondrian.mdx`.

</details>

## Lab Files

There is no starting file: you edit the server's own `log4j2.xml`.

### Solution <!-- no-step -->

The two parts of `log4j2.xml` this workshop switches on, as they look afterwards. Compare them with your own file. It also holds the `mondrian.rolap.aggmatcher` logger that Design Aggregate Tables uses, commented out. Select the file to download it: it saves to your **Downloads** folder.

[mondrian-logging-log4j2.xml](./files/solution/mondrian-logging-log4j2.xml)

---

> **Tip:** The Steel Wheels cube is too small to be slow. Next, you build a fact table 200 times its size and profile a report on it: [Profile a Slow Analyzer Report](../05-profile-a-slow-analyzer-report/guide.md).
