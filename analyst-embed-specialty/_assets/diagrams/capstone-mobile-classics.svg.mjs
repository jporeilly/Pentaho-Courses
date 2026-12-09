// Capstone: what Mobile Classics' portal holds, and where each card's
// content comes from.
//
// Facts it draws, and where each comes from (the capstone's own guide,
// 12-capstone-analytics-inside-a-customer-portal):
//   - Inputs: the portal is served at http://localhost:8000 by serve.py;
//     the portal's user is suzy; the dealer is in France, territory EMEA;
//     embed-inventory.prpt, sales-by-line and embed-sales sit in
//     Public > Embed; CORS allows http://localhost:8000.
//   - Stage 2: embed-inventory.prpt as output only, for France and the
//     picker's product line, with a PDF link.
//   - Stage 3: sales-by-line in Analyzer's read-only viewer for EMEA,
//     with a CSV export link.
//   - Stage 4: embed-sales rendered into the page with no iframe; the
//     picker drives its productLine parameter.
//   - Stage 5: requestParameterAuthenticationEnabled false; no password
//     in a file, a URL or a script.
//   - Stage 6 and Deliverables: brand tokens from portal.css; the
//     solution folder holds index.html, portal.css, decisions.md and
//     portal.png.
//
// Run: node capstone-mobile-classics.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const d = new Diagram(800, 616);

// --- The portal, in the browser --------------------------------------------
d.panel({ x: 16, y: 16, w: 768, h: 230, role: 'browser', iconName: 'globe', title: "Mobile Classics' portal: http://localhost:8000", sub: 'one page, signed in to Pentaho as suzy' });
d.box({ x: 32, y: 72, w: 736, h: 58, role: 'browser', iconName: 'palette', title: 'Header, in the brand from portal.css', lines: ['the product-line picker sets the dashboard and the report'] });
const c1 = d.box({ x: 32, y: 150, w: 232, h: 76, role: 'browser', iconName: 'chart-pie', title: 'Our sales', lines: ['by territory, in a <div>', 'productLine: the picker'] });
const c2 = d.box({ x: 284, y: 150, w: 232, h: 76, role: 'browser', iconName: 'chart-column', title: 'What we buy', lines: ['read-only view, EMEA', 'and a CSV link'] });
const c3 = d.box({ x: 536, y: 150, w: 232, h: 76, role: 'browser', iconName: 'table', title: 'Stock to order', lines: ['output only, France,', 'the picker; a PDF link'] });

// --- The server --------------------------------------------------------------
const srv = d.panel({ x: 16, y: 310, w: 768, h: 210, role: 'server', iconName: 'server', title: 'Pentaho Server: http://localhost:8080', sub: 'Public > Embed' });
d.box({ x: 32, y: 366, w: 232, h: 58, role: 'server', iconName: 'layout-dashboard', title: 'embed-sales', lines: ['CDE dashboard'] });
d.box({ x: 284, y: 366, w: 232, h: 58, role: 'server', iconName: 'chart-column', title: 'sales-by-line', lines: ['Analyzer view'] });
d.box({ x: 536, y: 366, w: 232, h: 58, role: 'server', iconName: 'file-text', title: 'embed-inventory.prpt', lines: ['parameterized report'] });
d.box({ x: 32, y: 446, w: 736, h: 58, role: 'check', iconName: 'lock', title: "Sign-on: suzy's own Pentaho session", lines: ['URL parameter authentication off; CORS allows http://localhost:8000; no password anywhere'] });

d.arrow({ x1: c1.cx, y1: srv.y, x2: c1.cx, y2: c1.b + 3, vertical: true, label: 'rendered in, no iframe' });
d.arrow({ x1: c2.cx, y1: srv.y, x2: c2.cx, y2: c2.b + 3, vertical: true, label: 'iframe' });
d.arrow({ x1: c3.cx, y1: srv.y, x2: c3.cx, y2: c3.b + 3, vertical: true, label: 'iframe' });

// --- Hand-over -------------------------------------------------------------
d.bar({ x: 16, y: 548, w: 768, h: 52, role: 'store', iconName: 'folder', title: 'capstone/solution', line: 'index.html, portal.css, decisions.md, portal.png: no password in any of them' });

d.write(import.meta.url);
