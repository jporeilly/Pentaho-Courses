# Overview of Row-level Isolation

<div class="pcm-intro">

Row-level isolation gives each tenant only its own rows from models that every tenant shares. In this module you filter the Steel Wheels cube with a Dynamic Schema Processor that rewrites the schema for each tenant, and the Steel Wheels orders domain with one metadata constraint per tenant role. Both filters live in the model, so every report built on it is filtered without the report author doing anything.

</div>

**What You'll Learn**

* **Where a tenant filter must go** - on the facts as well as the dimension, or the totals give the game away.
* **How a Dynamic Schema Processor works** - a class that edits the schema text for each user before Mondrian reads it.
* **How metadata constraints work** - a formula per role that the metadata engine turns into a `WHERE` clause.
* **How the two differ** - what each does with a user in no tenant, or in two.

:::: tabs

### 1. Where the Filter Goes

> **Note:**
>
> #### **Where the Filter Goes**
>
> A tenant filter that only hides dimension members is not isolation. The All member, a grand total, and any query that does not use the filtered dimension still add up every tenant's facts.

| Filter on | An EMEA analyst sees on Territory | The grand total | Isolated |
| --------- | --------------------------------- | --------------- | -------- |
| The dimension table only | EMEA | Every territory's sales, 10,645,949.18 | No |
| The fact table only | EMEA with sales, and every other territory still offered in filter and prompt lists | 5,008,224.32 | No: the other tenants' names and customers leak |
| Both | EMEA | 5,008,224.32 | Yes |

<div align="center">
<figure>
<img src="../_assets/images/filter-placement.png" alt="Three panels for an EMEA analyst. Dimension only: CUSTOMER_W_TER filtered, ORDERFACT not; Territory shows EMEA only, the grand total is 10,645,949.18, every territory, and the grand total leaks. Fact only: ORDERFACT filtered by a subquery, CUSTOMER_W_TER not; Territory shows EMEA with sales and every other territory in filter and prompt lists; total 5,008,224.32; names and customers leak. Both: both tables filtered, EMEA only, 5,008,224.32, isolated." width="800">
<figcaption>Where the filter goes: only a filter on both the customer table and the fact table keeps EMEA's analyst to EMEA's rows and EMEA's names</figcaption>
</figure>
</div>

Read each panel from the top down: the two tables, teal where the tenant filter sits and gray where it does not, then what the EMEA analyst sees on **Territory**, the grand total, and the verdict. With the dimension table alone filtered, Territory looks right but the total is every territory's. With the fact table alone filtered, the total is right but the other territories still appear in filter and prompt lists. Only the third panel, with a filter on both, is isolated. The bar underneath is the next paragraph's point: `ORDERFACT` is filtered through a subquery on `CUSTOMER_W_TER`.

The Steel Wheels fact table, `ORDERFACT`, has no territory column, only `CUSTOMERNUMBER`. Its filter therefore keeps the orders whose customer is in the tenant's territory, with a subquery on `CUSTOMER_W_TER`. The metadata engine does the same work for you: a constraint on a customer column joins the customer table into every query it filters.

### 2. How a Dynamic Schema Processor Works

> **Note:**
>
> #### **How a Dynamic Schema Processor Works**
>
> A Dynamic Schema Processor (DSP) is a Java class, named on an analysis data source, that Mondrian calls with the schema's text before it parses it. The class can read the user's session and roles, and return a changed schema.

| Step | What happens |
| ---- | ------------ |
| 1 | The schema is published with a placeholder where the tenant belongs: `"TERRITORY" = '%TENANT%'` in a table's SQL filter |
| 2 | A user opens Analyzer on the data source. Its `DynamicSchemaProcessor` parameter names the class |
| 3 | Mondrian passes the schema text to the class, which finds the user's tenant and replaces `%TENANT%` with `EMEA` |
| 4 | Mondrian parses the result as an ordinary schema and adds each table's filter to the `WHERE` clause of every SQL query on that table |
| 5 | With `UseContentChecksum=true`, Mondrian caches the processed schema under a checksum of its text, so each tenant gets one cached schema, shared by all its users |

