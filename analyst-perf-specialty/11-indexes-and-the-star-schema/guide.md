# Indexes and the Star Schema

> **Warning:**
>
> #### Workshop - Indexes and the Star Schema
>
> Build a detail report that no aggregate table can answer, and see the database read all 599,200 fact rows to return a handful. Then read the query plan, index the fact table's foreign keys and the dimensions' level columns, and measure the difference.
>
> **What you'll do**
>
> * Build a filtered detail report on the slow cube, and time it cold.
> * Read the database's plan for its SQL.
> * Index the star schema with a SQL script.
> * Read the plan again, and time the report again.
>
> **Prerequisites:** [Design Aggregate Tables](../10-design-aggregate-tables/guide.md), with aggregates on and `steelwheels-agg.xml` imported. Your `timings.csv`, and DBeaver's **Steel Wheels (MySQL)** connection.
>
> **Estimated time:** 35 minutes

---

> **Note:**
>
> #### Indexes and the Star Schema
>
> The files for this workshop are under **Lab Files** below: download them to your **Downloads** folder before you start. `drop_star_indexes.sql` takes every index away again, if you want to repeat a measurement without them.

:::: tabs

### 1. Build a Detail Report

1. In the User Console, select **Create New > Analysis Report**, and select **SteelWheelsSlow: SlowSales**.
2. Drag **Customer** to **Rows**, and **Sales** and **Quantity** to **Measures**.
3. In **Available Fields**, right-click **Years** and select **Filter...**. Select `2005`, move it to the right with **>**, and select **OK**.

<div align="center">
<figure>
<img src="../_assets/images/l11-filter-years.png" alt="The Filter on Years dialog: Select from a list, with 2003, 2004 and 2005 on the left, 2005 moved to the right under Currently: Included, and 1 value selected" width="672">
<figcaption>Years: include only 2005</figcaption>
</figure>
</div>

4. Right-click **Line** and select **Filter...**. Select `Classic Cars`, move it to the right with **>**, and select **OK**.

<div align="center">
<figure>
<img src="../_assets/images/l11-filter-line.png" alt="The Filter on Line dialog: the seven product lines on the left, Classic Cars moved to the right under Currently: Included, and 1 value selected" width="672">
<figcaption>Line: include only Classic Cars</figcaption>
</figure>
</div>

5. Select the **Save** icon. Set **Location** to `/` with its list and open **Public**, set **Filename** to `Customers-Classic-Cars-2005`, and select **Save**.

<div align="center">
<figure>
<img src="../_assets/images/l11-save.png" alt="The Save dialog: Filename Customers-Classic-Cars-2005, Location /Public, listing Pentaho Operations Mart, Steel Wheels and Slow-Sales-by-Line" width="672">
<figcaption>Saved to Public, beside Slow-Sales-by-Line</figcaption>
</figure>
</div>

> **Success:** Checkpoint: 26 rows, one per customer who ordered Classic Cars in 2005, and two filters listed in the **Filters** panel: Years `2005` and Line `Classic Cars`. Anna's Decorations, Ltd shows Sales of $1,596,772 and Quantity 24,600.

<div align="center">
<figure>
<img src="../_assets/images/l11-detail-report.png" alt="Analyzer report Customers-Classic-Cars-2005 on SteelWheelsSlow: SlowSales with Customer on Rows, Sales and Quantity as measures, 26 rows, and the filters Years includes 2005 and Line includes Classic Cars; Anna's Decorations, Ltd reads 1,596,772 and 24,600" width="800">
<figcaption>A detail report no aggregate can answer: customers, one year, one line</figcaption>
</figure>
</div>

Neither aggregate can answer this report: `PERF_AGG_TERR_LINE_YEAR` has no customer, and `AGG_CUST_QTR_ORDERFACT_BIG` has lost the product line.

### 2. Time It Cold

1. Empty the SQL log:

```bash
truncate -s 0 /opt/pentaho/server/pentaho-server/logs/mondrian_sql.log
```

2. Select **More actions and options > Administration > Clear Cache** and select **OK**. Close the report, open `Customers-Classic-Cars-2005` again from **Browse Files** with **Edit**, and read the total time in **Administration > Log**: scroll to its last lines.

