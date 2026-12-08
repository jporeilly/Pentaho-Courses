# Design Aggregate Tables

> **Warning:**
>
> #### Workshop - Design Aggregate Tables
>
> Design two aggregate tables for the slow cube from the SQL your report actually sends: one collapsed to the report's grain, declared by name, and one that keeps the customer foreign key, matched by a pattern. Then prove from the SQL log that Mondrian reads them, and measure what they save.
>
> **What you'll do**
>
> * Read the aggregate's grain off the slowest statement in your baseline.
> * Build `PERF_AGG_TERR_LINE_YEAR` and `AGG_CUST_QTR_ORDERFACT_BIG` from `ORDERFACT_BIG`.
> * Switch aggregates on in `mondrian.properties`.
> * Declare the tables in the schema with `AggName` and `AggPattern`, and import it.
> * Prove which table each query reads, and time the slow report again.
>
> **Prerequisites:** [Profile a Slow Analyzer Report](../05-profile-a-slow-analyzer-report/guide.md), with your `timings.csv` and `slowest-before.txt`. [Overview of Aggregates and the Database](../09-overview-of-aggregates-and-the-database/guide.md). `ORDERFACT_BIG` back at 599,200 rows, as [Flush and Prime the Cache](../08-flush-and-prime-the-cache/guide.md) leaves it.
>
> **Estimated time:** 45 minutes

---

> **Note:**
>
> #### Design Aggregate Tables
>
> The files for this workshop are under **Lab Files** below: download them to your **Downloads** folder before you start. The schema you change is your copy of `steelwheels-slow.xml` from Profile a Slow Analyzer Report.

:::: tabs

### 1. Read the Grain From the Log

1. Open `slowest-before.txt`, the slowest statement you saved in Profile a Slow Analyzer Report:

```bash
cat ~/Workshop-PERF-Specialty/slowest-before.txt
```

2. Find its `group by` clause, and the `sum(...)` expressions in its `select` list.

> **Success:** Checkpoint: the statement groups by `CUSTOMER_W_TER.TERRITORY`, `PRODUCTS.PRODUCTLINE` and `DIM_TIME.YEAR_ID`, and sums `ORDERFACT_BIG.TOTALPRICE` and `ORDERFACT_BIG.QUANTITYORDERED`.

<div align="center">
<figure>
<img src="../_assets/images/l10-grain.png" alt="A terminal showing slowest-before.txt: the Segment.load statement selecting TERRITORY, PRODUCTLINE and YEAR_ID with sum of TOTALPRICE and sum of QUANTITYORDERED from ORDERFACT_BIG joined to CUSTOMER_W_TER, PRODUCTS and DIM_TIME, and its group by clause" width="800">
<figcaption>The grain of the first aggregate, read off the slowest statement</figcaption>
</figure>
</div>

That is the grain of the first aggregate: one row per territory, product line and year, with the two sums and a fact count. It answers `Slow-Sales-by-Line` and every coarser view of it.

The second aggregate looks ahead to the next query a user runs: a drill from territory to country. It keeps the `CUSTOMERNUMBER` foreign key instead of collapsing the Markets levels, so it can answer Territory, Country, State Province, City and Customer, with year and quarter collapsed and product lost.

### 2. Build the Aggregate Tables

1. In DBeaver, select **File > Open File...** and choose `build_aggregates.sql` in **Downloads**. Set the editor's data source to **Steel Wheels (MySQL)**: press **Ctrl+9**, select it and select **Select**.
2. Click in the editor and run the whole script with **Alt+X**. When DBeaver asks to confirm the `DROP TABLE` statements, select **Yes To All**.

> **Success:** Checkpoint: the script's last query returns three rows. `ORDERFACT_BIG` has 599,200 rows; `PERF_AGG_TERR_LINE_YEAR` has 79 rows, and `AGG_CUST_QTR_ORDERFACT_BIG` 279; and the `FACT_ROWS` of both aggregates add up to 599,200.

<div align="center">
<figure>
<img src="../_assets/images/l10-build-aggregates.png" alt="DBeaver after running build_aggregates.sql on Steel Wheels (MySQL): the last result tab lists ORDERFACT_BIG with 599,200 rows, PERF_AGG_TERR_LINE_YEAR with 79 rows and AGG_CUST_QTR_ORDERFACT_BIG with 279 rows, each aggregate with FACT_ROWS 599,200" width="800">
<figcaption>Two aggregates, 79 and 279 rows, each standing for all 599,200 fact rows</figcaption>
</figure>
</div>

