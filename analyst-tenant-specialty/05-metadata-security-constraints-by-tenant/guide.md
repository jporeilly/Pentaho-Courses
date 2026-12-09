# Metadata Security Constraints by Tenant

> **Warning:**
>
> #### Workshop - Metadata Security Constraints by Tenant
>
> Give the orders domain that Interactive Reports reads the same isolation as the cube: one business model for every tenant, and a row constraint per tenant role, so each tenant's reports return only its own customers.
>
> **What you'll do**
>
> * Connect the Metadata Editor to the Pentaho Server's users and roles.
> * Start from the secured OrderStarCustomer domain, and rename its model `Tenant Orders`.
> * Let the three tenant roles read the model, in place of Power User.
> * Write one role-based data constraint per tenant, and keep `admin`'s `TRUE()`.
> * Publish the domain as `TenantOrders`, and test it as each tenant.
>
> **Prerequisites:** [A Dynamic Schema Processor per Tenant](../04-a-dynamic-schema-processor-per-tenant/guide.md), for the tenant roles and users. The Metadata Editor (ME) Associate course's Row-Level Security workshop is helpful background: this workshop starts from its finished domain.
>
> **Estimated time:** 45 minutes

---

> **Note:**
>
> #### Metadata Security Constraints by Tenant
>
> The starting domain, `OrderStarCustomer-security.xmi`, already has categories that inherit their security from the model, a **Credit Limit** column only `admin` may see, and a constraint for one role. You replace that role with the three tenants. This workshop's folder is `~/Workshop-MT-Specialty/02-row-level-isolation/05-metadata-security-constraints-by-tenant`.

:::: tabs

### 1. Open the Domain

> **Note:**
>
> #### Connect to the Security Service and Import the Domain
>
> The Metadata Editor lists users and roles in its security dialogs by asking the Pentaho Server for them. Connect it first, so the tenant roles you created in the last workshop are offered.

1. Make sure the Pentaho Server is running, then start the Metadata Editor from a terminal. The `&` gives the terminal back while the editor runs:

```bash
cd /opt/pentaho/design-tools/metadata-editor
./metadata-editor.sh &
```

<div align="center">
<figure>
<img src="../_assets/images/lab05-start-me.png" alt="A terminal in /opt/pentaho/design-tools/metadata-editor: ./metadata-editor.sh &amp; starts the editor, which prints the Java it found, /opt/pentaho/java" width="800">
<figcaption>Start the Metadata Editor</figcaption>
</figure>
</div>

2. Select **Tools > Security**, and on the **Service** tab set:

| Setting | Value |
| ------- | ----- |
| **Service URL** | `http://localhost:8080/pentaho/api/userrolelist` |
| **Detail Type** | `All` |
| **Username** | `admin` |
| **Password** | `password` |

<div align="center">
<figure>
<img src="../_assets/images/lab05-security-service.png" alt="The Security Service dialog, Service tab: Service URL http://localhost:8080/pentaho/api/userrolelist, Detail Type All, Username admin, the password, and the Test button" width="800">
<figcaption>Point the editor at the server's users and roles</figcaption>
</figure>
</div>

3. Select **Test**.

> **Success:** Checkpoint: the **XML** dialog lists the users `emea_analyst`, `na_analyst` and `apac_analyst`, and the roles `Tenant EMEA`, `Tenant NA` and `Tenant APAC`, with the sample users and roles.

<div align="center">
<figure>
<img src="../_assets/images/lab05-security-test.png" alt="The XML returned by the server: users admin, apac_analyst, bob, emea_analyst, na_analyst, pat, suzy, tiffany, and roles including Tenant APAC, Tenant EMEA and Tenant NA" width="565">
<figcaption>The tenant roles, as the editor sees them</figcaption>
</figure>
</div>

4. Select **OK** to close the **XML** dialog, then **OK** to close **Security Service**.
5. Select **File > Import from XMI File** (`Ctrl+I`). When the editor warns that the domain has changed and asks whether to open a new file, select **Yes**: the change is only the empty domain it started with. Open `OrderStarCustomer-security.xmi` from this workshop's folder. When **Enter a name for this model** asks, enter `TenantOrders` and select **OK**: this names the domain, which you publish under that name in part 4. The business model keeps its own name until part 2.

<div align="center">
<figure>
<img src="../_assets/images/lab05-warning.png" alt="A warning: This domain has changed. Are you sure you want to open a new file? with No and Yes" width="385">
<figcaption>Yes: the domain it replaces is empty</figcaption>
</figure>
</div>
<div align="center">
<figure>
<img src="../_assets/images/lab05-save-model.png" alt="A small dialog, Enter a name for this model, with TenantOrders typed, and OK and Cancel" width="198">
<figcaption>Name the domain TenantOrders</figcaption>
</figure>
</div>

