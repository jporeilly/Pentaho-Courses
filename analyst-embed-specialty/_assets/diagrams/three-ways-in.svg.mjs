// Embedding Options in Pentaho 11: the three ways a host application's
// content gets from the Pentaho Server into its page, and the browser
// rule each way meets. It sits after the "Three Ways In" table in
// 02-embedding-options-in-pentaho-11/guide.md; the table stays.
//
// Facts it encodes:
//   - Lesson 02, "Three Ways In": an iframe whose src is a Pentaho URL,
//     rendered by the Pentaho Server inside the frame (reports, Analyzer
//     views, Interactive Reports, whole CDE dashboards); a CDE dashboard
//     built with RequireJS support, asked for as a JavaScript class and
//     rendered into one of the host's own <div> elements; a server-side
//     call from the host application's server that passes the result on
//     (a PDF to download, a CSV to process).
//   - Lesson 02, "What Every Approach Needs": http://localhost:8000 and
//     http://localhost:8080 are two origins, even on one machine; the
//     three rules are framing (X-Frame-Options, Content-Security-Policy:
//     frame-ancestors) for every iframe, CORS for a dashboard rendered
//     into the page, and cookies for every approach once the two sit on
//     different sites.
//   - Lesson 02, "Choosing an Approach": a server-side call has no
//     browser and no user session involved, so no browser rule applies
//     to it.
//   - Lesson 06, "CDE Dashboards, Two Ways", and lesson 08: the host
//     loads cde-embed.js from /pentaho/plugin/pentaho-cdf-dd/api/
//     renderer/cde-embed.js, and the dash! loader asks CDE's getDashboard
//     endpoint for the dashboard.
//   - Lesson 03, "Output Formats": output-target=pageable/pdf gives a PDF;
//     table/csv;page-mode=stream a CSV.
//   - The host page is served at http://localhost:8000 by serve.py in
//     every workshop (04, 05, 07, 08, 10, 11, 12).
//
// Run from this folder:   node three-ways-in.svg.mjs
// It writes three-ways-in.svg here and ../images/three-ways-in.png at
// twice the size.
import { Diagram, ROLE, esc } from '../../../../scripts/diagram-kit.mjs';

// Canvas and grid: the host's side on the left, the Pentaho Server on
// the right, and a 260px channel between them for each way's arrow, its
// label and its rule tag. Every box is the same size.
const W = 800, BW = 228, BH = 72;
const LX = 16, LW = 260, RX = W - 16 - LW, RW = LW;
const d = new Diagram(W, 520);

/**
 * A rule tag: a small amber pill (amber is the browser's colour) naming
 * the browser rule a way meets, centred on (cx, cy). A way that meets no
 * browser rule gets a stone (off) tag instead.
 */
function ruleTag(cx, cy, text, role = 'browser') {
  const c = ROLE[role];
  const w = text.length * 6.2 + 20;
  d.raw(`<rect x="${cx - w / 2}" y="${cy - 11}" width="${w}" height="22" rx="11" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1"/>`);
  d.raw(`<text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="11.5" font-weight="600" fill="${c.text}">${esc(text)}</text>`);
}

// ── The browser, holding the host page (the first two ways) ───────────
// Amber: the browser. Its two boxes are the host page's two ways in.
const R1 = 76, R2 = R1 + BH + 52;
d.panel({ x: LX, y: 16, w: LW, h: R2 + BH + 18 - 16, role: 'browser', iconName: 'globe', title: 'The browser', sub: 'the host page, localhost:8000' });
const frame = d.box({ x: LX + 16, y: R1, w: BW, h: BH, role: 'browser', iconName: 'app-window', title: 'An iframe', lines: ['its src is a Pentaho URL'] });
const div = d.box({ x: LX + 16, y: R2, w: BW, h: BH, role: 'browser', iconName: 'app-window', title: 'Into a <div>', lines: ['cde-embed.js, then', 'require("dash!...")'] });

// ── The host application's server (the third way) ──────────────────────
// Slate: a supporting service. It calls Pentaho with no browser between.
const P3 = R2 + BH + 18 + 24, R3 = P3 + 60;
d.panel({ x: LX, y: P3, w: LW, h: BH + 76, role: 'support', iconName: 'server-cog', title: "The host application's server", sub: 'no browser, no user session' });
const call = d.box({ x: LX + 16, y: R3, w: BW, h: BH, role: 'support', iconName: 'server-cog', title: 'A server-side call', lines: ['passes the file on'] });

// ── The Pentaho Server, answering all three ────────────────────────────
// Violet: the server. One box per way, in line with the way's box.
d.panel({ x: RX, y: 16, w: RW, h: R3 + BH + 16 - 16, role: 'server', iconName: 'server', title: 'Pentaho Server', sub: 'http://localhost:8080/pentaho' });
const page = d.box({ x: RX + 16, y: R1, w: BW, h: BH, role: 'server', iconName: 'server', title: 'A Pentaho page', lines: ['rendered inside the frame'] });
const cls = d.box({ x: RX + 16, y: R2, w: BW, h: BH, role: 'server', iconName: 'server', title: 'A dashboard class', lines: ['from getDashboard, drawn', 'by the host page'] });
const file = d.box({ x: RX + 16, y: R3, w: BW, h: BH, role: 'server', iconName: 'server', title: 'A file', lines: ['a PDF to download,', 'a CSV to process'] });

// The three ways: each arrow runs from the host's side to the server,
// its label above the line and its rule tag below.
const mid = (frame.r + page.x) / 2;
d.arrow({ x1: frame.r, y1: frame.cy, x2: page.x - 3, y2: page.cy, straight: true, label: 'GET in the frame', ly: frame.cy - 16 });
ruleTag(mid, frame.cy + 20, 'framing + cookies');
d.arrow({ x1: div.r, y1: div.cy, x2: cls.x - 3, y2: cls.cy, straight: true, label: 'JavaScript requests', ly: div.cy - 16 });
ruleTag(mid, div.cy + 20, 'CORS + cookies');
d.arrow({ x1: call.r, y1: call.cy, x2: file.x - 3, y2: file.cy, straight: true, label: 'GET from the host server', ly: call.cy - 16 });
ruleTag(mid, call.cy + 20, 'no browser rule', 'off');

// ── Underneath: why the rules apply at all ─────────────────────────────
const by = R3 + BH + 16 + 20;
d.bar({ x: 16, y: by, w: W - 32, h: 62, role: 'support', iconName: 'globe-lock', title: 'Two origins: localhost:8000 and localhost:8080', line: 'scheme, host and port: one machine, but the browser keeps the two apart' });

// Size the canvas to the bar's foot.
d.h = by + 62 + 16;

d.write(import.meta.url);