3. Note the two aggregates' row counts in `timings.csv`, in the `notes` of a new row.

The `FACT_ROWS` check is the one to keep: an aggregate whose fact count does not add up to the fact table's row count was built from different data, and its figures will differ.

### 3. Switch Aggregates On

1. Stop the Pentaho Server:

```bash
sudo systemctl stop pentaho-server
```

2. Open `mondrian.properties` in nano. Its first lines, under `# Allow the use of aggregates`, set both properties to `false`; set them to `true`:

```bash
nano /opt/pentaho/server/pentaho-server/pentaho-solutions/system/mondrian/mondrian.properties
```


```properties
mondrian.rolap.aggregates.Use=true
mondrian.rolap.aggregates.Read=true
```

3. Optional: to see which aggregates Mondrian recognizes, add the `mondrian.rolap.aggmatcher` logger at `debug` to `log4j2.xml`, sent to `SQLLOG`, as in the solution file of [Mondrian SQL and MDX Logging](../04-mondrian-sql-and-mdx-logging/guide.md).
4. Save the files and start the server:

```bash
sudo systemctl start pentaho-server
```

> **Success:** Checkpoint: the User Console's sign-in page appears, and `pentaho.log` shows no error from `mondrian.properties`.

<div align="center">
<figure>
<img src="../_assets/images/l10-aggregates-on.png" alt="nano with mondrian.properties open at its first lines: # Allow the use of aggregates, then mondrian.rolap.aggregates.Use=true and mondrian.rolap.aggregates.Read=true" width="800">
<figcaption>Aggregates switched on: Read finds the tables, Use lets queries read them</figcaption>
</figure>
</div>

### 4. Declare the Aggregates in the Schema

1. Copy `steelwheels-slow.xml` from **Downloads** into your working folder as `steelwheels-agg.xml`, and open the copy:

```bash
cp ~/Downloads/steelwheels-slow.xml ~/Workshop-PERF-Specialty/steelwheels-agg.xml
nano ~/Workshop-PERF-Specialty/steelwheels-agg.xml
```

2. Replace the cube's fact table line, `<Table name="ORDERFACT_BIG"/>`, with this block: cut the line with **Ctrl+K**, copy the block from this guide, and paste it in its place with **Ctrl+Shift+V**.

```xml
<Table name="ORDERFACT_BIG">
  <AggName name="PERF_AGG_TERR_LINE_YEAR">
    <AggFactCount column="FACT_COUNT"/>
    <AggMeasure name="[Measures].[Sales]" column="TOTALPRICE"/>
    <AggMeasure name="[Measures].[Quantity]" column="QUANTITYORDERED"/>
    <AggLevel name="[Markets].[Territory]" column="TERRITORY"/>
    <AggLevel name="[Product].[Line]" column="PRODUCTLINE"/>
    <AggLevel name="[Time].[Years]" column="YEAR_ID"/>
  </AggName>
  <AggPattern pattern="AGG_.*_ORDERFACT_BIG">
    <AggFactCount column="FACT_COUNT"/>
    <AggForeignKey factColumn="CUSTOMERNUMBER" aggColumn="CUSTOMERNUMBER"/>
    <AggMeasure name="[Measures].[Sales]" column="TOTALPRICE"/>
    <AggMeasure name="[Measures].[Quantity]" column="QUANTITYORDERED"/>
    <AggLevel name="[Time].[Years]" column="YEAR_ID"/>
    <AggLevel name="[Time].[Quarters]" column="QTR_NAME"/>
  </AggPattern>
</Table>
```

3. Save the file (**Ctrl+O**, **Enter**) and close nano (**Ctrl+X**).

<div align="center">
<figure>
<img src="../_assets/images/l10-schema-agg.png" alt="nano with steelwheels-agg.xml: the Table element for ORDERFACT_BIG now holds an AggName for PERF_AGG_TERR_LINE_YEAR with its fact count, two measures and three levels, and an AggPattern for AGG_.*_ORDERFACT_BIG keeping the CUSTOMERNUMBER foreign key" width="800">
<figcaption>Both aggregates declared under the fact table: one by name, one by pattern</figcaption>
</figure>
</div>

4. In the User Console, select **Manage Data Sources**, the cog wheel, and **Import Analysis...**. Select **...**; in the file chooser select **pentaho** in the sidebar, open `Workshop-PERF-Specialty` and choose `steelwheels-agg.xml`. Select **Select from available data sources.**, set **Data Source** to `SampleDataMySQL`, and select **Import**. The console asks whether to overwrite the existing Mondrian file: select **Ok**.

