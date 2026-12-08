# Profile a Slow Analyzer Report

> **Warning:**
>
> #### Workshop - Profile a Slow Analyzer Report
>
> Build the course's slow cube, a copy of Steel Wheels on a 599,200-row fact table, and an Analyzer report on it that takes seconds instead of milliseconds. Then profile the report: time it cold and warm, and find the one SQL statement that costs the most.
>
> **What you'll do**
>
> * Build `ORDERFACT_BIG` in the MySQL sample data with a SQL script in DBeaver.
> * Import the `SteelWheelsSlow` schema in the User Console.
> * Build and save the `Slow-Sales-by-Line` Analyzer report.
> * Time the report cold and warm with Analyzer's log.
> * Find the slowest SQL statement in Mondrian's SQL log, and record your baseline.
>
> **Prerequisites:** [Mondrian SQL and MDX Logging](../04-mondrian-sql-and-mdx-logging/guide.md), with the `mondrian.sql` logger still on. DBeaver's **Steel Wheels (MySQL)** connection and your `~/Workshop-PERF-Specialty` folder, as in [Before You Start](../01-before-you-start/guide.md).
>
> **Estimated time:** 35 minutes

---

> **Note:**
>
> #### Profile a Slow Analyzer Report
>
> The files for this workshop are under **Lab Files** below: select each one to download it to your **Downloads** folder before you start. The figures you record here are the baseline that every later workshop, and the capstone, is measured against.

:::: tabs

### 1. Build the Slow Fact Table

1. Download `build_orderfact_big.sql`, `steelwheels-slow.xml`, `timings.csv` and `find-slowest-sql.sh` from **Lab Files** below.
2. Open DBeaver. Select **File > Open File...** and choose `build_orderfact_big.sql` in **Downloads**. The editor's tab reads `<none>`: select the active data source box in the toolbar (`< N/A >`, or press **Ctrl+9**), select **Steel Wheels (MySQL)** and select **Select**.
3. Click in the editor and run the whole script with **Alt+X**. DBeaver asks before it runs a `DROP` statement: select **Yes To All**.

The script builds `ORDERFACT_BIG`: the columns of `ORDERFACT` that the cube uses, plus a `COPY_ID`, and 200 copies of every row. It creates no primary key and no index. MySQL writes the 599,200 rows in a few seconds. The first time you run it, the **Output** panel notes `Unknown table 'sampledata.ORDERFACT_BIG'`: that is the `DROP TABLE IF EXISTS` finding nothing to drop, not an error.

> **Success:** Checkpoint: the script's last result tab shows two rows: `ORDERFACT` 2,996 and `ORDERFACT_BIG` 599,200.

<div align="center">
<figure>
<img src="../_assets/images/l05-dbeaver-build.png" alt="DBeaver with build_orderfact_big.sql open on the Steel Wheels (MySQL) connection after Alt+X: the Output panel notes Unknown table for ORDERFACT_BIG and PERF_DIGITS, and the last result tab lists ORDERFACT with 2,996 rows and ORDERFACT_BIG with 599,200 rows" width="800">
<figcaption>The slow fact table built: 200 copies of every order line</figcaption>
</figure>
</div>

### 2. Import the Slow Cube

1. Sign in to the User Console as `admin`.

<button data-launch="puc">Log into Pentaho User Console</button>

2. Select **Manage Data Sources**. Select the cog wheel and select **Import Analysis...**.
3. In **Import Analysis**, select the **...** button beside **Mondrian File**, select **Downloads** in the file chooser's side bar, choose `steelwheels-slow.xml` and select **Open**. The field shows `C:\fakepath\steelwheels-slow.xml`: that is how every browser hides your real path, on Linux too. Leave **Select from available data sources.** selected, set **Data Source** to `SampleDataMySQL`, and select **Import**.

<div align="center">
<figure>
<img src="../_assets/images/l05-import-analysis.png" alt="The Import Analysis dialog in the User Console with C:\fakepath\steelwheels-slow.xml as the Mondrian File, Select from available data sources selected and SampleDataMySQL as the Data Source" width="488">
<figcaption>Importing the slow cube onto the MySQL sample data</figcaption>
</figure>
</div>

> **Success:** Checkpoint: **Manage Data Sources** lists `SteelWheelsSlow` as an Analysis data source. The list scrolls: it is near the bottom.

