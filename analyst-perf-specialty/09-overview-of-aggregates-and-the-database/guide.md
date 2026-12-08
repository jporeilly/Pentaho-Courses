# Overview of Aggregates and the Database

<div class="pcm-intro">

The cache hides a slow cold run; aggregate tables and indexes remove it. An aggregate table holds a summary of the fact table that Mondrian reads instead, and indexes let the database reach the rows a query needs without reading them all. In this module you design aggregates for the queries your slow report actually sends, and index the star schema for the SQL Mondrian writes.

</div>

**What You'll Learn**

* **What an aggregate table is** - collapsed and lost dimensions, kept foreign keys, and the fact count.
* **How Mondrian finds one** - `mondrian.rolap.aggregates.Use` and `Read`, and the three ways to declare a table: `AggName`, `AggPattern` and the naming convention.
* **Choosing what to build** - from the SQL log, not from guesswork, and the cost of every table you add.
* **Indexes and the star schema** - which columns Mondrian's SQL joins, filters and groups on.

:::: tabs

### 1. What an Aggregate Table Is

> **Note:**
>
> #### **What an Aggregate Table Is**
>
> An aggregate table is the fact table grouped to a coarser grain. Each dimension in it is treated one of three ways, and the choice decides which queries it can answer.

The **Aggregate Tables** workshop of the Schema Workbench course built two aggregates with every level written into the table. That is one of the three treatments:

| Treatment | In the aggregate table | Answers queries on | Example in this course |
| --------- | ---------------------- | ------------------ | ---------------------- |
| *Collapsed* | The level's own column, such as `TERRITORY` or `YEAR_ID` | That level and the levels above it, with no join | `PERF_AGG_TERR_LINE_YEAR`: Territory, Line and Years |
| *Kept* (foreign key) | The fact table's foreign key, such as `CUSTOMERNUMBER` | Every level of the dimension, through a join to the dimension table | `AGG_CUST_QTR_ORDERFACT_BIG`: Markets and Customers at any level |
| *Lost* | Nothing | Only the dimension's All member: no filter or breakdown on it | Product and Order Status in `AGG_CUST_QTR_ORDERFACT_BIG` |

Every aggregate also needs a *fact count* column: how many fact rows each aggregate row summarizes. Mondrian needs it to roll up some measures, such as averages and counts, correctly.

An aggregate changes where the SQL reads, never the answer. Run a report with aggregates on and off, and every figure is the same, as long as the aggregate was built from the current fact table.

<div align="center">
<figure>
<img src="../_assets/images/agg-collapsed-kept-lost.png" alt="ORDERFACT_BIG, 599,200 rows, beside its two aggregates. PERF_AGG_TERR_LINE_YEAR, at most 84 rows, holds the collapsed columns TERRITORY, PRODUCTLINE and YEAR_ID and needs no join. AGG_CUST_QTR_ORDERFACT_BIG, a few hundred rows, keeps the CUSTOMERNUMBER foreign key, joining CUSTOMER_W_TER for every Markets and Customers level, collapses YEAR_ID and QTR_NAME, and loses Product and Order Status. Each has a FACT_COUNT adding up to 599,200." width="800">
<figcaption>Collapsed, kept and lost: the treatment of each dimension, in the columns of the two aggregate tables</figcaption>
</figure>
</div>

The diagram shows the three treatments in the tables themselves. On the left, `ORDERFACT_BIG` holds 599,200 rows, 200 copies of the 2,996 order lines, and each labeled arrow is the `GROUP BY` that builds one aggregate from it. `PERF_AGG_TERR_LINE_YEAR`, at the top, has only collapsed columns, so it answers Territory, Line and Years with no join. `AGG_CUST_QTR_ORDERFACT_BIG`, below it, collapses Years and Quarters but keeps `CUSTOMERNUMBER`, which joins `CUSTOMER_W_TER` for every level of Markets and Customers; Product and Order Status have no column in it at all, so they are lost. In both, `FACT_COUNT` adds up to the 599,200 fact rows each aggregate summarizes.

### 2. How Mondrian Finds One

> **Note:**
>
> #### **How Mondrian Finds One**
>
> Mondrian ignores aggregate tables until two properties in `mondrian.properties` are `true`. Then it looks for them when it loads the schema, and for each query picks one that has every level and measure the query needs.

