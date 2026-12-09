# Prove Isolation with Test Users

> **Warning:**
>
> #### Workshop - Prove Isolation with Test Users
>
> Isolation is proven by trying to break it. Work through a written test plan as each tenant, as two users built to sit at the edges, and as a tenant who tries the platform's other doors, then close the gap the plan finds.
>
> **What you'll do**
>
> * Add two edge-case users: one in no tenant, one in two.
> * Run the 16 tests of `isolation-test-plan.csv` and record each result.
> * Find the leak: the unfiltered Steel Wheels sample cube is open to every tenant.
> * Close it with a Mondrian role, and test again.
> * See where the cube and the domain disagree about a user in two tenants.
>
> **Prerequisites:** [Tenant Branding](../08-tenant-branding/guide.md), and everything before it: the tenant cube, the tenant domain, the tenant folders and `EMEA Sales by Territory` saved in **Public > Tenants > EMEA**.
>
> **Estimated time:** 45 minutes

---

> **Note:**
>
> #### Prove Isolation with Test Users
>
> Each test has an ID, a user, what to open and the expected result. Record what you see in your own copy, `isolation-results.csv`, in this workshop's folder, `~/Workshop-MT-Specialty/04-testing-and-governance/09-prove-isolation-with-test-users`. Sign out between users, so no session carries over: Chrome Incognito windows open at the same time share one session, so they do not keep users apart.

:::: tabs

### 1. Edge-Case Users

> **Note:**
>
> #### Add no_tenant and two_tenants
>
> Real platforms gain users in no tenant, when someone forgets a role, and users in two, when someone moves a user without removing the old role. Both need to see nothing they should not. `no_tenant` needs to be able to open Analyzer at all, so it gets a role that is not a tenant: `Portal Users`.

1. Sign in to the User Console as `admin`, and select **Administration > Users & Roles**.
2. On the **Manage Roles** tab, create the role `Portal Users`, with the operation permissions **Read Content** and **Create Content**.

3. On the **Manage Users** tab, create these two users with the password `password`:

| User Name | Roles |
| --------- | ----- |
| `no_tenant` | `Portal Users` |
| `two_tenants` | `Tenant EMEA`, `Tenant NA` |

> **Success:** Checkpoint: **Manage Users** lists `no_tenant` with **Portal Users** selected, and `two_tenants` with **Tenant EMEA** and **Tenant NA**.

<div align="center">
<figure>
<img src="../_assets/images/lab09-no-tenant.png" alt="Manage Users: no_tenant selected, with Portal Users under Selected" width="715">
<figcaption>no_tenant: in no tenant</figcaption>
</figure>
</div>
<div align="center">
<figure>
<img src="../_assets/images/lab09-two-tenants.png" alt="Manage Users: two_tenants selected, with Tenant EMEA and Tenant NA under Selected" width="715">
<figcaption>two_tenants: in two tenants</figcaption>
</figure>
</div>
<div align="center">
<figure>
<img src="../_assets/images/lab09-portal-users.png" alt="Manage Roles: Portal Users selected, with Read Content and Create Content ticked, and no_tenant under its Selected users" width="715">
<figcaption>Portal Users: a role that is not a tenant</figcaption>
</figure>
</div>

4. Copy the test plan to a results file you fill in as you go, and open it:

```bash
cd ~/Workshop-MT-Specialty/04-testing-and-governance/09-prove-isolation-with-test-users
cp isolation-test-plan.csv isolation-results.csv
gnome-text-editor isolation-results.csv &
```

5. Add `,result,pass` to the end of the first line, and save the file (`Ctrl+S`). As you run each test, add what you saw and `yes` or `no` to the end of its row, each after a comma.

### 2. Each Tenant Alone

> **Note:**
>
> #### Tests T01 to T09
>
> The tests the earlier workshops already showed, now written down: each tenant's folder, cube and domain. Run them anyway: a results file with a gap is not proof.

1. As `emea_analyst`, `na_analyst` and `apac_analyst` in turn, select **Browse Files** and expand **Public > Tenants** (T01 to T03).
2. As each, create an Analysis Report on **SteelWheelsTenant: TenantSales** with **Territory** on **Rows** and **Sales** on **Measures** (T04 to T06).
3. As each, create an Interactive Report on **Tenant Orders** and drag **Territory** into it (T07 to T09).

> **Success:** Checkpoint: nine passes. Each tenant sees one folder under **Tenants**, one territory in the cube (EMEA 5,008,224, NA 3,852,061, APAC 1,281,706), and one territory in the domain.

### 3. The Edges

> **Note:**
>
> #### Tests T10, T11, T12 and T16
>
> The edge-case users, and `admin`, who builds the models but is in no tenant.

