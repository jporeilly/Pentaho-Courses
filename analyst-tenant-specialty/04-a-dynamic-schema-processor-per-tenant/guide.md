# A Dynamic Schema Processor per Tenant

> **Warning:**
>
> #### Workshop - A Dynamic Schema Processor per Tenant
>
> Publish one copy of the Steel Wheels cube that every tenant shares, and make it show each tenant only its own territory. A small Java class, the Dynamic Schema Processor, writes the signed-in user's tenant into the schema before Mondrian reads it.
>
> **What you'll do**
>
> * Create the three tenant roles and their test users in the User Console.
> * Build `tenant-dsp.jar` from the shipped Java source, and install it in the Pentaho Server.
> * Put the `%TENANT%` placeholder in the schema's fact and dimension tables.
> * Import the schema as an analysis data source, and name the processor in its parameters.
> * Sign in as each tenant and see one territory, and as `admin` and see none.
>
> **Prerequisites:** [Overview of Row-level Isolation](../03-overview-of-row-level-isolation/guide.md). The Pentaho Server running, with the `SampleData` connection, and the JDK 21 the server runs on, already on the `PATH` (see [Before You Start](../01-before-you-start/guide.md)).
>
> **Estimated time:** 60 minutes

---

> **Note:**
>
> #### A Dynamic Schema Processor per Tenant
>
> You work in three places: a terminal for the build and the server, the Text Editor for the schema, and the User Console in Google Chrome for users, data sources and Analyzer. This workshop's folder is `~/Workshop-MT-Specialty/02-row-level-isolation/04-a-dynamic-schema-processor-per-tenant`.

:::: tabs

### 1. Tenant Roles and Users

> **Note:**
>
> #### Create the Tenant Roles and Users
>
> Each tenant is a role named `Tenant` and the tenant's code. The processor reads that name, so type it exactly: a capital T, one space, the code in capitals.

1. Sign in to the User Console as `admin`, with the password `password`.

<button data-launch="puc">Log into Pentaho User Console</button>

2. Select **Administration > Users & Roles**, and open the **Manage Roles** tab.
3. Select **+** beside **Roles**. In **New Role**, set **Name** to `Tenant EMEA`, and select **OK**.

<div align="center">
<figure>
<img src="../_assets/images/lab04-new-role.png" alt="The New Role dialog with Name set to Tenant EMEA, and OK and Cancel" width="320">
<figcaption>A new tenant role</figcaption>
</figure>
</div>

4. With **Tenant EMEA** selected, select these **Operation Permissions**: **Read Content** and **Create Content**.
5. Repeat steps 3 and 4 for `Tenant NA` and `Tenant APAC`.

> **Success:** Checkpoint: **Manage Roles** lists **Tenant APAC**, **Tenant EMEA** and **Tenant NA**, each with **Read Content** and **Create Content** selected.

<div align="center">
<figure>
<img src="../_assets/images/lab04-role-permissions.png" alt="Users / Roles, Manage Roles tab: Tenant EMEA selected in Roles, with Read Content and Create Content ticked among the Operation Permissions and every other permission clear" width="724">
<figcaption>Tenant EMEA reads and creates content, nothing more</figcaption>
</figure>
</div>

6. Open the **Manage Users** tab. For each user in this table, select **+** beside **Users**, set **User Name** to the name, set **Password** and **Confirm Password** to `password`, and select **OK**. Then, with the user selected, select its role under **Available**, and select the right arrow to move it to **Selected**.

| User Name | Role |
| --------- | ---- |
| `emea_analyst` | `Tenant EMEA` |
| `na_analyst` | `Tenant NA` |
| `apac_analyst` | `Tenant APAC` |

<div align="center">
<figure>
<img src="../_assets/images/lab04-new-user.png" alt="The New User dialog: User Name emea_analyst, Password and Confirm Password filled, OK and Cancel" width="320">
<figcaption>A tenant test user</figcaption>
</figure>
</div>

> **Success:** Checkpoint: **Manage Users** lists the three users, and selecting `emea_analyst` shows **Tenant EMEA** under **Selected**.

