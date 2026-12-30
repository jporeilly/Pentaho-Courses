# Parameters SQL

> **Warning:**
>
> #### Workshop - Parameters SQL
> 
> Queries often need values that arrive in the data, such as the product line and scale to list. This workshop passes them to a `SELECT` as `?` markers, which the database driver binds as values.
> 
> In this workshop, you build a transformation that drives a parameterized Table input query from a Data grid, using three different ways of supplying the parameter values.
> 
> **What you'll do**
> 
> * Pass parameters to a Table input query as a single row
> * Pass several rows of parameters in one run
> * Pass parameter values one parameter per row
> * Read the results for each approach
> 
> **Prerequisites:** [Parameters](../34-mod5-parameters/guide.md) (named parameters and `${}` substitution) and the `MySQL:sampledata` connection from [Connecting to Database](../12-mod3-connecting-to-database/guide.md).
> 
> **Estimated time:** 10 minutes

https://vimeo.com/1258595126?share=copy&fl=sv&fe=ci#t=0

<figure>
<figcaption class="pcm-video-caption">Walkthrough: Parameters (SQL) (2:34)</figcaption>
</figure>

---

<div align="center">
<figure>
<img src="../_assets/images/param-database.png" alt="The finished transformation: three Data grids, each feeding its own Table input" width="645">
<figcaption>Three ways to feed the same query</figcaption>
</figure>
</div>

<div align="center">
<figure>
<img src="../_assets/images/sql-bind-parameters.png" alt="Three ways to fill the ? markers: one row with two fields runs the query once; three rows with Execute for each row? selected run it three times; two rows of one field with Execute for each row? cleared are flattened in arrival order and run it once" width="800">
<figcaption>How each Data grid fills the ? markers</figcaption>
</figure>
</div>

:::: tabs

### 1. Parameters (1 row)

> **Note:**
>
> #### Parameters (1 Row)
> 
> A **Table input** with a fixed `SELECT` needs nothing else. When the query needs values from the stream, the step reads them from the step named in **Insert data from step** and puts them in place of the `?` markers. Here one row carries both values, in the same order as the markers: product line first, then scale.

1. Start Spoon with the **Start Pentaho Data Integration** button below, or from PowerShell:

```powershell
Set-Location C:\Pentaho\design-tools\data-integration
.\spoon.bat
```

<button data-launch="spoon" data-path="">Start Pentaho Data Integration</button>

2. Select **File > New > Transformation** (`Ctrl+N`).
3. Select **File > Save as** and save it as `tr_parameters_sql.ktr` in `C:\Workshop-DI-Practitioner\05-enterprise-solution\03-parameters\35-mod5-parameters-sql`.

4. On the **Design** tab, open the **Input** folder and drag **Data grid** onto the canvas.
5. Double-click **Data grid**.
6. Set **Step name** to `Parameters (1 row)`.
7. On the **Meta** tab, fill the grid with two fields:

| Name               | Type   |
| ------------------ | ------ |
| `productline_par`  | String |
| `productscale_par` | String |

8. Open the **Data** tab and enter one row:

| productline_par | productscale_par |
| --------------- | ---------------- |
| `Classic Cars`  | `1:10`           |

9. Select **OK**.

<div align="center">
<figure>
<img src="../_assets/images/dg-param-1-row.png" alt="Data grid - Parameters (1 row)" width="626">
<figcaption>Data grid - Parameters (1 row)</figcaption>
</figure>
</div>

### 2. Steel Wheels Products 1

> **Note:**
>
> #### Steel Wheels Products 1
>
> Add and set up **Table input**.

1. On the **Design** tab, open the **Input** folder and drag **Table input** onto the canvas.
2. Create a hop from **Parameters (1 row)** to **Table input**: hold `Shift` and drag from one step to the other.
3. Double-click **Table input**.
4. Set **Step name** to `Steel Wheels Products 1`.
5. Set **Connection** to `MySQL:sampledata`.
6. Enter the query in **SQL**:

```sql
SELECT PRODUCTLINE
     , PRODUCTSCALE
     , PRODUCTCODE
     , PRODUCTNAME
FROM   PRODUCTS
WHERE  PRODUCTLINE  = ?
AND    PRODUCTSCALE = ?
```

7. Select **Replace variables in script?**, as the solution has it. This query has no `${}`, so it changes nothing here.
8. Set **Insert data from step** to `Parameters (1 row)`.
9. Leave **Execute for each row?** cleared, and select **OK**.

<div align="center">
<figure>
<img src="../_assets/images/ti-param.png" alt="Table input - parameters ? - single row" width="800">
<figcaption>Table input - parameters ? - single row</figcaption>
</figure>
</div>

