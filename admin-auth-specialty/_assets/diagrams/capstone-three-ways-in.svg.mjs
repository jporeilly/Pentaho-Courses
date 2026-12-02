// Capstone: Single Sign-On for a Client. Meridian Freight's three ways
// in, and the one place every role comes from. Facts it encodes, from
// lesson 17 and meridian-domain.sh:
//   - Office staff (mira.chen, dev.patel) on domain-joined desktops sign
//     in silently with a Kerberos ticket (SPNEGO).
//   - Contractors (contractor.lee) sign in through the one OIDC
//     registration, meridian, against Keycloak's meridian realm.
//   - One break-glass administrator, pentahoadmin, uses the login form.
//   - Whichever way they came in, Pentaho asks the LDAP provider on
//     Active Directory for the roles: the nested-group populator and the
//     two-form user search. Meridian IT sits inside Pentaho Admins,
//     Meridian Analysts inside Business Analyst, Meridian Contractors
//     inside Report Author. No role is set in Keycloak or in Pentaho.
// Run: node capstone-three-ways-in.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const d = new Diagram(1104, 430);
const ROW = [86, 196, 306], BH = 90;

d.panel({ x: 16, y: 16, w: 236, h: 398, role: 'browser', iconName: 'users', title: 'Meridian\'s users' });
d.panel({ x: 276, y: 16, w: 256, h: 398, role: 'server', iconName: 'server', title: 'Three ways in' });
d.panel({ x: 556, y: 16, w: 532, h: 398, role: 'store', iconName: 'book-user', title: 'One role source: Active Directory' });

// Who, and how each kind of user signs in, one row each.
const users = [
  d.box({ x: 28, y: ROW[0], w: 212, h: BH, role: 'browser', iconName: 'monitor', title: 'Office staff', lines: ['mira.chen, dev.patel', 'domain-joined desktops'] }),
  d.box({ x: 28, y: ROW[1], w: 212, h: BH, role: 'browser', iconName: 'laptop', title: 'Contractors', lines: ['contractor.lee', 'their own laptops'] }),
  d.box({ x: 28, y: ROW[2], w: 212, h: BH, role: 'browser', iconName: 'user', title: 'Break-glass', lines: ['pentahoadmin', 'the one administrator'] }),
];
const ways = [
  d.box({ x: 288, y: ROW[0], w: 232, h: BH, role: 'server', iconName: 'ticket', title: 'Kerberos ticket', lines: ['SPNEGO: no login page,', 'no password'] }),
  d.box({ x: 288, y: ROW[1], w: 232, h: BH, role: 'join', iconName: 'key-round', title: 'Meridian button', lines: ['Keycloak, realm meridian;', 'registration meridian'] }),
  d.box({ x: 288, y: ROW[2], w: 232, h: BH, role: 'server', iconName: 'log-in', title: 'Login form', lines: ['the password checked', 'by an LDAP bind'] }),
];
users.forEach((u, i) => d.arrow({ x1: u.r, y1: u.cy, x2: ways[i].x - 3, y2: ways[i].cy, straight: true }));

// Every way in ends at the same lookup: one tall box all three reach.
const look = d.box({ x: 576, y: ROW[0], w: 196, h: ROW[2] + BH - ROW[0], role: 'store', iconName: 'search', title: 'LDAP provider', lines: ['on Active Directory:', 'nested-group', 'populator, two-form', 'user search'] });
ways.forEach((w) => d.arrow({ x1: w.r, y1: w.cy, x2: look.x - 3, y2: w.cy, straight: true }));

// The nesting that turns Meridian's groups into Pentaho roles.
const roles = [
  ['Pentaho Admins', ['holds Meridian IT', 'role: Administrator']],
  ['Business Analyst', ['holds Meridian Analysts', 'role: Business Analyst']],
  ['Report Author', ['holds Meridian Contractors', 'role: Report Author']],
].map(([t, l], i) => d.box({ x: 808, y: ROW[i], w: 264, h: BH, role: 'result', iconName: 'users', title: t, lines: l }));
roles.forEach((r) => d.arrow({ x1: look.r, y1: r.cy, x2: r.x - 3, y2: r.cy, straight: true }));

d.write(import.meta.url);
