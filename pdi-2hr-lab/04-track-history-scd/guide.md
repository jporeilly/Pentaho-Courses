# Track History with One Step

> **Warning:**
>
> #### Workshop - Track History
>
> When a customer moves region, yesterday's reports must still show
> the old region and today's the new one. That's a Type 2 Slowly
> Changing Dimension — normally a page of carefully-ordered MERGE
> SQL. In Pentaho Data Integration it's one step: **Dimension lookup/update**.
>
> **What you'll do**
>
> * Create a customer dimension table in MySQL — from inside Pentaho Data Integration.
> * Load it with **Dimension lookup/update** (Type 2 SCD).
> * Change a customer's region, reload, and see history preserved.
>
> **Prerequisites:** [Enrich and Join](../03-enrich-and-join/guide.md); the workshop MySQL running (green in [Before You Start](../00-before-you-start/guide.md)).
>
> **Estimated time:** 15 minutes

https://vimeo.com/1258515977?share=copy&fl=sv&fe=ci#t=0

<figure>

<figcaption class="pcm-video-caption">Walkthrough: Track History (3.30) </figcaption>

</figure>

<div align="center">
<figure>
<img src="../_assets/images/1788776135144.png" alt="Slowly Changing Dimension Type 2" width="520">
<figcaption>Type2 - Slowly Changing Dimension</figcaption>
</figure>
</div>

This is what the lab does to `dim_customer` when one customer moves region.

<div align="center">
<figure>
<img src="../_assets/images/scd2-before-after.png" alt="Two snapshots of dim_customer, ordered by customer_id and version. After the first run, 21 rows: the unknown row with customer_tk 0 and every customer at version 1, open-ended, including customer_tk 1, C001 Aiden Marsh, NW. After C001 moves to NE in customers.json and the transformation runs again, 22 rows: version 1 (NW) has date_to set to the second run, and a new row, customer_tk 21, version 2 (NE), starts at that moment and is open-ended. C002, C003 and the rest are unchanged." width="800">
<figcaption>One customer moves region: dim_customer before and after</figcaption>
</figure>
</div>

Nothing is overwritten. C001's first row keeps its old region and only
has its validity window closed, and a second row with a new
`customer_tk` carries the new region from that same instant. You will
see exactly these rows in DBeaver in steps 3 and 4.

:::: tabs

### 1. Connect to the database
1. Select **File > New > Transformation** (`Ctrl+N`). 
2. Select **File > Save as** and save it as `load_dim_customer.ktr` in `C:\Workshop\pdi-2hr\03-make-it-yours\04-track-history`.
3. On the **Design** tab, open the **Input** folder and drag **JSON input** onto the canvas.
4. Double-click it, set **Step name** to `Read customers`, and configure it exactly as in the
   previous workshop (same three fields — copy/paste the step between
   transformations with `Ctrl+C`/`Ctrl+V` if you like), but pointed
   at **this lab's own copy** of the file:

```text
C:\Workshop\pdi-2hr\03-make-it-yours\04-track-history\customers.json
```

> **Tip:**
>
> You could copy and paste the step from the previous enrich_sales.ktr.

<div align="center">
<figure>
<img src="../_assets/images/1788776468295.png" alt="JSON input dialog, File tab: Read customers with this lab's customers.json listed under Selected files" width="800">
<figcaption>Add - customers.json</figcaption>
</figure>
</div>

5. Open the **Fields** tab and fill the **Fields** grid, one row per field. **Path** uses
   JSONPath, relative to the array of customer objects:

| Name          | Path                       | Type   |
| ------------- | -------------------------- | ------ |
| customer_id   | $.customers[*].id          | String |
| customer_name | $.customers[*].name        | String |
| region_code   | $.customers[*].region_code | String |

<div align="center">
<figure>
<img src="../_assets/images/1788277506117.png" alt="JSON input dialog, Fields tab: customer_id, customer_name and region_code mapped from $.customers[*] paths, all String" width="738">
<figcaption>Fields - customers.json</figcaption>
</figure>
</div>

> **Note:**
>
> In Pentaho Data Integration, a **Database Connection** is a reusable configuration profile that defines how the tool communicates with an external database. It encapsulates essential metadata—such as the database type (MySQL, PostgreSQL, etc.), host address, port, and authentication credentials—using JDBC drivers to bridge the gap between Pentaho Data Integration and the data source. By defining a connection once in the repository, you can reuse it across any number of steps and transformations, ensuring consistency and letting you update connection details across your entire project in one place.

6. Open the **View** tab (left panel), right-click **Database connections** and select **New**:
   - **Connection name:** `warehouse`
   - **Connection type:** MySQL
   - **Host name:** `localhost` · **Port:** `3306`
   - **Database name:** `sampledata`
   - **Username:** `pentaho_admin` · **Password:** `password`