<div align="center">
<figure>
<img src="../_assets/images/l11-cold-log.png" alt="The Analyzer Query Log for the cold run of Customers-Classic-Cars-2005: SqlTupleReader.readTuples and Segment.load on ORDERFACT_BIG with the 2005 and Classic Cars filters, cellCacheMissCount=52, ExecutedMondrian 1079 ms and 26 rows" width="800">
<figcaption>Cold, without indexes: about 1.1 seconds for 26 rows</figcaption>
</figure>
</div>

3. Rank the SQL log:

```bash
bash ~/Downloads/find-slowest-sql.sh 2
```

> **Success:** Checkpoint: the slowest `Segment.load` selects from `ORDERFACT_BIG` joined to `CUSTOMER_W_TER`, `DIM_TIME` and `PRODUCTS`, with `YEAR_ID = 2005` and `PRODUCTLINE = 'Classic Cars'` in its `where` clause. It returns 26 rows, one per customer, in about half a second, and the tuple statement that lists the customers takes as long: both read the whole fact table to find the rows. The report's total is about 1,100 ms.

<div align="center">
<figure>
<img src="../_assets/images/l11-slowest-before.png" alt="A terminal running find-slowest-sql.sh 2 for the detail report: SqlTupleReader.readTuples at 540 ms and Segment.load at 523 ms, each 26 rows, both reading ORDERFACT_BIG joined to CUSTOMER_W_TER, PRODUCTS and DIM_TIME with PRODUCTLINE = Classic Cars and YEAR_ID = 2005" width="800">
<figcaption>The detail report's SQL: 26 rows, from a full read of the fact table</figcaption>
</figure>
</div>

4. Add the run to `timings.csv`, with `report` set to `Customers-Classic-Cars-2005` and `notes` set to `no indexes`.

The filters keep a small share of the fact rows, but the time did not shrink with them. The database cannot find the 2005 Classic Cars rows without looking at every row.

### 3. Read the Plan

1. In DBeaver, select **File > Open File...** and choose `explain_slow_query.sql` in **Downloads**. Set its data source to **Steel Wheels (MySQL)** (**Ctrl+9**, select it, **Select**), click in the editor and run it with **Alt+X**. It asks MySQL how it would run the same query, without running it: `EXPLAIN FORMAT=TREE` prints the plan as one indented tree in a single cell.
2. Select the cell and press **Shift+Enter**. In the **Value view** window, select **hide** beside **Column Info** and maximize the window to read the plan whole; select **Cancel** to close it.

> **Success:** Checkpoint: the plan's innermost line for the fact table, `f`, reads `Table scan on f`, with about 600,000 rows: MySQL reads every row of `ORDERFACT_BIG` and joins the dimensions to each. The dimensions are reached through indexes `sampledata` already has, such as `IDX_TIME_ID` on `DIM_TIME`.

<div align="center">
<figure>
<img src="../_assets/images/l11-plan-before.png" alt="The DBeaver Value view with the EXPLAIN FORMAT=TREE plan before the indexes: nested loop inner joins over a Filter on f and Table scan on f, rows=597144, then Single-row index lookup on p using PRIMARY, Index lookup on t using IDX_TIME_ID and Single-row index lookup on c" width="800">
<figcaption>The plan before: a table scan on the fact table</figcaption>
</figure>
</div>

Note which table the plan reads first, and how it reaches the others.

> **Under the hood:**
>
> #### Without an index, every join starts from a full read of the fact table
>
> The filters are on the dimension tables, `DIM_TIME` and `PRODUCTS`, but the rows to sum are in `ORDERFACT_BIG`. To join them, the database needs a way to go from a `TIME_ID` or a `PRODUCTCODE` to the fact rows that carry it. With no index on those columns, the only way is to read all 599,200 rows and test each one. The plan's `Table scan on f` is that read.
>
> **Why it matters:** a full scan costs the same whether the filter keeps every row or almost none. That is why a filtered report on an unindexed fact table is no faster than an unfiltered one.

### 4. Index the Star Schema

1. In DBeaver, open `index_star_schema.sql` from **Downloads**, set its data source to **Steel Wheels (MySQL)** as before, and run the whole script with **Alt+X**. It takes a few seconds: MySQL reads all 599,200 fact rows once for each fact index.

