# Capstone: Make a Slow Cube Fast

> **Capstone Project — bring it all together.**

You're the analytics performance specialist Steel Wheels has called in. Every Monday the regional directors open the **Regional Sales Review** in Analyzer, and every Monday they wait: the cube behind it, `SalesReview`, reads an 898,800-row fact table with no aggregates and no indexes. Your job is to make the review fast for the first director who opens it after the weekend load, and to prove it with figures the finance team can check.

This capstone exercises every module of the course: finding slow queries, caching, and aggregates and the database.

> **Objectives:**
>
> - Profile the `SalesReview` cube's two reports, cold and warm, and name the statement that costs the most in each.
> - Make the cold run of the review fast with aggregate tables and indexes, declared and built by you, without changing a single figure on the reports.
> - Keep it fast after a data load: flush the cache and prime it before the directors arrive.
> - Prove the gain: a timings sheet with every run, before and after, and a short write-up of each change and what it saved.
>
> **Estimated time:** 120 minutes for a clean, measured build. Re-shape and revisit as you like.

---

> **Warning:**
>
> #### Hand your work in: five files in your capstone folder
>
> The checks read your workshop folder, so put your work in exactly these places:
>
> | # | What must be there | Where |
> | --- | --- | --- |
> | 1 | Your schema, `steelwheels-review-fast.xml`, with at least one aggregate table declared | `~/Workshop-PERF-Specialty/capstone/solution/` |
> | 2 | Your SQL that builds the aggregate tables, `aggregates.sql` | `~/Workshop-PERF-Specialty/capstone/solution/` |
> | 3 | Your SQL that indexes the star schema, `indexes.sql` | `~/Workshop-PERF-Specialty/capstone/solution/` |
> | 4 | Your timings sheet, `timings.csv`, before and after | `~/Workshop-PERF-Specialty/capstone/solution/` |
> | 5 | Your write-up, `README.md` | `~/Workshop-PERF-Specialty/capstone/solution/` |
>
> Use these names exactly. The slowest statements before and after, `slowest-before.txt` and `slowest-after.txt`, go in `capstone/out/`. Select **Run checks** under **Verification checks** to see where you stand.

## Inputs

| Source | What it is | Where you use it |
| ------ | ---------- | ---------------- |
| `build_orderfact_review.sql` | Builds `ORDERFACT_REVIEW` in MySQL's `sampledata`: 300 copies of the Steel Wheels order lines, 898,800 rows, no indexes | Stage 1 |
| `steelwheels-review.xml` | The `SteelWheelsReview` schema: the `SalesReview` cube on `ORDERFACT_REVIEW`, correct and slow | Stage 1, and the starting point of your own schema |
| `timings.csv` | An empty timings sheet with the columns the course uses | Every stage |
| MySQL's `sampledata`, the User Console, DBeaver | As every workshop used them: **SampleDataMySQL** in the server, **Steel Wheels (MySQL)** in DBeaver | Every stage |
| Your files from the workshops | `find-slowest-sql.sh`, `flush-mondrian-cache.sh`, and the server settings you changed | Stages 1 and 5 |

The two reports the directors use:

| Report | Rows | Columns | Measures | Filters |
| ------ | ---- | ------- | -------- | ------- |
| `Regional-Sales-Review` | Territory, then Country | Years | Sales, Quantity | None |
| `EMEA-Lines-by-Quarter` | Line | Years, then Quarters | Sales | Territory is EMEA |

The picture shows where each of your changes sits, from the directors' reports down to the tables.

<div align="center">
<figure>
<img src="../_assets/images/capstone-slow-cube.png" alt="The directors open Regional-Sales-Review, primed by a schedule after the load, and EMEA-Lines-by-Quarter in Analyzer, in Public, on the cube SalesReview; both send MDX to Mondrian on the Pentaho Server, with the segment cache on and limits for a large cube; steelwheels-review-fast.xml is the cube with your aggregates declared, and the segment cache is flushed by a script after each load; on a cold run Mondrian sends SQL to MySQL sampledata, where ORDERFACT_REVIEW holds 898,800 rows, the slow baseline, beside your aggregates from aggregates.sql, whose fact counts add up to 898,800, and your indexes from indexes.sql on the fact and dimension columns, with every figure on both reports the same; capstone/solution and capstone/out hold the schema, aggregates.sql, indexes.sql, timings.csv, README.md, slowest-before.txt and slowest-after.txt" width="800">
<figcaption>The Regional Sales Review: one change at each layer</figcaption>
</figure>
</div>