<div align="center">
<figure>
<img src="../_assets/images/lab04-user-role.png" alt="Users / Roles, Manage Users tab: emea_analyst selected, with Tenant EMEA under Selected and the other roles, Tenant APAC and Tenant NA among them, under Available" width="724">
<figcaption>emea_analyst belongs to Tenant EMEA</figcaption>
</figure>
</div>

**Create Content** lets a tenant user see the list of data sources and create an Analyzer report; **Read Content** lets them browse and open content. The other permissions wait for [Folders, Roles and Permissions per Tenant](../07-folders-roles-and-permissions-per-tenant/guide.md).

### 2. Build the Processor

> **Note:**
>
> #### Build tenant-dsp.jar
>
> The processor is one class, `com.pentaho.training.tenant.TenantSchemaProcessor`. `build-dsp.sh` compiles it against the jars in the Pentaho Server's own `WEB-INF/lib`, so it matches the server's Mondrian and platform versions exactly.

1. In a terminal, open the processor's source in the Text Editor:

```bash
cd ~/Workshop-MT-Specialty/02-row-level-isolation/04-a-dynamic-schema-processor-per-tenant
gnome-text-editor src/com/pentaho/training/tenant/TenantSchemaProcessor.java &
```

Read the `filter` and `resolveTenant` methods. They are the whole of the logic:

```java
public String filter(String schemaUrl, Util.PropertyList connectInfo, InputStream stream)
    throws Exception {
  String schema = super.filter(schemaUrl, connectInfo, stream);
  return schema.replace(PLACEHOLDER, resolveTenant());
}
```

`resolveTenant` returns the session attribute `tenant` when one is set, and otherwise the code from the user's one role named `Tenant <code>`. With no tenant role, or more than one, it returns `NO_TENANT`.

2. In the same terminal, build the jar. `build-dsp.sh` compiles with the JDK in `/opt/pentaho/java`, or the one in `$JAVA_HOME` when that is set:

```bash
cd ~/Workshop-MT-Specialty/02-row-level-isolation/04-a-dynamic-schema-processor-per-tenant
./build-dsp.sh
ls -l tenant-dsp.jar
```

> **Success:** Checkpoint: the script ends with `Built tenant-dsp.jar`, and `tenant-dsp.jar` is in the workshop folder.

<div align="center">
<figure>
<img src="../_assets/images/lab04-build-dsp.png" alt="A terminal in the workshop folder: ./build-dsp.sh prints Compiling TenantSchemaProcessor ... and Built tenant-dsp.jar, and ls -l lists tenant-dsp.jar, about 2.5 KB" width="800">
<figcaption>The processor, built</figcaption>
</figure>
</div>

The `build` folder beside it holds the compiled class; the jar is all the server needs.

> **Under the hood:**
>
> #### The class only edits text
>
> `FilterDynamicSchemaProcessor`, the Mondrian class this one extends, reads the schema file into a string. The override takes that string and replaces every `%TENANT%` with the tenant's code, and Mondrian never sees the placeholder. The `clean` method, which `resolveTenant` calls, upper-cases the code and keeps only letters, digits and underscores, because the code ends up inside a SQL literal: a role name with a quote in it cannot break out of `'...'`.
>
> **Why it matters:** the class knows nothing about Steel Wheels. Any schema that carries `%TENANT%` gets the same treatment, so the capstone, or a second cube, reuses this jar unchanged.

Read the diagram from the top: the processor tries the session variable first, then the user's `Tenant` roles, and only exactly one role gives a code. Whatever it finds goes through `clean` before it replaces `%TENANT%`; anything else becomes `NO_TENANT`, a code no row has. The panel underneath is what you see in part 6 and again in the test plan.

