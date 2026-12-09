// Overview of Report URLs and Parameters: the anatomy of a report URL,
// as a row of five same-size cards, left to right in the order the parts
// appear in the URL, each with its value in the lesson's URL and what it
// controls. It sits after the URL text block under "The Anatomy of a
// Report URL" in 03-overview-of-report-urls-and-parameters/guide.md; the
// URL text block and the parts table stay.
//
// Facts it encodes, all from lesson 03 unless noted:
//   - "The Anatomy of a Report URL": the server,
//     http://localhost:8080/pentaho, is the Pentaho Server's web
//     application; /api/repos/ is the repository REST API, which runs
//     files by their path; the repository id
//     %3Apublic%3AEmbed%3Aembed-inventory.prpt is
//     /public/Embed/embed-inventory.prpt with / written as : and the
//     whole id URL-encoded; the endpoint /generatedContent runs the
//     report and returns only its output, /viewer the prompt panel and
//     the report; the query string carries the report's parameters by
//     name (product_var=Motorcycles, country_var=France) and the
//     rendering parameter output-target=table/html;page-mode=stream.
//   - Same tab: one URL runs one report, as the signed-in user, with one
//     set of parameter values, in one format; in JavaScript,
//     encodeURIComponent encodes the id and URLSearchParams builds the
//     query string.
//   - "Parameters": a query-string argument reaches the report parameter
//     with the same Name, never its Label; a missing parameter takes its
//     default.
//   - "Output Formats": output-target chooses the exporter.
//
// Run from this folder:   node report-url-anatomy.svg.mjs
// It writes report-url-anatomy.svg here and
// ../images/report-url-anatomy.png at twice the size.
import { Diagram, ROLE, esc, icon } from '../../../../scripts/diagram-kit.mjs';

// Canvas and grid: five cards of one size across the 800px figure, with
// a 12px gap; each card has an icon on top, the part's name, its value
// in this URL (monospace) and what it controls, under a divider.
const W = 800, N = 5, GAP = 12, X0 = 16;
const CW = (W - 2 * X0 - (N - 1) * GAP) / N; // 142.4px
const CY = 16, CH = 222;
const d = new Diagram(W, 400);

/**
 * One card: the kit's box style (role fill, stroke and shadow), laid out
 * top to bottom, because five icon-left boxes are too narrow for their
 * text at this width. `value` lines are the part as it appears in the
 * URL; `lines` say what the part controls.
 */
function card(i, { role, iconName, title, value, lines }) {
  const c = ROLE[role];
  const x = X0 + i * (CW + GAP), cx = x + CW / 2;
  // The card itself, as the kit draws a box.
  d.raw(`<rect x="${x}" y="${CY}" width="${CW}" height="${CH}" rx="10" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.5" filter="url(#shadow)"/>`);
  // The icon in a white disc, centred at the top.
  d.raw(`<circle cx="${cx}" cy="${CY + 34}" r="19" fill="#ffffff" stroke="${c.stroke}" stroke-width="1.2"/>`);
  d.raw(icon(iconName, cx - 12, CY + 22, 24, c.stroke));
  // The part's name.
  d.raw(`<text x="${cx}" y="${CY + 76}" text-anchor="middle" font-size="14" font-weight="700" fill="${c.text}">${esc(title)}</text>`);
  // Its value in this URL, in monospace on a white strip.
  const vy = CY + 88, vh = value.length * 15 + 10;
  d.raw(`<rect x="${x + 8}" y="${vy}" width="${CW - 16}" height="${vh}" rx="6" fill="#ffffff" stroke="${c.stroke}" stroke-width="0.8" stroke-opacity="0.5"/>`);
  value.forEach((v, j) => d.raw(`<text x="${cx}" y="${vy + 17 + j * 15}" text-anchor="middle" font-family="Consolas, Menlo, monospace" font-size="11" fill="${c.text}">${esc(v)}</text>`));
  // What it controls, under the value.
  const ly = vy + vh + 22;
  lines.forEach((l, j) => d.raw(`<text x="${cx}" y="${ly + j * 15}" text-anchor="middle" font-size="12" fill="${c.text}">${esc(l)}</text>`));
  return { x, cx, r: x + CW };
}

// The five parts, in URL order. Violet the server; slate the API, a
// fixed part every URL shares; green the file in the repository (a
// store); white the endpoint, which decides what comes back (the
// result); blue the query string, which the host application sets.
const parts = [
  { role: 'server', iconName: 'server', title: 'Server',
    value: ['http://localhost:', '8080/pentaho'],
    lines: ["the Pentaho Server's", 'web application'] },
  { role: 'support', iconName: 'folder-tree', title: 'API',
    value: ['/api/repos/'],
    lines: ['the repository', 'REST API: it runs', 'files by their path'] },
  { role: 'store', iconName: 'file-text', title: 'Repository id',
    value: ['%3Apublic%3AEmbed', '%3Aembed-', 'inventory.prpt'],
    lines: ['which report: its', 'path, / written as :,', 'URL-encoded'] },
  { role: 'result', iconName: 'file-output', title: 'Endpoint',
    value: ['/generatedContent', 'or /viewer'],
    lines: ['the output only, or', 'the prompt panel', 'and the report'] },
  { role: 'tool', iconName: 'list-filter', title: 'Query string',
    value: ['product_var=...', 'country_var=...', 'output-target=...'],
    lines: ['the parameters, by', 'Name; output-target', 'picks the format'] },
];
const cards = parts.map((p, i) => card(i, p));

// The order the URL is read in: a small arrow in each gap between cards.
cards.slice(0, -1).forEach((c, i) => {
  const y = CY + 34;
  d.arrow({ x1: c.r + 1, y1: y, x2: cards[i + 1].x - 1, y2: y, straight: true });
});

// Underneath: what one URL does, and how the host builds it.
const by = CY + CH + 20;
d.bar({ x: 16, y: by, w: W - 32, h: 62, role: 'support', iconName: 'braces', title: 'One URL: one report, one user, one set of values, one format', line: 'build it with encodeURIComponent for the id and URLSearchParams for the query' });

// Size the canvas to the bar's foot.
d.h = by + 62 + 16;

d.write(import.meta.url);