Read it from the top: a director's click becomes MDX, and only a cold run reaches the database. Each layer you change cuts the work done below it, and none of them may change a figure.

---

## Required behavior

Build it in five stages. Each maps to a module of the course, so you can look back at the workshop that taught it.

### 1. A measured baseline *(Finding Slow Queries)*

Build `ORDERFACT_REVIEW`, import `steelwheels-review.xml` with the `SampleDataMySQL` data source, and build and save both reports in **Public** under the names above. With the Mondrian SQL log on, time each report cold and warm, three runs each, and record them in your `timings.csv`. Save the slowest statement of each cold run in `capstone/out/slowest-before.txt`.

### 2. A server set for a large cube *(Caching)*

The segment cache is on, and the limits and native evaluation the Pentaho documentation recommends for large fact tables are set. Say in your `README.md` which settings you changed, and which were already right.

### 3. Aggregates for the review *(Aggregates and the Database)*

At least one aggregate table answers the cold run of `Regional-Sales-Review`, and your SQL log proves it. Either a second aggregate, or an argument in your `README.md` for why not, covers `EMEA-Lines-by-Quarter`. Every aggregate is built from `ORDERFACT_REVIEW` by your `aggregates.sql`, has a fact count that adds up to 898,800, and is declared in `steelwheels-review-fast.xml`, which you import over `SteelWheelsReview`.

### 4. An indexed star schema *(Aggregates and the Database)*

Your `indexes.sql` indexes `ORDERFACT_REVIEW` and the dimension columns your reports filter and group on. Show its effect on at least one statement that no aggregate answers, with a cold run and a query plan before and after.

### 5. Fast after a load, and proved *(Caching, Finding Slow Queries)*

After a simulated load, the cache is flushed from a script, and `Regional-Sales-Review` is primed by a scheduled run before anyone opens it. Then the final measurements: cold and warm runs of both reports, recorded in `timings.csv`, the slowest statement of each cold run in `capstone/out/slowest-after.txt`, and a `README.md` that sets the before and after side by side.

---

## Suggested shape

```text
MySQL sampledata
├── ORDERFACT_REVIEW            898,800 rows, from build_orderfact_review.sql
├── your aggregate table(s)     from aggregates.sql, each with a fact count
└── your indexes                from indexes.sql

Pentaho Server
├── mondrian.properties         cache on, aggregates Use and Read, limits for a large cube
├── SteelWheelsReview           imported from steelwheels-review-fast.xml
└── Public
    ├── Regional-Sales-Review   primed by a schedule after the load
    └── EMEA-Lines-by-Quarter

~/Workshop-PERF-Specialty/capstone/
├── solution/                   steelwheels-review-fast.xml, aggregates.sql, indexes.sql,
│                               timings.csv, README.md
└── out/                        slowest-before.txt, slowest-after.txt
```

If `~/Workshop-PERF-Specialty` has no `capstone` folder, make it as [Before You Start](../01-before-you-start/guide.md) shows:

```bash
mkdir -p ~/Workshop-PERF-Specialty/capstone/solution ~/Workshop-PERF-Specialty/capstone/out
```

---

## Hints for the tricky bits

- **Measure before you change anything.** A change made before the baseline is a change you cannot prove.
- **The grain is in the log.** The slowest `Segment.load` names the columns it groups by and the measures it sums. That is the aggregate.
- **Collapse or keep?** A collapsed level answers that level and the ones above it with no join; a kept foreign key answers every level of the dimension, through a join. The review drills from territory to country.
- **The other cube's aggregates are not yours.** The workshop pattern `AGG_.*_ORDERFACT_BIG` matches only the slow cube's tables. Name the capstone's tables so that you know which declaration matches each one, and remember Mondrian's default `agg_<anything>_<fact table>` rule.
- **Names are case-sensitive.** MySQL on the lab machine keeps table names as written, and Mondrian matches aggregate names exactly: declare a table in the case you created it.
- **A rejected mapping stops the schema.** When the import or the cube fails, the reason, with the table and column, is in `pentaho.log`.
- **The cache lies to stopwatches.** Clear it before every cold run, and refresh the Mondrian schema cache after every import.
- **A plan beats a guess.** Ask the database how it runs a statement before and after an index; MySQL's `EXPLAIN FORMAT=TREE` is in the indexes workshop.
- **Prove the answer did not change.** The territory totals under **Verification checks** are the same with and without your aggregates. If they differ, a fact count or a sum is wrong.