<div align="center">
<figure>
<img src="../_assets/images/tenant-resolution.png" alt="Mondrian calls filter() with the schema text, before it parses the schema; the processor decides one tenant code. 1, the session variable tenant, set by single sign-on or a startup action: when it is set, it goes to clean(code). When it is not set, 2, the user's roles named &quot;Tenant &lt;code&gt;&quot;: exactly one goes to clean(code); none, or several, gives NO_TENANT, a code no row has. clean(code) trims, upper-cases and keeps A-Z, 0-9 and _ only, so no quote can end the SQL literal, and nothing left is NO_TENANT. The code goes into the schema text: every '%TENANT%' becomes it, &quot;TERRITORY&quot; = 'EMEA', and Mondrian parses it as an ordinary schema. Underneath, what four of the course's users get: emea_analyst, Tenant EMEA, EMEA; two_tenants, two roles, NO_TENANT; admin, no Tenant role, NO_TENANT; a role Tenant Japan, cleaned to JAPAN, which no row holds" width="800">
<figcaption>One tenant code, or NO_TENANT</figcaption>
</figure>
</div>

### 3. Install the Jar

> **Note:**
>
> #### Install tenant-dsp.jar in the Pentaho Server
>
> Mondrian loads the processor class by name from the web application's class path, so the jar goes in `WEB-INF/lib` and the server is restarted to pick it up.

1. Stop the Pentaho Server:

```bash
sudo systemctl stop pentaho-server
```

2. In the same terminal, still in the workshop folder, copy the jar into the server's libraries:

```bash
cp tenant-dsp.jar /opt/pentaho/server/pentaho-server/tomcat/webapps/pentaho/WEB-INF/lib/
```

3. Start the server, and wait until `http://localhost:8080/pentaho` shows the sign-in page again:

```bash
sudo systemctl start pentaho-server
ls -l /opt/pentaho/server/pentaho-server/tomcat/webapps/pentaho/WEB-INF/lib/tenant-dsp.jar
```

> **Success:** Checkpoint: `ls` lists `tenant-dsp.jar` in `WEB-INF/lib`, and the User Console sign-in page loads.

<div align="center">
<figure>
<img src="../_assets/images/lab04-install-jar.png" alt="A terminal: sudo systemctl stop pentaho-server, cp tenant-dsp.jar into /opt/pentaho/server/pentaho-server/tomcat/webapps/pentaho/WEB-INF/lib/, sudo systemctl start pentaho-server, and ls -l listing the jar there" width="800">
<figcaption>The jar in the server's libraries</figcaption>
</figure>
</div>

### 4. Put the Placeholder in the Schema

> **Note:**
>
> #### Add the Tenant Filters to the Schema
>
> `SteelWheelsTenant.mondrian.xml` is the Steel Wheels cube renamed: the schema `SteelWheelsTenant`, the cube `TenantSales`. A `<SQL>` element inside a `<Table>` is a filter Mondrian adds to every query on that table. You add three: one on the facts, and one on each dimension that reads the customer table.

1. Open `SteelWheelsTenant.mondrian.xml` from this workshop's folder in the Text Editor:

```bash
gnome-text-editor SteelWheelsTenant.mondrian.xml &
```

2. Replace the cube's fact table, the `<Table name="ORDERFACT" ...>` element, with:

```xml
<Table name="ORDERFACT" schema="PUBLIC">
  <SQL dialect="generic">"ORDERFACT"."CUSTOMERNUMBER" IN (SELECT "T"."CUSTOMERNUMBER" FROM "PUBLIC"."CUSTOMER_W_TER" "T" WHERE "T"."TERRITORY" = '%TENANT%')</SQL>
</Table>
```

3. The `MARKETS` and `CUSTOMERS` dimensions each read `<Table name="CUSTOMER_W_TER" schema="PUBLIC">`. Replace both with:

```xml
<Table name="CUSTOMER_W_TER" schema="PUBLIC">
  <SQL dialect="generic">"CUSTOMER_W_TER"."TERRITORY" = '%TENANT%'</SQL>
</Table>
```

4. Save the file, and count the placeholders in the terminal:

```bash
grep -c %TENANT% SteelWheelsTenant.mondrian.xml
```

> **Success:** Checkpoint: `grep` prints `3`, and the file matches `solution/SteelWheelsTenant.mondrian.xml` from **Lab Files**.

