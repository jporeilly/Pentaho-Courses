# Flush and Prime the Cache

> **Warning:**
>
> #### Workshop - Flush and Prime the Cache
>
> Change the data under a warm cache, as a nightly load would, and watch the report go on showing yesterday's figures. Then flush the cache three ways, and prime it with a scheduled report so the first user after the load does not wait for the cold run.
>
> **What you'll do**
>
> * Warm the cache, then change `ORDERFACT_BIG` behind Mondrian's back.
> * See the stale figures, and flush them with **Tools > Refresh > Mondrian Schema Cache**.
> * Flush from a script, the way a load process would.
> * Prime the cache with a scheduled run of the slow report.
>
> **Prerequisites:** [Tune the Mondrian Cache](../07-tune-the-mondrian-cache/guide.md), with the segment cache on (`mondrian.rolap.star.disableCaching=false`). The `Slow-Sales-by-Line` report in **Public**, and DBeaver's **Steel Wheels (MySQL)** connection.
>
> **Estimated time:** 35 minutes

---

> **Note:**
>
> #### Flush and Prime the Cache
>
> The files for this workshop are under **Lab Files** below: download them to your **Downloads** folder before you start. Part 7 puts the data back, so later workshops see the 599,200 rows they expect.

<div align="center">
<figure>
<img src="../_assets/images/stale-flush-prime.png" alt="Without a flush: the load adds late 2005 orders to ORDERFACT_BIG, Mondrian does not watch the database, the segment cache still holds the old cells, and the report shows yesterday's figures with no Segment.load. With a flush and a priming run: the load, then a flush with the Mondrian Schema Cache refresh or a script, then a scheduled run of Slow-Sales-by-Line that takes the cold run, so the first user opens the report warm with today's figures." width="800">
<figcaption>Stale cache, flush and prime: what this workshop shows, with and without a flush after the load</figcaption>
</figure>
</div>

The diagram draws the same nightly load twice. In the top row nothing flushes the cache: Mondrian does not watch the database, so it goes on serving the cells it loaded before the load, and the report shows the old APAC Classic Cars 2005 figure with no `Segment.load` in the log. In the bottom row the load is followed by a flush, from the User Console's menu or a script the load calls over HTTP, which makes the next run cold. A scheduled run of `Slow-Sales-by-Line` takes that cold run with nobody waiting for it, so the first user opens the report at warm speed with today's figures. Parts 2 and 3 show the top row, parts 4 to 6 the bottom one.

:::: tabs

### 1. Warm the Cache

1. Sign in to the User Console as `admin`.

<button data-launch="puc">Log into Pentaho User Console</button>

2. In **Browse Files**, open **Public** and double-click `Slow-Sales-by-Line`. Wait for the table: if the cache was cold, this is a cold run.
3. Close the report and open it again.

> **Success:** Checkpoint: the second opening is fast, and `mondrian_sql.log` gains no `Segment.load` statement.

4. Write down two figures from the 2005 column: APAC Classic Cars Sales, $19,514,768, and its Quantity, 203,000.

<div align="center">
<figure>
<img src="../_assets/images/l08-warm-2005.png" alt="Slow-Sales-by-Line open in the User Console, Territory and Line down the side and 2003 to 2005 across: APAC Classic Cars in 2005 shows Sales of 19,514,768 and Quantity of 203,000" width="800">
<figcaption>The warm report: the 2005 figures to compare against</figcaption>
</figure>
</div>

### 2. Change the Data

1. In DBeaver, select **File > Open File...** and choose `stale-data.sql` in **Downloads**. The editor's tab reads `<none>`: select the active data source box in the toolbar (`< N/A >`, or press **Ctrl+9**), select **Steel Wheels (MySQL)** and select **Select**.
2. Click in the editor and run the whole script with **Alt+X**.

The script adds a 201st copy of every 2005 order line, as if a late batch of orders had been loaded overnight. The 2003 and 2004 figures do not change.

> **Success:** Checkpoint: the script's last query returns `LATE_ROWS` 523: one row for each 2005 order line in `ORDERFACT`.

<div align="center">
<figure>
<img src="../_assets/images/l08-stale-data.png" alt="DBeaver with stale-data.sql open on Steel Wheels (MySQL): the INSERT of copy 201 of the 2005 orders, COMMIT, and the check query, whose result tab shows LATE_ROWS 523" width="800">
<figcaption>A late batch of 523 order lines for 2005, loaded behind Mondrian's back</figcaption>
</figure>
</div>

### 3. See the Stale Figures

1. Close the report and open `Slow-Sales-by-Line` again from **Browse Files**.

> **Success:** Checkpoint: APAC Classic Cars 2005 shows the same Sales and Quantity you wrote down, and `mondrian_sql.log` gains no `Segment.load` statement.

