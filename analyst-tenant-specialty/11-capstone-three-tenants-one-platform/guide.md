# Capstone: Three Tenants, One Platform

> **Capstone Project — bring it all together.**

You're the platform owner for Steel Wheels' new partner portal. Three
regional distributors, one per territory, are to get self-service
analytics on the Steel Wheels data from next quarter, on one Pentaho
Server. Each has a manager who reads reports and an analyst who builds
them, each must see only its own customers and orders, and each has
asked for the portal in its own colors. Before the first partner signs
in, the portal's security review wants your design and your proof.

This capstone exercises every module of the course: row-level
isolation, content and access, and testing and governance.

> **Objectives:**
>
> - Build one shared cube and one shared domain for the three partners, each partner seeing only its own territory.
> - Give each partner its own folder, two roles with different rights, and its own User Console theme.
> - Prove the isolation with a test plan of your own, run as users at the edges as well as the partners' own.
> - Write down the platform's rules, so the next tenant is a checklist, not a project.
> - Produce something portfolio-worthy ("I built this for my Specialty course accreditation").
>
> **Estimated time:** 3 to 4 hours for a clean, tested and documented build.

---

## Inputs

There is nothing new to download. Every input is already on your
Pentaho Server or in the course's workshop folders:

| Source | What it is | Where you use it |
| ------ | ---------- | ---------------- |
| **SampleData** | The server's connection to the Steel Wheels sample database | The cube and the domain |
| `tenant-dsp.jar` | The Dynamic Schema Processor from [A Dynamic Schema Processor per Tenant](../04-a-dynamic-schema-processor-per-tenant/guide.md), already in `WEB-INF/lib` | The cube |
| The Steel Wheels sample schema | Exported from **Manage Data Sources** | A starting point for your own schema |
| `OrderStarCustomer-security.xmi` | The domain [Metadata Security Constraints by Tenant](../05-metadata-security-constraints-by-tenant/guide.md) started from | A starting point for your own domain |
| `new-tenant-theme.sh` and the tenant CSS files | From [Tenant Branding](../08-tenant-branding/guide.md) | The partners' themes |
| `isolation-test-plan.csv` | From [Prove Isolation with Test Users](../09-prove-isolation-with-test-users/guide.md) | A starting point for your own plan |

The partners are the territories EMEA, NA and APAC. Japan and the
customers with no territory belong to no partner.

The picture shows what you are building, from the partners' users down
to the data they share.

<div align="center">
<figure>
<img src="../_assets/images/capstone-three-tenants.png" alt="Three partners, EMEA, NA and APAC, share one User Console; each has a manager who reads, with the role Tenant EMEA, NA or APAC, and an author who also saves, with the role EMEA, NA or APAC Authors, and its own theme, partneremea, partnerna and partnerapac; on the Pentaho Server every partner user sees only its own territory through the cube PartnerSales, where tenant-dsp.jar adds a %TENANT% filter to every customer table, and the domain PartnerOrders, with one row constraint per partner and no Credit Limit for partners; Public &gt; Partners &gt; EMEA, NA and APAC are read by managers and written by authors, with nobody else but admin, each holding its code Overview; the server sends filtered SQL to SampleData, whose Steel Wheels customers and orders sit in the territories EMEA, NA and APAC, with Japan and the customers with no territory in no partner; the edge cases are nobody, in no partner, and both, in two; ~/Workshop-MT-Specialty/capstone/solution holds the schema, PartnerOrders.xmi, Partners/, themes/, isolation-results.csv with 20 or more tests, and README.md" width="800">
<figcaption>Three tenants, one platform: shared models, separate rows</figcaption>
</figure>
</div>

Read it from the top: the three partners share every model, so
isolation lives in the filters and constraints in the middle, never in
copies of the data. The edge-case users test where the filters end.

---

## Required behavior

Build the portal in five stages. Each maps to a module of the course,
so you can look back at the workshop that taught it.

### 1. A shared, tenant-filtered cube *(Row-level Isolation)*

An analysis data source `PartnerSales`, from your own schema file
`PartnerSales.mondrian.xml`, with a cube `PartnerSales`:

- The Markets, Customers, Product and Time dimensions, and the Quantity and Sales measures, of the Steel Wheels sample.
- Filtered per partner by `tenant-dsp.jar`: every table that carries customers or their orders filtered with `%TENANT%`, so that member lists and grand totals are the partner's alone.
- A user in no partner sees no row, and a user in two sees only what your README's rule allows, never a third partner's rows; and the sample Steel Wheels cube closed to every partner user.

### 2. A shared, tenant-filtered domain *(Row-level Isolation)*

A metadata domain `PartnerOrders`, with a business model named
`Partner Orders`:

- Visible to the three partners' roles and to `admin` only.
- One row constraint per partner, and every row for `admin`.
- No **Credit Limit** for any partner role.

### 3. Folders, roles and rights per partner *(Content and Access)*

