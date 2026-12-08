// Collapsed, kept and lost: the slow cube's fact table, ORDERFACT_BIG,
// beside the two aggregate tables the course builds from it, column by
// column, so the three treatments of a dimension can be seen in the
// tables themselves. PERF_AGG_TERR_LINE_YEAR collapses Territory, Line
// and Years into their own columns and needs no join;
// AGG_CUST_QTR_ORDERFACT_BIG keeps the CUSTOMERNUMBER foreign key, which
// joins CUSTOMER_W_TER for every Markets and Customers level, collapses
// Years and Quarters, and loses Product and Order Status. Each aggregate
// carries FACT_COUNT. It sits at the end of section 1, "What an
// Aggregate Table Is", of
// 09-overview-of-aggregates-and-the-database/guide.md, under the
// treatment table.
//
// Every fact comes from the course's own lessons and files:
//   - 09-overview-of-aggregates-and-the-database, section 1: the three
//     treatments. Collapsed: the level's own column, such as TERRITORY or
//     YEAR_ID; answers that level and the levels above it, with no join;
//     PERF_AGG_TERR_LINE_YEAR: Territory, Line and Years. Kept: the fact
//     table's foreign key, such as CUSTOMERNUMBER; every level of the
//     dimension, through a join to the dimension table;
//     AGG_CUST_QTR_ORDERFACT_BIG: Markets and Customers at any level.
//     Lost: nothing in the table; only the dimension's All member;
//     Product and Order Status in AGG_CUST_QTR_ORDERFACT_BIG. Every
//     aggregate needs a fact count column. An aggregate changes where the
//     SQL reads, never the answer. Section 2: when none fits, Mondrian
//     reads the fact table, always correct and always slowest. Section
//     3: at most 84 rows against 599,200.
//   - 10-design-aggregate-tables/files/build_aggregates.sql: the columns
//     of both aggregates (TERRITORY, PRODUCTLINE, YEAR_ID; CUSTOMERNUMBER,
//     YEAR_ID, QTR_NAME; TOTALPRICE, QUANTITYORDERED and FACT_COUNT in
//     each), the GROUP BY of each, and the check that each FACT_COUNT
//     adds up to ORDERFACT_BIG's 599,200 rows.
//   - 10-design-aggregate-tables, part 2 checkpoint: PERF_AGG_TERR_LINE_
//     YEAR has at most 84 rows, AGG_CUST_QTR_ORDERFACT_BIG a few hundred.
//     Part 5: Country by Year reads AGG_CUST_QTR_ORDERFACT_BIG joined to
//     CUSTOMER_W_TER on CUSTOMERNUMBER.
//   - 10, files/solution/steelwheels-agg.xml: CUSTOMER_W_TER's level
//     columns, TERRITORY, COUNTRY, STATE, CITY (Markets) and CUSTOMERNAME
//     (Customers), keyed on CUSTOMERNUMBER.
//   - 05-profile-a-slow-analyzer-report/files/build_orderfact_big.sql:
//     ORDERFACT_BIG's columns (COPY_ID, ORDERNUMBER, PRODUCTCODE,
//     CUSTOMERNUMBER, TIME_ID, STATUS, QUANTITYORDERED, TOTALPRICE), 200
//     copies of ORDERFACT's 2,996 rows, 599,200 in all.
//
// In each table, the grey first column says what the column is: a key,
// a measure, a collapsed level, the kept foreign key, the fact count.
//
// Icons: table-2 a fact table, sigma an aggregate table (a group-by
// summary, as in the Data Prep course), users CUSTOMER_W_TER (as in the
// Semantic Model Editor course), layers a collapsed level, ban a lost
// dimension. See this folder's README.
//
// Run from this folder:   node agg-collapsed-kept-lost.svg.mjs
// It writes agg-collapsed-kept-lost.svg here and
// ../images/agg-collapsed-kept-lost.png at twice the size.
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

// Canvas and grid: three columns of tables, 300px wide (room for the
// longest name and its key badge). The fact table on the left; the two
// aggregates, one above the other, in the middle, 220px across from it
// for the GROUP BY pills; the dimension table and the notes on the
// right, 130px across for the join's pill.
const EW = 300;
const X1 = 32, X2 = X1 + EW + 220, X3 = X2 + EW + 130;
const W = X3 + EW + 32;
const YA = 32, YB = 290; // the tops of the two aggregates
const d = new Diagram(W, 700);