<div align="center">
<figure>
<img src="../_assets/images/l08-stale-figures.png" alt="Slow-Sales-by-Line reopened after the load: APAC Classic Cars 2005 still reads 19,514,768 and 203,000, the figures from before the late orders" width="800">
<figcaption>Yesterday's figures: the database changed, the report did not</figcaption>
</figure>
</div>

The database holds the new orders, but the report does not show them.

> **Under the hood:**
>
> #### Mondrian answered from segments it loaded before the change
>
> Mondrian does not watch the database. The cells for territory, line and year were already in the segment cache, so it served them without asking the database whether anything had changed. They stay there until something flushes them, or until the server reclaims the memory.
>
> **Why it matters:** after every data load, the cache must be flushed, or users see figures that no longer match the database, and a report run in another tool disagrees with Analyzer.

### 4. Flush for Every User

1. Close the report. In the User Console, select **Tools > Refresh > Mondrian Schema Cache**, and select **OK** on the message that the cache was flushed.
2. Empty the SQL log, so it shows only what happens next:

```bash
truncate -s 0 /opt/pentaho/server/pentaho-server/logs/mondrian_sql.log
```

3. Open `Slow-Sales-by-Line` again from **Browse Files**.

> **Success:** Checkpoint: the report takes as long as a cold run, the SQL log shows new `Segment.load` statements on `ORDERFACT_BIG`, and APAC Classic Cars 2005 is 201/200 of what you wrote down: $19,612,342 and 204,015, about half a percent higher. 2003 and 2004 are unchanged.

<div align="center">
<figure>
<img src="../_assets/images/l08-after-flush.png" alt="Slow-Sales-by-Line after the flush: APAC Classic Cars 2005 now reads 19,612,342 and 204,015, while 2003 and 2004 keep their figures" width="800">
<figcaption>Today's figures: the flush made the next run read the database</figcaption>
</figure>
</div>

<div align="center">
<figure>
<img src="../_assets/images/l08-refresh-menu.png" alt="The User Console's Tools menu with Refresh expanded: System Settings, Reporting Metadata, Global Variables, Mondrian Schema Cache (highlighted), Reporting Data Cache and Authorization Decision Cache" width="640">
<figcaption>Tools > Refresh > Mondrian Schema Cache: a flush for every user</figcaption>
</figure>
</div>

**Tools > Refresh > Mondrian Schema Cache** drops every schema Mondrian holds, and with it the members and cells cached for each one, for the whole server, without opening a report. Analyzer's **Administration > Clear Cache** does the same from inside a report. Both are a full flush: the next query on every cube is cold.

### 5. Flush From a Script

A load process cannot select a menu. It can call the server over HTTP when it finishes. The User Console's refresh has a REST endpoint behind it, `GET /pentaho/api/system/refresh/mondrianSchemaCache`, and `flush-mondrian-cache.sh` calls it with `curl`.

1. Download `flush-mondrian-cache.sh` from the **Solution** under **Lab Files** below.
2. In the terminal, run it. Enter `admin` and its password, `password`, when it asks; the password does not show as you type:

```bash
bash ~/Downloads/flush-mondrian-cache.sh
```

> **Success:** Checkpoint: the script prints `200` and the endpoint's address. Opening `Slow-Sales-by-Line` again is a cold run, with new `Segment.load` statements in the SQL log.

<div align="center">
<figure>
<img src="../_assets/images/l08-flush-script.png" alt="A terminal running bash ~/Downloads/flush-mondrian-cache.sh: Pentaho administrator: admin, Password: with nothing shown, then 200 http://localhost:8080/pentaho/api/system/refresh/mondrianSchemaCache" width="800">
<figcaption>The flush a load process would make: one HTTP call, answered 200</figcaption>
</figure>
</div>

The script hands the sign-in to `curl` on its standard input, so it never appears in the process list or the shell's history. A load job, a PDI job's **Shell** entry or a cron job can run the same call as its last step.

> **Under the hood:**
>
> #### A whole-schema flush, or a region with the CacheControl API
>
> The refresh drops every cached schema, so every cube's next query is cold. Mondrian's CacheControl API, a Java interface, flushes less: a *region* of cells, such as one cube's 2005 cells, or chosen members, while everything else stays cached. A load process written in Java, or a PDI job step that calls Java, can flush only what it changed. In a cluster, Mondrian does not pass flushes between nodes, so the call is made on every node.
>
> **Why it matters:** on a server with many cubes, a full flush after one cube's load makes every user's next report slow. A region flush keeps the cost to the data that changed.

### 6. Prime With a Schedule

The flush leaves a cold cache, and the first user pays for it. Run the report yourself first, on a schedule, right after the load.

1. In **Browse Files**, open **Public** and select `Slow-Sales-by-Line`. In the **File Actions** pane, select **Schedule...**.
2. On the first page of **New Schedule**, keep the name, `Slow-Sales-by-Line`, and the **Generated Content Location**, `/home/admin`, and select **Next**.

