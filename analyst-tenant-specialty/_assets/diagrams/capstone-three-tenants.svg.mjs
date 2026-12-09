// Capstone: three partners on one Pentaho Server, each seeing only its
// own territory through one shared cube and one shared domain.
//
// Facts it draws, and where each comes from (the capstone's own guide,
// 11-capstone-three-tenants-one-platform):
//   - Inputs: the partners are the territories EMEA, NA and APAC; Japan
//     and the customers with no territory belong to no partner; the data
//     is SampleData; tenant-dsp.jar is the Dynamic Schema Processor.
//   - Stage 1: the cube PartnerSales from PartnerSales.mondrian.xml,
//     filtered per partner by tenant-dsp.jar with %TENANT%.
//   - Stage 2: the domain PartnerOrders, one row constraint per partner,
//     no Credit Limit for any partner role.
//   - Stage 3: roles Tenant <code> (managers, read) and <code> Authors
//     (analysts, also save); Public > Partners > EMEA, NA, APAC, each
//     with a <code> Overview Analyzer report.
//   - Stage 4: themes partneremea, partnerna, partnerapac.
//   - Stage 5: edge-case users nobody and both; isolation-results.csv
//     with at least 20 tests; README.md of the platform's rules.
//   - Suggested shape: the files in ~/Workshop-MT-Specialty/capstone/solution.
//
// Run: node capstone-three-tenants.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const d = new Diagram(800, 628);

// --- The partners ---------------------------------------------------------------
d.panel({ x: 16, y: 16, w: 768, h: 148, role: 'browser', iconName: 'users', title: 'Three partners, one User Console', sub: 'each partner: a manager who reads, an author who also saves, its own theme' });
const partners = ['EMEA', 'NA', 'APAC'].map((p, i) => d.box({
  x: 32 + i * 252, y: 72, w: 232, h: 76, role: 'browser', iconName: 'palette',
  title: `Partner ${p}`, lines: [`Tenant ${p}, ${p} Authors`, `theme partner${p.toLowerCase()}`],
}));

// --- The server -------------------------------------------------------------------
const srv = d.panel({ x: 16, y: 204, w: 768, h: 216, role: 'server', iconName: 'server', title: 'Pentaho Server: shared models, one folder per partner', sub: 'every partner user sees only its own territory' });
d.box({ x: 32, y: 260, w: 360, h: 76, role: 'server', iconName: 'chart-column', title: 'Cube PartnerSales', lines: ['tenant-dsp.jar adds a %TENANT%', 'filter to every customer table'] });
d.box({ x: 408, y: 260, w: 360, h: 76, role: 'server', iconName: 'file-code', title: 'Domain PartnerOrders', lines: ['one row constraint per partner,', 'no Credit Limit for partners'] });
d.box({ x: 32, y: 348, w: 736, h: 58, role: 'server', iconName: 'folder', title: 'Public > Partners > EMEA | NA | APAC', lines: ['managers read, authors write, nobody else but admin; each holds its <code> Overview'] });
partners.forEach((p) => d.arrow({ x1: p.cx, y1: p.b, x2: p.cx, y2: srv.y - 3, vertical: true }));

// --- The data ---------------------------------------------------------------------
const db = d.box({ x: 16, y: 456, w: 488, h: 76, role: 'store', iconName: 'database', title: 'SampleData: Steel Wheels customers and orders', lines: ['territories EMEA, NA, APAC; Japan and the', 'customers with no territory belong to no partner'] });
d.box({ x: 520, y: 456, w: 264, h: 76, role: 'check', iconName: 'user-x', title: 'Edge cases', lines: ['nobody: in no partner', 'both: in two partners'] });
d.arrow({ x1: 260, y1: srv.b, x2: 260, y2: db.y - 3, vertical: true, label: 'SQL, filtered' });

// --- Hand-over ----------------------------------------------------------------------
d.bar({ x: 16, y: 560, w: 768, h: 56, role: 'tool', iconName: 'list-checks', title: '~/Workshop-MT-Specialty/capstone/solution', line: 'the schema, PartnerOrders.xmi, Partners/, themes/, isolation-results.csv (20+ tests), README.md' });

d.write(import.meta.url);
