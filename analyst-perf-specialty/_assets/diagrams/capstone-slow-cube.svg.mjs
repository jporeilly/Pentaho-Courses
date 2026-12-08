// Capstone: the Regional Sales Review, from Analyzer down to the
// tables, and what the learner adds at each layer.
//
// Facts it draws, and where each comes from (the capstone's own guide,
// 12-capstone-make-a-slow-cube-fast):
//   - Inputs: the two reports, Regional-Sales-Review and
//     EMEA-Lines-by-Quarter, on the SalesReview cube; ORDERFACT_REVIEW
//     in MySQL sampledata, 898,800 rows, no indexes.
//   - Stage 2: segment cache on, limits and native evaluation for a
//     large fact table (mondrian.properties in Suggested shape).
//   - Stage 3: aggregate tables built from ORDERFACT_REVIEW by
//     aggregates.sql, fact counts adding up to 898,800, declared in
//     steelwheels-review-fast.xml imported over SteelWheelsReview,
//     without changing a figure on the reports (Objectives).
//   - Stage 4: indexes.sql on ORDERFACT_REVIEW and the dimension columns.
//   - Stage 5: flush from a script after a load, prime
//     Regional-Sales-Review with a scheduled run.
//   - The hand-in table: five files in capstone\solution, and
//     slowest-before.txt / slowest-after.txt in capstone\out.
//
// Run: node capstone-slow-cube.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const d = new Diagram(800, 612);

// --- Analyzer -----------------------------------------------------------------
d.panel({ x: 16, y: 16, w: 768, h: 130, role: 'browser', iconName: 'chart-column', title: 'Analyzer: the directors open the review', sub: 'Public, on the cube SalesReview' });
const r1 = d.box({ x: 32, y: 72, w: 360, h: 58, role: 'browser', iconName: 'calendar-clock', title: 'Regional-Sales-Review', lines: ['primed by a schedule after the load'] });
const r2 = d.box({ x: 408, y: 72, w: 360, h: 58, role: 'browser', iconName: 'chart-column', title: 'EMEA-Lines-by-Quarter', lines: ['Sales by line, years and quarters'] });

// --- Mondrian ------------------------------------------------------------------
const srv = d.panel({ x: 16, y: 184, w: 768, h: 130, role: 'server', iconName: 'server', title: 'Pentaho Server: Mondrian', sub: 'the segment cache on, with limits for a large cube' });
const schema = d.box({ x: 32, y: 240, w: 360, h: 58, role: 'server', iconName: 'file-code', title: 'steelwheels-review-fast.xml', lines: ['the cube, with your aggregates declared'] });
d.box({ x: 408, y: 240, w: 360, h: 58, role: 'server', iconName: 'zap', title: 'Segment cache', lines: ['flushed by a script after each load'] });
d.arrow({ x1: r1.cx, y1: r1.b, x2: r1.cx, y2: srv.y - 3, vertical: true, label: 'MDX' });
d.arrow({ x1: r2.cx, y1: r2.b, x2: r2.cx, y2: srv.y - 3, vertical: true, label: 'MDX' });

// --- MySQL sampledata--------------------------------------------------------------
const db = d.panel({ x: 16, y: 352, w: 768, h: 156, role: 'store', iconName: 'database', title: 'MySQL sampledata', sub: 'every figure on both reports stays the same' });
d.box({ x: 32, y: 408, w: 232, h: 84, role: 'store', iconName: 'table', title: 'ORDERFACT_REVIEW', lines: ['898,800 rows,', 'the slow baseline'] });
d.box({ x: 284, y: 408, w: 232, h: 84, role: 'store', iconName: 'layers', title: 'Aggregates', lines: ['from aggregates.sql,', 'fact counts: 898,800'] });
d.box({ x: 536, y: 408, w: 232, h: 84, role: 'store', iconName: 'search', title: 'Indexes', lines: ['from indexes.sql, on the', 'fact and dimensions'] });
d.arrow({ x1: schema.cx, y1: schema.b, x2: schema.cx, y2: db.y - 3, vertical: true, label: 'SQL on a cold run' });

// --- Hand-over -------------------------------------------------------------------
d.bar({ x: 16, y: 540, w: 768, h: 56, role: 'tool', iconName: 'folder', title: 'capstone\\solution and capstone\\out', line: 'schema, aggregates.sql, indexes.sql, timings.csv, README.md; slowest-before/after.txt' });

d.write(import.meta.url);
