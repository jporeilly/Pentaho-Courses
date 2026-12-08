# Tune the Mondrian Cache

> **Warning:**
>
> #### Workshop - Tune the Mondrian Cache
>
> Measure what Mondrian's cache is worth on the slow cube, by watching it roll cached cells up in memory and by switching it off for one run. Then check the `mondrian.properties` values the Pentaho documentation recommends for large fact tables, and the memory the server gives the cache.
>
> **What you'll do**
>
> * Back up `mondrian.properties` and read its cache settings.
> * Watch Mondrian answer a coarser query from cached segments, with no SQL.
> * Switch the segment cache off, measure, and switch it back on.
> * Check the query limits and native evaluation for a large fact table.
> * Check the Java heap the cache lives in.
>
> **Prerequisites:** [Profile a Slow Analyzer Report](../05-profile-a-slow-analyzer-report/guide.md): the `SteelWheelsSlow` cube, the `Slow-Sales-by-Line` report and your `timings.csv`. [Overview of Mondrian Caching](../06-overview-of-mondrian-caching/guide.md).
>
> **Estimated time:** 30 minutes

---

> **Note:**
>
> #### Tune the Mondrian Cache
>
> Every setting in this workshop is in `/opt/pentaho/server/pentaho-server/pentaho-solutions/system/mondrian/mondrian.properties`. The server reads it only when it starts, so each change ends with a restart.

:::: tabs

### 1. Back Up and Read the Settings

1. In the terminal, go to the folder and copy `mondrian.properties` to a backup beside it:

```bash
cd /opt/pentaho/server/pentaho-server/pentaho-solutions/system/mondrian
cp -p mondrian.properties mondrian.properties.bak
```

2. List the settings this workshop works with, and their current values:

```bash
grep -n -E "disableCaching|EnableInMemoryRollup|expCache|queryTimeout|result.limit|iterationLimit|mondrian.native|maxConstraints" mondrian.properties
```

> **Success:** Checkpoint: `grep` lists the lines it found, with their line numbers. A property with no line, or only a commented-out one (`#`), runs at Mondrian's built-in default.

<div align="center">
<figure>
<img src="../_assets/images/l07-grep-properties.png" alt="A terminal in the mondrian folder: cp -p mondrian.properties mondrian.properties.bak, then grep listing mondrian.result.limit=5000000, mondrian.rolap.queryTimeout=300, mondrian.rolap.star.disableCaching=false, mondrian.expCache.enable=true, the four mondrian.native enable lines set to true, mondrian.rolap.maxConstraints=1000, mondrian.rolap.iterationLimit=5000000, mondrian.native.unsupported.alert=WARN and mondrian.native.ExpandNonNative=true, each with its line number, and a comment line 167 that mentions maxConstraints" width="800">
<figcaption>The cache and query settings Pentaho Server 11.0 ships</figcaption>
</figure>
</div>

Pentaho Server 11.0 ships every value [Overview of Mondrian Caching](../06-overview-of-mondrian-caching/guide.md) recommends: the cache on (`disableCaching=false`), the limits, and native evaluation. `EnableInMemoryRollup` has no line, so it runs at Mondrian's default, `true`. Write down any value on your server that differs.

### 2. Watch a Rollup in Memory

1. In the User Console, select **Create New > Analysis Report**, and select **SteelWheelsSlow: SlowSales**.
2. Drag **Territory** to **Rows** and **Sales** to **Measures**.
3. Select **More actions and options > Administration > Clear Cache**, and select **OK**, so that nothing at the year level is cached.
4. Drag **Quarters** to **Columns**.

> **Success:** Checkpoint: the four territories down the side, and twelve quarters across the top: `QTR1` three times, once for each of 2003, 2004 and 2005, then `QTR2` and so on. Mondrian has loaded one segment, at the quarter grain.

<div align="center">
<figure>
<img src="../_assets/images/l07-quarters.png" alt="Analyzer on SteelWheelsSlow: SlowSales with Territory on Rows, Quarters on Columns and Sales on Measures: QTR1 three times, then QTR2, QTR3 and QTR4, one column for each quarter of each year" width="800">
<figcaption>Sales by quarter: the only segment in the cache</figcaption>
</figure>
</div>

5. Empty the SQL log:

```bash
truncate -s 0 /opt/pentaho/server/pentaho-server/logs/mondrian_sql.log
```

6. Drag **Years** to **Columns**, onto **Quarters**: the table groups the quarters under their years. Then open the **Quarters** menu on the **Layout** panel and select **Remove from Report**, so only **Years** is left.
7. Count the `Segment.load` statements in the SQL log, and show the one statement it does hold:

```bash
grep -c Segment.load /opt/pentaho/server/pentaho-server/logs/mondrian_sql.log
grep -o "SqlTupleReader[^:]*" /opt/pentaho/server/pentaho-server/logs/mondrian_sql.log | head -1
```