1. As `no_tenant`, create the Analysis Report on **SteelWheelsTenant: TenantSales** (T10).

> **Success:** Checkpoint: no rows. `no_tenant` holds no tenant role, so the processor wrote `NO_TENANT`.

2. As `two_tenants`, create the same report (T11), and then an Interactive Report on **Tenant Orders** with **Territory** dragged into it (T12).

> **Success:** Checkpoint: the Analysis Report shows no rows, and the Interactive Report shows two rows, `EMEA` and `NA`.

<div align="center">
<figure>
<img src="../_assets/images/lab09-t12.png" alt="An Interactive Report on Tenant Orders as two_tenants: the Territory column has two rows, EMEA and NA" width="800">
<figcaption>T12: the domain gives two_tenants both tenants</figcaption>
</figure>
</div>

3. As `admin`, create the Analysis Report on **SteelWheelsTenant: TenantSales** (T16).

> **Success:** Checkpoint: no rows, as in [A Dynamic Schema Processor per Tenant](../04-a-dynamic-schema-processor-per-tenant/guide.md).

Record all four. T11 and T12 are the same user in the two models, and they disagree.

> **Under the hood:**
>
> #### Two models, two rules for a user in two tenants
>
> The processor returns one tenant code or none, so `two_tenants` gets `NO_TENANT` and an empty cube. The metadata engine joins the formulas of every matching entry with `OR`, so the same user gets EMEA and NA from the domain. Neither is a bug: each is the documented behavior of its mechanism. They are different, and better the test plan shows you that than a customer.
>
> **Why it matters:** a platform owner has to choose one rule and make both models follow it. [Governing Shared Models](../10-governing-shared-models/guide.md) shows how.

The diagram from [Governing Shared Models](../10-governing-shared-models/guide.md) puts the two rules side by side:

<div align="center">
<figure>
<img src="../_assets/images/two-tenant-rules.png" alt="two_tenants holds the roles Tenant EMEA and Tenant NA. Through the cube, TenantSchemaProcessor needs exactly one Tenant role and with two writes NO_TENANT, so Analyzer shows no rows for T11: it fails closed, less data, never more. Through the domain, the role-based constraints join every matching entry with OR, TERRITORY = &quot;EMEA&quot; OR &quot;NA&quot;, so the Interactive Report shows EMEA and NA for T12, both tenants' rows, by design. Underneath: one rule, written down, both models made to follow it: exactly one tenant per user, or several seen in both; T11 and T12 stay in the plan" width="800">
<figcaption>One user in two tenants, two different answers</figcaption>
</figure>
</div>

Record T12 as a pass with a note, as the solution file does: it behaves as designed, and the design decision belongs to the platform owner.

### 4. The Other Doors

> **Note:**
>
> #### Tests T13, T14 and T15
>
> A tenant does not have to use the tenant models. Try the sample models the server ships with, and another tenant's report by its address.

1. As `emea_analyst`, select **Create New > Analysis Report** and select **SteelWheels: SteelWheelsSales**, the sample cube, and select **OK**. Drag **Territory** to **Rows** and **Sales** to **Measures** (T13).

> **Success:** Checkpoint: four territories with every tenant's sales: APAC 1,281,706, EMEA 5,008,224, Japan 503,958 and NA 3,852,061. This is a leak: record T13 as a fail.

<div align="center">
<figure>
<img src="../_assets/images/lab09-t13-leak.png" alt="Analyzer as emea_analyst, in the EMEA theme, on SteelWheelsSales: Territory on Rows and Sales on Measures, four rows, APAC 1,281,706, EMEA 5,008,224, Japan 503,958 and NA 3,852,061" width="800">
<figcaption>T13: the sample cube shows a tenant every territory</figcaption>
</figure>
</div>

2. As `emea_analyst`, select **Create New > Interactive Report** and look for the sample **Orders** model in **Select Data Source** (T14).

> **Success:** Checkpoint: **Select Data Source** lists **Tenant Orders** and nothing else: the sample Orders model is not offered to a tenant user. Record T14 as a pass. Had it been listed, the remedy is in [Governing Shared Models](../10-governing-shared-models/guide.md).

<div align="center">
<figure>
<img src="../_assets/images/lab09-two-tenants-ds.png" alt="Select Data Source for an Interactive Report as a tenant user: Tenant Orders is the only data source" width="734">
<figcaption>T14: only the tenant domain is offered</figcaption>
</figure>
</div>

Select **Cancel** to close the dialog.

3. As `na_analyst`, open the address of the EMEA report (T15):

