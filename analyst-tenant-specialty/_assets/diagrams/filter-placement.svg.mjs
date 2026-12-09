// Overview of Row-level Isolation: where the tenant filter goes. Three
// outcomes side by side for an EMEA analyst: the filter on the dimension
// table only, on the fact table only, and on both. It sits after the
// table under "Where the Filter Goes" in
// 03-overview-of-row-level-isolation/guide.md; the table stays.
//
// Facts it encodes:
//   - Lesson 03, "Where the Filter Goes": a tenant filter that only
//     hides dimension members is not isolation; the All member, a grand
//     total, and any query that does not use the filtered dimension still
//     add up every tenant's facts. The three rows of the table, for an
//     EMEA analyst:
//       dimension table only: Territory shows EMEA; the grand total is
//         every territory's sales, 10,645,949.18; not isolated;
//       fact table only: EMEA with sales, and every other territory
//         still offered in filter and prompt lists; the grand total is
//         5,008,224.32; not isolated, the other tenants' names and
//         customers leak;
//       both: EMEA; 5,008,224.32; isolated.
//   - Lesson 03: the fact table, ORDERFACT, has no territory column,
//     only CUSTOMERNUMBER, so its filter keeps the orders whose customer
//     is in the tenant's territory, with a subquery on CUSTOMER_W_TER.
//   - Lesson 04, part 4: the dimension filters sit on CUSTOMER_W_TER
//     (read by the MARKETS and CUSTOMERS dimensions); the fact filter on
//     ORDERFACT.
//
// Run from this folder:   node filter-placement.svg.mjs
// It writes filter-placement.svg here and ../images/filter-placement.png
// at twice the size.
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

// Canvas and grid: three panels of the same width, each a column of
// same-size boxes: the two tables, what Territory shows, the grand
// total, and the verdict.
const W = 800, PW = 248, PG = 12;
const PX = [16, 16 + PW + PG, 16 + 2 * (PW + PG)];
const BW = PW - 24;
const d = new Diagram(W, 640);

// The three cases, from the lesson's table. `dim` and `fact` say which
// table carries the filter; the rest is what the EMEA analyst sees. The
// two leaking cases are red panels, the isolated one green (both filters
// written into the schema).
const cases = [
  { title: 'Dimension only', sub: 'filter on CUSTOMER_W_TER', role: 'reject', dim: true, fact: false,
    shows: ['EMEA only'], total: '10,645,949.18', totalLine: 'grand total: every territory',
    verdict: 'Not isolated', why: ['the grand total leaks'] },
  { title: 'Fact only', sub: 'filter on ORDERFACT', role: 'reject', dim: false, fact: true,
    shows: ['EMEA with sales; every', 'other territory still in', 'filter and prompt lists'],
    total: '5,008,224.32', totalLine: 'grand total: EMEA only',
    verdict: 'Not isolated', why: ["other tenants' names", 'and customers leak'] },
  { title: 'Both', sub: 'filter on both tables', role: 'store', dim: true, fact: true,
    shows: ['EMEA only'], total: '5,008,224.32', totalLine: 'grand total: EMEA only',
    verdict: 'Isolated', why: ['EMEA sees only EMEA'] },
];

// Vertical layout inside a panel: header strip 44, then the table boxes,
// the arrow gap, the Territory box, the total and the verdict.
const PY = 16, TOP = PY + 56, TH = 52, TG = 8, GAP = 30, SH = 80, VH = 64;
const yDim = TOP, yFact = TOP + TH + TG;
const yShows = yFact + TH + GAP;
const yTotal = yShows + SH + 12;
const yVerdict = yTotal + VH + 12;
const PH = yVerdict + VH + 12 - PY;

cases.forEach((c, i) => {
  const x = PX[i] + 12;
  // The panel, titled with the case and the table it filters.
  const p = d.panel({ x: PX[i], y: PY, w: PW, h: PH, role: c.role, title: c.title, sub: c.sub });

  // The two tables. A filtered table is teal (a model table with its
  // filter); an unfiltered one is stone, not involved in the isolation.
  d.box({ x, y: yDim, w: BW, h: TH, role: c.dim ? 'model' : 'off', iconName: 'users', title: 'CUSTOMER_W_TER',
    lines: [c.dim ? 'filtered: TERRITORY' : 'not filtered'] });
  d.box({ x, y: yFact, w: BW, h: TH, role: c.fact ? 'model' : 'off', iconName: 'table-2', title: 'ORDERFACT',
    lines: [c.fact ? 'filtered: a subquery' : 'not filtered'] });

  // From the tables to what Analyzer shows the EMEA analyst.
  d.arrow({ x1: p.cx, y1: yFact + TH, x2: p.cx, y2: yShows - 2, vertical: true });

  // What Territory shows, amber as what the analyst sees in Analyzer.
  d.box({ x, y: yShows, w: BW, h: SH, role: 'browser', iconName: 'chart-column', title: 'On Territory', lines: c.shows });

  // The grand total, white as a result. Its colour is the same in every
  // case; the verdict below says whether the figure leaks.
  d.box({ x, y: yTotal, w: BW, h: VH, role: 'result', iconName: 'sigma', title: c.total, lines: [c.totalLine] });

  // The verdict: red with a cross where something leaks, green with a
  // check where the tenant is isolated.
  const ok = c.role === 'store';
  d.box({ x, y: yVerdict, w: BW, h: VH, role: ok ? 'store' : 'reject', iconName: ok ? 'circle-check' : 'circle-x',
    title: c.verdict, lines: c.why });
});

// Underneath: why the fact filter is a subquery.
const BY = PY + PH + 16;
d.bar({ x: 16, y: BY, w: W - 32, h: 62, role: 'support', iconName: 'table-2', title: 'ORDERFACT has no territory column, only CUSTOMERNUMBER',
  line: "its filter keeps the orders whose customer is in the tenant's territory, by a subquery on CUSTOMER_W_TER" });

// Size the canvas to the bar's foot.
d.h = BY + 62 + 16;

d.write(import.meta.url);
