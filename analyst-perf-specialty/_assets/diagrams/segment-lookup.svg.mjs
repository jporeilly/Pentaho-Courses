// How a query finds a segment: the order Mondrian looks for each segment
// a query needs, memory before SQL, from 06-overview-of-mondrian-caching.
// Read left to right along the top row: parse, the local cache, the
// external segment cache, and only then SQL (Segment.load). Under each
// step, what happens when the segment is found there; all of them end in
// the answer, and the bottom row says what is kept afterwards and why a
// server short of heap forgets it. It sits at the end of section 2, "How
// a Query Uses the Cache", of 06-overview-of-mondrian-caching/guide.md,
// under the numbered list.
//
// Every fact comes from the course's own lessons:
//   - 06-overview-of-mondrian-caching, section 2 ("How a Query Uses the
//     Cache"), the order the Pentaho documentation gives:
//       1 Parse the query and work out which segments it needs.
//       2 Look in the local cache, if it is enabled.
//       3 If the segment is not there, look in the external segment
//         cache, when one is configured, and copy it into the query
//         cache.
//       4 If it is not there either, load it with SQL into the query
//         cache, and send it to the external cache so other Mondrian
//         nodes can reuse it.
//       5 Answer the query, and release the segment from the query
//         cache; if the local cache is enabled, keep a weak reference to
//         it there.
//     A weak reference lets the Java virtual machine reclaim the memory
//     when it needs it: a server short of heap forgets its cache and goes
//     back to the database. With mondrian.rolap.EnableInMemoryRollup on,
//     a coarser query is answered from finer segments already held: a
//     report by year summed in memory from segments by quarter, no new
//     SQL. The lesson does not number the rollup among the five steps,
//     so it is drawn as a dashed side branch.
//   - 06, section 1: Segment.load is the query against the fact table
//     that the segment cache saves.
//   - 06, section 3: the external segment cache is chosen in
//     pentaho-analysis-config.xml (Pentaho Analysis Enterprise Edition),
//     which also holds DISABLE_LOCAL_SEGMENT_CACHE.
//   - 07-tune-the-mondrian-cache, part 2 ("Watch a Rollup in Memory")
//     sees the rollup on the slow cube.
//
// Icons: cog Mondrian (as in every course), memory-stick the local
// cache, server the external segment cache (shared between nodes),
// database the SQL to the database, copy a copy into the query cache,
// share-2 a segment sent on to other nodes, layers a rollup of finer
// segments, circle-check the answer, unlink the weak reference,
// triangle-alert the heap running short. See this folder's README.
//
// Run from this folder:   node segment-lookup.svg.mjs
// It writes segment-lookup.svg here and ../images/segment-lookup.png at
// twice the size.
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

// Canvas and grid: four columns of same-size boxes, 56px apart for a
// "no" arrow and its pill. Row 0 holds the four steps; row 1 what
// happens when a step finds the segment; then the answer as a bar
// across all four columns; then, in two halves, what is kept after.
const BW = 236, BH = 72, GX = 56;
const COL = [32, 32 + (BW + GX), 32 + 2 * (BW + GX), 32 + 3 * (BW + GX)];
const W = COL[3] + BW + 32;
const R0 = 76, R1 = R0 + BH + 60, R2 = R1 + BH + 56, R3 = R2 + 60 + 44;
const d = new Diagram(W, R3 + 64 + 32);

// A box in column `c`, with its top at `y`.
const cell = (c, y, o) => d.box({ x: COL[c], y, w: BW, h: BH, ...o });

// ── The frame ──────────────────────────────────────────────────────────
// Slate: a supporting frame round the whole flow, with the rule it
// shows in its subtitle.
d.panel({ x: 16, y: 16, w: W - 32, h: R2 + 60 + 20 - 16, role: 'support', iconName: 'cog', title: 'How a query finds a segment', sub: 'for each segment the query needs, Mondrian looks in memory before it writes any SQL' });

// ── Row 0: the steps, in the documented order ──────────────────────────
// Violet: Mondrian's own work. Amber: the two checks of a cache. Green:
// the database, a store, reached only when both caches miss.
const parse = cell(0, R0, { role: 'engine', iconName: 'cog', title: '1  Parse the query', lines: ['work out which segments', 'it needs'] });
const local = cell(1, R0, { role: 'check', iconName: 'memory-stick', title: '2  In the local cache?', lines: ['looked in only if the', 'local cache is enabled'] });
const ext = cell(2, R0, { role: 'check', iconName: 'server', title: '3  In the external cache?', lines: ['the external segment cache,', 'when one is configured'] });
const sql = cell(3, R0, { role: 'store', iconName: 'database', title: '4  Load it with SQL', lines: ['Segment.load against', 'the fact table'] });