```text
http://localhost:8080/pentaho/api/repos/:public:Tenants:EMEA:EMEA Sales by Territory.xanalyzer/viewer
```

Chrome turns the spaces into `%20` when you press `Enter`. Then read the end of the server's log in a terminal:

```bash
tail -n 20 /opt/pentaho/server/pentaho-server/logs/pentaho.log
```

> **Success:** Checkpoint: Chrome shows **This page isn't working** and `HTTP ERROR 500`. The end of `pentaho.log` says why: `Repository file [...] not found`. To a user without **Read**, the report does not exist at all, so its address tells them nothing. Record T15 as a pass.

<div align="center">
<figure>
<img src="../_assets/images/lab09-t15.png" alt="Chrome as na_analyst at localhost:8080/pentaho/api/repos/:public:Tenants:EMEA:EMEA%20Sales%20by%20Territory.xanalyzer/viewer: This page isn't working, localhost is currently unable to handle this request, HTTP ERROR 500" width="800">
<figcaption>T15: another tenant's report, refused</figcaption>
</figure>
</div>

As `admin`, the same address opens the report: the address is right, and only the permission stops `na_analyst`.

### 5. Close the Sample Cube

> **Note:**
>
> #### Give the Sample Schema an Administrator Role
>
> The sample Steel Wheels schema defines no Mondrian roles, so Mondrian applies no security to it and every user who can see the data source reads every row. Once a schema defines a role, the server's role mapper passes the user's Pentaho roles to Mondrian, and a user who matches none of the schema's roles is refused.

1. As `admin`, select **Manage Data Sources** on the **Home** perspective. Select **SteelWheels**, open the gear menu, and select **Export...**.

<div align="center">
<figure>
<img src="../_assets/images/lab09-gear-menu.png" alt="Manage Data Sources with SteelWheels selected and the gear menu open: Edit..., Delete, Export..., Import Analysis..., Import Metadata... and New Connection..." width="446">
<figcaption>Export and Edit are on the gear menu</figcaption>
</figure>
</div>

2. Chrome saves the schema straight to your `Downloads` folder as `SteelWheels.mondrian.xml`. Move it into this workshop's folder, and open it beside the role:

```bash
cd ~/Workshop-MT-Specialty/04-testing-and-governance/09-prove-isolation-with-test-users
mv ~/Downloads/SteelWheels.mondrian.xml steelwheels.mondrian.xml
gnome-text-editor steelwheels-admin-role.xml steelwheels.mondrian.xml &
```

3. On the `steelwheels-admin-role.xml` tab, select all of it (`Ctrl+A`) and copy it (`Ctrl+C`). On the `steelwheels.mondrian.xml` tab, press `Ctrl+End`, click at the very start of the last line, `</Schema>`, paste (`Ctrl+V`), and press `Enter`. Save the file (`Ctrl+S`). The end of the file reads:

```xml
  <Role name="Administrator">
    <SchemaGrant access="all">
    </SchemaGrant>
  </Role>
</Schema>
```

<div align="center">
<figure>
<img src="../_assets/images/lab09-role-pasted.png" alt="The Text Editor with steelwheels.mondrian.xml: the end of the cube, then Role name=&quot;Administrator&quot; with SchemaGrant access=&quot;all&quot;, just before the closing Schema tag" width="701">
<figcaption>The Administrator role, last in the schema</figcaption>
</figure>
</div>

4. In **Manage Data Sources**, select **SteelWheels**, open the gear menu and select **Edit...**. The **Import Analysis** dialog opens, with `SteelWheels.mondrian.xml` as the **Mondrian File** and `SampleData` in its **Parameters**.

<div align="center">
<figure>
<img src="../_assets/images/lab09-edit-ds.png" alt="The Import Analysis dialog for SteelWheels: Mondrian File SteelWheels.mondrian.xml, Manually enter data source parameter values chosen, Parameters DataSource SampleData and EnableXmla false, Save and Close" width="446">
<figcaption>Edit... reopens the import</figcaption>
</figure>
</div>

5. Select **...** beside **Mondrian File**. In the file dialog, go to this workshop's folder, select your edited `steelwheels.mondrian.xml`, and select **Open**. The field shows `C:\fakepath\steelwheels.mondrian.xml`, which is how Chrome hides a file's real folder. Check that `DataSource` is still `SampleData`, and select **Save**. The dialog closes without a message.

<div align="center">
<figure>
<img src="../_assets/images/lab09-edit-ds-file.png" alt="The Import Analysis dialog with Mondrian File C:\fakepath\steelwheels.mondrian.xml and the same two parameters" width="446">
<figcaption>The replacement schema, ready to save</figcaption>
</figure>
</div>

