# Settings & Data Sources

> **Warning:**
>
> #### Workshop - Settings & Data Sources
>
> Finish the repository work: refresh the server's caches without a restart, clear out old generated content, add a database connection for report authors, and remove the Steel Wheels data sources that [Remove Sample Data](../14-server-remove-sample-data/guide.md) left behind.
>
> **What you'll do**
>
> * Refresh the system settings from **Tools > Refresh**
> * Delete generated files older than 30 days from **Administration > Settings**
> * Create and test the JDBC connection `pg_hibernate` in **Manage Data Sources**
> * Delete the `SteelWheels` and `SampleData` analyses, the `steel-wheels` model and the `SampleData` connection
>
> **Prerequisites:** [Licenses](../22-repository-licenses/guide.md)
>
> **Estimated time:** 15 minutes

<figure>

<figcaption class="pcm-video-caption">Walkthrough: coming soon</figcaption>

</figure>

---

> **Note:**
>
> #### Data sources are repository objects
>
> A JDBC connection, an analysis (Mondrian) schema and a metadata model created in the User Console are stored in the repository, not in `context.xml`. They survive restarts and upgrades, they are part of a repository backup, and they are what report authors pick from.

:::: tabs

### 1. Refresh Without a Restart

1. In the User Console, select **Tools > Refresh** and read the submenu.

> **Success:** Checkpoint: **System Settings**, **Reporting Metadata**, **Global Variables**, **Mondrian Schema Cache**, **Reporting Data Cache** and **Authorization Decision Cache**.

2. Select **System Settings**.

> **Success:** Checkpoint: **System settings refreshed successfully.** Select **OK**.

<div align="center">
<figure>
<img src="../_assets/images/adm-23-refresh.png" alt="The Tools menu with Refresh expanded: System Settings, Reporting Metadata, Global Variables, Mondrian Schema Cache, Reporting Data Cache, Authorization Decision Cache" width="800">
<figcaption>The caches you can refresh from Tools > Refresh</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### Each entry clears one cache
>
> **System Settings** re-reads `pentaho.xml` and the other settings files. **Mondrian Schema Cache** drops the cached analysis schemas and their query results, so the next Analyzer report reads the database again. **Authorization Decision Cache** forgets the permission checks it remembered, so a role change applies at once. None of them restarts anything or logs anyone out.
>
> **Why it matters:** "the report still shows yesterday's numbers" and "the new permission does not work yet" are both a cache, and both are fixed here in seconds.

### 2. Clear Old Generated Files

1. Open **Administration > Settings**.
2. Under **Delete generated files now**, set **Delete generated files older than** to `30` **days**, and select **Delete Now**.

> **Success:** Checkpoint: **Are you sure you want to delete the generated files? This cannot be undone.** Select **Yes**.

<div align="center">
<figure>
<img src="../_assets/images/adm-23-settings.png" alt="Administration &gt; Settings with Delete generated files older than 30 days and the Delete Now confirmation" width="800">
<figcaption>Generated files older than the age you set, deleted once</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### Generated files are the output of runs and schedules
>
> Every scheduled report writes its output into the repository, by default into the owner's home folder, and nothing removes it. **Delete Now** removes generated content older than the number of days you give, once. **Schedule Deletion**, under it, creates a schedule that does the same every day or week.
>
> **Why it matters:** a schedule that writes a 500 KB PDF every hour adds more than 4 GB a year to the repository database. Plan the clean-up when you plan the schedule.

### 3. Create a Database Connection

1. Open the perspective menu, select **Home**, and select **Manage Data Sources**.

> **Success:** Checkpoint: the **Manage Data Sources** list, with **Datasource** and **Type**: among them `SampleData` (**JDBC** and **Analysis**), `steel-wheels` (**Metadata**) and `SteelWheels` (**Analysis**).

2. Select the options (gear) icon, and select **New Connection...**.
3. In **Database Connection**, on **General**, fill in:

| Field | Value |
| --- | --- |
| **Connection Name** | `pg_hibernate` |
| **Database Type** | PostgreSQL |
| **Access** | Native (JDBC) |
| **Host Name** | `localhost` |
| **Database Name** | `hibernate` |
| **Port Number** | `5432` |
| **User Name** | `hibuser` |
| **Password** | `password` |

4. Select **Test**.

> **Success:** Checkpoint: **Connection to database [ hibernate ] succeeded**. Select **OK**, then **OK** in **Database Connection**. `pg_hibernate` (**JDBC**) appears in the list.

<div align="center">
<figure>
<img src="../_assets/images/adm-23-newconn.png" alt="The Database Connection dialog for pg_hibernate, PostgreSQL, with Test Connection saying Connection to database [ hibernate ] succeeded" width="800">
<figcaption>pg_hibernate tested</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### The Database Type list is the drivers Tomcat has
>
> The list offers **Generic database**, **Hypersonic**, **MonetDB**, **MySQL**, **PostgreSQL** and **Snowflake**. Of those, the server can connect to PostgreSQL, MySQL and Hypersonic (HSQLDB) as shipped, because their JDBC drivers are in `tomcat/lib` (`ls /opt/pentaho/server/pentaho-server/tomcat/lib | grep -i -E 'postgres|mysql|hsql'`). To connect the server to SQL Server or Oracle, an administrator first copies that vendor's driver jar into `tomcat/lib` and restarts the server.
>
> **Why it matters:** "the database I need isn't in the list" is a driver to install, not a feature to request.

### 4. Remove the Steel Wheels Data Sources

> **Warning:** Read the confirmation before you select **Yes**: **Are you sure you want to permanently delete SteelWheels?** names what will go. If it names another data source, select **No** and select the row again. A deleted metadata model or schema can only come back from a backup or its original file.

1. For each of these four rows, select the row, select the options (gear) icon, select **Delete**, check that the question names the data source you selected, and select **Yes**:

| Datasource | Type |
| --- | --- |
| `SteelWheels` | Analysis |
| `steel-wheels` | Metadata |
| `SampleData` | Analysis |
| `SampleData` | JDBC |

> **Success:** Checkpoint: the list keeps `AgileBI`, `Audit`, `live_logging_info`, `pentaho_operations_mart` (**JDBC** and **Analysis**), `ba-pom` and `PDI_Operations_Mart` (**Metadata**), and your `pg_hibernate`; no Steel Wheels data source is left. Select **Close**.

<div align="center">
<figure>
<img src="../_assets/images/adm-23-after.png" alt="Manage Data Sources after the deletions: AgileBI, Audit, live_logging_info, ba-pom, PDI_Operations_Mart, pentaho_operations_mart, pg_hibernate, with no Steel Wheels data source" width="800">
<figcaption>The data sources that remain</figcaption>
</figure>
</div>

2. Check the same from a terminal:

```bash
for k in jdbc/connection metadata/ids analysis/ids; do
  curl -s -u admin:password -H 'Accept: application/json' "http://localhost:8080/pentaho/plugin/data-access/api/datasource/$k"; echo
done
```

> **Success:** Checkpoint: `{"Item":["AgileBI","Audit","live_logging_info","pentaho_operations_mart","pg_hibernate"]}`, `{"Item":["ba-pom.xmi","PDI_Operations_Mart.xmi"]}` and `{"Item":["pentaho_operations_mart"]}`.

::::

## Lab Files

Click a file to download. It saves to your **Downloads** folder, where this lab's commands expect it.

### Solution <!-- no-step -->

Steps 3 and 4 through the REST API the Manage Data Sources dialog calls: it tests and creates `pg_hibernate`, deletes the four Steel Wheels data sources that are still there, and lists what is left. Run it as yourself with `bash ~/Downloads/data-sources.sh`.

[data-sources.sh](./files/solution/data-sources.sh)