> **Success:** Checkpoint: the tree shows the business model **OrderStarCustomer (hsqldb:sampledata)**, with the **Orders**, **Customers**, **Products** and **Time** categories under **Business View**.

<div align="center">
<figure>
<img src="../_assets/images/lab05-tree.png" alt="The Metadata Editor tree: Connections, then Business Models, OrderStarCustomer (hsqldb:sampledata), with Business Tables, Relationships and Business View, which holds Orders, Customers, Products and Time" width="800">
<figcaption>The imported domain</figcaption>
</figure>
</div>

### 2. Model Access per Tenant

> **Note:**
>
> #### Rename the Model and Give It to the Tenants
>
> **Metadata Security** on the model decides who may see it at all. The categories inherit it, so one change on the model reaches all four.

1. Right-click **OrderStarCustomer (hsqldb:sampledata)** and select **Edit**.

<div align="center">
<figure>
<img src="../_assets/images/lab05-model-properties.png" alt="Business Model Properties: General with Name, Description, Metadata Security and Data Constraints; the Name is OrderStarCustomer, and Metadata Security's Selected Users/Groups holds Power User, with a green plus and a red remove icon above it" width="800">
<figcaption>The model as it starts: Power User reads it</figcaption>
</figure>
</div>

2. In **Business Model Properties**, select **General > Name** and set the name to `Tenant Orders`. This is the name tenants see in the list of data sources.
3. Select **General > Metadata Security**. Under **Selected Users/Groups**, select **Power User** and select the red icon beside the green plus, **Remove All Permissions From Selected Users/Groups**. Select **OK** when the editor asks you to confirm.

4. Select **Add New Users/Groups**, the green plus icon. Select **Tenant APAC**, **Tenant EMEA** and **Tenant NA** under **Available Users/Roles**, select the right arrow, and select **OK**.

<div align="center">
<figure>
<img src="../_assets/images/lab05-add-permissions.png" alt="The Add permissions dialog: Available Users/Roles lists the roles and users, and Assigned Users/Roles holds Tenant APAC, Tenant EMEA and Tenant NA, with Cancel and OK" width="524">
<figcaption>Give the model to the three tenants</figcaption>
</figure>
</div>

> **Success:** Checkpoint: **Selected Users/Groups** lists the three tenant roles and nothing else.

<div align="center">
<figure>
<img src="../_assets/images/lab05-metadata-security.png" alt="Business Model Properties: Name Tenant Orders, and Metadata Security's Selected Users/Groups lists Tenant APAC, Tenant EMEA and Tenant NA" width="800">
<figcaption>The model renamed and given to the tenants</figcaption>
</figure>
</div>

Keep the dialog open for the next part.

### 3. One Constraint per Tenant

> **Note:**
>
> #### Role-Based Data Constraints
>
> The constraint is a property of the business model. In **Role Based Constraints** mode each role gets its own formula, and the engine adds the formula for the signed-in user's role to every query's `WHERE` clause.

1. Select **General > Data Constraints**. **Role Based Constraints** is selected, with two entries: **Power User** and **admin**.
2. Select the **Power User** entry and select **Remove**, the red icon above the role-based list. Keep the **admin** entry, `TRUE()`.
3. Add an entry: select **Add**, the green plus icon above the role-based list. In **Add Constraint**, select the role **Tenant EMEA**, enter this **Constraint Formula**, and select **OK**:

```text
[BT_CUSTOMER_W_TER_CUSTOMER_W_TER.BC_CUSTOMER_W_TER_TERRITORY] = "EMEA"
```

<div align="center">
<figure>
<img src="../_assets/images/lab05-add-constraint.png" alt="The Add Constraint dialog: Tenant EMEA selected in the Role list, and the Constraint Formula [BT_CUSTOMER_W_TER_CUSTOMER_W_TER.BC_CUSTOMER_W_TER_TERRITORY] = &quot;EMEA&quot;" width="570">
<figcaption>One tenant, one formula</figcaption>
</figure>
</div>

4. Add the entries for **Tenant NA** and **Tenant APAC** the same way, with `"NA"` and `"APAC"` in place of `"EMEA"`. The **Role** list leaves out the roles that already have an entry, so the list is shorter each time: check the role you select. The three formulas are in `tenant-constraints.txt`, under **Lab Files**, ready to copy.
5. Select **OK**, and save the domain (`Ctrl+S`).