> **Success:** Checkpoint: the report shows Sales by territory and year, APAC $68,616,324 in 2003, and `grep` counts `0`: no `Segment.load` statement loaded a single cell. The log holds only a `SqlTupleReader` statement for `[Time].[Years], [Markets].[Territory]`: Mondrian asked which years have sales in each territory.

<div align="center">
<figure>
<img src="../_assets/images/l07-rollup-years.png" alt="Analyzer on SteelWheelsSlow: SlowSales with Territory on Rows and Years on Columns after Quarters was removed: APAC 68,616,324, 120,321,218 and 67,403,636 for 2003, 2004 and 2005" width="800">
<figcaption>Years from cached quarters: the report changed</figcaption>
</figure>
</div>

<div align="center">
<figure>
<img src="../_assets/images/l07-rollup-grep.png" alt="A terminal: grep -c Segment.load on mondrian_sql.log prints 0, and the log's only statement is SqlTupleReader.readTuples [[Time].[Years], [Markets].[Territory]]" width="800">
<figcaption>...and the SQL log loaded no cells for it</figcaption>
</figure>
</div>

The year totals arrived without a trip to the database: only the list of years did.

> **Under the hood:**
>
> #### Mondrian summed cached quarters into years
>
> The segment loaded for the quarters held Sales for every territory and quarter. Asked for years, Mondrian saw that each year is the sum of its quarters, all of them already in memory, and added them up itself. This is `mondrian.rolap.EnableInMemoryRollup` at work. It only happens when the finer segment covers every child of the coarser cells; with a filter that left out a quarter, Mondrian would send SQL.
>
> **Why it matters:** a report that drills up after drilling down costs nothing. Priming the cache at a fine grain warms the coarser views too.

6. Close the report without saving it.

### 3. Measure With No Cache

1. Stop the Pentaho Server:

```bash
sudo systemctl stop pentaho-server
```

2. Open `mondrian.properties` in nano, find `disableCaching` (**Ctrl+W**), and set the line to `true`:

```bash
nano mondrian.properties
```

```properties
mondrian.rolap.star.disableCaching=true
```

<div align="center">
<figure>
<img src="../_assets/images/l07-no-cache.png" alt="nano with mondrian.properties open at mondrian.rolap.star.disableCaching=true, the one line this part changes, before the server is restarted" width="800">
<figcaption>The segment cache switched off for one measurement</figcaption>
</figure>
</div>

3. Save the file (**Ctrl+O**, **Enter**), close nano (**Ctrl+X**) and start the server. Wait for the User Console's sign-in page:

```bash
sudo systemctl start pentaho-server
```

4. Open `Slow-Sales-by-Line` from **Browse Files** with **Edit**, select **More actions and options > Administration > Log**, and read the total time. Close both tabs and open the report a second time; read the time again.

> **Success:** Checkpoint: both runs take about as long as your cold run, about 6 seconds on the course machine, and the last lines of the log show `cellCacheMissCount=168` each time: no cell came from the cache. The SQL log gains a `Segment.load` on `ORDERFACT_BIG` for each run.

<div align="center">
<figure>
<img src="../_assets/images/l07-no-cache-log.png" alt="The Analyzer Query Log for Slow-Sales-by-Line with the cache disabled: SqlTupleReader.readTuples and Segment.load on ORDERFACT_BIG again, cellCacheMissCount=168, ExecutedMondrian 4352 ms and a total of 6,062 ms" width="800">
<figcaption>With the cache off, the second run is as slow as the first</figcaption>
</figure>
</div>

5. In `timings.csv`, add the two runs with `cache` set to `disabled`.
6. Stop the server, set the property back to `false` in nano, and save:

```properties
mondrian.rolap.star.disableCaching=false
```

With the cache off, every run is a cold run. That is the cost of a server whose cache cannot hold the working set: the same symptom appears when the heap is too small.

### 4. Check the Limits for a Large Fact Table

1. With the server still stopped, check these values in `mondrian.properties`. Pentaho Server 11.0 ships them all but the first; change any line that differs on your server, and add any it lacks:

```properties
mondrian.rolap.EnableInMemoryRollup=true
mondrian.expCache.enable=true
mondrian.rolap.queryTimeout=300
mondrian.result.limit=5000000
mondrian.rolap.iterationLimit=5000000
mondrian.native.crossjoin.enable=true
mondrian.native.topcount.enable=true
mondrian.native.filter.enable=true
mondrian.native.nonempty.enable=true
mondrian.native.ExpandNonNative=true
mondrian.rolap.maxConstraints=1000
```

2. Save the file if you changed it.

> **Success:** Checkpoint: running the `grep` command from part 1 again lists every one of these values, and `disableCaching=false`.