---

## Lab Files

Select a file to download it: it saves to your **Downloads** folder. They are your starting data and your starting cube; everything else in the capstone is yours to build.

The script that builds the capstone's fact table, to run in DBeaver on **Steel Wheels (MySQL)**:

[build_orderfact_review.sql](./files/build_orderfact_review.sql)

The slow `SalesReview` cube, to import with **Import Analysis...** and to copy as the start of your own schema:

[steelwheels-review.xml](./files/steelwheels-review.xml)

An empty timings sheet. Copy it to `~/Workshop-PERF-Specialty/capstone/solution/timings.csv` and add a row for every run:

[timings.csv](./files/timings.csv)

---

## Verification checks

> **Warning:** These checks look only in `~/Workshop-PERF-Specialty/capstone/solution/` and `capstone/out/`: your `steelwheels-review-fast.xml` with an aggregate table declared, your `aggregates.sql` and `indexes.sql`, your `timings.csv` and your `README.md`, and `slowest-before.txt` and `slowest-after.txt`. Put them there before you run the checks. Your course accreditation is issued only when every check passes.

The checks confirm that the files exist and that your schema declares an aggregate. Check the numbers yourself. `ORDERFACT_REVIEW` has 898,800 rows, and every figure on the review is 300 times the Steel Wheels figure, before and after your changes:

| Territory | Sales, all years |
| --------- | ---------------: |
| APAC | $384,511,767 |
| EMEA | $1,502,467,296 |
| Japan | $151,187,274 |
| NA | $1,155,618,417 |
| **Total** | **$3,193,784,754** |

Each aggregate table's fact count adds up to 898,800. After your changes, the cold run of `Regional-Sales-Review` reads an aggregate table, not `ORDERFACT_REVIEW`, and is at least five times faster than your baseline cold run; the warm runs send no `Segment.load` at all. For scale: on the reference build, the cold run of `Regional-Sales-Review` fell from about 6 seconds to under a tenth of a second, and `EMEA-Lines-by-Quarter`'s slowest statement from about 1.7 seconds to a few milliseconds.

> **Under the hood:**
>
> #### Why the totals are the proof, and the timings the evidence
>
> An aggregate table changes which table Mondrian's SQL reads, never what the answer should be. If a territory total moves after you add an aggregate, the aggregate was built wrong: a missing group, a wrong fact count, or a sum over the wrong column. The timings show the gain; the unchanged totals show that the gain did not cost correctness.
>
> **Why it matters:** a fast report with a wrong figure is worse than a slow one. A tuning write-up that shows both is one a finance team can sign off.

---

## Deliverables

Your capstone folder on disk, and the reports on the server:

1. `capstone/solution/steelwheels-review-fast.xml` — your schema, with every aggregate declared
2. `capstone/solution/aggregates.sql` — the SQL that builds the aggregates from `ORDERFACT_REVIEW`
3. `capstone/solution/indexes.sql` — the SQL that indexes the star schema
4. `capstone/solution/timings.csv` — every run, before and after, cold and warm
5. `capstone/solution/README.md` — one section per change: what you changed, why the log said to, and what it saved
6. `capstone/out/slowest-before.txt` and `capstone/out/slowest-after.txt` — the slowest statement of each report's cold run, before and after
7. `Regional-Sales-Review` and `EMEA-Lines-by-Quarter` in **Public**, and the schedule that primes the review

> **Warning:** Save your work in `capstone/solution/` and `capstone/out/`, not in the course folder. Course content is refreshed from the repository on every launch, so anything you leave there will be overwritten.

This becomes a portfolio piece: the write-up is what a client reads. Lead with the before and after, then the evidence.

---

## Build outline and hints <!-- no-step -->

One section per stage, in the order you build them. Each says what the stage must produce, which requirement it meets, and what a correct build shows. The hints name a tool or a technique; the settings are yours to work out.

:::: tabs

### 1. The Baseline

**Must do:** the fact table, the imported cube, the two saved reports, and their cold and warm timings. Requirement 1.

