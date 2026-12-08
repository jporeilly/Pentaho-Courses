// The request path: one Analyzer report from the click to the cells on
// the screen, in the six stages of 02-where-analytics-time-goes, with the
// log that shows each stage's time beside it, and stage 4, the database,
// marked as the only stage that grows with the fact table. It sits at the
// end of section 1, "The Request Path", of
// 02-where-analytics-time-goes/guide.md, under the stage table.
//
// Every fact comes from the course's own lessons:
//   - 02-where-analytics-time-goes, section 1 ("The Request Path"):
//       * Analyzer does not query the database itself: it writes MDX,
//         Mondrian turns the MDX into SQL, and only the SQL reaches the
//         database.
//       * The six stages, numbered as the lesson numbers them:
//         1 Analyzer turns the layout into one MDX query and sends it;
//           its time is in Analyzer's Administration > Log.
//         2 Mondrian parses and plans: resolves every member the MDX
//           names, from the member cache or with SQL against the
//           dimension tables; the MDX log.
//         3 Mondrian looks in its cache: works out which cells it needs
//           and which it holds in cached segments; the SQL log, with no
//           SQL for cached cells.
//         4 The database runs a GROUP BY over the fact table for each
//           segment Mondrian is missing; the SQL log, statement by
//           statement.
//         5 Mondrian evaluates: fills the cells, computes calculated
//           members, sorts and totals; Analyzer's log, between the SQL
//           and the render.
//         6 Analyzer renders the table or chart in the browser;
//           Analyzer's log, and the browser.
//       * Stage 4 is the only one that grows with the fact table: a
//         report on 3,000 rows and the same report on 600,000 rows send
//         the same MDX and the same SQL; only the database's work
//         changes.
//   - 04-mondrian-sql-and-mdx-logging: the MDX log is mondrian_mdx.log
//     (each query, then a line with its execution time in milliseconds),
//     the SQL log mondrian_sql.log (each statement, then its exec and
//     exec+fetch lines), both in tomcat\logs.
//   - 05-profile-a-slow-analyzer-report, parts 4 and 5: Analyzer's log
//     is More actions and options > Administration > Log; the rows a
//     Segment.load returns are the cells on the screen.
//
// Icons follow the other courses' diagrams: chart-column Analyzer, cog
// Mondrian, database the database, monitor the browser, scroll-text a
// log file; memory-stick Mondrian's cache. See this folder's README.
//
// Run from this folder:   node request-path.svg.mjs
// It writes request-path.svg here and ../images/request-path.png at
// twice the size.
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

// Canvas and grid. Column A holds the six stages, top to bottom; column
// B the log that times each one, in the same row. Column A starts 80px
// in, leaving a lane on its left for the "cached cells" arrow that skips
// stage 4. The 44px between rows holds a one-line pill on each hop; the
// 112px between columns holds the panels' edges and a short arrow.
const BW = 288, BH = 72, GAP = 44, PITCH = BH + GAP;
const XA = 96, XB = XA + BW + 112;
const TOP = 66; // the first row, under the panels' one-line title strips
const ROWS = 6;
const PANEL_B = TOP + ROWS * PITCH - GAP + 16; // the panels' bottom edge
const d = new Diagram(XB + BW + 36, PANEL_B + 108);

// A stage in column A, and a log in column B, in row `i` (0 to 5).
const stage = (i, o) => d.box({ x: XA, y: TOP + i * PITCH, w: BW, h: BH, ...o });
const log = (i, o) => d.box({ x: XB, y: TOP + i * PITCH, w: BW, h: BH, ...o });

// ── The two panels ─────────────────────────────────────────────────────
// Slate: supporting frames. The left one holds the path and its lane;
// the right one the logs.
d.panel({ x: 16, y: 16, w: XA + BW + 16 - 16, h: PANEL_B - 16, role: 'support', iconName: 'route', title: 'The request path: one report' });
d.panel({ x: XB - 16, y: 16, w: BW + 32, h: PANEL_B - 16, role: 'support', iconName: 'scroll-text', title: 'Where you see its time' });

