# BA & PDI Operations Mart

> **Warning:**
>
> #### Workshop - BA & PDI Operations Mart
>
> The Operations Mart is the Pentaho Server's own monitoring database: who logged in, which content ran and for how long, which jobs and transformations ran and whether they failed. Load both halves from the logs the server and PDI already write, and read the reports that come with them.
>
> **What you'll do**
>
> * Find the Operations Mart's content, ETL and tables
> * Fill its date and time dimensions and load the PDI logs with Kitchen
> * Load the server's audit records into the BA half
> * Run one report from each half
>
> **Prerequisites:** [PDI Logging](../30-pdi-logging/guide.md) (the logging variables and `live_logging_info`), and [Repository Connection](../28-pdi-repository-connection/guide.md)
>
> **Estimated time:** 20 minutes

<figure>

<figcaption class="pcm-video-caption">Walkthrough: coming soon</figcaption>

</figure>

---

> **Note:**
>
> #### Two marts, one schema
>
> The **BA Operations Mart** is built from the server's audit log (`public.pro_audit` in the `hibernate` database): sessions, content executions, components. The **PDI Operations Mart** is built from the PDI log tables in `pentaho_dilogs`. Both land in the `pentaho_operations_mart` schema, and the reports and Analyzer views under **Public > Pentaho Operations Mart** read it.

<div align="center">
<figure>
<img src="../_assets/images/ops-mart-flow.png" alt="Diagram: PDI runs (Spoon, Pan, Kitchen, the server) write, through the logging variables, to the pentaho_dilogs tables (trans_logs, job_logs, step_logs), set up in workshop 30; the Operations Mart's dimension and datamart jobs read them and load the operations mart (dim_date, dim_time, fact_execution), in workshop 38; the Last Run and Failure Rate reports read the mart. Both schemas are in the hibernate database" width="800">
<figcaption>From a PDI run to an Operations Mart report: this workshop loads the mart</figcaption>
</figure>
</div>

:::: tabs

### 1. Find the Pieces

1. List the Operations Mart's repository content:

```bash
curl -s -u admin:password -H 'Accept: application/json' \
  'http://localhost:8080/pentaho/api/repo/files/:public:pentaho-operations-mart/children?showHidden=true' \
  | python3 -c 'import json,sys; print([f["name"] for f in json.load(sys.stdin)["repositoryFileDto"]])'
```

> **Success:** Checkpoint: `ba_server`, `BI Ops Mart ETL`, `di_server`, `DI Ops Mart ETL`, `generated_logs` and `update_audit_mart_data` (in any order).

<div align="center">
<figure>
<img src="../_assets/images/adm-37-content.png" alt="Terminal: ba_server, BI Ops Mart ETL, di_server, DI Ops Mart ETL, generated_logs and update_audit_mart_data" width="800">
<figcaption>The Operations Mart's repository content</figcaption>
</figure>
</div>

2. Count what the marts hold so far:

```bash
PGPASSWORD=password psql -h localhost -U hibuser -d hibernate -c "
  SELECT 'audit records', count(*) FROM public.pro_audit
  UNION ALL SELECT 'dim_date', count(*) FROM pentaho_operations_mart.dim_date
  UNION ALL SELECT 'fact_execution', count(*) FROM pentaho_operations_mart.fact_execution
  UNION ALL SELECT 'fact_session', count(*) FROM pentaho_operations_mart.fact_session"
```

> **Success:** Checkpoint: several hundred audit records, and `0` in `dim_date`, `fact_execution` and `fact_session`: the raw material is there, the marts are empty.

### 2. Load the PDI Operations Mart

1. Fill the date and time dimensions, once, by running the job from the repository:

```bash
cd ~/Pentaho/design-tools/data-integration
./kitchen.sh -rep=pentaho-server -user=admin -pass=password \
  -dir="/public/pentaho-operations-mart/DI Ops Mart ETL" -job=Fill_in_DIM_DATE_and_DIM_TIME -level=Basic 2>/dev/null | tail -3
```

> **Success:** Checkpoint: `Kitchen - Processing ended after` about 20 seconds.

2. Load the logs:

```bash
./kitchen.sh -rep=pentaho-server -user=admin -pass=password \
  -dir="/public/pentaho-operations-mart/DI Ops Mart ETL" -job=Update_Dimensions_then_Logging_Datamart -level=Basic 2>/dev/null \
  | grep -E 'Finished job entry|Processing ended'
```