> **Success:** Checkpoint: `ORDERFACT_REVIEW` has 898,800 rows; `Regional-Sales-Review` shows 22 countries for 2003 to 2005, and each territory's countries add up to its total under **Verification checks**; `timings.csv` has a cold and a warm row for each report; `out/slowest-before.txt` holds one statement per report, each reading `ORDERFACT_REVIEW`.

<div align="center">
<figure>
<img src="../_assets/images/l12-regional-baseline.png" alt="Analyzer showing Regional-Sales-Review on SteelWheelsReview: SalesReview, with Territory and then Country on Rows, Years on Columns and Sales and Quantity under each year for 2003 to 2005: 22 rows, one per country" width="800">
<figcaption>Regional-Sales-Review, the report the directors open first</figcaption>
</figure>
</div>

<div align="center">
<figure>
<img src="../_assets/images/l12-emea-baseline.png" alt="Analyzer showing EMEA-Lines-by-Quarter on SteelWheelsReview: SalesReview, with Line on Rows, Years and then Quarters on Columns, Sales, and a filter Territory includes EMEA: 7 rows, one per product line" width="800">
<figcaption>EMEA-Lines-by-Quarter: product lines by year and quarter, filtered to EMEA</figcaption>
</figure>
</div>

<details>
<summary>Hints</summary>

- The build script and the import are the same steps as in [Profile a Slow Analyzer Report](../05-profile-a-slow-analyzer-report/guide.md), with the capstone's files.
- A filter on Territory that includes only EMEA makes the second report.
- Empty the SQL log before each cold run, so the ranking script sees only that run.

</details>

### 2. The Server Settings

**Must do:** `mondrian.properties` set for a large cube, with the cache on and aggregates read and used. Requirement 2.

> **Success:** Checkpoint: a warm run sends no `Segment.load`, and your `README.md` lists the settings you changed.

<details>
<summary>Hints</summary>

- [Tune the Mondrian Cache](../07-tune-the-mondrian-cache/guide.md) lists the values the Pentaho documentation recommends.
- The aggregate properties come from [Design Aggregate Tables](../10-design-aggregate-tables/guide.md). The server reads the file only when it starts.

</details>

### 3. The Aggregates

**Must do:** `aggregates.sql`, and the aggregates declared in `steelwheels-review-fast.xml`, imported over `SteelWheelsReview`. Requirement 3.

> **Success:** Checkpoint: a cold run of `Regional-Sales-Review` sends its `Segment.load` to your aggregate, the territory totals are unchanged, and every aggregate's fact count adds up to 898,800.

<details>
<summary>Hints</summary>

- The review drills from Territory to Country, so think about which Markets treatment covers both.
- `AggName` maps one table; `AggPattern` maps a family. Either needs a fact count, every measure, and every level or foreign key the table keeps.
- The `mondrian.rolap.aggmatcher` logger says which tables Mondrian recognized when the schema loaded.

</details>

### 4. The Indexes

**Must do:** `indexes.sql`, run against MySQL's `sampledata`, and its effect shown on a statement no aggregate answers. Requirement 4.

> **Success:** Checkpoint: the query plan for that statement no longer reads `ORDERFACT_REVIEW` with a full scan, and `timings.csv` has the cold run before and after.

<details>
<summary>Hints</summary>

- Start from the foreign keys of the fact table, then the dimension columns your filters use, as in [Indexes and the Star Schema](../11-indexes-and-the-star-schema/guide.md).
- If no statement in your two reports still reads the fact table, drill one level below your aggregates to find one.

</details>

### 5. Flush, Prime and Prove

**Must do:** a simulated load, a scripted flush, a scheduled priming run, and the final measurements and write-up. Requirement 5.

> **Success:** Checkpoint: after the flush and the scheduled run, the first opening of `Regional-Sales-Review` sends no `Segment.load`. `timings.csv` and `README.md` set the before and after side by side, and `out/slowest-after.txt` holds one statement per report.

<details>
<summary>Hints</summary>

- A load can be as small as one inserted batch of rows, as in [Flush and Prime the Cache](../08-flush-and-prime-the-cache/guide.md). Remove it afterwards, or say in the write-up that your figures include it.
- Rebuild the aggregates after the load, or they no longer match the fact table.
- The flush script and the schedule are the same tools as in that workshop, pointed at the capstone's report.

</details>

::::

---

> **Tip:** Stuck on which change to make next? Go back to the tuning loop in [Where Analytics Time Goes](../02-where-analytics-time-goes/guide.md): measure, find the costliest statement, fix one thing, measure again.
