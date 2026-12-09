# Course diagrams

This course's diagrams are hand-laid SVG in the house style every
course shares (owner, 2026-11-12: "boxes the same size"; "prettier
with icons"; every course's diagrams follow the same style). They follow
one slow Analyzer report, `Slow-Sales-by-Line` on the `SlowSales` cube
and its 599,200-row `ORDERFACT_BIG`, from the click to the database and
back, name the course's own logs, properties, tables and row counts,
and draw only what the lessons state.

* Every diagram is `<name>.svg.mjs`, built from the shared kit in
  [`scripts/diagram-kit.mjs`](../../../../scripts/diagram-kit.mjs): panels
  with a colored title strip, same-size boxes with a Lucide icon in a
  white disc, table entities (`entity`), full-width bars, and arrows
  with their labels in white pills. Run it from this folder, and it
  writes `<name>.svg` and renders `../images/<name>.png` at twice its
  size through headless Chrome or Edge:

  ```bash
  # Rebuild one diagram: writes request-path.svg and ../images/request-path.png.
  node request-path.svg.mjs
  ```

* The PNG is twice the SVG's size, so a figure's `width` is the SVG's
  width, capped at 800 (the reading column). The script prints it.
* Edit the `.svg.mjs`, run it, and commit the script, the `.svg` and the
  `.png` together.
* Each script's header comment lists the facts it draws and the lesson
  each comes from. Check a change against the lesson first.
* The kit sizes a pill at 6.3px a character, a little narrow for a
  label in capitals, so a pill holding a column name pads it with
  spaces each side.

Color by role: blue a tool you use or a source you read (`ORDERFACT_BIG`,
a flush you run), violet an engine or a server (Mondrian, its cache, a
rollup in memory, a schedule on the Pentaho Server), teal a join or a
model (`CUSTOMER_W_TER` and the levels an aggregate answers), green a
store or a write (the database, an aggregate table, a segment written
into the query cache, the nightly load, a fix), amber the browser or a
check (Analyzer, a cache looked in, a mark read in the logs), red a
failure (a stale report, a cause of slowness, a heap running short),
slate a supporting frame or file (a log, the release of a segment),
stone something that is not there (a lost dimension, a flush that does
not happen), white a result (the answer, a rule the answer keeps).

One icon per thing, following the other courses' diagrams where they
overlap:

| Icon | Thing |
| --- | --- |
| `chart-column` | Analyzer, and an Analyzer report (`Slow-Sales-by-Line`) |
| `monitor` | The browser, where Analyzer renders |
| `cog` | Mondrian |
| `memory-stick` | Mondrian's local cache |
| `server` | The external segment cache, shared between Mondrian nodes |
| `database` | The database, a query sent to it (`Segment.load`), or a write to it (the nightly load) |
| `table-2` | A fact table (`ORDERFACT_BIG`) |
| `sigma` | An aggregate table (`PERF_AGG_TERR_LINE_YEAR`, `AGG_CUST_QTR_ORDERFACT_BIG`) |
| `users` | `CUSTOMER_W_TER` |
| `layers` | A collapsed level, or a rollup of finer segments in memory |
| `ban` | A lost dimension, or a step that does not happen |
| `copy` | A segment copied into the query cache |
| `share-2` | A segment sent on to the external cache |
| `unlink` | A segment released, with only a weak reference kept |
| `triangle-alert` | A server short of heap |
| `scroll-text` | A log (`mondrian_sql.log`, `mondrian_mdx.log`, Analyzer's log) |
| `circle-x` | A cause of slowness, or stale figures |
| `wrench` | A fix |
| `refresh-cw` | A cache flush |
| `calendar-clock` | A schedule on the Pentaho Server |
| `circle-check` | The answer to a query |
| `trending-up` | Work that grows with the fact table |
| `equal` | An aggregate's answer, the same as the fact table's |
| `route` | The request path |

| Diagram | Page |
| --- | --- |
| `lab-machine` | Before You Start: the Ubuntu lab machine, its three tools (Google Chrome, the terminal, DBeaver), the Pentaho Server with Mondrian and its logs and settings, and MySQL sampledata on port 3306 |
| `request-path` | Where Analytics Time Goes, section 1: the six stages of one request, the log that times each, and stage 4, the only one that grows with the fact table |
| `log-mark-to-fix` | Overview of Finding Slow Queries, section 4: the six usual suspects of lesson 02, from the mark in the logs to the cause to the fix and its lesson |
| `segment-lookup` | Overview of Mondrian Caching, section 2: how a query finds a segment, local cache, external cache, then `Segment.load`, with the in-memory rollup and the weak reference |
| `stale-flush-prime` | Flush and Prime the Cache, before the tabs: the nightly load without a flush, and with a flush and a scheduled priming run |
| `agg-collapsed-kept-lost` | Overview of Aggregates and the Database, section 1: `ORDERFACT_BIG` beside its two aggregates, collapsed, kept and lost, each with `FACT_COUNT` |
