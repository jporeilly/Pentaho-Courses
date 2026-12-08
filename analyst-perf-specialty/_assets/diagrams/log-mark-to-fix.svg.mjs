// From log mark to fix: the six usual suspects of a slow cube, each read
// left to right, from the mark it leaves in the logs, to its cause, to
// the fix and the lesson that makes it. It sits at the end of section 4,
// "What to Look For", of 03-overview-of-finding-slow-queries/guide.md,
// where the course turns log entries into fixes.
//
// Every fact comes from the course's own lessons:
//   - 02-where-analytics-time-goes, section 3 ("The Usual Suspects"): the
//     six causes and the mark each leaves in the logs, in the lesson's
//     order:
//       * No aggregate table for a common summary view: a GROUP BY on
//         the full fact table that returns a few dozen rows after
//         reading hundreds of thousands.
//       * Missing indexes on the fact table's foreign keys: a filtered
//         query that takes as long as an unfiltered one.
//       * A cold cache: every run sends SQL; nothing is answered from
//         memory.
//       * A high-cardinality level on the rows: a member query returning
//         thousands of rows before any cell is fetched.
//       * A contains filter: "Unable to use native SQL evaluation for
//         'NonEmptyCrossJoin'" from mondrian.rolap.RolapUtil, and the
//         crossjoin done in memory.
//       * Too little memory for the server: times that grow run after
//         run, and garbage-collection pauses in pentaho.log.
//   - 02, section 2 ("Query Time and Execution Time"): the fixes,
//     aggregate tables and indexes for query time; native evaluation in
//     mondrian.properties and a report designed with low-cardinality
//     fields first for execution time.
//   - 03-overview-of-finding-slow-queries, section 3: a long exec with
//     few rows is the signature of a summary query over a large fact
//     table, and an aggregate table is made for that statement. Section
//     4: an includes filter, or a more selective one, lets the database
//     do the work a contains filter leaves in memory.
//   - Where each fix is made: 10-design-aggregate-tables (aggregates);
//     11-indexes-and-the-star-schema (indexes); 07-tune-the-mondrian-
//     cache part 3 (disableCaching=false: with the cache off every run is
//     cold), part 4 (the mondrian.native.* properties) and part 5 (the
//     Java heap, -Xmx in start-pentaho.bat, raised with the server's
//     administrator); 08-flush-and-prime-the-cache part 6 (prime the
//     cache with a scheduled run after the load).
//
// The coordinator's list named five rows ("times growing over the day"
// for the heap); the lesson's table has six, and says "run after run",
// so the diagram follows the lesson.
//
// Icons: scroll-text a log file (as in request-path), circle-x a cause
// (the wrong state), wrench a fix; see this folder's README.
//
// Run from this folder:   node log-mark-to-fix.svg.mjs
// It writes log-mark-to-fix.svg here and ../images/log-mark-to-fix.png at
// twice the size.
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

// Canvas and grid: three columns, the mark (widest, for the log's own
// wording), the cause and the fix, 48px apart for a short arrow. Six
// rows of 72px boxes, 20px apart; each column sits in its own panel.
const MW = 340, CW = 260, FW = 320, GAP = 48;
const XM = 32, XC = XM + MW + GAP, XF = XC + CW + GAP;
const BH = 72, STEP = BH + 20, TOP = 66;
const ROWS = 6;
const PANEL_H = 50 + ROWS * STEP - 20 + 16;
const d = new Diagram(XF + FW + 32, 16 + PANEL_H + 16);

// ── The three panels ───────────────────────────────────────────────────
// Amber: what you read in the logs (a check). Red: the cause, what is
// wrong. Green: the fix, a change you make.
d.panel({ x: XM - 16, y: 16, w: MW + 32, h: PANEL_H, role: 'check', iconName: 'scroll-text', title: 'The mark in the logs' });
d.panel({ x: XC - 16, y: 16, w: CW + 32, h: PANEL_H, role: 'reject', iconName: 'circle-x', title: 'The cause' });
d.panel({ x: XF - 16, y: 16, w: FW + 32, h: PANEL_H, role: 'write', iconName: 'wrench', title: 'The fix, and where you make it' });

// ── The six rows, in lesson 02's order ─────────────────────────────────
// Each row: [mark title, mark lines, cause title, cause lines, fix
// title, fix lines]. The fix's last line names the lesson that makes it.
const ROWS_DATA = [
  ['Long exec, few rows', ['a GROUP BY on the full fact table', 'returns a few dozen rows'],
    'No aggregate table', ['for a common summary view'],
    'Build an aggregate table', ['Design Aggregate Tables']],
  ['Filtered as slow as unfiltered', ['a filtered query takes as long', 'as an unfiltered one'],
    'Missing indexes', ["on the fact table's foreign keys"],
    'Index the star schema', ['Indexes and the Star Schema']],
  ['SQL on every run', ['every run sends SQL; nothing', 'is answered from memory'],
    'A cold cache', ['cache off, or empty', 'after a flush'],
    'Cache on, primed after a load', ['Tune the Mondrian Cache;', 'Flush and Prime the Cache']],
  ['Thousands of members first', ['a member query returns thousands', 'of rows before any cell is fetched'],
    'High-cardinality level', ['on the rows'],
    'Low-cardinality fields first', ['in the report design:', 'Where Analytics Time Goes']],
  ['NonEmptyCrossJoin warning', ['"Unable to use native SQL evaluation"', 'from mondrian.rolap.RolapUtil'],
    'A contains filter', ['the crossjoin runs in memory'],
    'An includes filter', ['and native evaluation on:', 'Tune the Mondrian Cache']],
  ['Times grow run after run', ['and garbage-collection pauses', 'in pentaho.log'],
    'Too little memory', ['for the server'],
    'Check the Java heap, -Xmx', ["with the server's administrator:", 'Tune the Mondrian Cache']],
];

// Draw each row: the three boxes, and an arrow from mark to cause and
// from cause to fix, straight across the gaps between the panels.
ROWS_DATA.forEach(([mt, ml, ct, cl, ft, fl], i) => {
  const y = TOP + i * STEP;
  const m = d.box({ x: XM, y, w: MW, h: BH, role: 'check', iconName: 'scroll-text', title: `${i + 1}  ${mt}`, lines: ml });
  const c = d.box({ x: XC, y, w: CW, h: BH, role: 'reject', iconName: 'circle-x', title: ct, lines: cl });
  const f = d.box({ x: XF, y, w: FW, h: BH, role: 'write', iconName: 'wrench', title: ft, lines: fl });
  d.arrow({ x1: m.r, y1: m.cy, x2: c.x - 3, y2: c.cy, straight: true });
  d.arrow({ x1: c.r, y1: c.cy, x2: f.x - 3, y2: f.cy, straight: true });
});

d.write(import.meta.url);