> **Success:** Checkpoint: the model's **Data Constraints** hold four entries: **Tenant EMEA**, **Tenant NA** and **Tenant APAC** with their territory formulas, and **admin** with `TRUE()`.

<div align="center">
<figure>
<img src="../_assets/images/lab05-data-constraints.png" alt="Business Model Properties, Data Constraints: Role Based Constraints selected, listing Tenant APAC and Tenant EMEA with their BC_CUSTOMER_W_TER_TERRITORY formulas, and more entries below" width="800">
<figcaption>One constraint per tenant</figcaption>
</figure>
</div>

The list scrolls; these are its four entries:

| Role | Constraint Formula |
| ---- | ------------------ |
| **Tenant APAC** | `[BT_CUSTOMER_W_TER_CUSTOMER_W_TER.BC_CUSTOMER_W_TER_TERRITORY] = "APAC"` |
| **Tenant EMEA** | `[BT_CUSTOMER_W_TER_CUSTOMER_W_TER.BC_CUSTOMER_W_TER_TERRITORY] = "EMEA"` |
| **Tenant NA** | `[BT_CUSTOMER_W_TER_CUSTOMER_W_TER.BC_CUSTOMER_W_TER_TERRITORY] = "NA"` |
| **admin** | `TRUE()` |

The formulas name the business column by its business table ID and column ID, the IDs the domain was built with.

> **Under the hood:**
>
> #### The engine picks the formula for the user's roles
>
> Before it writes any SQL, the metadata engine asks for the business model's constraint for the signed-in user. It collects the formula of every entry that names the user or one of the user's roles, joins them with `OR`, and translates the result into the `WHERE` clause: for `Tenant EMEA`, `TERRITORY = 'EMEA'`, with `CUSTOMER_W_TER` joined into the query when it was not already there. A user with no matching entry gets `FALSE()`, and no rows.
>
> **Why it matters:** the filter is in the model, not in any report. A tenant who builds a new report, or opens one built for another tenant, still gets only their own rows.

The model still restricts **Credit Limit** to `admin`, from the starting domain. Tenants never see the column, which is what you want for a figure the platform owner sets.

Read the diagram from the users down: each user's roles are matched against the entries, and what they get depends on how many match. One match is a tenant's rows; two are joined with `OR`, which is what `two_tenants` meets in [Prove Isolation with Test Users](../09-prove-isolation-with-test-users/guide.md); none is no rows at all.

<div align="center">
<figure>
<img src="../_assets/images/constraint-resolution.png" alt="Three users, emea_analyst with the role Tenant EMEA, two_tenants with Tenant EMEA and Tenant NA, and no_tenant with Portal Users, meet Tenant Orders' Data Constraints, the Role Based Constraints of the business model: Tenant EMEA [...TERRITORY] = &quot;EMEA&quot;, Tenant NA &quot;NA&quot;, Tenant APAC &quot;APAC&quot;, and admin TRUE(). One entry matches: EMEA's rows, WHERE TERRITORY = 'EMEA', with CUSTOMER_W_TER joined in. Two entries match: EMEA's and NA's rows, the two formulas joined with OR. No entry matches: no rows, and there is no bypass. Underneath: the filter is in the model, so every report on it is filtered; admin keeps TRUE() to see every row, and an entry on a business table or column is ignored" width="800">
<figcaption>Every matching entry, joined with OR</figcaption>
</figure>
</div>

### 4. Publish and Test

> **Note:**
>
> #### Publish TenantOrders and Sign In as Each Tenant
>
> The server caches published domains. After the publish, refresh its reporting metadata, or the reports keep using the old model.

1. Select **File > Publish To Server**. The editor fills in **Web Publish URL** and **Domain Name**; check them, and set **Server Userid** and **Server Password**:

| Setting | Value |
| ------- | ----- |
| **Web Publish URL** | `http://localhost:8080/pentaho/plugin/data-access/api/metadata/import` |
| **Server Userid** | `admin` |
| **Server Password** | `password` |
| **Domain Name** | `TenantOrders` |

<div align="center">
<figure>
<img src="../_assets/images/lab05-publish.png" alt="Publish Information: Web Publish URL http://localhost:8080/pentaho/plugin/data-access/api/metadata/import, Server Userid admin, the password, and Domain Name TenantOrders" width="727">
<figcaption>Publish the domain as TenantOrders</figcaption>
</figure>
</div>

2. Select **OK**.

> **Success:** Checkpoint: a message reads `File - TenantOrders: Successfully saved to the server`.