- Two roles per partner: `Tenant <code>` for its managers, who read, and `<code> Authors` for its analysts, who also save. Only the first starts with `Tenant `.
- Six users: `emea_manager`, `emea_author`, `na_manager`, `na_author`, `apac_manager`, `apac_author`. The managers hold their `Tenant <code>` role; the authors hold both of their partner's roles.
- `Public > Partners > EMEA`, `NA` and `APAC`: each readable by its partner's managers, writable by its authors, invisible to everyone else but `admin`.
- No partner role with **Publish Content**, **Manage Data Sources**, **Administer Security** or **Execute Schedules**. Home folders hidden for every partner user.
- In each partner folder, an Analyzer report `<code> Overview` on **PartnerSales**, saved by that partner's author.

### 4. A look per partner *(Content and Access)*

- Three themes, `partneremea`, `partnerna` and `partnerapac`, each Ruby plus the partner's color and the name `Steel Wheels Partner Portal - <code>` in the header.
- Each partner's users open the console in their own theme.

### 5. Proof and rules *(Testing and Governance)*

- Two edge-case users: `nobody`, in no partner, and `both`, in two.
- Your own test plan, `isolation-results.csv`, with at least 20 tests, each with an ID, a user, what was opened, the expected result, the result and a verdict. It covers every partner user, both edge-case users and `admin`, against the cube, the domain, the folders and the sample models.
- A `README.md` of the platform's rules: what a user in two partners sees in each model and why, how a fourth partner is onboarded, and what must follow every publish of a shared model.

---

## Suggested shape

```text
Pentaho Server                                     (the User Console)
├── Analysis data source  PartnerSales            DynamicSchemaProcessor, UseContentChecksum
├── Metadata domain       PartnerOrders           model Partner Orders, one constraint per partner
├── Roles                 Tenant EMEA | NA | APAC        managers: Read
│                         EMEA | NA | APAC Authors       authors:  Read and Write
├── Public > Partners > EMEA | NA | APAC          each: <code> Overview (Analyzer)
└── Themes                partneremea | partnerna | partnerapac

~/Workshop-MT-Specialty/capstone/solution/        (your machine)
├── PartnerSales.mondrian.xml                     your schema, with its %TENANT% filters
├── PartnerOrders.xmi                             your domain, exported from the Metadata Editor
├── Partners/                                     the Partners folder, downloaded and extracted
├── themes/                                       your three partner style sheets
├── isolation-results.csv                         your test plan, run
└── README.md                                     the platform's rules
```

If the folder is not there, create it yourself:

```bash
mkdir -p ~/Workshop-MT-Specialty/capstone/solution
```

---

## Hints for the tricky bits

- **The tenant roles already exist.** `Tenant EMEA`, `Tenant NA` and `Tenant APAC` are the partner managers' roles. The course's `emea_analyst`, `na_analyst` and `apac_analyst` hold them too: decide whether they stay, and say so in your README.
- **Authors hold two roles.** An author holds `Tenant <code>`, so the processor and the constraints find the partner, and `<code> Authors` for the right to save. A role named `Tenant EMEA Authors` would give every author two tenant roles, and an empty cube.
- **Which tables carry customers.** Every dimension that reads the customer table needs the dimension filter, and the facts need theirs. A dimension that does not touch customers, such as Product, needs none: its members are the same for every partner.
- **Roles in a schema.** Once a schema defines a Mondrian role, the role mapper refuses any user who matches none. That is how the sample cube is closed; do not add a role to `PartnerSales` without one for the partners too.
- **Two roles on one folder.** A folder's **Share** tab takes several roles, each with its own permissions.
- **The themes are new names.** The theme workshop's script names its copies `tenant<code>`, and copies `tenant-<code>.css`. Copy the script and change the two lines that set those names, or lay the folders down by hand.
- **Downloading a folder.** **Download...** in the **Folder Actions** pane saves a zip of the folder to `~/Downloads`. Extract it with `unzip` so that `Partners/` sits in `capstone/solution/`. The zip writes a space in a file name as `+`, and adds an `exportManifest.xml`: keep both as they are.
- **Exporting the domain.** The Metadata Editor exports the open domain with **File > Export to XMI File**.

---

## Lab Files

_No bundled files for this lab._ The data is the Steel Wheels sample on
your server, the processor is the one you built, and your work lives on
the server and in `~/Workshop-MT-Specialty/capstone/solution/`.
Nothing else in the capstone is supplied: the portal is yours to build.

---

## Verification checks

A correct build gives these results. Check each one with your own test
users before you hand the work in.

| User | PartnerSales, Territory by Sales | Partner Orders, Territory | Public > Partners |
| ---- | -------------------------------- | ------------------------- | ----------------- |
| `emea_manager`, `emea_author` | EMEA 5,008,224 | `EMEA` | **EMEA** only |
| `na_manager`, `na_author` | NA 3,852,061 | `NA` | **NA** only |
| `apac_manager`, `apac_author` | APAC 1,281,706 | `APAC` | **APAC** only |
| `nobody` | No rows, or refused | No rows, or not listed | No partner folder |
| `both` | Whatever your README's rule says, and no other tenant's rows | Whatever your README's rule says | Whatever your README's rule says |
| `admin` | No rows: `admin` is in no partner | `APAC`, `EMEA`, `Japan`, `NA` and the empty territory | All three |

