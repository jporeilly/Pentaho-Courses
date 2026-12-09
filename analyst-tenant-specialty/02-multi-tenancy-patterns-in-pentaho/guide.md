# Multi-tenancy Patterns in Pentaho

<div class="pcm-intro">

A multi-tenant platform serves many customers or business units from one Pentaho Server, and each must see only what is theirs. Pentaho splits the problem into three parts: the data a tenant may query, the content a tenant may open, and the look a tenant sees. This page names the patterns for each part, and says which ones this course builds.

</div>

**What You'll Learn**

* **The three kinds of multi-tenancy** - data, content and user interface, and why each needs its own mechanism.
* **How a user is tied to a tenant** - a role, a session variable, or both.
* **Separate or shared data** - a database per tenant against striping one database by a tenant column.
* **The patterns this course builds** - and the ones it describes but leaves to developers.

:::: tabs

### 1. Three Kinds of Multi-tenancy

> **Note:**
>
> #### **Three Kinds of Multi-tenancy**
>
> Pentaho's documentation names three categories. They are independent: a platform can isolate data perfectly and still show one tenant's report titles to another, so a tenant is isolated only when all three are in place.

| Kind | What it separates | Where it lives | Where you build it |
| ---- | ----------------- | -------------- | -------- |
| Data multi-tenancy | The rows a tenant's queries return | The models: a Mondrian schema for Analyzer, a metadata domain for Interactive Reports | [A Dynamic Schema Processor per Tenant](../04-a-dynamic-schema-processor-per-tenant/guide.md), [Metadata Security Constraints by Tenant](../05-metadata-security-constraints-by-tenant/guide.md) |
| Content multi-tenancy | The folders, reports and dashboards a tenant can open | The repository's access control lists (ACLs) | [Folders, Roles and Permissions per Tenant](../07-folders-roles-and-permissions-per-tenant/guide.md) |
| User interface (UI) multi-tenancy | The colors, logo and name a tenant sees | User Console themes | [Tenant Branding](../08-tenant-branding/guide.md) |

<div align="center">
<figure>
<img src="../_assets/images/three-kinds.png" alt="The user emea_analyst, who holds the role Tenant EMEA, which the DSP can also take from a tenant session variable, feeds three panels. Data: the TenantSales cube, where the DSP writes EMEA into the schema's filters, and the TenantOrders domain, with a data constraint per tenant role. Content: the EMEA tenant folder, whose ACL gives Tenant EMEA Read and Write, while the NA and APAC folders are not listed. User interface: the theme tenantemea. A bar below: isolated only when all three are in place." width="800">
<figcaption>Three kinds of multi-tenancy: one tenant role drives the data, the content and the look, and a tenant is isolated only when all three are in place</figcaption>
</figure>
</div>

Read the diagram from the top. The user's tenant role, `Tenant EMEA`, is the one fact every mechanism reads; the cube's Dynamic Schema Processor (DSP) also accepts a `tenant` session variable. On the left, the DSP and the domain's constraints turn it into a row filter; in the middle, the folder's ACL names it, so the other tenants' folders are not listed at all; on the right, the theme carries the tenant's colors; in production, a session startup action sets it from the role. Leave any one panel out and the tenant can still see something of another's, which is what the bar underneath says.

Two things make any of them work: something about the user that names the tenant, and something in the data that can be filtered by it. In Steel Wheels the second is the `TERRITORY` column; the first is the subject of the next tab.

### 2. Tying a User to a Tenant

> **Note:**
>
> #### **Tying a User to a Tenant**
>
> Every pattern starts from the same question: which tenant does the signed-in user belong to? Pentaho can answer it from the user's roles, or from a value put on the user's session when they sign in.

| Method | How it works | Strength | Weakness |
| ------ | ------------ | -------- | -------- |
| A tenant role | Each user holds a role such as `Tenant EMEA`, from **Administration > Users & Roles** or from a directory group | Visible and auditable in one place; works for folders, cubes and domains alike | One role per tenant to create and keep in step |
| A session variable set by single sign-on | The sign-on filter puts a tenant ID on the session | One place sets the user, roles and tenant | Not set for scheduled content: the scheduler does not run the sign-on filter |
| A session variable set by a session startup action | An action runs when a session is created and puts the tenant ID on it | Also runs for the scheduler's sessions | Needs an action sequence, another technology to learn and maintain |

This course uses tenant roles, because the role is the one fact all three kinds of isolation can key on: folder permissions and role-based domain constraints name the role itself, and a startup action can choose the theme from it. The Dynamic Schema Processor you build also reads a `tenant` session variable, and checks it before the roles, so its cube keeps working on a platform that later adds single sign-on or a startup action.

### 3. Separate or Shared Data

> **Note:**
>
> #### **Separate or Shared Data**
>
> Tenants' rows can live in separate databases or schemas, one per tenant, or side by side in shared tables with a column that says whose each row is. Pentaho's documentation calls the second approach *striping*.

| Approach | Isolation | Cost as tenants grow | In Pentaho |
| -------- | --------- | -------------------- | ---------- |
| A database per tenant | Physical: a query cannot reach another tenant's rows | A connection and a published model per tenant, and a change to the model repeated for each | One analysis data source and one domain per tenant |
| Striping one database by a tenant column | Logical: every query must carry the tenant filter | One connection, one model; adding a tenant adds a role, not a model | A filter in the model, applied per user |

Steel Wheels is one database, so this course stripes it by `TERRITORY`. The risk of striping is a query that escapes the filter, which is why the course ends its isolation work by trying to make one escape, in [Prove Isolation with Test Users](../09-prove-isolation-with-test-users/guide.md).

### 4. Patterns per Model

> **Note:**
>
> #### **Patterns per Model**
>
> Analyzer reads Mondrian schemas and Interactive Reports reads metadata domains, so each kind of model has its own way to filter rows per tenant. Pick per model; most platforms use one of each.

| Model | Pattern | When to use it |
| ----- | ------- | -------------- |
| Mondrian schema | Mondrian roles with member grants, one role per tenant | A few tenants. The Schema Workbench (SW) Associate course's Mondrian Security workshop builds this |
| Mondrian schema | A Dynamic Schema Processor (DSP) that rewrites the schema per user | Many users share each tenant's view: one processed schema per tenant. This course builds it |
| Mondrian schema | A delegate role: a custom role class that decides access per member at run time | Each user has their own rules, so a schema per tenant would not be shared. Java developers' work; described in the documentation |
| Metadata domain | Role-based data constraints, one formula per tenant role | A known list of tenants. This course builds it |
| Metadata domain | A global constraint, one formula for everyone, using `USER()`, `ROLES()` or a session value | Tenants added often, or a tenant ID that is not a role |

For content, the repository's ACLs cover most needs; a rule such as "tenant, then role within the tenant" calls for a custom access voter, which a developer writes by implementing `IRepositoryAccessVoter`. For the look, each tenant gets a theme, chosen by the `pentaho-user-theme` session variable or by the user.

<div class="pcm-embed-card" data-href="https://docs.pentaho.com/pdia-admin/embed-and-extend-pentaho-functionality-cp/multi-tenancy" data-title="Multi-tenancy"></div>

::::

---

> **Tip:** Next, how a Dynamic Schema Processor and metadata constraints each give a tenant only its own rows: [Overview of Row-level Isolation](../03-overview-of-row-level-isolation/guide.md).