<div align="center">
<figure>
<img src="../_assets/images/lab04-schema-filters.png" alt="The Text Editor with SteelWheelsTenant.mondrian.xml: the ORDERFACT table with its SQL filter on CUSTOMERNUMBER IN a subquery on CUSTOMER_W_TER where TERRITORY = '%TENANT%', and the Markets and Customers dimensions each reading CUSTOMER_W_TER with the filter TERRITORY = '%TENANT%'" width="800">
<figcaption>Three filters, one placeholder</figcaption>
</figure>
</div>

Nothing else in the schema changes: the levels, measures and joins are the sample's own.

> **Under the hood:**
>
> #### Mondrian writes the filter into every query on the table
>
> Mondrian aliases each table by its name, so `"ORDERFACT"` and `"CUSTOMER_W_TER"` in the filters are the aliases of the queries it generates. The fact filter is added to every query that reads sales, whether or not the query uses the Markets dimension, which is what keeps a grand total to one tenant. The dimension filters keep the other tenants' territories, countries and customers out of member lists, filters and prompts.
>
> **Why it matters:** forget the fact filter and the tenant sees only its own territory, with everyone's sales in the total.

### 5. Import the Schema and Name the Processor

> **Note:**
>
> #### Import SteelWheelsTenant and Set Its Parameters
>
> The processor is switched on per analysis data source, with two parameters. The rest of the server, the sample Steel Wheels cube included, is unaffected.

1. In Chrome, sign in to the User Console as `admin`, and on the **Home** perspective select **Manage Data Sources**.
2. Select the gear menu and select **Import Analysis...**.
3. In **Import Analysis**, select **...** beside **Mondrian File**, and select `SteelWheelsTenant.mondrian.xml` in this workshop's folder. Chrome shows the chosen file as `C:\fakepath\SteelWheelsTenant.mondrian.xml`, on Linux too: that is how browsers hide a file's real folder. Select **Select from available data sources.**, set **Data Source** to `SampleData`, and select **Import**.

<div align="center">
<figure>
<img src="../_assets/images/lab04-import-analysis.png" alt="The Import Analysis dialog: Mondrian File set to SteelWheelsTenant.mondrian.xml, Select from available data sources chosen, Data Source SampleData, and Import and Cancel" width="448">
<figcaption>Import the schema on SampleData</figcaption>
</figure>
</div>

> **Success:** Checkpoint: **Manage Data Sources** lists **SteelWheelsTenant** as an analysis data source.

<div align="center">
<figure>
<img src="../_assets/images/lab04-datasource-listed.png" alt="Manage Data Sources listing SteelWheelsTenant with the type Analysis, below SteelWheels" width="448">
<figcaption>SteelWheelsTenant, imported</figcaption>
</figure>
</div>

4. Select **SteelWheelsTenant**, open the gear menu, and select **Edit...**.
5. Select **Manually enter data source parameter values.** The **Parameters** list shows `DataSource` (`SampleData`) and `EnableXmla` (`false`).
6. Select **+** (Add). In **Parameters**, set **Name** to `DynamicSchemaProcessor` and **Value** to `com.pentaho.training.tenant.TenantSchemaProcessor`, and select **OK**.

<div align="center">
<figure>
<img src="../_assets/images/lab04-param-dsp.png" alt="The Parameters dialog: Name DynamicSchemaProcessor, Value com.pentaho.training.tenant.TenantSchemaProcessor, OK and Close" width="448">
<figcaption>The processor's parameter</figcaption>
</figure>
</div>

7. Select **+** again, set **Name** to `UseContentChecksum` and **Value** to `true`, and select **OK**.

> **Success:** Checkpoint: the **Parameters** list holds four rows: `DataSource`, `EnableXmla`, `DynamicSchemaProcessor` and `UseContentChecksum`.

<div align="center">
<figure>
<img src="../_assets/images/lab04-params-four.png" alt="The Import Analysis dialog in edit mode, Manually enter data source parameter values chosen, with four parameters: DataSource SampleData, EnableXmla false, DynamicSchemaProcessor com.pentaho.training.tenant..., UseContentChecksum true" width="448">
<figcaption>Four parameters: the processor is switched on</figcaption>
</figure>
</div>