```properties
mondrian.rolap.aggregates.Use=true
mondrian.rolap.aggregates.Read=true
```

`Read` makes Mondrian look for aggregate tables when it loads a schema; `Use` lets it send queries to them. There are three ways for Mondrian to recognize a table, declared under the cube's fact `<Table>` in the schema:

| Way | Declared as | When to use it |
| --- | ----------- | -------------- |
| By name | `<AggName name="PERF_AGG_TERR_LINE_YEAR">`, with an `AggFactCount`, an `AggMeasure` per measure and an `AggLevel` or `AggForeignKey` per dimension kept | One table, mapped column by column. The safest form |
| By pattern | `<AggPattern pattern="AGG_.*_ORDERFACT_BIG">`, with the same children | A family of tables that share a mapping, such as monthly copies |
| By convention | Nothing: a table named `agg_<anything>_<fact table>` whose columns follow Mondrian's default naming rules | Tables an ETL tool or the Aggregation Designer generates with those names |

`<AggExclude>` tells Mondrian to skip a table that a pattern or the convention would otherwise match.

When more than one aggregate fits a query, Mondrian uses the smallest. When none fits, it reads the fact table, which is always correct and always slowest.

<div class="pcm-embed-card" data-href="https://docs.pentaho.com/install/10.2-install/multidimensional-data-modeling-in-pentaho/about-multidimensional-expression-language/mondrian-schema-element-reference/aggtable/constituent-elements" data-title="AggTable constituent elements"></div>

### 3. Choosing What to Build

> **Note:**
>
> #### **Choosing What to Build**
>
> Few, targeted aggregates beat many speculative ones. Build each one for a statement in the SQL log that is slow and common, and measure again.

1. **Start from the slowest `Segment.load`.** Its `GROUP BY` columns are the grain the aggregate needs: for `Slow-Sales-by-Line`, territory, product line and year.
2. **Check the payoff.** Count the rows at that grain. An aggregate that is a small fraction of the fact table, at most 84 rows against 599,200, pays off; one nearly as large as the fact table does not.
3. **Cover the next queries too.** Users drill. A foreign key kept instead of a collapsed level answers every level of that dimension, at the price of a join.
4. **Count the cost.** The load process must rebuild each aggregate whenever the fact table changes, and Mondrian cannot tell a stale aggregate from a fresh one.

The Pentaho documentation advises basing aggregation levels on the top 50 to 80 percent of common uses. The **Pentaho Aggregation Designer** can recommend aggregates from a cube's structure and cardinality, and writes the DDL, the DML and the updated schema for them. This course builds them by hand, so that you can read every line.

<div class="pcm-embed-card" data-href="https://docs.pentaho.com/pba-aggregation-designer" data-title="Pentaho Aggregation Designer 11.0"></div>

### 4. Indexes and the Star Schema

> **Note:**
>
> #### **Indexes and the Star Schema**
>
> Aggregates answer the summary queries. Everything else, from a drill to a single customer to a filtered detail view, still reads the fact table, and indexes decide how much of it the database must read.

Mondrian's SQL has a predictable shape: the fact table joined to each dimension table on its foreign key, filtered on dimension level columns, grouped by level columns. The indexes that serve it follow from that shape.

| Index on | Serves |
| -------- | ------ |
| Each foreign key of the fact table | The joins, and filters that reach the fact table through a dimension |
| Each dimension's primary key | The other side of those joins; usually there already |
| The level columns of each dimension, top level first | Member queries, and `WHERE` clauses on levels |
| Each aggregate table's foreign keys | Joins from a kept dimension, when the aggregate is large |

Indexes have a cost too: every insert into the fact table updates every index on it. Load processes on large fact tables often drop the indexes, load, and create them again. Keep the database's statistics current after a load, so its optimizer knows the indexes are worth using, and consider an analytic database when the fact table outgrows a transactional one.

::::

---

> **Tip:** Next, you build two aggregate tables for the slow cube, one collapsed and one with a kept foreign key, and prove that Mondrian reads them: [Design Aggregate Tables](../10-design-aggregate-tables/guide.md).