<div align="center">
<figure>
<img src="../_assets/images/l10-overwrite.png" alt="The User Console prompt: Existing Mondrian file. Overwrite file in Repository? Mondrian File: C:\fakepath\steelwheels-agg.xml, with Ok and Cancel buttons" width="644">
<figcaption>Importing over SteelWheelsSlow: the console asks first</figcaption>
</figure>
</div>

5. Select **Tools > Refresh > Mondrian Schema Cache**.

> **Success:** Checkpoint: the import succeeds, and **Manage Data Sources** still lists one `SteelWheelsSlow`. If you added the `aggmatcher` logger, `mondrian_sql.log` names both aggregate tables once a report opens on the cube.

The cube now knows both tables; the next part shows whether its queries use them.

> **Under the hood:**
>
> #### Mondrian matched each table and checked its mapping when the schema loaded
>
> With `aggregates.Read` on, loading the schema made Mondrian read the database's table list. `PERF_AGG_TERR_LINE_YEAR` matched its `AggName` by name; `AGG_CUST_QTR_ORDERFACT_BIG` matched the `AggPattern`'s regular expression. For each, Mondrian checked that the fact count, every measure and every level or foreign key named a real column, and that a collapsed level's parents were there too: Quarters needs Years. A mapping that fails the check stops the schema from loading, rather than letting the aggregate give wrong answers.
>
> **Why it matters:** a typing mistake in an aggregate declaration shows at import time, not as wrong figures in a report.

### 5. Prove It on the Slow Report

1. Empty the SQL log:

```bash
truncate -s 0 /opt/pentaho/server/pentaho-server/logs/mondrian_sql.log
```

2. Open `Slow-Sales-by-Line` from **Browse Files** with **Edit**. Select **More actions and options > Administration > Clear Cache** and select **OK**, then close the report and open it again with **Edit**: a cold run.
3. Select **More actions and options > Administration > Log** and read the total time.
4. Rank the SQL log, as before:

```bash
bash ~/Downloads/find-slowest-sql.sh 3
```

> **Success:** Checkpoint: the report's figures are unchanged, with APAC $256,341,178 across the three years. The `Segment.load` statement now selects from `PERF_AGG_TERR_LINE_YEAR`, with no join, and its `exec+fetch` time is a few milliseconds instead of about two seconds. The total time is down from seconds to well under one: about 230 ms against the 6,088 ms baseline, with `ExecutedMondrian` about 100 ms.

<div align="center">
<figure>
<img src="../_assets/images/l10-cold-log.png" alt="The Analyzer Query Log for a cold run of Slow-Sales-by-Line with the aggregates on: Segment.load on PERF_AGG_TERR_LINE_YEAR, cellCacheMissCount=168, ExecutedMondrian 105 ms and a total of 232 ms" width="800">
<figcaption>Cold, with aggregates: 232 ms where the baseline took about 6 seconds</figcaption>
</figure>
</div>


<div align="center">
<figure>
<img src="../_assets/images/l10-reads-aggregate.png" alt="A terminal running find-slowest-sql.sh 3 after the aggregates: the Segment.load now selects TERRITORY, PRODUCTLINE, YEAR_ID and the two sums from PERF_AGG_TERR_LINE_YEAR with no join, in a few milliseconds for 79 rows" width="800">
<figcaption>The same report, now read from the 79-row aggregate</figcaption>
</figure>
</div>

5. Add the cold run to `timings.csv`, with `reads_table` set to `PERF_AGG_TERR_LINE_YEAR` and `notes` set to `aggregates`.

The tuple statement, Mondrian checking which territory and line pairs have data, now reads the aggregate too, in a few milliseconds. If your log still shows it joining `ORDERFACT_BIG`, note it for the indexes workshop.

### 6. Drill and Watch the Choice

1. Select **Create New > Analysis Report**, and select **SteelWheelsSlow: SlowSales**. Empty the SQL log:

```bash
truncate -s 0 /opt/pentaho/server/pentaho-server/logs/mondrian_sql.log
```

2. Drag **Country** to **Rows**, **Years** to **Columns** and **Sales** to **Measures**, then rank the SQL log:

```bash
bash ~/Downloads/find-slowest-sql.sh 2
```

> **Success:** Checkpoint: one row per country, and the SQL log's `Segment.load` selects from `AGG_CUST_QTR_ORDERFACT_BIG` joined to `CUSTOMER_W_TER` on `CUSTOMERNUMBER`.