8. Select **Save**, then **Close**.
9. Select **Tools > Refresh > Mondrian Schema Cache**, and select **OK** on the message.

> **Under the hood:**
>
> #### UseContentChecksum gives each tenant its own cached schema
>
> Mondrian keeps parsed schemas in a pool so that it does not read the file for every query. With `UseContentChecksum=true` it runs the processor on every connection request and keys the pool by a checksum of the processed text. EMEA's text differs from NA's in the filters, so each tenant gets its own cached schema and its own member and cell caches, shared by every user in that tenant.
>
> **Why it matters:** without the checksum, Mondrian can cache the first processed schema it builds and serve it to everyone, so the first tenant to sign in after a restart decides what every tenant sees. Keep both parameters together, and set them again after every re-import, because an import replaces the data source's parameters.

Read the diagram from the top: one file, processed on every connection into one text per tenant, and each text cached once in Mondrian's pool under its checksum. The amber bar is why the cache still works with many users in a tenant; the red one is what happens without the second parameter.

<div align="center">
<figure>
<img src="../_assets/images/schema-pool.png" alt="SteelWheelsTenant.mondrian.xml, one file with %TENANT% in three filters, goes to TenantSchemaProcessor, which runs on every connection and writes the signed-in user's tenant in place of %TENANT%. emea_analyst, na_analyst, apac_analyst and admin each get a text with 'EMEA', 'NA', 'APAC' or 'NO_TENANT', and its checksum. Mondrian's schema pool holds one cached schema per checksum: EMEA's, NA's and APAC's schemas, each with its own member and cell caches, and NO_TENANT's, which matches no rows. In amber: the next EMEA user makes the same text, and so the same checksum, so EMEA's cached schema is reused, one schema per tenant, not one per user. In red: without UseContentChecksum, one cached schema can serve everyone, and the first tenant to sign in after a restart decides what every tenant sees" width="800">
<figcaption>One cached schema per tenant</figcaption>
</figure>
</div>

### 6. Sign In as Each Tenant

> **Note:**
>
> #### See One Territory per Tenant
>
> The same Analyzer report, on the same data source, gives each user a different answer. Sign out between users, so that no session carries over.

1. Sign out, and sign in as `emea_analyst` with the password `password`.
2. Select **Create New > Analysis Report**. Select **SteelWheelsTenant: TenantSales**, and select **OK**.

<div align="center">
<figure>
<img src="../_assets/images/lab04-select-datasource.png" alt="Select Data Source as emea_analyst: SteelWheelsTenant: TenantSales listed, with OK and Cancel" width="682">
<figcaption>The tenant cube, as a tenant sees the list</figcaption>
</figure>
</div>

3. Drag **Territory**, under **Markets**, to **Rows**, and **Sales** to **Measures**.

> **Success:** Checkpoint: one row, **EMEA**, with Sales of **5,008,224**.

<div align="center">
<figure>
<img src="../_assets/images/lab04-emea-report.png" alt="Analyzer as emea_analyst on TenantSales: Territory on Rows and Sales on Measures, one row, EMEA, 5,008,224" width="800">
<figcaption>EMEA sees EMEA</figcaption>
</figure>
</div>

4. Drag **Country** to **Rows** under **Territory**.

> **Success:** Checkpoint: 13 countries under **EMEA**, from **Austria** (202,063) to **UK** (478,880), and none from NA or APAC.

<div align="center">
<figure>
<img src="../_assets/images/lab04-emea-countries.png" alt="The same report with Country under Territory: EMEA's countries only" width="800">
<figcaption>Only EMEA's countries</figcaption>
</figure>
</div>

5. Close the report without saving. Sign out, sign in as `na_analyst`, and repeat steps 2 and 3; then do the same as `apac_analyst`.

> **Success:** Checkpoint: `na_analyst` sees one row, **NA**, with **3,852,061**; `apac_analyst` sees one row, **APAC**, with **1,281,706**.

