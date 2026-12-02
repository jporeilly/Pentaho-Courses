// Overview of Entra ID Sign-On: two identity providers, one directory.
// Facts it encodes, from lessons 09, 10 and 12:
//   - Keycloak and Entra ID are two registrations (keycloak., entra.),
//     two buttons on the login page; both set user-name-attribute-name
//     to preferred_username.
//   - Keycloak's preferred_username is the Keycloak username, suzy.
//     Entra ID's is the user principal name (UPN),
//     suzy@yourtenant.onmicrosoft.com.
//   - Pentaho looks either name up in OpenLDAP with (uid={0}). uid=suzy
//     exists and is in Power User; the UPN has no entry until the Entra
//     ID as a Second Provider workshop loads entra-suzy.ldif, so the
//     Entra ID suzy is refused (User account not found).
// Run: node two-idps-one-directory.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const d = new Diagram(1000, 400);
const ROW = [96, 250], BH = 104;

d.panel({ x: 16, y: 16, w: 268, h: 368, role: 'join', iconName: 'key-round', title: 'Identity providers', sub: 'prove who the user is' });
d.panel({ x: 308, y: 16, w: 300, h: 368, role: 'server', iconName: 'server', title: 'Pentaho Server', sub: 'username: the preferred_username claim' });
d.panel({ x: 632, y: 16, w: 352, h: 368, role: 'store', iconName: 'book-user', title: 'OpenLDAP', sub: 'the security provider: roles' });

// One row per identity provider: who sends what, what Pentaho looks
// up, and what the directory answers.
const kc = d.box({ x: 32, y: ROW[0], w: 236, h: BH, role: 'join', iconName: 'key-round', title: 'Keycloak', lines: ['registration keycloak', 'preferred_username:', 'suzy'] });
const en = d.box({ x: 32, y: ROW[1], w: 236, h: BH, role: 'join', iconName: 'shield-check', title: 'Entra ID', lines: ['registration entra', 'preferred_username: the', 'UPN, suzy@yourtenant...'] });
const l1 = d.box({ x: 324, y: ROW[0], w: 268, h: BH, role: 'server', iconName: 'search', title: 'Look up suzy', lines: ['(uid=suzy)'] });
const l2 = d.box({ x: 324, y: ROW[1], w: 268, h: BH, role: 'server', iconName: 'search', title: 'Look up the UPN', lines: ['(uid=suzy@yourtenant', '.onmicrosoft.com)'] });
const r1 = d.box({ x: 648, y: ROW[0], w: 320, h: BH, role: 'result', iconName: 'user-check', title: 'uid=suzy: found', lines: ['member of Power User,', 'so the Power User role'] });
const r2 = d.box({ x: 648, y: ROW[1], w: 320, h: BH, role: 'reject', iconName: 'user-x', title: 'No such entry', lines: ['refused: User account not', 'found, until entra-suzy.ldif', 'adds uid=suzy@yourtenant...'] });
for (const [a, b] of [[kc, l1], [en, l2], [l1, r1], [l2, r2]]) {
  d.arrow({ x1: a.r, y1: a.cy, x2: b.x - 3, y2: b.cy, straight: true });
}

d.write(import.meta.url);