A partner manager who opens their partner folder can open the
`<code> Overview` report but not save over it; the partner's author can
save. No partner user can open **SteelWheels: SteelWheelsSales**, the
sample cube.

---

## Deliverables

Your work on the server, and the capstone folder on disk:

1. `PartnerSales` - the analysis data source, with the processor's two parameters, and its schema `PartnerSales.mondrian.xml` in `capstone/solution/`
2. `PartnerOrders` - the domain, published, and exported as `PartnerOrders.xmi` in `capstone/solution/`
3. `Public > Partners` - three partner folders with their roles, rights and `<code> Overview` reports, downloaded into `capstone/solution/Partners/`
4. `themes/` - your three partner style sheets, in `capstone/solution/themes/`
5. `isolation-results.csv` - your test plan, every test run, in `capstone/solution/`
6. `README.md` - the platform's rules, in `capstone/solution/`

> **Warning:** Save into `capstone/solution/`, not into the course
> folders. Course content is refreshed from the repository on every
> launch, so anything you leave there is overwritten. Reinstalling or
> upgrading the course never touches `capstone/solution/`.

This becomes a portfolio piece: name things as the brief does, keep the
test plan honest, and be ready to explain the two-partner rule in one
sentence.

> **Note:** Your course accreditation depends on this capstone. When you pass the exam, the guide checks `~/Workshop-MT-Specialty/capstone/solution/` before it issues the accreditation: that `PartnerSales.mondrian.xml` holds the cube `PartnerSales` and its `%TENANT%` filters, that `PartnerOrders.xmi` holds the model `Partner Orders` and names the role `Tenant APAC`, that `Partners/` and `themes/` each hold at least three entries, that `isolation-results.csv` has at least 20 tests below its header line, and that `README.md` is there. The checks read your own files on this machine; they confirm the work is done, not how well it is done.

---

## Build outline and hints <!-- no-step -->

One section per piece, in the order you build them. Each says what the
piece must do and which requirement it meets. The hints name a
technique; the settings are yours to work out.

:::: tabs

### 1. PartnerSales

**Must do:** the cube of requirement 1, imported as `PartnerSales` with
the processor switched on.

> **Success:** Checkpoint: as `emea_manager`, Territory by Sales shows one row, EMEA, and the grand total equals it.

<details>
<summary>Hints</summary>

- Export the sample schema from **Manage Data Sources** and rename the schema and the cube before you add any filter.
- The filters are the ones you wrote in the processor workshop. Count the `<Table>` elements that read `CUSTOMER_W_TER`.
- An import replaces the data source's parameters. Add the two the processor needs after every import, then refresh the Mondrian schema cache.

</details>

### 2. PartnerOrders

**Must do:** the domain of requirement 2, published as `PartnerOrders`.

> **Success:** Checkpoint: as `na_author`, **Partner Orders** is listed, has no **Credit Limit**, and shows one territory, `NA`.

<details>
<summary>Hints</summary>

- The model's name is what partners read in **Select Data Source**; the domain's name is what you publish as.
- **Metadata Security** decides who sees the model; **Data Constraints** decides which rows. Both are on the business model.
- Refresh the reporting metadata after every publish.

</details>

### 3. Partner Folders, Roles and Users

**Must do:** the roles, users, folders and rights of requirement 3, and
one `<code> Overview` report per partner, saved by its author.

> **Success:** Checkpoint: `apac_manager` sees one folder under **Partners** and cannot save into it; `apac_author` can.

<details>
<summary>Hints</summary>

- Hide Home folders before you create the six users, and the switch does the work for you.
- A partner folder stops inheriting, loses `Authenticated`, and gets two roles with different permissions.
- Sign in as each author to save their report: the report then sits where the partner can find it.

</details>

### 4. Partner Themes

**Must do:** the three themes of requirement 4, each partner's users
opening the console in their own.

> **Success:** Checkpoint: each partner's users see their color and `Steel Wheels Partner Portal - <code>` in the header; `admin` sees Ruby.

<details>
<summary>Hints</summary>

- Two folders and two `themes.xml` files per theme, as in the branding workshop. Theme names are lower case.
- A restart, and a cleared browser cache, before any change shows.

</details>

### 5. The Test Plan and the README

**Must do:** requirement 5: the edge-case users, a test plan of at
least 20 tests, run, and the platform's rules.

> **Success:** Checkpoint: every row of `isolation-results.csv` has a result and a verdict; every fail is fixed and retested, or explained in the README.

<details>
<summary>Hints</summary>

- Start from the workshop's plan, and add rows for the authors' right to save and the managers' lack of it.
- Try the doors a partner should not use: the sample cube, the sample domain, and another partner's report by its address.
- The README answers three questions: what does `both` see in each model, and why; what are the steps for a fourth partner; what follows every publish of a shared model.

</details>

::::

---

> **Tip:** Finished? Take the course exam from the sidebar: 30 questions drawn from across the course, 80% to pass. Passing it, with this capstone in place, earns the course accreditation.
