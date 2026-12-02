// Enable OAuth and Register the Pentaho Client: what Keycloak gives Pentaho,
// where it goes, and what appears. Facts, from lesson 08:
//   - The client ID is copied as it is; the client secret must be encrypted
//     with encr.sh -kettle (a plain secret is refused).
//   - The redirect URI registered on the Keycloak client must equal the
//     registration's redirect-uri, which ends in the registration-id.
//   - enable-oauth-authentication=true (security.properties) switches OIDC
//     on; enable-global-logout=true (the oauth properties file) ends the
//     identity provider's session too.
//   - The registration adds a Keycloak button to the login page.
// Run: node oauth-registration.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const d = new Diagram(1100, 520);
const ROW = [86, 196, 306], BH = 100;

d.panel({ x: 16, y: 16, w: 340, h: 400, role: 'join', iconName: 'key-round', title: 'Keycloak client', sub: 'pentaho-server, realm pentaho' });
d.panel({ x: 380, y: 16, w: 400, h: 400, role: 'server', iconName: 'file-cog', title: 'Registration keycloak.*', sub: 'applicationContext-spring-security-oauth.properties' });
d.panel({ x: 804, y: 16, w: 280, h: 400, role: 'browser', iconName: 'rectangle-ellipsis', title: 'Login page', sub: 'after a restart' });

const a = [
  d.box({ x: 32, y: ROW[0], w: 308, h: BH, role: 'join', iconName: 'key-round', title: 'Client ID', lines: ['pentaho-server'] }),
  d.box({ x: 32, y: ROW[1], w: 308, h: BH, role: 'join', iconName: 'file-key', title: 'Client secret', lines: ['from the Credentials tab'] }),
  d.box({ x: 32, y: ROW[2], w: 308, h: BH, role: 'join', iconName: 'door-open', title: 'Redirect URI', lines: ['.../login/oauth2/code/', 'keycloak, on the client'] }),
];
const b = [
  d.box({ x: 396, y: ROW[0], w: 368, h: BH, role: 'server', iconName: 'file-cog', title: 'keycloak.client-id', lines: ['pasted as it is'] }),
  d.box({ x: 396, y: ROW[1], w: 368, h: BH, role: 'server', iconName: 'file-key', title: 'keycloak.client-secret', lines: ['the whole Encrypted line', 'from encr.sh -kettle'] }),
  d.box({ x: 396, y: ROW[2], w: 368, h: BH, role: 'server', iconName: 'file-cog', title: 'keycloak.redirect-uri', lines: ['ends in the registration-id,', 'keycloak'] }),
];
a.forEach((x, i) => d.arrow({ x1: x.r, y1: x.cy, x2: b[i].x - 3, y2: b[i].cy, straight: true, dashed: i === 2 }));

const btn = d.box({ x: 820, y: ROW[0], w: 248, h: ROW[2] + BH - ROW[0], role: 'browser', iconName: 'key-round', title: 'Keycloak button', lines: ['one button per', 'registration;', 'position 0 comes first'] });
b.forEach((x) => d.arrow({ x1: x.r, y1: x.cy, x2: btn.x - 3, y2: x.cy, straight: true }));

d.bar({ x: 16, y: 432, w: 1068, h: 76, role: 'server', iconName: 'shield', title: 'Two switches', line: 'security.properties: enable-oauth-authentication=true; the same oauth file: enable-global-logout=true' });

d.write(import.meta.url);