> **Success:** Checkpoint: `Finished job entry [...] (result=[true])` for **Update Executor and Log Table Dimensions**, **Update Logging Datamart** and its four **ETL - Operations Datamart** entries.

3. Count what the two loads wrote:

```bash
PGPASSWORD=password psql -h localhost -U hibuser -d hibernate -c "SELECT 'dim_date', count(*) FROM pentaho_operations_mart.dim_date UNION ALL SELECT 'dim_time', count(*) FROM pentaho_operations_mart.dim_time UNION ALL SELECT 'fact_execution', count(*) FROM pentaho_operations_mart.fact_execution"
```

> **Success:** Checkpoint: `dim_date` 14,600 rows, `dim_time` 86,400 (one per second of a day), and a few `fact_execution` rows, one per job run the load found.

<div align="center">
<figure>
<img src="../_assets/images/adm-37-dims.png" alt="Terminal: dim_date 14600, dim_time 86400 and the fact_execution rows the load created" width="800">
<figcaption>The PDI mart loaded</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### The mart records its own loading
>
> These jobs run under the logging variables from [PDI Logging](../30-pdi-logging/guide.md), so each run of them is logged too, and the next run loads it: the first load shows the date and time job, later loads show the load jobs themselves. Transformation runs whose `trans_logs` rows have no batch id are not loaded into `fact_execution`, and the lab's runs, which use only the global variables, are like that. To load them, set each transformation's **Logging** tab with the variables, as the Pentaho documentation's set-up does, to load them too.
>
> **Why it matters:** schedule `Update_Dimensions_then_Logging_Datamart` (every hour, say) and the reports stay current without anyone running anything.

### 3. Load the BA Operations Mart

1. Run the action that copies the audit log into the mart:

```bash
curl -s -u admin:password \
  'http://localhost:8080/pentaho/api/repos/:public:pentaho-operations-mart:update_audit_mart_data:UpdateAuditData.xaction/generatedContent' \
  | grep -o 'Action Successful'
PGPASSWORD=password psql -h localhost -U hibuser -d hibernate -Atc "SELECT count(*) FROM pentaho_operations_mart.fact_session"
```

> **Success:** Checkpoint: `Action Successful`, and a few hundred sessions in `fact_session`: every login you made in this course.

<div align="center">
<figure>
<img src="../_assets/images/adm-37-ba.png" alt="Terminal: Action Successful, then the number of sessions in fact_session" width="800">
<figcaption>The BA mart loaded from the audit log</figcaption>
</figure>
</div>

### 4. Read the Reports

1. In the User Console, open **Browse Files > Public > Pentaho Operations Mart > ba_server** and double-click **content-usage-last-N**.

> **Success:** Checkpoint: **Content Usage - Last 24 hrs**, with `/public/pentaho-operations-mart/update_audit_mart_data/UpdateAuditData.xaction` among the content executed.

2. Open **di_server** and double-click **Last_Run**.

> **Success:** Checkpoint: **Last Run Jobs and Transformations**, listing **Fill_in_DIM_DATE_and_DIM_TIME**, **Update_Dimensions_then_Logging_Datamart** and **Update_Logging_Datamart**, type `job`, with their durations.

<div align="center">
<figure>
<img src="../_assets/images/adm-37-report.png" alt="Terminal: the Last Run Jobs and Transformations report fetched from the server as text, with the jobs, their type, status and duration" width="800">
<figcaption>The Last Run report from the PDI mart</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### Keep the mart from growing forever
>
> The BA mart deletes entries older than 365 days by default; `ba.cleanup.max.age` in `kettle.properties` (with a server restart) changes that. The PDI mart has its own clean-up job in **DI Ops Mart ETL**, `Clean_up_PDI_Operations_Mart.kjb`, with a `max.age.days` parameter. Schedule both.
>
> **Why it matters:** monitoring data that fills the repository database is a monitoring outage waiting to happen.

::::

## Lab Files

Click a file to download. It saves to your **Downloads** folder, where this lab's commands expect it.

### Solution <!-- no-step -->

Steps 2 to 4 as a script: it fills the dimensions if they are empty, loads both marts, and renders the two reports to HTML files in your home folder. Run it as yourself with `bash ~/Downloads/refresh-operations-mart.sh`.

[refresh-operations-mart.sh](./files/solution/refresh-operations-mart.sh)