> **Note:** DBeaver may open an **Output** panel with `Duplicate index 'IDX_PRODUCTS_LINE' defined on the table 'sampledata.PRODUCTS'`. That is a MySQL warning, not an error: `sampledata` already indexes `PRODUCTLINE` as `IDX_PRODUCT_LINE`. The index is still created; close the panel.

The script creates six indexes:

| Index | Table | Columns | Serves |
| ----- | ----- | ------- | ------ |
| `IDX_OFB_TIME` | `ORDERFACT_BIG` | `TIME_ID` | The join to Time, and the year filter |
| `IDX_OFB_PRODUCT` | `ORDERFACT_BIG` | `PRODUCTCODE` | The join to Product, and the line filter |
| `IDX_OFB_CUSTOMER` | `ORDERFACT_BIG` | `CUSTOMERNUMBER` | The joins to Markets and Customers |
| `IDX_DIM_TIME_YEAR_QTR` | `DIM_TIME` | `YEAR_ID`, `QTR_ID` | Filters and member queries on Years and Quarters |
| `IDX_PRODUCTS_LINE` | `PRODUCTS` | `PRODUCTLINE` | Filters and member queries on Line |
| `IDX_CUSTOMER_TER_COUNTRY` | `CUSTOMER_W_TER` | `TERRITORY`, `COUNTRY` | Filters and member queries on Territory and Country |

> **Success:** Checkpoint: the script's last query returns eight rows, one per indexed column: three on `ORDERFACT_BIG`, two on `DIM_TIME`, one on `PRODUCTS` and two on `CUSTOMER_W_TER`.

<div align="center">
<figure>
<img src="../_assets/images/l11-indexes.png" alt="DBeaver after running index_star_schema.sql: the last result tab lists eight rows from information_schema.STATISTICS, IDX_OFB_CUSTOMER, IDX_OFB_PRODUCT and IDX_OFB_TIME on ORDERFACT_BIG, IDX_DIM_TIME_YEAR_QTR on DIM_TIME with two columns, IDX_PRODUCTS_LINE on PRODUCTS, and IDX_CUSTOMER_TER_COUNTRY on CUSTOMER_W_TER with two columns" width="800">
<figcaption>The six indexes, one row per indexed column</figcaption>
</figure>
</div>

2. Select the `explain_slow_query.sql` tab, run it again with **Alt+X**, and open the plan with **Shift+Enter** as before.

> **Success:** Checkpoint: the fact table is no longer scanned. The plan now starts from the 2005 rows of `DIM_TIME`, `Index lookup on t` (about 53 rows), and reaches the fact rows through the new index: `Index lookup on f using IDX_OFB_TIME`.

<div align="center">
<figure>
<img src="../_assets/images/l11-plan-after.png" alt="The DBeaver Value view with the EXPLAIN FORMAT=TREE plan after the indexes: Index lookup on t using IDX_YEAR_MONTH (YEAR_ID=2005), rows=53, then Index lookup on f using IDX_OFB_TIME (TIME_ID=t.TIME_ID), rows=2246, then the lookups on p and c" width="800">
<figcaption>The plan after: from the year to its fact rows, through IDX_OFB_TIME</figcaption>
</figure>
</div>

### 5. Time It Again

1. Select **Tools > Refresh > Mondrian Schema Cache**, and empty the SQL log.
2. Open `Customers-Classic-Cars-2005` with **Edit**, select **More actions and options > Administration > Clear Cache** and **OK**, close it, and open it again with **Edit**. Read the total time in **Administration > Log**.

<div align="center">
<figure>
<img src="../_assets/images/l11-after-log.png" alt="The Analyzer Query Log for the cold run of Customers-Classic-Cars-2005 after the indexes: the same SqlTupleReader and Segment.load statements on ORDERFACT_BIG, exec+fetch 117 ms for the tuple read, ExecutedMondrian 257 ms and 26 rows" width="800">
<figcaption>Cold, with indexes: about 280 ms</figcaption>
</figure>
</div>

3. Rank the SQL log:

```bash
bash ~/Downloads/find-slowest-sql.sh 2
```