> **Note:** How the `?` markers are filled:
>
> * In the order of the incoming fields: the first field fills the first `?`, the second the second.
> * The incoming values are used up by the query; they don't continue in the stream.
> * A `?` can only stand where a value can. Table names, column names and keywords can't be `?` markers; use `${VARIABLE}` substitution for those, as in [Parameters](../34-mod5-parameters/guide.md).

10. Save the transformation (`Ctrl+S`).
11. Press `F9` (**Action > Run**), and select **Run** in the **Run Options** dialog. The Data grid runs with the transformation and feeds the query. (The **Preview** button in the **Table input** dialog is not available once **Insert data from step** is set.)
12. Select **Steel Wheels Products 1** on the canvas and open the **Preview data** tab in **Execution Results**.

> **Success:** Checkpoint: 3 products, the Classic Cars in 1:10 scale: `1952 Alpine Renault 1300`, `1972 Alfa Romeo GTA` and `1962 LanciaA Delta 16V`.

<div align="center">
<figure>
<img src="../_assets/images/param-results-1-row.png" alt="Preview data: the Classic Cars products in 1:10 scale" width="800">
<figcaption>One row of values, one query</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### The `?` markers are JDBC bind parameters, so order is everything
>
> **Table input** prepared the query with the two `?` left open,
> read the single row from *Parameters (1 row)* via **Insert data from
> step**, and bound its fields to the markers **in field order**:
> first field to first `?`, second to second. The database received
> values, not text spliced into SQL: the driver quotes and types them,
> so a product line called `O'Brien` can't break the query and can't
> inject anything.
>
> That is also the limit. A bind parameter can only stand where a
> *value* can, never a table name, column or keyword, which is what
> the note above is telling you. Those come from `${VARIABLE}`
> substitution with **Replace variables in script?** selected, which
> really is text replacement, applied before the statement is
> prepared.
>
> **Why it matters:** values by `?`, identifiers by `${}`. Keep the
> rule and your queries stay both safe and portable.

### 3. Parameters (Several Rows)

> **Note:**
>
> #### Parameters (Several Rows)
> 
> Suppose that you want to list not only the Classic Cars in 1:10 scale, but also the Motorcycles in 1:10 and 1:12 scales. You don't have to run the transformation three times: a Data grid with three rows, one per set of values, runs the query once for each.

1. On the **Design** tab, open the **Input** folder and drag a second **Data grid** onto the canvas.
2. Double-click the new **Data grid**.
3. Set **Step name** to `Parameters (several rows)`.
4. On the **Meta** tab, fill the grid with two fields:

| Name               | Type   |
| ------------------ | ------ |
| `productline_var`  | String |
| `productscale_var` | String |

5. Open the **Data** tab and enter three rows:

| productline_var | productscale_var |
| --------------- | ---------------- |
| `Classic Cars`  | `1:10`           |
| `Motorcycles`   | `1:10`           |
| `Motorcycles`   | `1:12`           |

6. Select **OK**.

<div align="center">
<figure>
<img src="../_assets/images/dg-param-several-rows.png" alt="Data grid Parameters (several rows) with three product line and scale pairs" width="626">
<figcaption>Three sets of values</figcaption>
</figure>
</div>

### 4. Steel Wheels Products 2

> **Note:**
>
> #### Steel Wheels Products 2
>
> Add and set up **Table input**.

1. From the **Input** folder, drag a second **Table input** onto the canvas.
2. Create a hop from **Parameters (several rows)** to the new **Table input**.
3. Double-click the new **Table input**.
4. Set **Step name** to `Steel Wheels Products 2`.
5. Set **Connection** to `MySQL:sampledata`, and enter the same query as **Steel Wheels Products 1** in **SQL**.
6. Select **Replace variables in script?**.
7. Set **Insert data from step** to `Parameters (several rows)`.
8. Select **Execute for each row?**, and select **OK**.

<div align="center">
<figure>
<img src="../_assets/images/ti-param-serveral-rows.png" alt="Table input Steel Wheels Products 2 with the ? query and Execute for each row selected" width="800">
<figcaption>Table input - parameters ? - several rows</figcaption>
</figure>
</div>

9. Save the transformation (`Ctrl+S`).
10. Press `F9` (**Action > Run**), and select **Run** in the **Run Options** dialog.
11. Select **Steel Wheels Products 2** on the canvas and open the **Preview data** tab in **Execution Results**.

> **Success:** Checkpoint: 7 products, 3 Classic Cars in 1:10, 3 Motorcycles in 1:10 and 1 Motorcycle in 1:12, from three executions of the one query. The markers are filled as in tab 2: in field order, values only.