<div align="center">
<figure>
<img src="../_assets/images/1788777000503.png" alt="Database connection - warehouse" width="800">
<figcaption>Enter connection details</figcaption>
</figure>
</div>

7. Select **Test** — you should see *Connection ... is OK*.

<div align="center">
<figure>
<img src="../_assets/images/1788777081402.png" alt="Test Connection" width="320">
<figcaption>Test connection</figcaption>
</figure>
</div>

> **Note:** If the test complains about a missing driver or public
> key retrieval, see Troubleshooting below — it's a one-time fix.

### 2. Configure the dimension step
> **Note:**
>
> **Dimension lookup/update** step is the standard Pentaho Data Integration solution for managing Slowly Changing Dimensions (SCD). While standard "Insert/Update" steps only overwrite existing data, this step can distinguish between different types of changes: it can perform a Type 1 update (overwriting a value) or a Type 2 update (creating a new record with a version number and updated date range). By handling technical metadata like surrogate keys and effective dates automatically, it replaces several manual steps with one specialized configuration.

1. On the **Design** tab, open the **Data Warehouse** folder and drag **Dimension lookup/update** onto
   the canvas. 
2. Create a hop from **Read customers** to **Dimension lookup/update**: hold `Shift` and
   drag from one step to the other.
3. Double-click **Dimension lookup/update**:
<div align="center">
<figure>
<img src="../_assets/images/1788777390992.png" alt="Dimension lookup/update dialog: Load dim_customer with Update the dimension selected, connection warehouse, target table dim_customer, key customer_id, technical key customer_tk, version field version, date range date_from to date_to" width="647">
<figcaption>Dimension / Lookup step</figcaption>
</figure>
</div>

* Select **Update the dimension?** (top check box) — we're loading, not
  just looking up.
  - **Connection:** `warehouse` · **Target table:** `dim_customer`
  - **Technical key field:** `customer_tk` · **Version field:** `version`
  - **Date range start field:** `date_from` · **Table date range end:** `date_to`
  - On the **Keys** tab: dimension field `customer_id` matches stream
    field `customer_id`.
  - On the **Fields** tab, add `customer_name` and `region_code`, both
    with update type **Insert** (that's what makes changes create a new
    version instead of overwriting).

4. Select **SQL** at the bottom. Pentaho Data Integration writes the `CREATE TABLE` (keys,
   version, date range, indexes) for you — select **Execute**, then
   close.
<div align="center">
<figure>
<img src="../_assets/images/1788435500408.png" alt="Simple SQL editor showing the CREATE TABLE dim_customer statement Pentaho Data Integration generated, followed by the two CREATE INDEX statements" width="593">
<figcaption>Generate SQL</figcaption>
</figure>
</div>

> **Critical:** Not everything executes perfectly first time. 
> Expect issues to occur: The error comes from the DDL Pentaho Data Integration generated: 
> the three string columns came out as TINYTEXT, and MySQL refuses to 
> index a TEXT column without a key length in the index. 
> Pentaho Data Integration maps a String field with no length to TINYTEXT, and the fields read from `customers.json` have no length.
>
> Nothing is lost: the table was created, but not its index on `customer_id`. The next step replaces the table.
<div align="center">
<figure>
<img src="../_assets/images/1788436628184.png" alt="Error executing SQL: BLOB/TEXT column customer_id used in key specification without a key length" width="544">
<figcaption>No VARCHAR length defined</figcaption>
</figure>
</div>

5. Copy and paste the following to replace the existing script, then select **Execute**:

```sql
DROP TABLE IF EXISTS dim_customer;
CREATE TABLE dim_customer (
  customer_tk   BIGINT NOT NULL PRIMARY KEY,
  version       INT,
  date_from     DATETIME,
  date_to       DATETIME,
  customer_id   VARCHAR(10),
  customer_name VARCHAR(60),
  region_code   VARCHAR(5)
);
CREATE INDEX idx_dim_customer_lookup ON dim_customer (customer_id);
CREATE INDEX idx_dim_customer_tk ON dim_customer (customer_tk);
```

> **Note:** Read that generated DDL before you close it. That is the
> entire Type 2 apparatus — surrogate key, version counter, validity window.

### 3. First load
1. Press `F9` (**Action > Run**), and select **Run** in the **Run Options** dialog. 20 rows in, 20 dimension rows written.
2. Verify from any MySQL client - DBeaver:
3. Double-click the DBeaver icon to open the tool.
4. Expand **sampledata > Tables > dim_customer**.
5. Select **SQL Editor > New script** in the top menu bar.
6. Copy and paste the following script:
```sql
SELECT customer_tk, customer_id, customer_name, region_code,
       version, date_from, date_to
FROM   sampledata.dim_customer
ORDER  BY customer_id, version;
```
7. Select the play button (Run).