// ── Column A: the six stages, numbered as lesson 02 numbers them ───────
// Amber: Analyzer, in the browser. Violet: Mondrian, the engine (its
// cache gets the memory-stick icon). Green: the database, a store.
const s1 = stage(0, { role: 'browser', iconName: 'chart-column', title: '1  Analyzer', lines: ['turns the report layout', 'into one MDX query'] });
const s2 = stage(1, { role: 'engine', iconName: 'cog', title: '2  Mondrian parses and plans', lines: ['resolves every member the', 'MDX names, cached or by SQL'] });
const s3 = stage(2, { role: 'engine', iconName: 'memory-stick', title: '3  Mondrian looks in its cache', lines: ['which cells it needs, and which', 'it holds in cached segments'] });
const s4 = stage(3, { role: 'store', iconName: 'database', title: '4  The database', lines: ['a GROUP BY over the fact table', 'for each missing segment'] });
const s5 = stage(4, { role: 'engine', iconName: 'cog', title: '5  Mondrian evaluates', lines: ['fills the cells, calculated', 'members, sorts and totals'] });
const s6 = stage(5, { role: 'browser', iconName: 'monitor', title: '6  Analyzer renders', lines: ['draws the table or chart', 'in the browser'] });

// The hops, straight down column A. Each pill names what travels to the
// next stage.
const hops = [
  [s1, s2, 'MDX'],
  [s2, s3, 'members resolved'],
  [s3, s4, '  SQL for each missing segment  '],
  [s4, s5, 'rows: one per cell'],
  [s5, s6, 'the filled cells'],
];
hops.forEach(([a, b, label]) => d.arrow({ x1: a.cx, y1: a.b, x2: b.cx, y2: b.y - 3, straight: true, label }));

// Cells already cached skip the database: a dashed arrow from stage 3's
// left edge round to stage 5's, drawn by hand in the lane left of
// column A, with its label in a narrow pill in that lane.
d.edges.push(`<path d="M${s3.x} ${s3.cy}C${XA - 60} ${s3.cy} ${XA - 60} ${s5.cy} ${s5.x - 3} ${s5.cy}" fill="none" stroke="#64748b" stroke-width="1.7" stroke-dasharray="5 4" marker-end="url(#arrow)"/>`);
d.pill(XA - 44, s4.cy, ['cached', 'cells:', 'no SQL']);

// ── Column B: the log that times each stage ────────────────────────────
// Slate: supporting files. Analyzer's log times stages 1, 5 and 6; the
// MDX log stage 2; the SQL log stages 3 and 4.
const logs = [
  log(0, { role: 'support', iconName: 'scroll-text', title: "Analyzer's log", lines: ['Administration > Log:', 'the request, start to end'] }),
  log(1, { role: 'support', iconName: 'scroll-text', title: 'mondrian_mdx.log', lines: ['each MDX query, then its', 'execution time in ms'] }),
  log(2, { role: 'support', iconName: 'scroll-text', title: 'mondrian_sql.log', lines: ['no SQL at all for the', 'cells already cached'] }),
  log(3, { role: 'support', iconName: 'scroll-text', title: 'mondrian_sql.log', lines: ['statement by statement,', 'with exec and exec+fetch'] }),
  log(4, { role: 'support', iconName: 'scroll-text', title: "Analyzer's log", lines: ['the gap between the SQL', 'and the render'] }),
  log(5, { role: 'support', iconName: 'scroll-text', title: "Analyzer's log; the browser", lines: ['the time to draw the', 'table or chart'] }),
];

// Each stage points across to its log: a dashed line, since the log
// watches the stage rather than taking part in the request.
[s1, s2, s3, s4, s5, s6].forEach((s, i) => d.arrow({ x1: s.r, y1: s.cy, x2: logs[i].x - 3, y2: logs[i].cy, straight: true, dashed: true }));

// ── The stage that grows ───────────────────────────────────────────────
// A bar under the panels says why stage 4 is the one to watch, with the
// row counts lesson 02 gives.
d.bar({ x: 16, y: PANEL_B + 20, w: d.w - 32, h: 64, role: 'store', iconName: 'trending-up', title: 'Only stage 4 grows with the fact table', line: 'the same report on 3,000 rows or 600,000 sends the same MDX and SQL; only the database\'s work changes' });

d.write(import.meta.url);
