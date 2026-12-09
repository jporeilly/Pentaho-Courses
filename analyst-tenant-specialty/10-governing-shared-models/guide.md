# Governing Shared Models

<div class="pcm-intro">

A shared model is cheaper than a model per tenant only while it stays correct for every tenant at once. Every publish, every new tenant and every new user is a chance to reopen a gap the test plan closed. This page sets out what a platform owner governs: what is shared and what is per tenant, how a tenant is added, how the cube and the domain are kept to the same rules, and what every change must be followed by.

</div>

**What You'll Learn**

* **What is shared and what is per tenant** - and which side a change lands on.
* **Onboarding a tenant** - the checklist, and why the cube needs no change and the domain does.
* **One rule for both models** - settling what a user in two tenants sees.
* **Change control** - the steps that follow every publish, and who may make them.

:::: tabs

### 1. Shared and Per Tenant

> **Note:**
>
> #### **Shared and Per Tenant**
>
> Most of the platform is shared, and that is the point. A change to a shared piece reaches every tenant at once, so shared pieces change only through the platform owner.

| Piece | Shared or per tenant | Changed by |
| ----- | -------------------- | ---------- |
| `SteelWheelsTenant.mondrian.xml`, with its `%TENANT%` filters | Shared | The platform owner, then re-import |
| `tenant-dsp.jar` | Shared | A developer, then a server restart |
| The data source's `DynamicSchemaProcessor` and `UseContentChecksum` parameters | Shared | The platform owner, after every import |
| The `TenantOrders` domain | Shared, with one constraint entry per tenant | The platform owner, then publish and refresh |
| The `Tenant <code>` role | Per tenant | **Administration > Users & Roles**, or a directory group |
| `Public > Tenants > <code>` and its ACL | Per tenant | The platform owner |
| The `tenant<code>` theme | Per tenant | The platform owner, then a server restart |
| Reports and dashboards in a tenant folder | Per tenant | The tenant's own users |

### 2. Onboarding a Tenant

> **Note:**
>
> #### **Onboarding a Tenant**
>
> Adding a tenant should be a checklist, done the same way every time, and finished by the test plan. The cube needs nothing: the processor reads any `Tenant <code>` role. The domain needs an entry, because its role-based constraints list the tenants by name.

| Step | Where | For a new tenant, Japan |
| ---- | ----- | ----------------------- |
| 1. Role | **Administration > Users & Roles** | `Tenant Japan` and `Tenant JAPAN` give the same result: the processor upper-cases the code to `JAPAN`, and the column holds `Japan`, so the cube shows Japan's users no rows |
| 2. Constraint entry | Metadata Editor, **Data Constraints**, then publish and **Tools > Refresh > Reporting Metadata** | `[...TERRITORY] = "Japan"` for the tenant's role |
| 3. Metadata Security | The model's **Metadata Security** | Add the tenant's role |
| 4. Folder | **Browse Files**, **Properties...**, **Share** | `Public > Tenants > Japan`, not inheriting |
| 5. Theme | Both `themes.xml` files | `tenantjapan` |
| 6. Tests | `isolation-test-plan.csv` | New rows for the tenant's user, and every old row run again |

The Japan row shows why a convention needs writing down: the processor upper-cases the code, so it only works for a tenant column whose values are upper case. Either fix the data, or change `clean` in the processor, and record which in the platform's design notes.

A domain that should need no change per tenant uses a **Global Constraint** instead of role-based entries: one formula for everyone, comparing the tenant column with a value from the user's session, as in the documentation's example:

```text
[BT_EMPLOYEES_EMPLOYEES].[BC_EMPLOYEES_OFFICECODE]="SESSION("officeCode")"
```

That moves the tenant's identity onto the session, where the processor already looks first. Something has to put the attribute there for each user, either single sign-on or a session startup action, and that is a developer's job: this course does not build it.

### 3. One Rule for Both Models

> **Note:**
>
> #### **One Rule for Both Models**
>
> The test plan showed `two_tenants` seeing nothing in the cube and both tenants' rows in the domain. A platform needs one rule, written down, and both models made to follow it.

<div align="center">
<figure>
<img src="../_assets/images/two-tenant-rules.png" alt="two_tenants holds the roles Tenant EMEA and Tenant NA. Through the cube, TenantSchemaProcessor needs exactly one Tenant role and with two writes NO_TENANT, so Analyzer shows no rows for T11: it fails closed, less data, never more. Through the domain, the role-based constraints join every matching entry with OR, TERRITORY = &quot;EMEA&quot; OR &quot;NA&quot;, so the Interactive Report shows EMEA and NA for T12, both tenants' rows, by design. Underneath: one rule, written down, both models made to follow it: exactly one tenant per user, or several seen in both; T11 and T12 stay in the plan" width="800">
<figcaption>One user in two tenants, two different answers</figcaption>
</figure>
</div>

Read the diagram from the user down: on the left, the cube's processor needs exactly one tenant role, so `two_tenants` gets no rows; on the right, the domain's constraints join every match with `OR`, so the same user gets EMEA and NA. The bar underneath is the decision this section asks for.