<div align="center">
<figure>
<img src="../_assets/images/results-several-rows.png" alt="Preview data: Classic Cars in 1:10 and Motorcycles in 1:10 and 1:12" width="800">
<figcaption>One query per row, one result</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### Three rows in: the query runs three times
>
> The difference between this Table input and **Steel Wheels Products 1** (tab 2) is a single check box on
> the Table input step: **Execute for each row?** With it selected, the
> step runs the query once for every row the data grid sends, binding
> that row's values to the markers: three rows, three executions, one
> result set after another flowing into the same output stream.
>
> With it cleared (as in tab 6, *1 by row*), the step instead reads
> *all* incoming rows before running anything, flattens their values
> into one list in arrival order, and fills the `?` markers from that
> list in a single execution. Same query, same markers, two very
> different contracts, which is why the third approach can't mix
> types across rows.
>
> **Why it matters:** a Table input driven by a stream is a loop in
> disguise. That is ideal for a few hundred parameter sets; for a
> million, the loop is a million queries, and a join in SQL beats it
> every time.

### 5. Parameters (1 by Row)

> **Note:**
>
> #### Parameters (1 by Row)
> 
> The values can also arrive one per row: instead of one row with two fields, two rows with one field each.

1. On the **Design** tab, open the **Input** folder and drag a third **Data grid** onto the canvas.
2. Double-click the new **Data grid**.
3. Set **Step name** to `Parameters (1 by row)`.
4. On the **Meta** tab, fill the grid with one field: **Name** `variable`, **Type** String.
5. Open the **Data** tab and enter two rows, in this order:

| variable       |
| -------------- |
| `Classic Cars` |
| `1:10`         |

6. Select **OK**.

<div align="center">
<figure>
<img src="../_assets/images/dg-1-by-row.png" alt="Data grid - Parameters (1 by row)" width="626">
<figcaption>Data grid - Parameters (1 by row)</figcaption>
</figure>
</div>

### 6. Steel Wheels Products 3

> **Note:**
>
> #### Steel Wheels Products 3
>
> Add and set up **Table input**.

1. From the **Input** folder, drag a third **Table input** onto the canvas.
2. Create a hop from **Parameters (1 by row)** to the new **Table input**.
3. Double-click the new **Table input**.
4. Set **Step name** to `Steel Wheels Products 3`.
5. Set **Connection** to `MySQL:sampledata`, and enter the same query in **SQL**.
6. Select **Replace variables in script?**.
7. Set **Insert data from step** to `Parameters (1 by row)`.
8. Leave **Execute for each row?** cleared, and select **OK**.

<div align="center">
<figure>
<img src="../_assets/images/param-row-by-row.png" alt="Table input - parameters ? - 1 by row" width="800">
<figcaption>Table input - parameters ? - 1 by row</figcaption>
</figure>
</div>

9. Save the transformation (`Ctrl+S`).
10. Press `F9` (**Action > Run**), and select **Run** in the **Run Options** dialog.
11. Select **Steel Wheels Products 3** on the canvas and open the **Preview data** tab in **Execution Results**.

> **Success:** Checkpoint: the same 3 products as tab 2. The first row's value fills the first `?`, the second row's value the second.

<div align="center">
<figure>
<img src="../_assets/images/param-results-1-row.png" alt="Preview data: the Classic Cars products in 1:10 scale, as in tab 2" width="800">
<figcaption>The same result as one row</figcaption>
</figure>
</div>

> **Note:** This approach is less flexible than one row: every value shares one column, so values of different types (a String and a Date, say) can't be passed this way.

::::

## Lab Files

Click a file to download. For `.ktr` and `.kjb` files, **Open in Pentaho Data Integration** launches Pentaho Data Integration with the file loaded. If Pentaho Data Integration is already running, the path is copied to your clipboard — switch to Pentaho Data Integration and press `Ctrl+O`, `Ctrl+V`, `Enter`.

### Solution <!-- no-step -->

The finished transformation for this lab. Run it to see all three approaches at once (on the MySQL `sampledata`):

* **Steel Wheels Products 1** (1 row): 3 products, the Classic Cars in 1:10.
* **Steel Wheels Products 2** (several rows): 7 products, Classic Cars 1:10 plus Motorcycles 1:10 and 1:12.
* **Steel Wheels Products 3** (1 by row): the same 3 products as the first.

Also on disk at `C:\Workshop-DI-Practitioner\05-enterprise-solution\03-parameters\35-mod5-parameters-sql\solution`.

[tr_parameters_sql.ktr](./files/tr_parameters_sql.ktr) <button data-launch="spoon" data-path="files/tr_parameters_sql.ktr">Open in Pentaho Data Integration</button> <button data-graph="files/tr_parameters_sql.ktr">View graph</button>
