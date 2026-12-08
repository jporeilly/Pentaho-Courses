# Overview of Mondrian Caching

<div class="pcm-intro">

The warm run of your slow report was fast because Mondrian answered it from memory. Mondrian keeps the schema, the members of each level and the cells it has loaded, and shares them between users, so most queries on a busy server never reach the database. This module explains what is cached and for how long, how to tune the cache in `mondrian.properties`, and how to flush and prime it when the data changes.

</div>

**What You'll Learn**

* **What Mondrian caches** - the schema, the members, the cell segments and calculated expressions.
* **How a query uses the cache** - the order Mondrian looks for a segment, and when it rolls one up in memory.
* **The properties that matter** - the `mondrian.properties` settings for the cache and for large fact tables.
* **When the cache goes stale** - why a data load needs a flush, and the ways to flush and prime.

:::: tabs

### 1. What Mondrian Caches

> **Note:**
>
> #### **What Mondrian Caches**
>
> Mondrian holds four kinds of thing in memory. Each one saves a different trip to the database, and each one is flushed differently.

| Cache | What it holds | Saves |
| ----- | ------------- | ----- |
| Schema cache | Each schema, parsed and validated, with its aggregate tables recognized | Reading and checking the schema `.xml` on every query |
| Member cache | The members of each level once read: territories, product lines, years | The member queries against the dimension tables |
| Segment cache | *Segments*: blocks of cells for one measure set over a set of level values, such as Sales and Quantity by territory, line and year | The `Segment.load` queries against the fact table |
| Expression cache | The results of expressions inside a query, such as a calculated member or a set | Re-evaluating the same expression in the same query |

The segment cache is the one that matters for a slow cube: it is what made the warm run of `Slow-Sales-by-Line` fast. A segment loaded for one user's report answers every later report that needs the same cells, for any user with the same access.

### 2. How a Query Uses the Cache

> **Note:**
>
> #### **How a Query Uses the Cache**
>
> For each segment a query needs, Mondrian looks in memory before it writes any SQL. The Pentaho documentation gives the order.

1. Parse the query and work out which segments it needs.
2. Look in the local cache, if it is enabled.
3. If the segment is not there, look in the external segment cache, when one is configured, and copy it into the query cache.
4. If it is not there either, load it with SQL into the query cache, and send it to the external cache so other Mondrian nodes can reuse it.
5. Answer the query, and release the segment from the query cache. If the local cache is enabled, keep a weak reference to it there.

A *weak reference* lets the Java virtual machine reclaim the memory when it needs it. Cached segments therefore survive only as long as the server has memory to spare: a server short of heap forgets its cache and goes back to the database.

Mondrian can also answer a coarser query from finer segments it already holds. With `mondrian.rolap.EnableInMemoryRollup` on, a report by year can be summed in memory from segments by quarter, with no new SQL.

<div align="center">
<figure>
<img src="../_assets/images/segment-lookup.png" alt="Mondrian's search for a segment: parse the query, then the local cache if enabled, then the external segment cache if configured, and only then SQL, a Segment.load against the fact table. A hit in the external cache is copied into the query cache; loaded rows go to both. With EnableInMemoryRollup on, finer segments are rolled up in memory. After the answer, a weak reference is kept, which the JVM reclaims when short of heap." width="800">
<figcaption>How a query finds a segment: memory first, SQL last, and a weak reference afterwards</figcaption>
</figure>
</div>

<div class="pcm-embed-card" data-href="https://docs.pentaho.com/install/10.2-install/multidimensional-data-modeling-in-pentaho/mondrian-cache-control/segment-cache-architecture" data-title="Segment cache architecture"></div>

### 3. The Properties That Matter

> **Note:**
>
> #### **The Properties That Matter**
>
> Mondrian's low-level settings are in `pentaho-solutions/system/mondrian/mondrian.properties` on the Pentaho Server. The server reads the file when it starts.

