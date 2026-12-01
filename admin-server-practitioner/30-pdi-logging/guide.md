# PDI Logging

> **Warning:**
>
> #### Workshop - PDI Logging
>
> A log in a terminal is gone when the terminal closes. Send the log of every transformation and job to database tables instead, the tables the PDI Operations Mart reads, by setting a few variables once for the whole machine.
>
> **What you'll do**
>
> * Add the System connection `live_logging_info` to the server's `hibernate` database
> * Set the 21 `KETTLE_*_LOG_*` variables in `kettle.properties`
> * Run a transformation and query the rows it logged
>
> **Prerequisites:** [kettle.properties](../29-pdi-kettle-properties/guide.md), and `tr_regional_sales.ktr` from [Upload & Download Content](../19-repository-upload-download/guide.md) in your **Downloads** folder, and `kettle-logging.properties` from **Lab Files** below
>
> **Estimated time:** 15 minutes

<figure>

<figcaption class="pcm-video-caption">Walkthrough: coming soon</figcaption>

</figure>

---

> **Note:**
>
> #### The tables already exist
>
> The Installation course ran `pentaho_logging_postgresql.sql`, which created the `pentaho_dilogs` schema in the `hibernate` database: `trans_logs`, `step_logs`, `job_logs`, `jobentry_logs`, `channel_logs`, `metrics_logs`, `transperf_logs` and `checkpoint_logs`. This workshop points PDI at them.

<div align="center">
<figure>
<img src="../_assets/images/ops-mart-flow.png" alt="Diagram: PDI runs (Spoon, Pan, Kitchen, the server) write, through the logging variables, to the pentaho_dilogs tables (trans_logs, job_logs, step_logs), set up in workshop 30; the Operations Mart's dimension and datamart jobs read them and load the operations mart (dim_date, dim_time, fact_execution), in workshop 38; the Last Run and Failure Rate reports read the mart. Both schemas are in the hibernate database" width="800">
<figcaption>From a PDI run to an Operations Mart report: this workshop is the first step</figcaption>
</figure>
</div>

:::: tabs

### 1. Add the Logging Connection

1. In Spoon, on the **View** tab, expand **Configurations**, right-click **Database connections** and select **New...**, and create `live_logging_info` exactly like `pg_hibernate`: PostgreSQL, Native (JDBC), `localhost`, `hibernate`, `5432`, `hibuser`, `password`. Select **Test**, select **OK**, then **OK** in **Database Connection**.

> **Success:** Checkpoint: **Database connections** lists **live_logging_info [System]** and **pg_hibernate [System]**.

<div align="center">
<figure>
<img src="../_assets/images/adm-29-connections.png" alt="Spoon's View tab: Configurations &gt; Database connections listing live_logging_info and pg_hibernate [System]" width="634">
<figcaption>Both System connections in Spoon</figcaption>
</figure>
</div>

### 2. Set the Logging Variables

1. Close Spoon. Append the logging variables from `kettle-logging.properties`, which you downloaded from **Lab Files**, to `kettle.properties`:

```bash
{ echo; cat ~/Downloads/kettle-logging.properties; } >> ~/.kettle/kettle.properties
grep -c '^KETTLE_.*_LOG_' ~/.kettle/kettle.properties
grep '^KETTLE_TRANS_LOG_' ~/.kettle/kettle.properties
```

> **Success:** Checkpoint: `21`, then `KETTLE_TRANS_LOG_DB=live_logging_info`, `KETTLE_TRANS_LOG_SCHEMA=pentaho_dilogs` and `KETTLE_TRANS_LOG_TABLE=trans_logs`.

<div align="center">
<figure>
<img src="../_assets/images/adm-29-vars.png" alt="Terminal: 21 logging variables, KETTLE_TRANS_LOG_DB=live_logging_info, SCHEMA pentaho_dilogs, TABLE trans_logs" width="800">
<figcaption>The logging variables in kettle.properties</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### PDI reads three variables for each of seven log tables
>
> For each kind of log (transformation, step, job, job entry, channel, metrics, transformation performance) PDI reads a `_DB` (a connection name), a `_SCHEMA` and a `_TABLE` variable. A transformation whose own **Logging** tab is empty uses them as its defaults; one with its own settings keeps those. `_DB` must name a connection the run can see, which is why `live_logging_info` is a System connection in `shared.xml`.
>
> **Why it matters:** set these once per machine, and every job and transformation logs, including the ones developers forget to configure.

### 3. Run and Query

1. Run a transformation:

```bash
cd ~/Pentaho/design-tools/data-integration
./pan.sh -file="$HOME/Downloads/tr_regional_sales.ktr" 2>/dev/null | grep 'Finished processing'
```

> **Success:** Checkpoint: two lines: `Finished processing (I=0, O=0, R=0, W=4, U=0, E=0)` for **dg-regions** and `Finished processing (I=0, O=0, R=4, W=4, U=0, E=0)` for **wtl-regions**.

2. Query what it logged:

```bash
PGPASSWORD=password psql -h localhost -U hibuser -d hibernate -c "
  SELECT transname, status, errors, enddate FROM pentaho_dilogs.trans_logs ORDER BY enddate DESC LIMIT 3;
  SELECT stepname, lines_read, lines_written FROM pentaho_dilogs.step_logs
   WHERE transname = 'tr_regional_sales' ORDER BY id_batch DESC NULLS LAST LIMIT 2;"
```

> **Success:** Checkpoint: a `trans_logs` row for `tr_regional_sales` with status `end` and `errors` `0`, and `step_logs` rows for `dg-regions` and `wtl-regions`, 4 rows written each.

<div align="center">
<figure>
<img src="../_assets/images/adm-29-rows.png" alt="Terminal: step_logs rows for dg-regions (0 read, 4 written) and wtl-regions (4 read, 4 written)" width="800">
<figcaption>The run, logged in pentaho_dilogs</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### Each run writes one row, and one more per step
>
> Each run writes one `trans_logs` row with its status, error count and end time, and one `step_logs` row per step with the rows it read and wrote. The Operations Mart's ETL reads these tables into its fact tables, so this is also the first step of [BA & PDI Operations Mart](../38-support-operations-mart/guide.md).
>
> **Why it matters:** "did last night's load run, and how many rows did it write?" is now a SQL query, not a search through log files.

::::

## On a Windows 11 Laptop <!-- no-step -->

The same connection and variables, with these differences:

* `live_logging_info` points at the server's host name or address, and the server's PostgreSQL must accept the laptop (see [PDI Client](../25-pdi-overview/guide.md)).
* Append the variables with `Get-Content $HOME\Downloads\kettle-logging.properties | Add-Content $HOME\.kettle\kettle.properties`, or paste them in Notepad.
* Run the transformation with `.\Pan.bat -file="$HOME\Downloads\tr_regional_sales.ktr"`.
* Query `pentaho_dilogs` on the server over SSH with `psql`, or in Spoon's **Database Explorer** on `live_logging_info`.

## Lab Files

Click a file to download. It saves to your **Downloads** folder, where this lab's commands expect it.

### Solution <!-- no-step -->

The 21 logging variables, the `shared.xml` with both System connections, and a script that installs both (keeping a copy of any `shared.xml` you had), runs `tr_regional_sales.ktr` and counts the logged rows. Download the three files into the same folder, then run `bash ~/Downloads/enable-pdi-logging.sh`.

[kettle-logging.properties](./files/solution/kettle-logging.properties)

[shared.xml](./files/solution/shared.xml)

[enable-pdi-logging.sh](./files/solution/enable-pdi-logging.sh)