<div align="center">
<figure>
<img src="../_assets/images/lab04-report-na_analyst.png" alt="Analyzer as na_analyst on TenantSales: one row, NA, 3,852,061" width="800">
<figcaption>NA sees NA</figcaption>
</figure>
</div>

<div align="center">
<figure>
<img src="../_assets/images/lab04-report-apac_analyst.png" alt="Analyzer as apac_analyst on TenantSales: one row, APAC, 1,281,706" width="800">
<figcaption>APAC sees APAC</figcaption>
</figure>
</div>

6. Sign out, sign in as `admin`, and create the same report on **SteelWheelsTenant: TenantSales**.

> **Success:** Checkpoint: Analyzer shows **This report has no data**. `admin` holds no tenant role, so the processor wrote `NO_TENANT` into the filters.

<div align="center">
<figure>
<img src="../_assets/images/lab04-report-admin.png" alt="Analyzer as admin on TenantSales, Territory on Rows and Sales on Measures: This report has no data" width="800">
<figcaption>admin is in no tenant, so sees nothing</figcaption>
</figure>
</div>

The sample cube, **SteelWheels: SteelWheelsSales**, has no filters: on it, `admin` still sees all four territories.

::::

## Troubleshooting <!-- no-step -->

<details>

<summary>Analyzer reports an error opening TenantSales, and pentaho.log names TenantSchemaProcessor</summary>

A `ClassNotFoundException` means the jar is not in `WEB-INF/lib`, or the server was not restarted after you copied it. A `NoSuchMethodError` or `AbstractMethodError` means the class was compiled against different jars: run `./build-dsp.sh` again with `PENTAHO_LIB` pointing at this server's `WEB-INF/lib`, copy the new jar, and restart.

</details>

<details>

<summary>Every tenant sees every territory</summary>

The imported schema has no `%TENANT%` filters: it is the file from before part 4. Check that `grep -c %TENANT% SteelWheelsTenant.mondrian.xml` prints `3`, import the file again, add the two parameters again, and select **Tools > Refresh > Mondrian Schema Cache**.

</details>

<details>

<summary>A tenant user sees no rows</summary>

When every tenant user sees no rows, the processor is not running, and Mondrian sends `'%TENANT%'` to the database as it is. In **Manage Data Sources**, edit **SteelWheelsTenant** and check that both parameters are there, spelled exactly: an import or a second publish replaces them. Then select **Tools > Refresh > Mondrian Schema Cache**.

When only one user sees no rows, the processor found no single tenant role for them. Check the role's name in **Administration > Users & Roles**: `Tenant EMEA`, with one space. A user in two tenant roles also sees nothing, on purpose.

</details>

## Lab Files

Click a file to download. Every file is also on disk in this workshop's folder, `~/Workshop-MT-Specialty/02-row-level-isolation/04-a-dynamic-schema-processor-per-tenant`.

The Dynamic Schema Processor's source, built in part 2:

[TenantSchemaProcessor.java](./files/src/com/pentaho/training/tenant/TenantSchemaProcessor.java)

The script that compiles it into `tenant-dsp.jar` against the server's own jars:

[build-dsp.sh](./files/build-dsp.sh)

The Steel Wheels cube renamed `TenantSales`, without its tenant filters, the starting point for part 4:

[SteelWheelsTenant.mondrian.xml](./files/SteelWheelsTenant.mondrian.xml)

### Solution <!-- no-step -->

The schema with its three tenant filters. Import it as in part 5 to see the expected result.

Also on disk at `~/Workshop-MT-Specialty/02-row-level-isolation/04-a-dynamic-schema-processor-per-tenant/solution`.

[SteelWheelsTenant.mondrian.xml](./files/solution/SteelWheelsTenant.mondrian.xml)

---

> **Tip:** The cube now isolates tenants. Next, the same isolation for the orders domain that Interactive Reports reads: [Metadata Security Constraints by Tenant](../05-metadata-security-constraints-by-tenant/guide.md).