| Rule | The cube | The domain |
| ---- | -------- | ---------- |
| A user is in exactly one tenant | As built: the processor returns `NO_TENANT` | Add a check to user administration, or a test: `two_tenants` must not exist. The domain's `OR` never comes into play |
| A user may be in several tenants and sees all of them | Change the processor to write an `IN` list, and the filters to `IN (%TENANT%)` | As built |

> **Under the hood:**
>
> #### Why the two models disagree
>
> The processor replaces one placeholder with one string, so it can only write one tenant code: with two roles it refuses to choose, and writes `NO_TENANT`. The metadata engine works on a list instead: it collects the formula of every entry that names the user or one of their roles, and joins them with `OR`.
>
> **Why it matters:** neither answer is a bug, so no error points you at the difference. Only a test with a user in two tenants, T11 and T12, shows it.

Most platforms choose the first rule, because it fails closed: a mistake in user administration shows less data, never more. Whichever you choose, keep T11 and T12 in the test plan, with the expected results the rule gives.

### 4. Change Control

> **Note:**
>
> #### **Change Control**
>
> The most common way to break a shared model is not an attack but a routine publish. Importing or publishing a schema again replaces its data source's parameters, so the processor silently stops running: Mondrian sends `'%TENANT%'` to the database as it is, no row holds it, and every tenant's reports come back empty. The placeholder fails closed, but nothing warns you.

After every change to a shared model, the platform owner:

1. Publishes or imports it.
2. For a cube, opens the data source with **Edit...** in **Manage Data Sources**, checks that the **Parameters** list still shows `DynamicSchemaProcessor` and `UseContentChecksum`, and adds them again if not, before selecting **Save**.
3. Selects **Tools > Refresh > Mondrian Schema Cache** for a cube, or **Tools > Refresh > Reporting Metadata** for a domain.
4. Runs the whole test plan, and keeps the results with the change.

> **Under the hood:**
>
> #### The parameters belong to the data source, not to the schema file
>
> `DynamicSchemaProcessor` and `UseContentChecksum` are stored with the analysis data source, beside its `DataSource` name, not in `SteelWheelsTenant.mondrian.xml`. An import writes the data source again from the import dialog's fields, which name only the database connection, so whatever was added with **Edit...** is gone. Mondrian then never calls the processor, and the schema's `'%TENANT%'` reaches the database as it is.
>
> **Why it matters:** source control can keep the schema file, but not the parameters: only step 2, after every publish, puts them back. The failure is silent and fails closed: tenants see empty reports, and nothing in the User Console says why.

Read the diagram from the publish at the top: the left panel is what happens when the steps above are skipped, and the right panel is the steps themselves.

<div align="center">
<figure>
<img src="../_assets/images/change-control.png" alt="1, publish or import the shared model: the data source's parameters are replaced by the import's own. On the left, in red, skip the checks, and nothing warns you: the parameters are gone, no DynamicSchemaProcessor and no UseContentChecksum; the processor is not called, and Mondrian sends '%TENANT%' to the database as it is; every report comes back empty, because no row holds '%TENANT%', and every tenant's cube is broken. On the right, in green, the platform owner's steps after every publish: 2, Edit... the data source, check both processor parameters are listed, add them, then Save; 3, refresh the cache, Mondrian Schema Cache for a cube, Reporting Metadata for a domain; 4, run the whole test plan, and keep the results with the change" width="800">
<figcaption>After every publish</figcaption>
</figure>
</div>

Four habits keep the platform governable:

* **Keep the model files in source control**: the schema, the exported domain, the processor's source and the test plan. The repository holds the published copy; source control holds the history.
* **Keep cross-tenant permissions with the platform owner**: **Publish Content**, **Manage Data Sources**, **Administer Security** and **Execute Schedules**, as in [Overview of Content and Access](../06-overview-of-content-and-access/guide.md).
* **Reserve the `Tenant ` prefix** for tenant roles, and say so wherever roles are created.
* **Close or remove what is not tenant-aware**: the sample cubes and domains, with an administrator role or Metadata Security limited to administrators, or by deleting them from the platform.

### 5. Cost as Tenants Grow

> **Note:**
>
> #### **Cost as Tenants Grow**
>
> With `UseContentChecksum`, Mondrian keeps one processed schema per tenant, each with its own member and cell caches. That is what keeps tenants apart, and it is also memory that grows with the number of tenants.

| Situation | Pattern |
| --------- | ------- |
| Tens of tenants, many users each | A Dynamic Schema Processor, as built: each cached schema is shared by a tenant's users |
| Each user has rules of their own | A delegate role, which decides access per member at run time on one shared schema; Java work, described in the documentation |
| Hundreds of tenants with little data each | Measure the memory first; consider grouping small tenants on a second server |

<div class="pcm-embed-card" data-href="https://docs.pentaho.com/pdia-admin/embed-and-extend-pentaho-functionality-cp/multi-tenancy/analyzer-data-multi-tenancy-multi-tenancy" data-title="Analyzer data multi-tenancy"></div>

::::

---

> **Tip:** Next, the capstone: three tenants on one platform, built from your own brief and proven with your own test plan: [Capstone: Three Tenants, One Platform](../11-capstone-three-tenants-one-platform/guide.md).