> **Success:** Checkpoint: the same 26 customers and figures as in part 2. The `Segment.load` on `ORDERFACT_BIG` now takes about 125 ms instead of about 520, the tuple statement about 120 instead of 540, and the report's total about 280 ms instead of about 1,100.

<div align="center">
<figure>
<img src="../_assets/images/l11-slowest-after.png" alt="A terminal running find-slowest-sql.sh 2 after the indexes: Segment.load on ORDERFACT_BIG at 125 ms and SqlTupleReader.readTuples at 117 ms, each still 26 rows, with the same joins and filters as before" width="800">
<figcaption>The same statement after the indexes: same rows, a fraction of the time</figcaption>
</figure>
</div>

4. Add the run to `timings.csv`, with `notes` set to `indexes`.
5. Close the report. Open `Slow-Sales-by-Line` with **Edit**, select **Clear Cache**, empty the SQL log, close it and open it again with **Edit**. List the tables the log read:

```bash
grep -oE 'from .[A-Z_]+.' /opt/pentaho/server/pentaho-server/logs/mondrian_sql.log | sort | uniq -c
```

> **Success:** Checkpoint: `Slow-Sales-by-Line` still reads `PERF_AGG_TERR_LINE_YEAR`, and not `ORDERFACT_BIG`, and is as fast as after Design Aggregate Tables: its aggregate is small enough to need no index.

<div align="center">
<figure>
<img src="../_assets/images/l11-slow-sales-agg.png" alt="A terminal counting the tables in mondrian_sql.log after a cold run of Slow-Sales-by-Line: AGG_CUST_QTR_ORDERFACT_BIG 2, CUSTOMER_W_TER 1, DIM_TIME 1, PERF_AGG_TERR_LINE_YEAR 4 and PRODUCTS 1, with no ORDERFACT_BIG" width="800">
<figcaption>The summary report still reads its aggregate, not the fact table</figcaption>
</figure>
</div>

How much the indexes save depends on the database and the filter. MySQL started from the year, the filter that `IDX_OFB_TIME` serves, and read only 2005's fact rows: about a sixth of the table. A filter that keeps a smaller share of the rows saves more; one that keeps most of them may lead the optimizer to scan anyway, because reading every row in order is cheaper than looking up most of them one by one.

> **Under the hood:**
>
> #### The index turns a full read into a lookup, and every load pays for it
>
> An index on `ORDERFACT_BIG.TIME_ID` is a sorted list of time keys, each pointing at its fact rows. With it, the database can take the 2005 keys from `DIM_TIME` and read only the fact rows that carry them, instead of all 599,200. The cost is on the other side: every row inserted into `ORDERFACT_BIG` now updates three indexes. A nightly load of millions of rows often drops the fact table's indexes, loads, and creates them again.
>
> **Why it matters:** indexes and aggregates divide the work. Aggregates answer the common summaries; indexes keep the drills that reach the fact table from reading all of it.

::::

## Troubleshooting <!-- no-step -->

<details>

<summary>The index script fails with "object already exists"</summary>

An index of the same name was left from an earlier run (MySQL reports `Duplicate key name`). Run `drop_star_indexes.sql` first, which drops only the course's indexes that exist, then the index script.

</details>

<details>

<summary>The plan still shows a table scan on f</summary>

The optimizer decided a scan was cheaper, or the query in the plan is not the one Mondrian sends. Compare the `where` clause in `explain_slow_query.sql` with the statement in your SQL log, and run the plan with Mondrian's own SQL.

</details>

## Lab Files

Select a file to download it: it saves to your **Downloads** folder.

The plan request for the detail report's SQL, to run before and after the indexes:

[explain_slow_query.sql](./files/explain_slow_query.sql)

The script that creates the six indexes, to run in DBeaver on **Steel Wheels (MySQL)**:

[index_star_schema.sql](./files/index_star_schema.sql)

The script that drops them again:

[drop_star_indexes.sql](./files/drop_star_indexes.sql)

### Solution <!-- no-step -->

There is no separate solution file: `index_star_schema.sql` is the whole change this workshop makes, and your `timings.csv` holds its effect.

---

> **Tip:** You have every technique the course teaches. Next, put them together on a new slow cube, and prove the gain with your own before and after timings: [Capstone: Make a Slow Cube Fast](../12-capstone-make-a-slow-cube-fast/guide.md).
