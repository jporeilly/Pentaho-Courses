// The whole Certified Solution Analyst learning path: seven mandatory
// courses in a set order. First come the five core courses: Business
// Analyst (Practitioner), then the four Associate courses, Metadata
// Editor, Schema Workbench, Report Designer and CTools. Then come two
// Speciality courses, Embedded Analytics and Analytics Performance. The
// path ends at the Certified Solution Analyst certification and its
// proctored exam. Each step gives the course's level, its lessons, modules
// and time, where it runs and what it covers.
//
// It replaces the Mermaid path diagram on the Sandbox's "Solution Analyst"
// landing page, and is drawn the same way as the Solution Architect path
// (architect-install-certified/_assets/diagrams/sa-learning-path.svg.mjs).
// No lesson describes the path, so it is not embedded in a lesson. It
// lives here because Business Analyst opens the path.
//
// Facts it encodes, and where each comes from:
//   - Order, the seven courses, and that all seven are mandatory: the
//     course owner, 2026-11-29: "Ba Analytics - Practitioner, then the
//     Metadata Editor - Associate, Schema WorkBench - Associate, Report
//     Designer - Associate, CTools - Associate and the Speciality courses -
//     Embedded Analytics, Analytics Performance". The same order is in
//     scripts/lib/certification-paths.mjs, which every course.json on the
//     path copies.
//   - Levels: each course.json "level". analyst-ba-practitioner is
//     Practitioner; the four bi-developer-*-associate courses are
//     Associate; analyst-embed-specialty and analyst-perf-specialty are
//     Specialty.
//   - Lessons, modules and time: the Sandbox course pages' headline
//     numbers, which are the figures learners see.
//       Business Analyst: 15 lessons, 6 modules, ~6h 40m.
//       Metadata Editor: 13, 6, ~9h 15m.
//       Schema Workbench: 18, 9, ~11h.
//       Report Designer: 39, 11, ~15h 30m.
//       CTools: 16, 6, ~7h 55m.
//       Embedded Analytics: 12, 5, ~7h.
//       Analytics Performance: 12, 5, ~6h 40m.
//   - What each covers: the path page's stepper text for the five core
//     courses, and each Speciality page's opening paragraph.
//   - Where each runs: the five core courses run in a hosted lab (path
//     page, "Do I need my own Pentaho environment?"). The two Specialities
//     run on a Windows lab machine and are still being written: their
//     Sandbox pages say "coming soon" and "on a Windows lab machine".
//   - The hand-off labels: the four from the old Mermaid diagram, re-paired
//     for the new order (Metadata Editor now comes before Schema
//     Workbench), plus two new ones for the Specialities.
//   - Build: the owner, 2026-11-26, writes it "11.0.0.3 (SP3)".
//
// Colors by role: slate for the two groups and the build note; blue for
// Business Analyst (the User Console, a tool you use); teal for the two
// modelling courses (Metadata Editor, Schema Workbench) and Analytics
// Performance, which tunes those models; violet for the courses that build
// content on the server (Report Designer, CTools, Embedded Analytics);
// amber for the certification (a check).
// Icons: chart-pie the User Console, table-2 a metadata domain, boxes a
// cube, file-text a report, layout-dashboard a dashboard, app-window
// another application, gauge performance, award the certification, tag
// the build.
//
// Run from this folder:   node sn-learning-path.svg.mjs
// It writes sn-learning-path.svg here and ../images/sn-learning-path.png
// at twice the size.
import { Diagram, ROLE, esc } from '../../../../scripts/diagram-kit.mjs';

// ── Layout ────────────────────────────────────────────────────────────
// The same grid as the Solution Architect path. It reads in one column
// top to bottom, like the page's stepper: a panel for the five core
// courses, a panel for the two Speciality courses, then the certification
// and a bar with the build. Every step is a box of the same size, the
// full panel width. A straight arrow at the center joins each step to the
// next, with its hand-off label in a pill in the gap.
const W = 800, M = 16;
const PX = M, PW = W - 2 * M;          // panels: 768 wide
const BX = 32, BW = W - 2 * BX;        // boxes: 736 wide, 16 in from the panel
const BH = 84;                         // title and three lines
const STRIP = 44;                      // panel strip with a sub-title
const GAP = 48;                        // between two boxes: an arrow, its pill and its head
const PGAP = 60;                       // between the two panels
const PAD = 16;                        // panel padding under the strip and at the foot

/** Top of each box in a panel whose top edge is at y. */
const rows = (y, n) => Array.from({ length: n }, (_, i) => y + STRIP + PAD + i * (BH + GAP));
/** Height of a panel of n boxes. */
const panelH = (n) => STRIP + PAD + n * BH + (n - 1) * GAP + PAD;

const A_Y = M, A_N = 5;
const rowsA = rows(A_Y, A_N);
const A_H = panelH(A_N);
const B_Y = A_Y + A_H + PGAP, B_N = 2;
const rowsB = rows(B_Y, B_N);
const B_H = panelH(B_N);
const CERT_Y = B_Y + B_H + 40;
const BAR_Y = CERT_Y + BH + 24, BAR_H = 56;
const d = new Diagram(W, BAR_Y + BAR_H + M);