<div align="center">
<figure>
<img src="../_assets/images/dsp-sequence.png" alt="A sequence across Analyzer as emea_analyst, the SteelWheelsTenant data source, Mondrian and TenantSchemaProcessor. 1, the published schema holds TERRITORY = '%TENANT%'. 2, Analyzer opens TenantSales; the DynamicSchemaProcessor parameter names the class. 3, Mondrian passes the schema text to the processor, which reads the tenant session variable or the one tenant role; '%TENANT%' becomes 'EMEA'. 4, Mondrian puts each filter in every query. 5, one cached schema per tenant. EMEA's rows come back." width="800">
<figcaption>How a Dynamic Schema Processor works: the class edits the schema text for each user, and Mondrian filters every query with the result</figcaption>
</figure>
</div>

The numbers in the diagram are the table's steps. The data source holds both the schema with its placeholder and the `DynamicSchemaProcessor` parameter; the processor, on the right, never queries anything; it only hands Mondrian back the text with `EMEA` in place of `%TENANT%`. Steps 4 and 5 happen inside Mondrian, and the first bar shows what step 4 means for the database: every query on the customer table carries the tenant's filter. The second bar is the processor's answer when it cannot name one tenant: `NO_TENANT`, a code no row has.

The class you build extends Mondrian's `FilterDynamicSchemaProcessor` and implements `mondrian.spi.DynamicSchemaProcessor` through it. It is about forty lines: most of the work is deciding what to do when the tenant is not clear.

<div class="pcm-embed-card" data-href="https://docs.pentaho.com/pdia-admin/embed-and-extend-pentaho-functionality-cp/multi-tenancy/analyzer-data-multi-tenancy-multi-tenancy" data-title="Analyzer data multi-tenancy"></div>

### 3. How Metadata Constraints Work

> **Note:**
>
> #### **How Metadata Constraints Work**
>
> A metadata domain carries its row filter as a **Data Constraints** property on the business model. The metadata engine reads it for the signed-in user before it writes any SQL, so Interactive Reports, Report Designer and dashboards built on the domain are all filtered.

| Mode | The formula | Who it fits |
| ---- | ----------- | ----------- |
| **Role Based Constraints** | One entry per role or user: `[BT_CUSTOMER_W_TER_CUSTOMER_W_TER.BC_CUSTOMER_W_TER_TERRITORY] = "EMEA"` for `Tenant EMEA` | A known list of tenants, one role each |
| **Global Constraint** | One formula for everyone, which can call `USER()`, `ROLES()` and a session value | A tenant ID that is not a role, or tenants added faster than the model is edited |

Three rules of role-based constraints shape the workshop:

* A user who matches several entries gets their formulas joined with `OR`.
* A user who matches no entry gets no rows at all. There is no administrator bypass, so `admin` needs an entry, `TRUE()`, to see every row.
* The constraint is read from the business model only; one set on a business table or column is ignored.

The Metadata Editor (ME) Associate course's Row-Level Security workshop built one constraint for one role. Here you build one per tenant on a model renamed for the tenants, and keep it in step with the cube.

<div class="pcm-embed-card" data-href="https://docs.pentaho.com/pdia-admin/embed-and-extend-pentaho-functionality-cp/multi-tenancy/pentaho-metadata-security" data-title="Pentaho metadata security"></div>

### 4. How the Two Differ

> **Note:**
>
> #### **How the Two Differ**
>
> The cube and the domain describe the same tenants, but their filters are written in different places and behave differently at the edges. A platform owner has to know both behaviors, and decide whether they are acceptable.

| Case | The cube, through the DSP | The domain, through role-based constraints |
| ---- | ------------------------- | ------------------------------------------ |
| A user in one tenant | That tenant's rows | That tenant's rows |
| A user in no tenant | No rows: the DSP writes `NO_TENANT` | No rows: no entry matches |
| A user in two tenants | No rows: the DSP refuses to guess | Both tenants' rows: the entries are joined with `OR` |
| `admin` | No rows: `admin` is in no tenant, and uses the unfiltered Steel Wheels cube | Every row, through its `TRUE()` entry |
| A new tenant | A new role; no change to the schema or the class | A new role, and a new entry in the model, published again |

[Prove Isolation with Test Users](../09-prove-isolation-with-test-users/guide.md) shows the two-tenant difference with a test user, and [Governing Shared Models](../10-governing-shared-models/guide.md) discusses how to bring the two into line.

::::

---

> **Tip:** Next, you build the Dynamic Schema Processor, import a tenant-aware copy of the Steel Wheels cube, and sign in as each tenant: [A Dynamic Schema Processor per Tenant](../04-a-dynamic-schema-processor-per-tenant/guide.md).
