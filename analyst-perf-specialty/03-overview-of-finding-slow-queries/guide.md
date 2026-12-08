# Overview of Finding Slow Queries

<div class="pcm-intro">

Before you can make a report faster you have to know which query makes it slow. Mondrian can log every MDX query it runs and every SQL statement it sends, with the time each one took, and Analyzer shows a timed log of its own for the report on screen. In this module you turn that logging on, and then profile a slow report down to the one SQL statement that costs the most.

</div>

**What You'll Learn**

* **Three places to look** - Analyzer's own log, Mondrian's MDX log and Mondrian's SQL log, and what each one answers.
* **The Mondrian loggers** - the log4j2 logger names, and the file on the Pentaho Server that sets them.
* **Reading a SQL log entry** - the statement, its execution time and its row count.
* **What to look for** - the patterns that point at a fix.

:::: tabs

### 1. Three Places to Look

> **Note:**
>
> #### **Three Places to Look**
>
> Each log answers a different question. Start with Analyzer's, which needs no setup, and turn on the Mondrian logs when you need the SQL.

| Log | How you open it | What it answers |
| --- | --------------- | --------------- |
| Analyzer's log | In the report, **More actions and options > Administration > Log** (administrators only) | How long the whole report took, and how that time splits between running the MDX and rendering |
| Mondrian's MDX log | The file the `mondrian.mdx` logger writes to | Which MDX queries ran, and how long each took |
| Mondrian's SQL log | The file the `mondrian.sql` logger writes to | Which SQL statements Mondrian sent, how long each took and how many rows came back |

Analyzer's log covers one report. The two Mondrian logs cover every query on the server, from every user and every tool, so on a busy server you match entries by their time.

### 2. The Mondrian Loggers

> **Note:**
>
> #### **The Mondrian Loggers**
>
> Mondrian writes through log4j2, under logger names that start with `mondrian`. The Pentaho Server's logging settings are in one file, and a logger writes nothing until that file gives it a level and an appender.

The file is `/opt/pentaho/server/pentaho-server/tomcat/webapps/pentaho/WEB-INF/classes/log4j2.xml`. The Pentaho documentation describes three rolling file appenders for analysis logging, and Pentaho Server 11.0 ships all three in that file, switched off inside a comment, with the loggers that use them: **SQLLOG** for the SQL Mondrian generates, with execution times and row counts; **MDXLOG** for the MDX it runs; and **MONDRIAN** for detailed execution information, which is very verbose.

| Logger | At `debug` it logs | Used in |
| ------ | ------------------ | ------- |
| `mondrian.sql` | Every SQL statement, its execution time and its row count | Every workshop from here on |
| `mondrian.mdx` | Every MDX query and its execution time | [Mondrian SQL and MDX Logging](../04-mondrian-sql-and-mdx-logging/guide.md) |
| `mondrian.rolap.RolapUtil` | Warnings such as a crossjoin that could not be evaluated natively | Not in a workshop; its warning is described below |
| `mondrian.rolap.aggmatcher` | Which aggregate tables Mondrian recognized when it loaded a schema | [Design Aggregate Tables](../10-design-aggregate-tables/guide.md) |
| `mondrian` | Everything Mondrian logs; only for one schema and one query at a time | Not in this course |

In Pentaho Server 11.0 the appenders write to the server's `logs` folder, beside `pentaho.log`: `mondrian_sql.log`, `mondrian_mdx.log` and `mondrian.log`.

<div class="pcm-embed-card" data-href="https://docs.pentaho.com/install/9.3-install/multidimensional-data-modeling-in-pentaho/olap-log-output/analysis-sql-output-logging" data-title="Analysis SQL output logging"></div>

### 3. Reading a SQL Log Entry

> **Note:**
>
> #### **Reading a SQL Log Entry**
>
> Each SQL statement appears in the log more than once: when Mondrian sends it, and when the rows are back. The entries share a statement number, so you can pair them.

A statement that loads a segment of cells looks like this in the log, shortened:

```text
DEBUG [mondrian.sql] 14: Segment.load: executing sql [select `DIM_TIME`.`YEAR_ID` as `c0`, `PRODUCTS`.`PRODUCTLINE` as `c1`, sum(`ORDERFACT_BIG`.`TOTALPRICE`) as `m0` from ... group by ...]
DEBUG [mondrian.sql] 14: , exec 2843 ms
DEBUG [mondrian.sql] 14: , exec+fetch 2851 ms, 21 rows
```

| Part | What it tells you |
| ---- | ----------------- |
| `14:` | The statement number, the same on every line about this statement |
| `Segment.load` | What Mondrian was doing: loading cells. `SqlTupleReader` and `SqlMemberSource` lines load members |
| `exec` | Time until the database started returning rows: the database's own work |
| `exec+fetch`, `rows` | Time until the last row arrived, and how many rows came back |

Each line also starts with the date and time. The names are in backticks because the sample data is in MySQL, and Mondrian quotes names the way the database does. The stock Steel Wheels cube you use first reads the server's own HSQLDB sample database, so its log shows names in double quotes, `"ORDERFACT"."TOTALPRICE"`; the slow cube the course builds reads MySQL, and shows backticks.

A long `exec` with few rows is the signature of a summary query over a large fact table: the database reads every fact row to return a handful of totals. An aggregate table is made for that statement.

### 4. What to Look For

> **Note:**
>
> #### **What to Look For**
>
> The Pentaho documentation lists the log entries most worth watching when you tune a report. Each one points at a different fix.

* **SQL with high execution times.** The statement to fix first.
* **SQL that returns large volumes of data**, more than about 1,000 rows. Mondrian is fetching detail it then rolls up itself.
* **SQL that does not join tables, or has no filter.** A member query reading a whole dimension, often from a high-cardinality level.
* **Each statement reported twice.** Mondrian fetched the first record, then all of them.
* **`Unable to use native SQL evaluation for 'NonEmptyCrossJoin'`** from `mondrian.rolap.RolapUtil`. The crossjoin runs in memory. A **contains** filter is a common cause; an **includes** filter, or a more selective one, lets the database do the work.

Base every change on these entries. A change made without a log entry behind it is a guess.

The six usual suspects of [Where Analytics Time Goes](../02-where-analytics-time-goes/guide.md) each leave a mark of their own. The diagram below reads each row left to right: the mark you find in the logs, the cause it points to, and the fix with the lesson that makes it. A long exec that returns a few rows asks for an aggregate table; a filtered query as slow as an unfiltered one, for indexes; SQL on every run, for a cache that is on and primed after each load. Thousands of members before any cell, the `NonEmptyCrossJoin` warning, and times that grow run after run with garbage-collection pauses in `pentaho.log` point at the report design, the filter, and the server's memory.

<div align="center">
<figure>
<img src="../_assets/images/log-mark-to-fix.png" alt="Six rows, from the mark in the logs to its cause to the fix. A long exec with few rows: no aggregate table, so build one. A filtered query as slow as an unfiltered one: missing indexes. SQL on every run: a cold cache, so turn it on and prime it. Thousands of members first: a high-cardinality level on the rows. The NonEmptyCrossJoin warning: a contains filter; use includes. Times that grow run after run: too little memory, so check -Xmx." width="800">
<figcaption>From the mark in the logs to the fix, and the lesson that makes each fix</figcaption>
</figure>
</div>

::::

---

> **Tip:** Next, you switch on the Mondrian SQL and MDX logs on the Pentaho Server and read your first entries: [Mondrian SQL and MDX Logging](../04-mondrian-sql-and-mdx-logging/guide.md).
