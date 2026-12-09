// Overview of Embedded Analyzer and Dashboards: the two paths content
// takes into a host page, side by side. On the left, an iframe: the
// frame's edge is a wall the host's CSS and JavaScript stop at, and the
// server must allow framing. On the right, a RequireJS CDE dashboard
// rendered into the host's <div>: cde-embed.js, require("dash!..."),
// getDashboard, a class, new, render(); the host's CSS and JavaScript
// reach in, and the server must allow CORS in pentaho.xml. It sits after
// the "In a frame / Rendered into the page" table under "CDE Dashboards,
// Two Ways" in 06-overview-of-embedded-analyzer-and-dashboards/guide.md;
// the table and the three-line code block stay.
//
// Facts it encodes:
//   - Lesson 06, "CDE Dashboards, Two Ways": in a frame, an iframe whose
//     src is the dashboard's URL, any dashboard setting; the host's CSS
//     does not reach it, nor, across origins, its JavaScript; the server
//     must allow framing. Rendered into the page: the host loads
//     cde-embed.js from the Pentaho Server, then requires the dashboard;
//     RequireJS Support selected in the dashboard's Settings; the host's
//     CSS and JavaScript reach it; the server must allow CORS for the
//     host's origin. cde-embed.js is at
//     /pentaho/plugin/pentaho-cdf-dd/api/renderer/cde-embed.js; the dash!
//     loader asks /pentaho/plugin/pentaho-cdf-dd/api/renderer/
//     getDashboard?path=... for the dashboard, which comes back as a
//     RequireJS module, a class; each new makes an instance bound to one
//     element of the host page. The code: require(["dash!/public/Embed/
//     embed-sales.wcdf"], ...), new SalesDash("salesDash").render().
//   - Lesson 06, "The Cross-Origin Settings": one file,
//     pentaho-solutions/system/pentaho.xml, cors-requests-allowed true
//     and cors-requests-allowed-domains with the exact origin
//     http://localhost:8000. Proven on Pentaho 11 in lab 08 part 3
//     (2026-12-08): the plugins' settings.xml files are not needed.
//   - Lesson 02, "What Every Approach Needs": framing is
//     X-Frame-Options or Content-Security-Policy: frame-ancestors.
//   - Lesson 11, "Under the hood": each iframe holds a separate document
//     from localhost:8080; the same-origin policy stops the host page
//     from reading or changing it (contentDocument is null); what the
//     host controls is the frame: its size, border, background and
//     position.
//
// Run from this folder:   node frame-vs-page.svg.mjs
// It writes frame-vs-page.svg here and ../images/frame-vs-page.png at
// twice the size.
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

// Canvas and grid: two panels of one width, each a column of same-size
// boxes with a 30px gap for the arrow between two boxes. The server's
// setting sits in the same last row in both panels, so the two
// requirements line up.
const W = 800, PW = 376, BW = PW - 32, BH = 70, VG = 30;
const LX = 16, RX = W - 16 - PW;
const row = (i) => 76 + i * (BH + VG);
const LAST = 5; // the settings row: right after the right column's five steps
const d = new Diagram(W, 700);

// Both panels: amber, the browser, since both are the host page in it.
const PH = row(LAST) + BH + 16 - 16;
d.panel({ x: LX, y: 16, w: PW, h: PH, role: 'browser', iconName: 'app-window', title: 'In a frame', sub: 'reports, Analyzer views, whole dashboards' });
d.panel({ x: RX, y: 16, w: PW, h: PH, role: 'browser', iconName: 'app-window', title: 'Rendered into the page', sub: 'a CDE dashboard with RequireJS Support' });

// ── Left: the iframe ──────────────────────────────────────────────────
// The host page (amber), the frame's edge (red: where the host is
// stopped), the Pentaho page inside it (violet: the server's own page),
// and what the host still controls (slate).
const lx = LX + 16;
const l0 = d.box({ x: lx, y: row(0), w: BW, h: BH, role: 'browser', iconName: 'app-window', title: 'Host page, localhost:8000', lines: ['<iframe src="...the URL...">'] });
const l1 = d.box({ x: lx, y: row(1), w: BW, h: BH, role: 'reject', iconName: 'brick-wall', title: "The frame's edge", lines: ['host CSS and JavaScript stop here:', 'contentDocument is null'] });
const l2 = d.box({ x: lx, y: row(2), w: BW, h: BH, role: 'server', iconName: 'server', title: 'A Pentaho page, from :8080', lines: ['its own styles, scripts and origin'] });
const l3 = d.box({ x: lx, y: row(3), w: BW, h: BH, role: 'support', iconName: 'frame', title: 'The host controls the frame', lines: ['its size, border, background, place'] });
// The host's CSS and JavaScript reach the frame's edge and stop. The
// arrow runs down the left third of the boxes, its pill beside it, so
// the pill does not hide the arrowhead in the narrow gap.
const ax = l0.x + 90;
d.arrow({ x1: ax, y1: l0.b, x2: ax, y2: l1.y - 3, straight: true, label: 'host CSS and JS', lx: ax + 100, ly: (l0.b + l1.y) / 2 });
// Behind the edge: no arrow, since nothing of the host's crosses it.
d.pill(l1.cx, (l1.b + l2.y) / 2, 'behind it: a separate document');
// The host controls the frame itself (l3) and nothing inside it; l3 sits
// under the Pentaho page with no arrow, a fact about the host page.

// ── Right: rendered into the <div> ────────────────────────────────────
// Blue the host's own JavaScript calls, violet the server's answer,
// amber the host's element the dashboard ends up in.
const rx = RX + 16;
const r0 = d.box({ x: rx, y: row(0), w: BW, h: BH, role: 'tool', iconName: 'file-code', title: 'Host page loads cde-embed.js', lines: ["RequireJS set-up, from the server"] });
const r1 = d.box({ x: rx, y: row(1), w: BW, h: BH, role: 'tool', iconName: 'braces', title: 'require("dash!...")', lines: ['dash!/public/Embed/embed-sales.wcdf'] });
const r2 = d.box({ x: rx, y: row(2), w: BW, h: BH, role: 'server', iconName: 'server', title: 'getDashboard answers', lines: ['a RequireJS module: a class'] });
const r3 = d.box({ x: rx, y: row(3), w: BW, h: BH, role: 'tool', iconName: 'braces', title: 'new SalesDash("salesDash")', lines: ['an instance bound to one element'] });
const r4 = d.box({ x: rx, y: row(4), w: BW, h: BH, role: 'browser', iconName: 'layout-dashboard', title: 'render() into the <div>', lines: ['host CSS and JavaScript reach in'] });
[[r0, r1], [r1, r2], [r2, r3], [r3, r4]].forEach(([a, b]) => d.arrow({ x1: a.cx, y1: a.b, x2: b.cx, y2: b.y - 3, straight: true }));

// ── The server's setting each path needs, in one row ──────────────────
// Slate, a configuration file's settings, in the same row on both sides.
const sl = d.box({ x: lx, y: row(LAST), w: BW, h: BH, role: 'support', iconName: 'file-cog', title: 'Server: framing allowed', lines: ['X-Frame-Options or frame-ancestors'] });
const sr = d.box({ x: rx, y: row(LAST), w: BW, h: BH, role: 'support', iconName: 'file-cog', title: 'Server: CORS for localhost:8000', lines: ['pentaho.xml: cors-requests-allowed', 'and the allowed domain'] });
// No arrows into the settings row: each box is a condition the server
// must meet before its path works, not a step in the path.

// Size the canvas to the panels' foot.
d.h = 16 + PH + 16;

d.write(import.meta.url);
