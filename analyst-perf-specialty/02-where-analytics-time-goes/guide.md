# Where Analytics Time Goes

<div class="pcm-intro">

When an Analyzer report is slow, the time is spent in one of a few places: in the browser, in Mondrian working out the answer, or in the database fetching the rows. This page follows one request from a click to the numbers on the screen, so that the rest of the course can measure each stage and fix the one that costs the most. In most slow reports that is the database, and the fix is in the data, not in the server.

</div>

**What You'll Learn**

* **The request path** - what happens between dropping a field on the report and seeing the cells.
* **Query time and execution time** - the two kinds of slow, and how to tell them apart.
* **The usual suspects** - the handful of causes behind most slow cubes.
* **The tuning loop** - measure, find, fix one thing, measure again.

:::: tabs

### 1. The Request Path

> **Note:**
>
> #### **The Request Path**
>
> Analyzer does not query the database itself. It writes MDX, Mondrian turns the MDX into SQL, and only the SQL reaches the database. Each hop can be measured.

| Stage | What happens | Where you see its time |
| ----- | ------------ | ---------------------- |
| 1. Analyzer | Turns the report layout (rows, columns, measures, filters) into one MDX query, and sends it to the server | Analyzer's **Administration > Log** |
| 2. Mondrian parses and plans | Resolves every member the MDX names, from the member cache or with SQL against the dimension tables | The MDX log |
| 3. Mondrian looks in its cache | Works out which cells it needs, and which it already holds in cached segments | The SQL log: no SQL for cached cells |
| 4. The database | Runs a `GROUP BY` over the fact table for each segment Mondrian is missing | The SQL log, statement by statement |
| 5. Mondrian evaluates | Fills the cells, computes calculated members, sorts and totals | Analyzer's log, between the SQL and the render |
| 6. Analyzer renders | Draws the table or chart in the browser | Analyzer's log; the browser |

Stage 4 is the only one that grows with the fact table. A report on 3,000 rows and the same report on 600,000 rows send the same MDX and the same SQL; only the database's work changes. That is why the course's slow cube is the Steel Wheels cube with a bigger fact table.

<div align="center">
<figure>
<img src="../_assets/images/request-path.png" alt="The six stages of one Analyzer request, top to bottom: 1 Analyzer writes one MDX query; 2 Mondrian parses and plans; 3 Mondrian looks in its cache; 4 the database runs a GROUP BY over the fact table for each missing segment; 5 Mondrian evaluates the cells; 6 Analyzer renders them. Cached cells skip stage 4. Beside each stage, the log that times it: Analyzer's log, mondrian_mdx.log or mondrian_sql.log. Only stage 4 grows with the fact table." width="800">
<figcaption>The request path: six stages, the log that times each one, and the one stage that grows with the fact table</figcaption>
</figure>
</div>

### 2. Query Time and Execution Time

> **Note:**
>
> #### **Query Time and Execution Time**
>
> The Pentaho documentation splits Analyzer performance in two: *query speed*, the time to fetch the data from the database, and *execution speed*, the time Mondrian and Analyzer spend working with it once it has arrived. They have different fixes.

| | Query time is high | Execution time is high |
| - | ------------------ | ---------------------- |
| What you see | A few SQL statements with long execution times | Short SQL, but a long gap before the result |
| Typical cause | A large fact table with no aggregate table, missing indexes, a join on an unindexed column | A large crossjoin evaluated in memory, many calculated members, a high-cardinality level on the rows |
| Fix | Aggregate tables, indexes, a faster database | Native evaluation in `mondrian.properties`, a report designed with low-cardinality fields first |
| In this course | [Design Aggregate Tables](../10-design-aggregate-tables/guide.md), [Indexes and the Star Schema](../11-indexes-and-the-star-schema/guide.md) | [Tune the Mondrian Cache](../07-tune-the-mondrian-cache/guide.md) |

Most slow reports are slow in the database. The Pentaho documentation says so directly: the problem is most often in the data structure, not in the Analysis engine.

<div class="pcm-embed-card" data-href="https://docs.pentaho.com/pdia-admin/optimize-the-pentaho-system/performance-tuning/mondrian-performance-tips" data-title="Mondrian performance tips"></div>

### 3. The Usual Suspects

> **Note:**
>
> #### **The Usual Suspects**
>
> A few causes account for most slow cubes. Each leaves its own mark in the logs. [Overview of Finding Slow Queries](../03-overview-of-finding-slow-queries/guide.md) maps each mark to its fix, and [Profile a Slow Analyzer Report](../05-profile-a-slow-analyzer-report/guide.md) follows one of them, the missing aggregate, in a real log.

| Cause | Its mark in the logs |
| ----- | -------------------- |
| No aggregate table for a common summary view | A `GROUP BY` on the full fact table that returns a few dozen rows after reading hundreds of thousands |
| Missing indexes on the fact table's foreign keys | A filtered query that takes as long as an unfiltered one |
| A cold cache | Every run sends SQL; nothing is answered from memory |
| A high-cardinality level on the rows | A member query returning thousands of rows before any cell is fetched |
| A **contains** filter | `Unable to use native SQL evaluation for 'NonEmptyCrossJoin'` from `mondrian.rolap.RolapUtil`, and the crossjoin done in memory |
| Too little memory for the server | Warm runs that are no faster than cold ones, times that grow run after run, and garbage-collection pauses in `pentaho.log` |

### 4. The Tuning Loop

> **Note:**
>
> #### **The Tuning Loop**
>
> Tuning is a loop, not a checklist. Each pass changes one thing and proves its effect, so the finished cube comes with the evidence for every change.

1. **Measure.** Time the report cold and warm, and write the figures down.
2. **Find.** Read the SQL log and pick the statement that costs the most.
3. **Fix one thing.** Build the aggregate, add the index or change the property that targets that statement.
4. **Measure again.** Clear the cache, time the same report, and compare. Check that the figures on the report have not changed.

Stop when the report meets its target, not when you run out of ideas. Every aggregate table is one more table the nightly load has to rebuild, and every index slows that load down.

::::

---

> **Tip:** Next, the module on finding slow queries: what Mondrian can log, and where to look first: [Overview of Finding Slow Queries](../03-overview-of-finding-slow-queries/guide.md).