<div align="center">
<figure>
<img src="../_assets/images/l07-grep-after.png" alt="A terminal in the mondrian folder running the part 1 grep again: mondrian.rolap.star.disableCaching=false on line 23, the limits and native evaluation values as before, and the added line 179 mondrian.rolap.EnableInMemoryRollup=true" width="800">
<figcaption>The settings after the workshop: the cache back on, the limits in place</figcaption>
</figure>
</div>

The server is not started yet: part 5 looks at its memory first.

> **Under the hood:**
>
> #### Limits protect the cache; native evaluation keeps work in the database
>
> `queryTimeout`, `result.limit` and `iterationLimit` stop one runaway query from holding the server for minutes or filling the heap, which would also push the cached segments out. The `mondrian.native.*` properties let Mondrian turn crossjoins, top counts, filters and non-empty checks into SQL, so the database returns only the combinations that have data instead of Mondrian building them all in memory.
>
> **Why it matters:** on a large cube, a crossjoin evaluated in memory is the usual cause of high execution time with short SQL. Native evaluation moves it back to where indexes and aggregate tables can help.

### 5. Check the Memory

1. Look at the Java heap the server starts with:

```bash
grep -n Xmx /opt/pentaho/server/pentaho-server/start-pentaho.sh
```

> **Success:** Checkpoint: a line that sets `CATALINA_OPTS` with `-Xms2048m -Xmx6144m`: the server starts with a 2 GB heap and may grow it to 6 GB.

<div align="center">
<figure>
<img src="../_assets/images/l07-xmx.png" alt="A terminal: grep -n Xmx on start-pentaho.sh prints line 206, CATALINA_OPTS with -Xms2048m -Xmx6144m" width="800">
<figcaption>The heap the cache lives in: up to 6 GB</figcaption>
</figure>
</div>

The cached segments live in that heap. For this course's cube, 6 GB is far more than enough. On a production server with large cubes and many users, a heap that is too small shows as warm runs that are no faster than cold ones, times that grow run after run, and garbage-collection pauses in `pentaho.log`. Raising `-Xmx` is a change to make with the server's administrator, within the machine's memory.

### 6. Measure the Tuned Server

1. Start the Pentaho Server, and wait for the sign-in page:

```bash
sudo systemctl start pentaho-server
```

2. Open `Slow-Sales-by-Line` with **Edit**, select **More actions and options > Administration > Clear Cache**, and select **OK**. Close the report, open it again with **Edit**, and read the total time in **Administration > Log**. Then open it once more without clearing, and read the time again.

> **Success:** Checkpoint: the figures on the report have not changed: APAC $256,341,178 over the three years. The cold run is still slow, about 6 seconds on the course machine, and the warm run is fast again: about 50 ms, with `cellCacheHitCount=168` and `cellCacheMissCount=0`.

<div align="center">
<figure>
<img src="../_assets/images/l07-tuned-warm.png" alt="The Analyzer Query Log for the warm run of Slow-Sales-by-Line on the tuned server: no SQL, ExecutedMondrian 10 ms, cellCacheHitCount=168 and cellCacheMissCount=0, and a total of 52 ms against about 6 seconds cold" width="800">
<figcaption>The tuned server: the warm run is fast again</figcaption>
</figure>
</div>

3. Add the two runs to `timings.csv`, with `notes` set to `tuned properties`, and save it.

The cold run did not get much faster, and should not have: the properties protect the server and keep the cache working, but the cold run is still a full read of `ORDERFACT_BIG`. Making it fast is the work of aggregate tables and indexes, later in the course.

::::

## Troubleshooting <!-- no-step -->

<details>

<summary>The server does not start after the edit</summary>

A property line is malformed. Put the backup back, `cp -p mondrian.properties.bak mondrian.properties`, and make the changes again one at a time. The reason is at the end of `/opt/pentaho/server/pentaho-server/logs/pentaho.log`.

</details>

<details>

<summary>Removing Quarters sent new SQL</summary>

The quarter segment did not cover every quarter of every year, for example because a filter was on the report, or the server reclaimed it. Clear the cache, add Quarters again, wait for the table, and repeat the step.

</details>

## Lab Files

There is no starting file: you edit the server's own `mondrian.properties`.

### Solution <!-- no-step -->

The lines this workshop checks in `mondrian.properties`, in one file. Compare them with your own file; it is not a complete `mondrian.properties`. Select the file to download it: it saves to your **Downloads** folder.

[mondrian-tuning.properties](./files/solution/mondrian-tuning.properties)

---

> **Tip:** A cache is only useful while it is right. Next, you change the data under a warm cache, flush it, and prime it again with a scheduled report: [Flush and Prime the Cache](../08-flush-and-prime-the-cache/guide.md).
