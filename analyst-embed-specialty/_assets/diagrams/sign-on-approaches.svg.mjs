// Overview of Sign-On for Embedded Content: the four sign-on approaches,
// ordered from the one to prefer to the one to avoid, each with how the
// Pentaho session is made and what to watch out for. It sits after the
// table under "The Approaches" in
// 09-overview-of-sign-on-for-embedded-content/guide.md; the table stays.
//
// Facts it encodes:
//   - Lesson 09, "The Approaches" (listed from the one to prefer to the
//     one to avoid):
//       1. Shared single sign-on: the host and the Pentaho Server sign
//          users in with the same identity provider, OpenID Connect
//          (Keycloak, Microsoft Entra ID, Okta) or Kerberos; a user
//          signed in to the host is signed in to Pentaho by a redirect,
//          with no prompt. Watch: both must use the same provider, and
//          user names must match the names Pentaho's roles are keyed on.
//       2. One site behind a reverse proxy: portal.example.com and
//          portal.example.com/pentaho, so Pentaho's cookie is a
//          first-party cookie. Watch: it signs no one in by itself;
//          combine it with single sign-on.
//       3. A trusted host: the host application's server calls Pentaho
//          from an address on the Proxy Trusting Filter's list,
//          TrustedIpAddrs in pentaho/WEB-INF/web.xml, and names the user.
//          Watch: the server believes whatever user name a trusted
//          address sends; only servers belong on the list.
//       4. URL parameter authentication: the URL carries userid and
//          password. Good for nothing in production.
//   - Lesson 09, "URL Parameter Authentication": off by default,
//     requestParameterAuthenticationEnabled=false in
//     pentaho-solutions/system/security.properties; the password ends up
//     in the page, in logs, in history and in other sites' logs (the
//     Referer header).
//
// Run from this folder:   node sign-on-approaches.svg.mjs
// It writes sign-on-approaches.svg here and
// ../images/sign-on-approaches.png at twice the size.
import { Diagram, esc } from '../../../../scripts/diagram-kit.mjs';

// Canvas and grid: a "prefer to avoid" rail on the left, then three
// columns per row: the approach (with its icon), how the Pentaho session
// is made, and what to watch out for. Every box in a column is the same
// size, and every row is the same height.
const W = 800, BH = 76, GAP = 16;
const RAIL = 16, X0 = 64;
const C1 = 230, C2 = 234, C3 = 232, CG = 12;
const X1 = X0, X2 = X1 + C1 + CG, X3 = X2 + C2 + CG;
const TOPROW = 52;
const d = new Diagram(W, 520);

// Column headings, in the slate of the page's supporting text.
[[X1 + C1 / 2, 'The approach'], [X2 + C2 / 2, 'How the Pentaho session is made'], [X3 + C3 / 2, 'Watch out for']]
  .forEach(([x, t]) => d.raw(`<text x="${x}" y="36" text-anchor="middle" font-size="13" font-weight="700" fill="#475569">${esc(t)}</text>`));

// The four rows, from the lesson's table, best first. role colours the
// approach box: teal the identity provider, slate the proxy (a
// supporting service), violet a server calling a server, red the one to
// avoid. The two text columns share the row's colour, so a row reads as
// one approach; URL parameter authentication is red all the way across.
const rows = [
  { role: 'join', iconName: 'key-round', title: 'Single sign-on', lines: ['shared: one identity', 'provider for both apps'],
    how: ['OIDC or Kerberos: signed in to', 'the host, signed in to Pentaho', 'by a redirect, with no prompt'],
    watch: ['the same provider for both; user', "names must match the names", "Pentaho's roles are keyed on"] },
  { role: 'support', iconName: 'waypoints', title: 'Reverse proxy', lines: ['one site for both, as', 'portal.example.com'],
    how: ["one site, so Pentaho's cookie", 'is a first-party cookie, and', 'browsers send it'],
    watch: ['it signs no one in by itself:', 'combine it with single sign-on'] },
  { role: 'server', iconName: 'server-cog', title: 'Trusted host', lines: ['TrustedIpAddrs in', 'WEB-INF/web.xml'],
    how: ["the host's server calls from a", 'listed address and names the', 'user: no password asked'],
    watch: ['Pentaho believes any user name', 'a listed address sends: list', 'servers only, never browsers'] },
  { role: 'reject', iconName: 'triangle-alert', title: 'URL parameters', lines: ['userid and password', 'in every URL'],
    how: ['the Pentaho Server signs in', 'with them; off by default,', 'and it should stay off'],
    watch: ['the password in the page, the', 'logs, the history and the', 'Referer header: never ship it'] },
];

// Draw each row: the approach box with its icon, then the two text
// boxes without icons, so their lines have the room.
rows.forEach((r, i) => {
  const y = TOPROW + i * (BH + GAP);
  d.box({ x: X1, y, w: C1, h: BH, role: r.role, iconName: r.iconName, title: r.title, lines: r.lines });
  d.box({ x: X2, y, w: C2, h: BH, role: r.role, title: '', lines: r.how });
  d.box({ x: X3, y, w: C3, h: BH, role: r.role, title: '', lines: r.watch });
});

// The rail: one arrow down the left from "prefer" to "avoid", the rank
// number of each row in a disc on it.
const last = TOPROW + 3 * (BH + GAP);
const rx = RAIL + 20;
d.arrow({ x1: rx, y1: TOPROW + 4, x2: rx, y2: last + BH - 2, straight: true });
d.raw(`<text x="${rx}" y="36" text-anchor="middle" font-size="12" font-weight="700" fill="#15803d">prefer</text>`);
rows.forEach((r, i) => {
  const cy = TOPROW + i * (BH + GAP) + BH / 2;
  const red = r.role === 'reject';
  d.raw(`<circle cx="${rx}" cy="${cy}" r="13" fill="${red ? '#fee2e2' : '#ffffff'}" stroke="${red ? '#b91c1c' : '#64748b'}" stroke-width="1.4"/>`);
  d.raw(`<text x="${rx}" y="${cy + 4.5}" text-anchor="middle" font-size="13" font-weight="700" fill="${red ? '#7f1d1d' : '#0f172a'}">${i + 1}</text>`);
});
d.raw(`<text x="${rx}" y="${last + BH + 18}" text-anchor="middle" font-size="12" font-weight="700" fill="#b91c1c">avoid</text>`);

// Underneath: where URL parameter authentication is switched off.
const by = last + BH + 32;
d.bar({ x: 16, y: by, w: W - 32, h: 62, role: 'reject', iconName: 'file-cog', title: 'requestParameterAuthenticationEnabled=false', line: 'in pentaho-solutions/system/security.properties: leave it so' });

// Size the canvas to the bar's foot.
d.h = by + 62 + 16;

d.write(import.meta.url);