/** A chip at a box's top right: its level or kind, in the box's colors. */
function chip(box, role, label) {
  const c = ROLE[role];
  const w = label.length * 6.6 + 20;
  const x = box.r - 12 - w, y = box.y + 11;
  d.raw(`<rect x="${x}" y="${y}" width="${w}" height="20" rx="10" fill="#ffffff" stroke="${c.stroke}" stroke-width="1"/>`);
  d.raw(`<text x="${x + w / 2}" y="${y + 14}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${c.text}">${esc(label)}</text>`);
}

/** One course: a box with its number and name, three lines, and a chip. */
function step({ y, role, iconName, title, chipText, lines }) {
  const b = d.box({ x: BX, y, w: BW, h: BH, role, iconName, title, lines });
  chip(b, role, chipText);
  return b;
}

// ── Core courses ──────────────────────────────────────────────────────
d.panel({ x: PX, y: A_Y, w: PW, h: A_H, role: 'support', title: 'Core courses', sub: 'mandatory: every Solution Analyst takes all five, in this order' });
const ba = step({ y: rowsA[0], role: 'tool', iconName: 'chart-pie', title: '1 · Business Analyst', chipText: 'Practitioner',
  lines: ['15 lessons · 6 modules · ~6h 40m', 'Runs in a hosted lab', 'Interactive Reports, Analyzer and Dashboard Designer in the User Console, ending in a capstone'] });
const me = step({ y: rowsA[1], role: 'model', iconName: 'table-2', title: '2 · Metadata Editor', chipText: 'Associate',
  lines: ['13 lessons · 6 modules · ~9h 15m', 'Runs in a hosted lab', 'Metadata domains for Interactive Reports: business models and views, row-level security'] });
const sw = step({ y: rowsA[2], role: 'model', iconName: 'boxes', title: '3 · Schema Workbench', chipText: 'Associate',
  lines: ['18 lessons · 9 modules · ~11h', 'Runs in a hosted lab', 'Mondrian cubes for Analyzer: dimensions, measures, MDX, roles and aggregate tables'] });
const rd = step({ y: rowsA[3], role: 'server', iconName: 'file-text', title: '4 · Report Designer', chipText: 'Associate',
  lines: ['39 lessons · 11 modules · ~15h 30m', 'Runs in a hosted lab', 'Print-quality, parameterised reports: groups, charts, sub-reports, bursting by territory'] });
const ct = step({ y: rowsA[4], role: 'server', iconName: 'layout-dashboard', title: '5 · CTools', chipText: 'Associate',
  lines: ['16 lessons · 6 modules · ~7h 55m', 'Runs in a hosted lab', 'Fully custom dashboards: CDA data sources, CDF and CDE with CCC charts, CGG graphics'] });

// ── Speciality courses ────────────────────────────────────────────────
d.panel({ x: PX, y: B_Y, w: PW, h: B_H, role: 'support', title: 'Speciality courses', sub: 'also mandatory: both, in this order, after the core courses' });
const em = step({ y: rowsB[0], role: 'server', iconName: 'app-window', title: '6 · Embedded Analytics', chipText: 'Speciality · coming soon',
  lines: ['12 lessons · 5 modules · ~7h', 'Runs on a Windows lab machine', 'Reports, Analyzer views and dashboards inside another application, with its sign-on and style'] });
const pf = step({ y: rowsB[1], role: 'model', iconName: 'gauge', title: '7 · Analytics Performance', chipText: 'Speciality · coming soon',
  lines: ['12 lessons · 5 modules · ~6h 40m', 'Runs on a Windows lab machine', 'Find slow queries in Mondrian logs, tune the cache, design aggregate tables and indexes'] });

// ── Certification and the build ───────────────────────────────────────
const cert = step({ y: CERT_Y, role: 'check', iconName: 'award', title: 'Certified Solution Analyst', chipText: 'Certification · proctored exam',
  lines: ['All seven mandatory courses plus a proctored exam', 'Booked and sat through Kryterion\'s Webassessor:', 'online from your own computer, or at a Kryterion-authorised test centre'] });
d.bar({ x: PX, y: BAR_Y, w: PW, h: BAR_H, role: 'support', iconName: 'tag', title: 'Built against Pentaho EE 11.0.0.3 (SP3)',
  line: 'Every course on the path runs the same release' });

// ── The flow ──────────────────────────────────────────────────────────
// An arrow runs down the middle from each step to the next, with its pill
// halfway through the gap. The arrow from CTools ends on the Speciality
// panel's top edge, because the group as a whole follows the core
// courses; that keeps it off the panel's title strip, and its pill sits
// in the gap between the panels.
const X = W / 2;
const link = (a, b, label, ly) => d.arrow({ x1: X, y1: a.b, x2: X, y2: b.y - 3, straight: true, label, ly });
link(ba, me, 'what the User Console runs on');
link(me, sw, 'domains, then cubes');
link(sw, rd, 'a data source for reports');
link(rd, ct, 'beyond fixed reports');
d.arrow({ x1: X, y1: ct.b, x2: X, y2: B_Y - 3, straight: true, label: 'the content, inside another app', ly: A_Y + A_H + PGAP / 2 - 2 });
link(em, pf, 'then make it fast');
link(pf, cert, []);

d.write(import.meta.url);
