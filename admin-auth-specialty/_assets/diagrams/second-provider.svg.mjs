// Entra ID as a Second Provider: what the workshop adds, and what changes
// for the user. Facts, from lessons 10 and 12:
//   - A second registration, entra.*, goes in beside keycloak.* in
//     applicationContext-spring-security-oauth.properties, position 1.
//   - The login page then offers two buttons: Keycloak (0), Microsoft (1).
//   - Entra ID's preferred_username is the UPN, which OpenLDAP does not
//     know: the first Entra sign-in is refused (User account not found).
//   - entra-suzy.ldif, loaded with ldapmodify, adds an entry for the UPN
//     and puts it in the Power User group; the sign-in then works.
// Run: node second-provider.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const d = new Diagram(1000, 540);
const ROW = [86, 196, 306, 416], BH = 100;

d.panel({ x: 16, y: 16, w: 440, h: 508, role: 'server', iconName: 'file-cog', title: 'What you add or change', sub: 'restart the Pentaho Server after the first one' });
d.panel({ x: 544, y: 16, w: 440, h: 508, role: 'browser', iconName: 'user', title: 'What the user sees', sub: 'suzy, through each provider' });

const a = [
  d.box({ x: 32, y: ROW[0], w: 408, h: BH, role: 'join', iconName: 'key-round', title: 'keycloak.* registration', lines: ['already there, position 0'] }),
  d.box({ x: 32, y: ROW[1], w: 408, h: BH, role: 'join', iconName: 'shield-check', title: 'entra.* registration', lines: ['new, position 1:', 'client ID, encrypted secret, endpoints'] }),
  d.box({ x: 32, y: ROW[2], w: 408, h: BH, role: 'store', iconName: 'book-user', title: 'No entry for the UPN yet', lines: ['OpenLDAP knows suzy,', 'not suzy@yourtenant...'] }),
  d.box({ x: 32, y: ROW[3], w: 408, h: BH, role: 'store', iconName: 'file-cog', title: 'entra-suzy.ldif', lines: ['ldapmodify adds the UPN entry,', 'and puts it in Power User'] }),
];
const b = [
  d.box({ x: 560, y: ROW[0], w: 408, h: BH, role: 'browser', iconName: 'key-round', title: 'Keycloak button', lines: ['signs in as suzy'] }),
  d.box({ x: 560, y: ROW[1], w: 408, h: BH, role: 'browser', iconName: 'shield-check', title: 'Microsoft button', lines: ['a second button on the', 'login page'] }),
  d.box({ x: 560, y: ROW[2], w: 408, h: BH, role: 'reject', iconName: 'user-x', title: 'Refused', lines: ['User account not found:', 'the directory has no such name'] }),
  d.box({ x: 560, y: ROW[3], w: 408, h: BH, role: 'result', iconName: 'user-check', title: 'Signed in as Power User', lines: ['the same role, a different', 'name, from the same directory'] }),
];
a.forEach((x, i) => d.arrow({ x1: x.r, y1: x.cy, x2: b[i].x - 3, y2: b[i].cy, straight: true }));
d.arrow({ x1: b[2].cx, y1: b[2].y + b[2].h, x2: b[3].cx, y2: b[3].y - 3, vertical: true });

d.write(import.meta.url);