<div align="center">
<figure>
<img src="../_assets/images/l10-country-years.png" alt="Analyzer on SteelWheelsSlow: SlowSales with Country on Rows, Years on Columns and Sales on Measures: 22 rows, one per country, for 2003 to 2005" width="800">
<figcaption>A drill to Country</figcaption>
</figure>
</div>

<div align="center">
<figure>
<img src="../_assets/images/l10-country-years-log.png" alt="A terminal running find-slowest-sql.sh 2: the Segment.load selects TERRITORY, COUNTRY, YEAR_ID and sum of TOTALPRICE from AGG_CUST_QTR_ORDERFACT_BIG joined to CUSTOMER_W_TER on CUSTOMERNUMBER, in 2 ms for 55 rows" width="800">
<figcaption>Answered by the aggregate that kept the customer key</figcaption>
</figure>
</div>

3. Drag **Line** to **Rows**, below **Country**, and rank the SQL log again:

```bash
bash ~/Downloads/find-slowest-sql.sh 2
```

> **Success:** Checkpoint: the new `Segment.load` selects from `ORDERFACT_BIG` again, with its three joins, in about two seconds, as the baseline did.

<div align="center">
<figure>
<img src="../_assets/images/l10-country-line.png" alt="Analyzer with Country and Line on Rows, Years on Columns and Sales: 129 rows, each country broken down by product line" width="800">
<figcaption>Country by Line</figcaption>
</figure>
</div>

<div align="center">
<figure>
<img src="../_assets/images/l10-country-line-log.png" alt="A terminal running find-slowest-sql.sh 2 after adding Line: the Segment.load reads ORDERFACT_BIG joined to CUSTOMER_W_TER, PRODUCTS and DIM_TIME in 2,152 ms for 246 rows, and the tuple read joins ORDERFACT_BIG in 1,149 ms" width="800">
<figcaption>No aggregate has both Country and Line, so the fact table answers</figcaption>
</figure>
</div>

Neither aggregate has both Country and Line: the collapsed one stops at Territory, and the other has lost Product. Mondrian goes back to the fact table, which is always correct.

> **Under the hood:**
>
> #### Mondrian picks the smallest aggregate that has everything the query needs
>
> For each segment, Mondrian lists the levels and measures it needs and tries the aggregates from smallest to largest. Territory by Line by Year fits `PERF_AGG_TERR_LINE_YEAR`. Country by Year does not, because that table collapsed Markets at Territory, but it fits `AGG_CUST_QTR_ORDERFACT_BIG`, whose foreign key joins to every Markets level. Country by Line by Year fits neither, so the query reads `ORDERFACT_BIG` with its three joins.
>
> **Why it matters:** the SQL log tells you which drills still hit the fact table. Those are the candidates for the next aggregate, or for the indexes of the next workshop.

4. Close the report and select **Yes** to close it without saving.

::::

## Troubleshooting <!-- no-step -->

<details>

<summary>The SQL still reads ORDERFACT_BIG on the slow report</summary>

Aggregates are matched, not forced. Check that both `aggregates` properties are `true` and that the server was restarted after the change; that the imported schema is `steelwheels-agg.xml`; and that you refreshed the Mondrian schema cache after importing. Then clear the cache and run the report again.

</details>

<details>

<summary>The import fails, or the cube does not open after it</summary>

An aggregate mapping names a column or a level that does not exist. Look in `pentaho.log` for the message from Mondrian, which names the table and the column. Level names in `AggLevel` are the levels' unique names, such as `[Markets].[Territory]`; if your server writes them with the hierarchy repeated, `[Markets].[Markets].[Territory]`, use that form.

</details>

## Lab Files

Select a file to download it: it saves to your **Downloads** folder.

The script that builds both aggregate tables from `ORDERFACT_BIG`, to run in DBeaver on **Steel Wheels (MySQL)**:

[build_aggregates.sql](./files/build_aggregates.sql)

### Solution <!-- no-step -->

The slow cube's schema with both aggregate tables declared, one by `AggName` and one by `AggPattern`. Compare it with your `steelwheels-agg.xml`, or import it with **Import Analysis...** to see the result.

[steelwheels-agg.xml](./files/solution/steelwheels-agg.xml)

---

> **Tip:** The summary views are fast; the detail views still read every fact row. Next, you index the star schema for the queries no aggregate answers: [Indexes and the Star Schema](../11-indexes-and-the-star-schema/guide.md).
