// Capstone: the Regional Sales Report, from the query to each
// territory manager's emailed PDF.
//
// Facts it draws, and where each comes from (the capstone's own guide,
// 34-mod99-regional-sales-report):
//   - Inputs: the report runs over SampleData (HSQLDB) on the Pentaho
//     Server; the burst mails through Mailpit; the managers are
//     wpatterson (APAC and Japan), athompson (EMEA), bhoward (NA).
//   - Stages 1-6: a JDBC query on SampleData; groups territory, then
//     product line, with totals; parameters YEAR, PRODUCTLINE and
//     TERRITORY; a bar chart and a top-products sub-report.
//   - Stage 7: published, run from the User Console, one run exported as
//     regional-sales-report.pdf in capstone\out.
//   - Stage 8: three User Console schedules, one per manager, each a PDF
//     with that manager's territories in TERRITORY, emailed; the
//     attachments saved from Mailpit as APAC.pdf, EMEA.pdf and NA.pdf in
//     capstone\out\burst.
//   - The hand-in table: those five files are the five checks.
//
// Run: node capstone-regional-sales.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const d = new Diagram(800, 600);

// --- Report Designer ------------------------------------------------------------
d.panel({ x: 16, y: 16, w: 768, h: 150, role: 'tool', iconName: 'file-chart-column-increasing', title: 'Report Designer: regional-sales-report.prpt', sub: 'saved in capstone\\solution' });
const q = d.box({ x: 32, y: 72, w: 232, h: 78, role: 'tool', iconName: 'database', title: 'Query', lines: ['JDBC on SampleData,', 'three parameters'] });
const lay = d.box({ x: 284, y: 72, w: 232, h: 78, role: 'tool', iconName: 'layers', title: 'Groups', lines: ['territory, then product', 'line; totals, highlight'] });
d.box({ x: 536, y: 72, w: 232, h: 78, role: 'tool', iconName: 'chart-column', title: 'Chart, sub-report', lines: ['a bar chart and', 'the top products'] });
d.arrow({ x1: q.r, y1: q.cy, x2: lay.x - 3, y2: lay.cy });
d.arrow({ x1: lay.r, y1: lay.cy, x2: 533, y2: lay.cy });

// --- The server -----------------------------------------------------------------
const srv = d.panel({ x: 16, y: 206, w: 768, h: 150, role: 'server', iconName: 'server', title: 'Pentaho Server: the published report', sub: 'run from the User Console' });
const run = d.box({ x: 32, y: 262, w: 360, h: 78, role: 'server', iconName: 'monitor', title: 'One run, your choice of values', lines: ['exported as', 'capstone\\out\\regional-sales-report.pdf'] });
const sch = d.box({ x: 408, y: 262, w: 360, h: 78, role: 'server', iconName: 'calendar-clock', title: 'Three schedules, one per manager', lines: ['a PDF with that manager\'s territories', 'in TERRITORY, emailed'] });
d.arrow({ x1: 400, y1: 166, x2: 400, y2: srv.y - 3, vertical: true, label: 'publish' });

// --- Mailpit --------------------------------------------------------------------
const mail = d.panel({ x: 16, y: 396, w: 768, h: 128, role: 'join', iconName: 'mail', title: 'Mailpit: each manager\'s email', sub: 'attachments saved to capstone\\out\\burst' });
d.box({ x: 32, y: 452, w: 232, h: 58, role: 'join', iconName: 'file-text', title: 'APAC.pdf', lines: ['APAC and Japan'] });
d.box({ x: 284, y: 452, w: 232, h: 58, role: 'join', iconName: 'file-text', title: 'EMEA.pdf', lines: ['EMEA'] });
d.box({ x: 536, y: 452, w: 232, h: 58, role: 'join', iconName: 'file-text', title: 'NA.pdf', lines: ['NA'] });
d.arrow({ x1: sch.cx, y1: sch.b, x2: sch.cx, y2: mail.y - 3, vertical: true, label: 'burst' });

// --- Hand-over ------------------------------------------------------------------
d.bar({ x: 16, y: 540, w: 768, h: 52, role: 'store', iconName: 'list-checks', title: 'Five files, five checks', line: 'the .prpt, regional-sales-report.pdf, and APAC.pdf, EMEA.pdf, NA.pdf' });

d.write(import.meta.url);
