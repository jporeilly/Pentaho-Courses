// Register Pentaho in Microsoft Entra ID: what you collect in Entra ID, and
// the Pentaho key each value is pasted into in the next workshop
// (entra.* keys, lesson 12). Facts, from lesson 11:
//   - Client secret: copy the Value, not the Secret ID; it expires (two
//     years at most); Pentaho wants it encrypted with encr.sh -kettle.
//   - Endpoints come from the tenant's OpenID Connect metadata document.
//   - Redirect URIs must include Pentaho's callback, which ends in the
//     registration id.
// Run: node entra-registration.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const d = new Diagram(1000, 540);
const ROW = [86, 196, 306, 416], BH = 100;

d.panel({ x: 16, y: 16, w: 400, h: 508, role: 'join', iconName: 'shield-check', title: 'Microsoft Entra admin center', sub: 'the app registration you create' });
d.panel({ x: 584, y: 16, w: 400, h: 508, role: 'server', iconName: 'file-cog', title: 'Pentaho Server', sub: 'entra.* keys, next workshop' });

const a = [
  d.box({ x: 32, y: ROW[0], w: 368, h: BH, role: 'join', iconName: 'shield-check', title: 'Application (client) ID', lines: ['on the app\'s Overview page', 'the tenant ID is there too'] }),
  d.box({ x: 32, y: ROW[1], w: 368, h: BH, role: 'join', iconName: 'file-key', title: 'Client secret: Value', lines: ['not the Secret ID', 'expires in two years at most'] }),
  d.box({ x: 32, y: ROW[2], w: 368, h: BH, role: 'join', iconName: 'search', title: 'Metadata document', lines: ['Endpoints > OpenID Connect', 'five endpoint URLs'] }),
  d.box({ x: 32, y: ROW[3], w: 368, h: BH, role: 'join', iconName: 'door-open', title: 'Redirect URIs', lines: ['where Entra ID may send', 'the browser back'] }),
];
const b = [
  d.box({ x: 600, y: ROW[0], w: 368, h: BH, role: 'server', iconName: 'file-cog', title: 'entra.client-id', lines: ['pasted as it is'] }),
  d.box({ x: 600, y: ROW[1], w: 368, h: BH, role: 'server', iconName: 'file-key', title: 'entra.client-secret', lines: ['encrypted first with', 'encr.sh -kettle'] }),
  d.box({ x: 600, y: ROW[2], w: 368, h: BH, role: 'server', iconName: 'file-cog', title: 'Endpoint keys', lines: ['authorization, token, jwk-set,', 'user-info, end-session'] }),
  d.box({ x: 600, y: ROW[3], w: 368, h: BH, role: 'server', iconName: 'file-cog', title: 'entra.redirect-uri', lines: ['/login/oauth2/code/entra', 'must be on the list'] }),
];
const L = [['copy'], ['encrypt,', 'then paste'], ['copy each', 'value'], ['must match']];
a.forEach((x, i) => d.arrow({ x1: x.r, y1: x.cy, x2: b[i].x - 3, y2: b[i].cy, straight: true, label: L[i], dashed: i === 3 }));

d.write(import.meta.url);