// The "no" path, straight along row 0.
d.arrow({ x1: parse.r, y1: parse.cy, x2: local.x - 3, y2: local.cy, straight: true });
d.arrow({ x1: local.r, y1: local.cy, x2: ext.x - 3, y2: ext.cy, straight: true, label: 'no' });
d.arrow({ x1: ext.r, y1: ext.cy, x2: sql.x - 3, y2: sql.cy, straight: true, label: 'no' });

// ── Row 1: what happens when a step finds the segment ──────────────────
// Column 0: the rollup, a side branch (dashed) from the local cache when
// only finer segments are there. Column 1 stays empty, so the local
// cache's "yes" runs straight down to the answer. Green: writes into the
// query cache.
const roll = cell(0, R1, { role: 'engine', iconName: 'layers', title: 'Roll up in memory', lines: ['a year from cached quarters,', 'no new SQL'] });
const copy = cell(2, R1, { role: 'write', iconName: 'copy', title: 'Copy it', lines: ['into the query cache'] });
const load = cell(3, R1, { role: 'write', iconName: 'share-2', title: 'Into the query cache', lines: ['then sent to the external', 'cache, for other nodes'] });

// The rollup branch: from the local cache's foot, down and left into the
// rollup box, drawn by hand (the kit's elbow turns the other way), with
// the property that switches it on in a pill.
const rx = local.x + 34;
d.edges.push(`<path d="M${rx} ${local.b}C${rx} ${roll.cy} ${rx} ${roll.cy} ${roll.r + 3} ${roll.cy}" fill="none" stroke="#64748b" stroke-width="1.7" stroke-dasharray="5 4" marker-end="url(#arrow)"/>`);
d.pill(rx + 6, (local.b + R1) / 2, 'only finer ones held');
d.pill(rx + 6, roll.cy + 32, 'EnableInMemoryRollup on');
// "yes" from the external cache down to the copy, and the SQL's rows
// down into the query cache.
d.arrow({ x1: ext.cx, y1: ext.b, x2: copy.cx, y2: copy.y - 3, straight: true, label: 'yes' });
d.arrow({ x1: sql.cx, y1: sql.b, x2: load.cx, y2: load.y - 3, straight: true, label: 'rows' });

// ── Row 2: the answer ──────────────────────────────────────────────────
// White: the result. Every path ends here: the local cache's "yes"
// straight down through the empty cell of row 1, and each box in row 1
// down from its foot.
const ans = d.bar({ x: 32, y: R2, w: W - 64, h: 60, role: 'result', iconName: 'circle-check', title: '5  Answer the query', line: 'from the segments now in the query cache, or rolled up in memory from finer ones' });
const lx = local.cx + 30;
d.arrow({ x1: lx, y1: local.b, x2: lx, y2: ans.y - 3, straight: true, label: 'yes', ly: (local.b + R1) / 2 });
[roll, copy, load].forEach((b) => d.arrow({ x1: b.cx, y1: b.b, x2: b.cx, y2: ans.y - 3, straight: true }));

// ── Row 3: what is kept afterwards ─────────────────────────────────────
// Below the frame. Slate: the release and the weak reference. Red: the
// failure, a server short of heap forgetting its cache.
const half = (W - 64 - 40) / 2;
const keep = d.bar({ x: 32, y: R3, w: half, h: 64, role: 'support', iconName: 'unlink', title: 'Then release it from the query cache', line: 'local cache enabled: keep a weak reference there' });
const lose = d.bar({ x: 32 + half + 40, y: R3, w: half, h: 64, role: 'reject', iconName: 'triangle-alert', title: 'Short of heap? The JVM reclaims it', line: 'the cache is forgotten: back to the database' });
d.arrow({ x1: keep.r, y1: keep.cy, x2: lose.x - 3, y2: lose.cy, straight: true });
d.arrow({ x1: keep.cx, y1: ans.b, x2: keep.cx, y2: keep.y - 3, straight: true });

d.write(import.meta.url);