<div align="center">
<figure>
<img src="../_assets/images/l05-slow-imported.png" alt="Manage Data Sources scrolled to the bottom: SampleData and SampleDataMySQL as JDBC, steel-wheels as Metadata, SteelWheels and SteelWheelsSlow as Analysis" width="488">
<figcaption>SteelWheelsSlow, the new Analysis data source</figcaption>
</figure>
</div>

`steelwheels-slow.xml` is the Steel Wheels cube with one change: its fact table is `ORDERFACT_BIG`. The cube is called `SlowSales`, so Analyzer lists it as **SteelWheelsSlow: SlowSales**. **SampleDataMySQL** is the server's connection to the MySQL `sampledata` database, the one DBeaver just wrote to.

### 3. Build the Report

1. Select **Create New > Analysis Report**. In the **Select Data Source** dialog, scroll to the bottom of the list, select **SteelWheelsSlow: SlowSales**, and select **OK**.

<div align="center">
<figure>
<img src="../_assets/images/l05-select-slowsales.png" alt="Analyzer's Select Data Source dialog scrolled to the bottom of the list, with SteelWheelsSlow: SlowSales selected below SteelWheels: SteelWheelsSales" width="686">
<figcaption>The slow cube, last in the list</figcaption>
</figure>
</div>

2. Drag **Territory** to the **Rows** drop zone of the **Layout** panel, and **Sales** to the **Measures** drop zone. Double-clicking a field does the same: a level goes to **Rows**, a measure to **Measures**.

> **Success:** Checkpoint: APAC $256,341,178, EMEA $1,001,644,864, Japan $100,791,516 and NA $770,412,278: each the Steel Wheels figure times 200.

<div align="center">
<figure>
<img src="../_assets/images/l05-territory-sales.png" alt="Analyzer on SteelWheelsSlow: SlowSales with Territory on Rows and Sales on Measures: APAC 256,341,178, EMEA 1,001,644,864, Japan 100,791,516 and NA 770,412,278" width="800">
<figcaption>Sales by territory on the slow cube: 200 times Steel Wheels</figcaption>
</figure>
</div>

3. Drag **Line** to **Rows**, below **Territory**. Drag **Years** to the **Columns** drop zone, and **Quantity** to **Measures**.
4. Select the **Save** icon. In the **Save** dialog, set **Filename** to `Slow-Sales-by-Line`. **Location** starts at your home folder, `/home/admin`: select the folder-up icon beside it until it shows `/`, double-click **Public**, and select **Save**.

<div align="center">
<figure>
<img src="../_assets/images/l05-save-report.png" alt="Analyzer's Save dialog with Filename Slow-Sales-by-Line and Location /Public, listing the Pentaho Operations Mart and Steel Wheels folders" width="676">
<figcaption>Saving the report to Public</figcaption>
</figure>
</div>

> **Success:** Checkpoint: a table with seven product lines under each territory, the years 2003, 2004 and 2005 across the top, and Sales and Quantity under each year. APAC Classic Cars shows 200 times the Steel Wheels figures: $23,002,154 in 2003 and $39,874,338 in 2004.

<div align="center">
<figure>
<img src="../_assets/images/l05-slow-sales-by-line.png" alt="Analyzer showing Slow-Sales-by-Line on SteelWheelsSlow: SlowSales: Territory and Line on Rows, Years 2003, 2004 and 2005 on Columns, Sales and Quantity under each year; APAC Classic Cars reads 23,002,154 in 2003 and 39,874,338 in 2004" width="800">
<figcaption>Slow-Sales-by-Line: every figure is the Steel Wheels figure times 200</figcaption>
</figure>
</div>

### 4. Time It Cold

1. Select **More actions and options** (the cog wheel above the table) **> Administration > Clear Cache**, and select **OK**.

<div align="center">
<figure>
<img src="../_assets/images/l05-admin-menu.png" alt="Analyzer's More actions and options menu open at Administration, with its submenu XML, Log, MDX and Clear Cache" width="560">
<figcaption>The Administration menu: Log and Clear Cache</figcaption>
</figure>
</div>

2. Empty the SQL log, so it holds only this run. In the terminal, run:

```bash
truncate -s 0 /opt/pentaho/server/pentaho-server/logs/mondrian_sql.log
```

3. Close the report's tab. Select **Browse Files**, select **Public**, select `Slow-Sales-by-Line`, and under **File Actions** select **Edit**. Wait for the table.