<div align="center">
<figure>
<img src="../_assets/images/1788783628056.png" alt="Original region_code NW" width="800">
<figcaption>Aiden Marsh - region code NW</figcaption>
</figure>
</div>

Every customer: version 1, open-ended validity — **21 rows in
total**: your 20 customers plus a technical "unknown" row
(`customer_tk` 0) the step inserts automatically, so later fact
loads can point failed lookups somewhere instead of dropping rows.

### 4. Now change history

1. Open:

```text
C:\Workshop\pdi-2hr\03-make-it-yours\04-track-history\customers.json
```
in a text editor.

2. Find **C001 (Aiden Marsh)** and change `"region_code": "NW"` to
   `"region_code": "NE"`. Save.

<div align="center">
<figure>
<img src="../_assets/images/1788783085693.png" alt="region_code to NE " width="800">
<figcaption>Change region_code to: NE</figcaption>
</figure>
</div>

3. Run the transformation again: press `F9` (**Action > Run**), and select **Run** in the **Run Options** dialog.
4. Re-run the SQL above.

<div align="center">
<figure>
<img src="../_assets/images/1788783746338.png" alt="Track change to NE" width="800">
<figcaption>Track the change in region code</figcaption>
</figure>
</div>

C001 now has **two rows**: version 1 (NW) with its validity window
closed, and version 2 (NE) open-ended. Every other customer is
untouched. Report yesterday's sales and C001 is in the North West;
report today's and they're in the North East — both correct.

> **Under the hood:**
>
> #### What that one step actually did
>
> Two words first. A **dimension** is a warehouse table that describes
> something, here customers, which facts such as sales point at.
> Keeping every version of a customer, with the dates each version was
> valid, is what the warehouse world calls a **Type 2** dimension: each
> row is a version, not a customer.
>
> For every incoming customer, **Dimension lookup/update** did the
> whole of that:
>
> 1. Looked up the customer's current version by the id the source
>    system uses (`customer_id`, the *natural key*), with a query to
>    the table for each row. For a large table, **Enable the cache?**
>    keeps the current versions in memory instead.
> 2. Compared the tracked fields, name and region, to decide
>    **unchanged, changed or new**. Nineteen rows were unchanged and
>    cost nothing.
> 3. For the changed one, closed version 1 by setting its `date_to` to
>    the run time, then inserted version 2 with `date_from` set to the
>    same instant, so the two validity windows meet exactly, with no
>    gap and no overlap.
> 4. Gave the new version its own number in `customer_tk`, the
>    *technical key* (also called a surrogate key): a key Pentaho Data Integration allocates
>    itself, so the warehouse's identifier never depends on the source
>    system's.
>
> The equivalent by hand is a page of carefully ordered SQL, and its
> bugs are the expensive kind: an overlapping window that counts
> revenue twice, or a gap that makes yesterday's report impossible to
> reproduce.
>
> **Why it matters:** history is a *setting* here, not something you
> implement. Selecting **Insert** for a field is the difference between
> overwriting the past and keeping it, and that decision is visible in
> a dialog anybody can audit, rather than buried in SQL only its author
> understands.

**`[ ]`** First run: 21 rows in `dim_customer` (20 customers + the
      technical "unknown" row).

**`[ ]`** After the edit and second run: 22 rows, C001 at version 2 with
      version 1's validity window closed.

::::

## Troubleshooting <!-- no-step -->

<details>

<summary>Connection test fails: driver not found</summary>

Download the MySQL Connector/J jar and drop it into
`data-integration\lib\`, then restart Pentaho Data Integration. It doesn't
bundle every vendor's driver for licensing reasons — one jar, once.

</details>

<details>

<summary>Connection test fails: Public Key Retrieval is not allowed</summary>

In the connection dialog, open the **Options** tab and add parameter
`allowPublicKeyRetrieval` = `true`.

</details>

---

> **Tip:** This is the lab people remember. Ask yourself what the
> equivalent MERGE-plus-history SQL looks like in your current stack,
> who wrote it, and whether anyone dares touch it. Next: one pipeline
> that handles *many* file shapes.

## Lab Files

Download `customers.json` into this lab's workshop folder, `C:\Workshop\pdi-2hr\03-make-it-yours\04-track-history\`:

[customers.json](./files/customers.json)

### Solution <!-- no-step -->

The complete transformation, with the `warehouse` connection
already defined (localhost MySQL, `pentaho_admin`). On first use,
double-click the dimension step and select **SQL** to create the table.

[load_dim_customer.ktr](./files/load_dim_customer.ktr) <button data-launch="spoon" data-path="files/load_dim_customer.ktr">Open in Pentaho Data Integration</button> <button data-graph="files/load_dim_customer.ktr">View graph</button>