<div align="center">
<figure>
<img src="../_assets/images/lab05-publish-ok.png" alt="A message: File - TenantOrders: Successfully saved to the server, with OK" width="433">
<figcaption>Published</figcaption>
</figure>
</div>

3. In the User Console, sign in as `admin` and select **Tools > Refresh > Reporting Metadata**, then **OK**.
4. Select **Create New > Interactive Report**. The first time, Interactive Reports shows a page of tips: select **Get Started**. In **Select Data Source**, select **Tenant Orders** and select **OK**.
5. On the **Data** tab, double-click **Territory** under **Customers**.

> **Success:** Checkpoint: as `admin`, **Territory** shows five rows: `APAC`, `EMEA`, `Japan`, `NA` and an empty one for the customers with no territory.

<div align="center">
<figure>
<img src="../_assets/images/lab05-report-admin.png" alt="An Interactive Report on Tenant Orders as admin: the Territory column lists APAC, EMEA, Japan and NA below an empty first row, and Customers in the field list includes Credit Limit" width="800">
<figcaption>admin sees every territory</figcaption>
</figure>
</div>

6. Close the report without saving. Sign out, sign in as `emea_analyst`, and create the same report (select **Get Started** if the tips page opens).

> **Success:** Checkpoint: as `emea_analyst`, **Tenant Orders** is in the list of data sources, **Customers** has no **Credit Limit**, and **Territory** shows one row: `EMEA`.

<div align="center">
<figure>
<img src="../_assets/images/lab05-emea-datasources.png" alt="Select Data Source as emea_analyst: Tenant Orders is the only data source listed" width="733">
<figcaption>The tenant's only domain</figcaption>
</figure>
</div>
<div align="center">
<figure>
<img src="../_assets/images/lab05-report-emea_analyst.png" alt="An Interactive Report on Tenant Orders as emea_analyst: the Territory column has one row, EMEA" width="800">
<figcaption>EMEA sees EMEA</figcaption>
</figure>
</div>

7. Repeat step 6 as `na_analyst` and as `apac_analyst`.

> **Success:** Checkpoint: `na_analyst` sees one row, `NA`, and `apac_analyst` one row, `APAC`.

<div align="center">
<figure>
<img src="../_assets/images/lab05-report-na_analyst.png" alt="An Interactive Report on Tenant Orders as na_analyst: one Territory row, NA" width="800">
<figcaption>NA sees NA</figcaption>
</figure>
</div>
<div align="center">
<figure>
<img src="../_assets/images/lab05-report-apac_analyst.png" alt="An Interactive Report on Tenant Orders as apac_analyst: one Territory row, APAC" width="800">
<figcaption>APAC sees APAC</figcaption>
</figure>
</div>

::::

## Troubleshooting <!-- no-step -->

<details>

<summary>A tenant user does not see Tenant Orders in the list of data sources</summary>

The model's **Metadata Security** does not list the user's tenant role, or a category still overrides it with an empty list. Check both, publish again, and select **Tools > Refresh > Reporting Metadata** as `admin`.

</details>

<details>

<summary>A tenant user sees Tenant Orders but no rows</summary>

No constraint entry matches the user's role. Check that each entry names the role exactly, `Tenant EMEA` with one space, and that the formula's territory is in capitals and quotes.

</details>

## Lab Files

Click a file to download. Every file is also on disk in this workshop's folder, `~/Workshop-MT-Specialty/02-row-level-isolation/05-metadata-security-constraints-by-tenant`: load a domain into the Metadata Editor with **File > Import from XMI File**.

The starting domain, the finished domain of the ME Associate course's Row-Level Security workshop:

[OrderStarCustomer-security.xmi](./files/OrderStarCustomer-security.xmi)

The model's Metadata Security and the three tenant constraints, ready to copy:

[tenant-constraints.txt](./files/tenant-constraints.txt)

### Solution <!-- no-step -->

The finished domain: the model renamed **Tenant Orders**, readable by the three tenant roles, with one constraint per tenant and `admin`'s `TRUE()`. Import it into the Metadata Editor (**File > Import from XMI File**) to compare it with your own, or publish it as `TenantOrders` to see the expected result.

Also on disk at `~/Workshop-MT-Specialty/02-row-level-isolation/05-metadata-security-constraints-by-tenant/solution`.

[TenantOrders.xmi](./files/solution/TenantOrders.xmi)

---

> **Tip:** Rows are isolated in both models. Next, the module on content and access: folders, permissions and each tenant's own look: [Overview of Content and Access](../06-overview-of-content-and-access/guide.md).