<div align="center">
<figure>
<img src="../_assets/images/l05-browse-edit.png" alt="Browse Files with the Public folder selected, Slow-Sales-by-Line selected in Files, and File Actions listing Open, Open in a new window, Run in background and Edit" width="800">
<figcaption>Open the report with Edit: the Administration menu is there only in edit mode</figcaption>
</figure>
</div>

4. Select **More actions and options > Administration > Log**.

A new browser tab opens with the log of this report since you opened it: the report's XML, the MDX query, the SQL Mondrian sent, and the time each stage took. **Open** would show the report in view mode, where the toolbar has an **Actions** menu and no **Administration**; switching to edit mode with the pencil icon runs the report again, from the cache, and starts a new log.

> **Success:** Checkpoint: the log shows the MDX `FROM [SlowSales]`, a `Segment.load` on `ORDERFACT_BIG`, and a total time of several seconds. Press **End** to read the last lines: the **Elapsed** column of the last line is the total, and the `RUN_REPORT` lines give `ExecutedMondrian`, the time Mondrian spent on the query. On the reference lab machine the cold run took 6,088 ms in total, 3,320 ms of it in `ExecutedMondrian`; yours will differ, but most of it is the query.

<div align="center">
<figure>
<img src="../_assets/images/l05-analyzer-log-cold.png" alt="The Analyzer Query Log tab for the cold run of Slow-Sales-by-Line, scrolled to the end: a SqlTupleReader statement and a Segment.load statement on ORDERFACT_BIG, a cellCacheMissCount of 168, and RUN_REPORT lines with ExecutedMondrian 3320ms and a last Elapsed of 00:06.088" width="800">
<figcaption>Analyzer's log for the cold run: the MDX, and where the seconds went</figcaption>
</figure>
</div>

5. Copy the timings sheet into your working folder, and open it in nano:

```bash
cp ~/Downloads/timings.csv ~/Workshop-PERF-Specialty/
nano ~/Workshop-PERF-Specialty/timings.csv
```

6. Fill in row 1, the cold run: `total_ms`, the total time in milliseconds from the log. Save with **Ctrl+O**, **Enter**; you can leave nano open in its own terminal tab (**Ctrl+Shift+T** opens a new one).

> **Under the hood:**
>
> #### Clear Cache emptied the cell cache, so every cell came from the database
>
> Mondrian keeps the cells it has loaded and shares them between users. **Clear Cache** threw them away, so opening the report again made Mondrian send its member queries and its `Segment.load` statements to the database once more, and MySQL had to read all 599,200 fact rows. Analyzer's log times the whole request; the SQL log, emptied before the run, holds only the statements this one report needed.
>
> **Why it matters:** a cold run is what the first user sees after a server restart or a data load. It is the number to improve, and the only fair basis for a before and after.

### 5. Find the Slowest Statement

1. In the terminal, run the script that ranks the SQL log by time:

```bash
bash ~/Downloads/find-slowest-sql.sh 3
```

> **Success:** Checkpoint: the slowest statement is a `Segment.load` that sums `TOTALPRICE` and `QUANTITYORDERED` from `ORDERFACT_BIG`, joined to `CUSTOMER_W_TER`, `PRODUCTS` and `DIM_TIME`, grouped by territory, product line and year, and returns 79 rows: one for each territory, line and year that has sales. Second comes a `SqlTupleReader` statement, also over `ORDERFACT_BIG`, that finds which territory, line and year combinations have any rows at all: that is native evaluation of the report's non-empty crossjoin. Statements that read only dimension tables come back in a few milliseconds.

<div align="center">
<figure>
<img src="../_assets/images/l05-find-slowest.png" alt="A terminal running bash find-slowest-sql.sh 3: first a Segment.load over ORDERFACT_BIG joined to CUSTOMER_W_TER, PRODUCTS and DIM_TIME, grouped by TERRITORY, PRODUCTLINE and YEAR_ID, 2050 ms and 79 rows; then a SqlTupleReader.readTuples over the same tables, 1250 ms and 79 rows; then a 1 ms count of distinct PRODUCTLINE" width="800">
<figcaption>The slowest statement: one Segment.load over the whole fact table</figcaption>
</figure>
</div>

2. Fill in the rest of row 1 in `timings.csv`: `slowest_sql_ms`, `slowest_sql_rows`, and `reads_table` (`ORDERFACT_BIG`).
3. Save the slowest statement for later:

```bash
bash ~/Downloads/find-slowest-sql.sh 1 > ~/Workshop-PERF-Specialty/slowest-before.txt
```