// ── The fact table ─────────────────────────────────────────────────────
// Blue: the source both aggregates are built from.
const fact = d.entity({ x: X1, y: 150, w: EW, role: 'source', iconName: 'table-2', title: 'ORDERFACT_BIG', fields: [
  ['copy 1-200', 'COPY_ID'],
  ['order', 'ORDERNUMBER'],
  ['product', 'PRODUCTCODE', 'FK'],
  ['customer', 'CUSTOMERNUMBER', 'FK'],
  ['time', 'TIME_ID', 'FK'],
  ['status', 'STATUS'],
  ['measure', 'QUANTITYORDERED'],
  ['measure', 'TOTALPRICE'],
] });
d.pill(fact.cx, fact.b + 24, '599,200 rows: 200 copies of 2,996');

// ── The aggregates ─────────────────────────────────────────────────────
// Green: stores. The first column of each names the treatment.
const perf = d.entity({ x: X2, y: YA, w: EW, role: 'store', iconName: 'sigma', title: 'PERF_AGG_TERR_LINE_YEAR', fields: [
  ['collapsed', 'TERRITORY'],
  ['collapsed', 'PRODUCTLINE'],
  ['collapsed', 'YEAR_ID'],
  ['measure', 'TOTALPRICE'],
  ['measure', 'QUANTITYORDERED'],
  ['fact count', 'FACT_COUNT'],
] });
d.pill(perf.cx, perf.b + 20, 'at most 84 rows; FACT_COUNT adds up to 599,200');
const cust = d.entity({ x: X2, y: YB, w: EW, role: 'store', iconName: 'sigma', title: 'AGG_CUST_QTR_ORDERFACT_BIG', fields: [
  ['kept', 'CUSTOMERNUMBER', 'FK'],
  ['collapsed', 'YEAR_ID'],
  ['collapsed', 'QTR_NAME'],
  ['measure', 'TOTALPRICE'],
  ['measure', 'QUANTITYORDERED'],
  ['fact count', 'FACT_COUNT'],
] });
d.pill(cust.cx, cust.b + 20, 'a few hundred rows; FACT_COUNT adds up to 599,200');

// The builds: an arrow from the fact table to each aggregate, with the
// GROUP BY that makes it in a pill in the gap.
d.arrow({ x1: fact.r, y1: fact.y + 60, x2: perf.x - 3, y2: perf.cy, label: ['GROUP BY TERRITORY,', 'PRODUCTLINE, YEAR_ID'] });
d.arrow({ x1: fact.r, y1: fact.b - 60, x2: cust.x - 3, y2: cust.cy, label: ['GROUP BY CUSTOMERNUMBER,', 'YEAR_ID, QTR_NAME'] });

// ── Right column: what each treatment answers ──────────────────────────
// Teal: the model's levels. Beside PERF_AGG_TERR_LINE_YEAR, the
// collapsed levels; beside AGG_CUST_QTR_ORDERFACT_BIG, the dimension
// table its kept key joins.
const col = d.box({ x: X3, y: perf.cy - 40, w: EW, h: 80, role: 'model', iconName: 'layers', title: 'Collapsed: no join', lines: ['Territory, Line and Years,', 'and the levels above them;', 'no foreign keys at all'] });
// A dashed line ties the note to the table it describes.
d.arrow({ x1: perf.r, y1: perf.cy, x2: col.x, y2: col.cy, straight: true, dashed: true, head: false });
const dim = d.entity({ x: X3, y: YB, w: EW, role: 'join', iconName: 'users', title: 'CUSTOMER_W_TER', fields: [
  ['key', 'CUSTOMERNUMBER', 'PK'],
  ['Territory', 'TERRITORY'],
  ['Country', 'COUNTRY'],
  ['State Prov.', 'STATE'],
  ['City', 'CITY'],
  ['Customer', 'CUSTOMERNAME'],
] });
// The join: a plain line from the kept key to the dimension's primary
// key (a key link, not a flow), named in a pill in the gap. The kit's
// pill is narrow for capitals, so the label is padded.
d.arrow({ x1: cust.r, y1: cust.rowY(0), x2: dim.x, y2: dim.rowY(0), straight: true, head: false });
d.pill((cust.r + dim.x) / 2, cust.rowY(0) - 26, ' the join ');
d.pill(dim.cx, dim.b + 20, ['Markets and Customers at any level,', 'through the join']);

// What AGG_CUST_QTR_ORDERFACT_BIG lost. Stone: not there at all.
d.box({ x: X2, y: cust.b + 52, w: EW, h: 72, role: 'off', iconName: 'ban', title: 'Lost: Product, Order Status', lines: ['no column at all; only', 'their All member'] });

// ── The rule underneath ────────────────────────────────────────────────
// White: the result an aggregate must not change.
d.bar({ x: 16, y: 620, w: W - 32, h: 64, role: 'result', iconName: 'equal', title: 'An aggregate changes where the SQL reads, never the answer', line: 'when no aggregate fits a query, Mondrian reads ORDERFACT_BIG: always correct, always slowest' });

d.write(import.meta.url);
