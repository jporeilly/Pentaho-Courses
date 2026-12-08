// Stale cache, flush and prime: the same nightly load drawn twice. In
// the top row nothing flushes the cache, so Mondrian goes on serving the
// segments it loaded before the load, and users see yesterday's
// figures. In the bottom row the load is followed by a flush (the User
// Console's menu or a script), then a scheduled run of the report that
// primes the cache, so the first user to open it gets a warm run with
// the new figures. It sits in 08-flush-and-prime-the-cache/guide.md,
// under the workshop's opening note and before its tabs, as the picture
// of what the workshop does.
//
// Every fact comes from the course's own lessons and files:
//   - 06-overview-of-mondrian-caching, section 4 ("When the Cache Goes
//     Stale"): Mondrian never checks whether the database has changed;
//     after a data load the cached segments still hold yesterday's
//     figures, and users see them until the cache is flushed. A flush
//     makes the next user's report a cold run; priming puts that cold
//     run somewhere nobody waits for it: a scheduled report that runs
//     right after the load, so the cells are cached before the first
//     user arrives.
//   - 08-flush-and-prime-the-cache:
//       * Part 2: stale-data.sql adds a 201st copy of every 2005 order
//         line to ORDERFACT_BIG, as if a late batch of orders had been
//         loaded overnight.
//       * Part 3: the report still shows the same APAC Classic Cars 2005
//         Sales and Quantity, and mondrian_sql.log gains no Segment.load;
//         the cells stay cached until something flushes them, or until
//         the server reclaims the memory.
//       * Part 4: Tools > Refresh > Mondrian Schema Cache; the next run
//         is cold, with new Segment.load statements on ORDERFACT_BIG, and
//         APAC Classic Cars 2005 is 201/200 of the figure written down.
//       * Part 5: a load process cannot select a menu; it calls the
//         server over HTTP when it finishes: flush-mondrian-cache.ps1.
//       * Part 6: a schedule of Slow-Sales-by-Line runs the cold run
//         (the SQL log gains the Segment.load statements of a cold run
//         although nobody opened the report); the report then opens at
//         warm speed with no new Segment.load. In production the
//         schedule runs after the load has finished, or the load starts
//         it.
//
// The plan asked for "the first director"; the lessons say "the first
// user", so the diagram does too.
//
// Icons: database a write to a table (the load, as in the Data Prep
// course), ban a step that does not happen, cog Mondrian's cache,
// circle-x stale figures, refresh-cw a flush, calendar-clock a schedule
// on the Pentaho Server (as in the Data Prep course), chart-column
// Analyzer and its report. See this folder's README.
//
// Run from this folder:   node stale-flush-prime.svg.mjs
// It writes stale-flush-prime.svg here and
// ../images/stale-flush-prime.png at twice the size.
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

// Canvas and grid: four columns of same-size boxes, 72px apart for an
// arrow and a short pill, in two rows, each row in its own panel. The
// boxes are 80px tall, for a title and up to three lines.
const BW = 236, BH = 80, GX = 72;
const COL = [32, 32 + (BW + GX), 32 + 2 * (BW + GX), 32 + 3 * (BW + GX)];
const W = COL[3] + BW + 32;
const PH = 50 + BH + 20; // a panel: title strip, a row of boxes, margin
const P1 = 16, P2 = P1 + PH + 24;
const d = new Diagram(W, P2 + PH + 16);

// A box in column `c` of the row whose panel starts at `py`.
const cell = (c, py, o) => d.box({ x: COL[c], y: py + 50, w: BW, h: BH, ...o });
// Arrows along a row, box to box, each with an optional pill.
const chain = (boxes, labels) => boxes.slice(1).forEach((b, i) => {
  const a = boxes[i];
  d.arrow({ x1: a.r, y1: a.cy, x2: b.x - 3, y2: b.cy, straight: true, label: labels[i] || [] });
});

// ── Row 1: without a flush ─────────────────────────────────────────────
// Red panel: the failure. Green: the load writes the table. Stone: the
// flush that does not happen. Violet: Mondrian's cache. Red: the stale
// report.
d.panel({ x: 16, y: P1, w: W - 32, h: PH, role: 'reject', iconName: 'circle-x', title: 'Without a flush: the cache goes stale' });
const a1 = cell(0, P1, { role: 'write', iconName: 'database', title: 'The nightly load', lines: ['adds late 2005 orders', 'to ORDERFACT_BIG'] });
const a2 = cell(1, P1, { role: 'off', iconName: 'ban', title: 'No flush', lines: ['Mondrian does not', 'watch the database'] });
const a3 = cell(2, P1, { role: 'engine', iconName: 'cog', title: 'The segment cache', lines: ['still holds the cells', 'loaded before the load'] });
const a4 = cell(3, P1, { role: 'reject', iconName: 'chart-column', title: "Yesterday's figures", lines: ['APAC Classic Cars 2005', 'unchanged, and no', 'Segment.load in the log'] });
chain([a1, a2, a3, a4], [[], [], 'served']);

// ── Row 2: flush, then prime ───────────────────────────────────────────
// Slate panel: the supporting routine. Green: the same load. Blue: the
// flush, a tool you (or the load) use. Violet: the schedule, run by the
// server. Amber: the report in the browser, warm.
d.panel({ x: 16, y: P2, w: W - 32, h: PH, role: 'support', iconName: 'refresh-cw', title: 'With a flush and a priming run, after every load' });
const b1 = cell(0, P2, { role: 'write', iconName: 'database', title: 'The nightly load', lines: ['adds late 2005 orders', 'to ORDERFACT_BIG'] });
const b2 = cell(1, P2, { role: 'tool', iconName: 'refresh-cw', title: 'Flush the cache', lines: ['Tools > Refresh > Mondrian', 'Schema Cache, or a script', 'the load calls over HTTP'] });
const b3 = cell(2, P2, { role: 'server', iconName: 'calendar-clock', title: 'A scheduled run', lines: ['of Slow-Sales-by-Line:', 'the cold run, with nobody', 'waiting for it'] });
const b4 = cell(3, P2, { role: 'browser', iconName: 'chart-column', title: 'The first user', lines: ['opens it at warm speed:', 'no new Segment.load,', "today's figures"] });
chain([b1, b2, b3, b4], [[], 'cold', 'warm']);

d.write(import.meta.url);
