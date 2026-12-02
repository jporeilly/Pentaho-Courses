// Keycloak as the Identity Provider: what the workshop builds in Keycloak,
// and which Pentaho setting each piece feeds in the next workshop.
//   - Realm pentaho (master stays for Keycloak's own administration).
//   - Client pentaho-server, with its secret (client-id, client-secret).
//   - Users admin, suzy, pat, tiffany; Keycloak only proves who they are.
//   - The discovery document lists the endpoints Pentaho is given.
// Run: node keycloak-realm.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const d = new Diagram(1000, 430);
const ROW = [86, 196, 306], BH = 100;

d.panel({ x: 16, y: 16, w: 400, h: 398, role: 'join', iconName: 'key-round', title: 'Keycloak: realm pentaho', sub: 'localhost:8180; not the master realm' });
d.panel({ x: 584, y: 16, w: 400, h: 398, role: 'server', iconName: 'file-cog', title: 'Pentaho Server', sub: 'oauth-keycloak.properties, next workshop' });

const a = [
  d.box({ x: 32, y: ROW[0], w: 368, h: BH, role: 'join', iconName: 'key-round', title: 'Client pentaho-server', lines: ['represents the Pentaho Server;', 'its secret is on Credentials'] }),
  d.box({ x: 32, y: ROW[1], w: 368, h: BH, role: 'browser', iconName: 'users', title: 'Users', lines: ['admin, suzy, pat, tiffany', 'names match Pentaho accounts'] }),
  d.box({ x: 32, y: ROW[2], w: 368, h: BH, role: 'join', iconName: 'search', title: 'Discovery document', lines: ['.well-known/openid-configuration', 'lists every endpoint'] }),
];
const b = [
  d.box({ x: 600, y: ROW[0], w: 368, h: BH, role: 'server', iconName: 'file-key', title: 'Who the server is', lines: ['client ID and client secret', '(secret encrypted for Pentaho)'] }),
  d.box({ x: 600, y: ROW[1], w: 368, h: BH, role: 'server', iconName: 'user', title: 'Who the user is', lines: ['preferred_username becomes', 'the Pentaho username'] }),
  d.box({ x: 600, y: ROW[2], w: 368, h: BH, role: 'server', iconName: 'door-open', title: 'Where to go', lines: ['authorization, token, keys,', 'user info and logout endpoints'] }),
];
const L = [['client ID,', 'secret'], ['username'], ['endpoint', 'URLs']];
L.forEach((t, i) => d.arrow({ x1: a[i].r, y1: a[i].cy, x2: b[i].x - 3, y2: b[i].cy, straight: true, label: t }));

d.write(import.meta.url);