<div align="center">
<figure>
<img src="../_assets/images/l08-schedule-name.png" alt="The first page of New Schedule: Schedule Name Slow-Sales-by-Line, Generated Content Location /home/admin, Owner admin, and the Next button" width="672">
<figcaption>The schedule writes its output to your home folder</figcaption>
</figure>
</div>

3. On the recurrence page, keep **Run Once**. Set **Start Time** to three or four minutes from now, with **AM** or **PM**, and **Start Date** to today: the date it suggests is tomorrow's. Select **Next**.
4. On the last page, keep **PDF** as the type of file the schedule creates, and select **Finish**. Select **No** when the User Console asks whether to view your schedules.

<div align="center">
<figure>
<img src="../_assets/images/l08-schedule.png" alt="The recurrence page of New Schedule: Recurrence Run Once, Start Time 06 08 PM in the server's time zone, and Start Date set to today, 2026-12-08" width="672">
<figcaption>A one-off schedule of the slow report, to take the cold run for the first user</figcaption>
</figure>
</div>

5. Flush the cache: select **Tools > Refresh > Mondrian Schema Cache**, and empty the SQL log as in part 4.
6. Wait for the start time. Then, in **Browse Files**, open **Home > admin**.

> **Success:** Checkpoint: `Slow-Sales-by-Line.pdf` is in **Home > admin**, and the SQL log has gained the `Segment.load` statements of a cold run, although nobody opened the report. A **Run Once** schedule leaves the **Schedules** list once it has run, so the PDF is the sign that it ran.

<div align="center">
<figure>
<img src="../_assets/images/l08-schedule-ran.png" alt="Browse Files with Home > admin selected: the Files list holds Slow-Sales-by-Line.pdf, the output of the scheduled run" width="800">
<figcaption>The schedule ran: its PDF is in your home folder, and the cache is warm before anyone opens the report</figcaption>
</figure>
</div>

7. Open `Slow-Sales-by-Line` from **Browse Files**.

> **Success:** Checkpoint: the report opens at warm speed, with no new `Segment.load` in the SQL log.

In production, the schedule runs daily at a time after the load has finished, or the load process starts it when it ends. Prime the reports most people open first: their segments, rolled up in memory, also answer many coarser views.

### 7. Put the Data Back

1. In DBeaver, open `undo-stale-data.sql` from **Downloads**, set its data source to **Steel Wheels (MySQL)** as in part 2, and run the whole script with **Alt+X**.

> **Success:** Checkpoint: the script's last query returns `ROW_COUNT` 599,200.

<div align="center">
<figure>
<img src="../_assets/images/l08-undo.png" alt="DBeaver with undo-stale-data.sql open on Steel Wheels (MySQL): DELETE FROM ORDERFACT_BIG WHERE COPY_ID = 201, COMMIT, and the count, whose result tab shows ROW_COUNT 599,200" width="800">
<figcaption>The late batch removed: ORDERFACT_BIG is back to 599,200 rows</figcaption>
</figure>
</div>

2. Select **Tools > Refresh > Mondrian Schema Cache**, so the cache matches the data again.
3. In **Browse Files**, select `Slow-Sales-by-Line.pdf` in **Home > admin** and select **Move to Trash**.

::::

## Troubleshooting <!-- no-step -->

<details>

<summary>The script fails with 401 Unauthorized</summary>

The user name or password was wrong, or the user is not an administrator. Run the script again and enter an administrator's sign-in.

</details>

<details>

<summary>The scheduled run did not warm the cache</summary>

Check that `Slow-Sales-by-Line.pdf` is in **Home > admin**: if it is not, the schedule has not run yet, or its start time was in the past, or on the date it suggested, tomorrow. The schedule warms the cache for the cells its report needs: a report with a different layout, or different filters, needs different segments.

</details>

## Lab Files

Select a file to download it: it saves to your **Downloads** folder.

The script that adds a late batch of 2005 orders to `ORDERFACT_BIG`, to run in DBeaver on **Steel Wheels (MySQL)**:

[stale-data.sql](./files/stale-data.sql)

The script that removes them again:

[undo-stale-data.sql](./files/undo-stale-data.sql)

### Solution <!-- no-step -->

The script that flushes the Mondrian schema cache over HTTP, for the end of a data load, to run with `bash` in a terminal. It asks for the sign-in each time and stores nothing.

[flush-mondrian-cache.sh](./files/solution/flush-mondrian-cache.sh)

---

> **Tip:** The cache hides the slow cold run but does not remove it. Next, the module on aggregate tables and indexes, which make the cold run fast: [Overview of Aggregates and the Database](../09-overview-of-aggregates-and-the-database/guide.md).