| Property | What it does |
| -------- | ------------ |
| `mondrian.rolap.star.disableCaching` | `true` turns the segment cache off: every query goes to the database. For testing only |
| `mondrian.rolap.EnableInMemoryRollup` | Rolls finer cached segments up to answer a coarser query |
| `mondrian.expCache.enable` | Caches expression results within a query |
| `mondrian.rolap.queryTimeout` | Cancels an MDX query whose SQL runs longer than this many seconds; `0` means never |
| `mondrian.result.limit`, `mondrian.rolap.iterationLimit` | The largest result and in-memory iteration Mondrian accepts, so one runaway query cannot fill the heap |
| `mondrian.native.crossjoin.enable` and the other `mondrian.native.*.enable` | Push crossjoins, top counts, filters and non-empty checks down to SQL, instead of evaluating them in memory |
| `mondrian.rolap.maxConstraints` | The largest `IN` list Mondrian puts in one SQL statement |

The Pentaho documentation recommends, for large data warehouses: `mondrian.result.limit=5000000`, `mondrian.rolap.iterationLimit=5000000`, `mondrian.rolap.queryTimeout=300`, the native evaluation properties `true`, and `mondrian.rolap.maxConstraints=1000`. Pentaho Server 11.0 ships its `mondrian.properties` with every one of these values already set, the cache on, and `EnableInMemoryRollup` left at Mondrian's default, `true`; [Tune the Mondrian Cache](../07-tune-the-mondrian-cache/guide.md) checks them.

Two more settings sit outside `mondrian.properties`. The Java heap, set in the server's start script, decides how much the cache can hold. And an external segment cache, shared by the nodes of a cluster, is configured in `pentaho-analysis-config.xml` in the web application's `WEB-INF/classes` folder, which also holds `DISABLE_LOCAL_SEGMENT_CACHE`, the switch for the local cache. A single Pentaho Server 11.0 does not ship that file: without it, the local segment cache is on, and that is what this course uses.

<div class="pcm-embed-card" data-href="https://docs.pentaho.com/pdia-admin/optimize-the-pentaho-system/performance-tuning/mondrian-performance-tips" data-title="Mondrian performance tips"></div>

### 4. When the Cache Goes Stale

> **Note:**
>
> #### **When the Cache Goes Stale**
>
> Mondrian never checks whether the database has changed. After a data load, the cached segments still hold yesterday's figures, and users see them until the cache is flushed.

| Way to flush | What it clears | Who uses it |
| ------------ | -------------- | ----------- |
| Analyzer's **Administration > Clear Cache** | Mondrian's cache, from inside a report | An administrator testing a report |
| **Tools > Refresh > Mondrian Schema Cache** in the User Console | Every schema, and with it the members and cells cached for it | An administrator after a data load |
| Importing a schema again | That schema's cache | Whoever publishes a schema change |
| Mondrian's CacheControl API | A chosen region of cells, or chosen members, in one schema | A program, such as a load process that knows which rows it changed |
| Restarting the server | Everything | A last resort |

A flush makes the next user's report a cold run. *Priming* puts that cold run somewhere nobody waits for it: a scheduled report that runs right after the load, so the cells are cached before the first user arrives.

In a cluster, flushes are not passed between Mondrian nodes: each node keeps its own cache and must be flushed on its own, or some users see stale figures. [Flush and Prime the Cache](../08-flush-and-prime-the-cache/guide.md) works through the single-server case.

<div class="pcm-embed-card" data-href="https://docs.pentaho.com/install/10.2-install/multidimensional-data-modeling-in-pentaho/mondrian-cache-control/segment-cache-architecture/cache-control-and-propagation" data-title="Cache control and propagation"></div>

::::

---

> **Tip:** Next, you measure what the cache is worth on the slow cube, and set the properties the Pentaho documentation recommends for large fact tables: [Tune the Mondrian Cache](../07-tune-the-mondrian-cache/guide.md).