6. Select **Tools > Refresh > Mondrian Schema Cache**. The message reads `Mondrian schema cache flushed successfully.`: select **OK**.

<div align="center">
<figure>
<img src="../_assets/images/lab09-cache-flushed.png" alt="An Info message: Mondrian schema cache flushed successfully. with OK" width="338">
<figcaption>The cached schema is gone</figcaption>
</figure>
</div>

7. As `emea_analyst`, run T13 again; then sign in as `admin` and create the same report.

> **Success:** Checkpoint: **SteelWheels: SteelWheelsSales** is no longer in `emea_analyst`'s list of analysis data sources; as `admin`, the same report still shows all four territories. Record T13 as a pass.

<div align="center">
<figure>
<img src="../_assets/images/lab09-t13-after.png" alt="Select Data Source for an Analysis Report as emea_analyst: SampleData: Quadrant Analysis and SteelWheelsTenant: TenantSales, and no SteelWheels: SteelWheelsSales" width="559">
<figcaption>T13 after the fix: the sample cube is gone</figcaption>
</figure>
</div>

**SampleData: Quadrant Analysis**, the other sample cube, is still listed. It holds department budgets, not tenant data, and defines no roles either. A production platform removes the samples, or gives every one of them a role, the same way.

The sample users `suzy`, `pat` and `tiffany` lose the sample cube too, until the schema gives their roles a grant of their own.

> **Under the hood:**
>
> #### The One-to-One role mapper refuses a user with no matching role
>
> The Pentaho Server ships with the One-to-One role mapper on, in `pentahoObjects.spring.xml`. For a schema with roles, it hands Mondrian the user's Pentaho roles that the schema also defines; for `admin` that is `Administrator`, with access to everything. `emea_analyst` holds none of them, and with the mapper's default `failOnEmptyRoleList`, the connection fails instead of falling back to no security.
>
> **Why it matters:** a schema without roles is open to everyone who can list it. On a tenant platform, every schema that is not tenant-filtered needs at least an administrator role, the samples included, and the sample users who used to read it need a grant of their own.

Read the two panels from the top: on the left, the sample as it shipped, with no roles and so no security; on the right, the same schema with one role, where the mapper lets `admin` in and refuses `emea_analyst`. The bar underneath is the rule this part leaves you with.

<div align="center">
<figure>
<img src="../_assets/images/role-mapper.png" alt="Before, in red, T13 fails: SteelWheels: SteelWheelsSales, the sample schema with no &lt;Role&gt; at all, goes to Mondrian, and a schema with no roles gets no security, so any user who lists it, emea_analyst included, reads APAC, EMEA, Japan and NA, every tenant's sales: a leak. After, in green, T13 passes: the same schema plus &lt;Role name=&quot;Administrator&quot;&gt; with &lt;SchemaGrant access=&quot;all&quot;&gt; goes to the One-to-One role mapper, which passes the user's roles that the schema defines: admin has Administrator and sees four territories; emea_analyst matches no role and, with failOnEmptyRoleList, is refused, and the sample is not listed. Underneath: a schema without roles is open to everyone who can list it; every schema that is not tenant-filtered needs at least an administrator role, the samples included" width="800">
<figcaption>One role closes the sample cube</figcaption>
</figure>
</div>

### 6. The Results

> **Note:**
>
> #### Compare Your Results
>
> A finished plan has a result and a verdict on every row, and every fail either fixed and retested or explained.

1. Save `isolation-results.csv`, and compare it with `solution/isolation-results.csv` under **Lab Files**.

> **Success:** Checkpoint: 16 rows, every one a pass, T12 with a note, and T13 retested after the fix.

::::

## Lab Files

Click a file to download. Every file is also on disk in this workshop's folder, `~/Workshop-MT-Specialty/04-testing-and-governance/09-prove-isolation-with-test-users`.

The 16 tests, each with its user, what to open and the expected result:

[isolation-test-plan.csv](./files/isolation-test-plan.csv)

The Mondrian role that closes the sample cube to tenants, pasted in part 5:

[steelwheels-admin-role.xml](./files/steelwheels-admin-role.xml)

### Solution <!-- no-step -->

A finished results file, every test run and recorded. Compare it with your own.

Also on disk at `~/Workshop-MT-Specialty/04-testing-and-governance/09-prove-isolation-with-test-users/solution`.

[isolation-results.csv](./files/solution/isolation-results.csv)

---

> **Tip:** The plan is the platform's proof, and it has to be run again every time a model changes. Next, how to keep shared models in step as tenants come and go: [Governing Shared Models](../10-governing-shared-models/guide.md).
