// Match OIDC Users to Jackrabbit or LDAP Roles: Keycloak names the user,
// the security provider decides. Facts, from lesson 09:
//   - Keycloak proves who; Pentaho looks that name up in its security
//     provider (Jackrabbit, then OpenLDAP) for the roles.
//   - suzy exists in both: Power User. newhire exists in Keycloak only:
//     Pentaho refuses with "User account not found".
// Run: node oidc-role-lookup.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const d = new Diagram(1000, 400);
const ROW = [96, 250], BH = 104;

d.panel({ x: 16, y: 16, w: 268, h: 368, role: 'join', iconName: 'key-round', title: 'Keycloak', sub: 'proves who the user is' });
d.panel({ x: 308, y: 16, w: 300, h: 368, role: 'server', iconName: 'server', title: 'Pentaho Server', sub: 'asks: which roles?' });
d.panel({ x: 632, y: 16, w: 352, h: 368, role: 'store', iconName: 'book-user', title: 'Security provider', sub: 'Jackrabbit first, then OpenLDAP' });

const s = d.box({ x: 32, y: ROW[0], w: 236, h: BH, role: 'join', iconName: 'user', title: 'suzy signs in', lines: ['password accepted;', 'sends back the name suzy'] });
const n = d.box({ x: 32, y: ROW[1], w: 236, h: BH, role: 'join', iconName: 'user', title: 'newhire signs in', lines: ['password accepted;', 'sends back newhire'] });
const l1 = d.box({ x: 324, y: ROW[0], w: 268, h: BH, role: 'server', iconName: 'search', title: 'Look up suzy', lines: ['by name, in the', 'security provider'] });
const l2 = d.box({ x: 324, y: ROW[1], w: 268, h: BH, role: 'server', iconName: 'search', title: 'Look up newhire', lines: ['by name, in the', 'security provider'] });
const r1 = d.box({ x: 648, y: ROW[0], w: 320, h: BH, role: 'result', iconName: 'user-check', title: 'suzy: found', lines: ['Power User, so no', 'Administration perspective'] });
const r2 = d.box({ x: 648, y: ROW[1], w: 320, h: BH, role: 'reject', iconName: 'user-x', title: 'newhire: no such user', lines: ['refused: User account', 'not found'] });
for (const [a, b] of [[s, l1], [n, l2], [l1, r1], [l2, r2]]) d.arrow({ x1: a.r, y1: a.cy, x2: b.x - 3, y2: b.cy, straight: true });

d.write(import.meta.url);