> **Under the hood:**
>
> #### The database read 599,200 rows to return 79
>
> The segment statement joins every fact row to three dimension tables and groups the result into one row per territory, product line and year. With no index and no aggregate table, MySQL has no shortcut: it reads the whole fact table each time. The rows it returns are the cells on the screen, a few dozen of them, so the time is all in the reading, not the fetching.
>
> **Why it matters:** a slow statement with a small result is the clearest case for an aggregate table. A table holding those few dozen rows ready-made answers the same query without touching the fact table.

### 6. Time It Warm

1. Close the log's tab and the report's tab. Without clearing the cache, open `Slow-Sales-by-Line` again from **Browse Files** with **Edit**.
2. Select **More actions and options > Administration > Log**, press **End**, and read the total time.

> **Success:** Checkpoint: the warm run takes a fraction of the cold one: on the reference lab machine 65 ms in total, 10 ms of it in `ExecutedMondrian`. The log has no SQL at all, and its `ExecutionInfo` line reads `cellCacheHitCount=168` and `cellCacheMissCount=0`: every cell came from the cache.

<div align="center">
<figure>
<img src="../_assets/images/l05-analyzer-log-warm.png" alt="The Analyzer Query Log tab for the warm run of Slow-Sales-by-Line, scrolled to the end: no SQL statements, an ExecutionInfo line with cellCacheHitCount=168 and cellCacheMissCount=0, ExecutedMondrian 10ms and a last Elapsed of 00:00.065" width="800">
<figcaption>Analyzer's log for the warm run: no SQL, every cell from the cache</figcaption>
</figure>
</div>

3. Fill in row 2 of `timings.csv`, the warm run, and save the file (**Ctrl+O**, **Enter**).

<div align="center">
<figure>
<img src="../_assets/images/l05-timings-csv.png" alt="nano with ~/Workshop-PERF-Specialty/timings.csv: row 1 the cold run of Slow-Sales-by-Line with its total, the slowest statement time and 79 rows reading ORDERFACT_BIG, row 2 the warm run with a total a fraction of the cold one" width="800">
<figcaption>Your baseline in timings.csv: one cold row, one warm row</figcaption>
</figure>
</div>

The gap between the two rows is what the cache is worth. The rest of the course works on both: keeping the cache warm, and making the cold run fast.

::::

## Troubleshooting <!-- no-step -->

<details>

<summary>The import says the data source cannot be found</summary>

Check that **Data Source** is `SampleDataMySQL`, the server's connection to MySQL's `sampledata`. If `ORDERFACT_BIG` is missing, run `build_orderfact_big.sql` again in DBeaver on **Steel Wheels (MySQL)**.

</details>

<details>

<summary>The report shows the Steel Wheels figures, not 200 times them</summary>

The report uses the wrong data source. Select **SteelWheelsSlow: SlowSales** when you create it, not **SteelWheels: SteelWheelsSales**.

</details>

<details>

<summary>The script finds no statements</summary>

The SQL log is empty, or its lines have a different layout. Open `mondrian_sql.log` and check that it has `executing sql` and `exec+fetch` lines. If the server writes the log somewhere else, pass its path as the second argument: `bash ~/Downloads/find-slowest-sql.sh 3 /path/to/mondrian_sql.log`.

</details>

## Lab Files

Select a file to download it: it saves to your **Downloads** folder.

The script that builds the slow fact table, to run in DBeaver on **Steel Wheels (MySQL)**:

[build_orderfact_big.sql](./files/build_orderfact_big.sql)

The slow cube, to import with **Import Analysis...**:

[steelwheels-slow.xml](./files/steelwheels-slow.xml)

The timings sheet you fill in here and in later workshops. Copy it to `~/Workshop-PERF-Specialty/`:

[timings.csv](./files/timings.csv)

The script that ranks Mondrian's SQL log by execution time, to run with `bash` in a terminal:

[find-slowest-sql.sh](./files/find-slowest-sql.sh)

### Solution <!-- no-step -->

There is no solution file: what this workshop produces is your own baseline, in `~/Workshop-PERF-Specialty/timings.csv` and `slowest-before.txt`. Keep both; the next workshops and the capstone compare against them.

---

> **Tip:** You have a slow report and its baseline. Next, the module on caching: what Mondrian keeps between queries, and why the warm run is so much faster: [Overview of Mondrian Caching](../06-overview-of-mondrian-caching/guide.md).
