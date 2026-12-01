// Enforce HTTPS: how a plain HTTP request ends up on the TLS connector.
// Facts it encodes, from workshop 5:
//   - The security-constraint with transport-guarantee CONFIDENTIAL in
//     tomcat/conf/web.xml covers every URL of every application.
//   - The HTTP connector answers 302 with Location on the HTTPS port its
//     redirectPort names (8443).
//   - The browser repeats the request over TLS; the 8443 connector (its
//     keystore.p12, TLS 1.2 and 1.3) ends TLS and hands it to pentaho.
//   - server.properties carries the server's own HTTPS URL.
// Run: node https-redirect.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const d = new Diagram(980, 300);
const W = 216;
const H = 80;

const browser = d.box({ x: 16, y: 30, w: W, h: H, role: 'browser', iconName: 'globe', title: 'Browser', lines: ['http://localhost:8080', '/pentaho'] });
const http = d.box({ x: 380, y: 30, w: W, h: H, role: 'support', iconName: 'arrow-right-left', title: 'HTTP :8080', lines: ['redirectPort="8443"'] });
const rule = d.box({ x: 748, y: 30, w: W, h: H, role: 'check', iconName: 'lock', title: 'conf/web.xml', lines: ['CONFIDENTIAL for', 'every URL'] });
const https = d.box({ x: 380, y: 200, w: W, h: H, role: 'support', iconName: 'lock', title: 'HTTPS :8443', lines: ['keystore.p12,', 'TLS 1.2 and 1.3'] });
const app = d.box({ x: 748, y: 200, w: W, h: H, role: 'server', iconName: 'server', title: 'pentaho', lines: ['server.properties: its', 'own HTTPS address'] });

d.arrow({ x1: browser.r, y1: browser.cy - 14, x2: http.x - 3, y2: http.cy - 14, straight: true, label: ['1. GET over HTTP'] });
d.arrow({ x1: http.x, y1: http.cy + 14, x2: browser.r + 3, y2: browser.cy + 14, straight: true, dashed: true, label: ['2. 302 Location:', 'https://...:8443'] , ly: 100 });
d.arrow({ x1: rule.x, y1: rule.cy, x2: http.r + 3, y2: http.cy, straight: true, dashed: true, label: ['decides'] });
d.arrow({ x1: browser.cx, y1: browser.b, x2: https.x - 3, y2: https.cy, label: ['3. the same request', 'over TLS'] });
d.arrow({ x1: https.r, y1: https.cy, x2: app.x - 3, y2: app.cy, straight: true, label: ['4. decrypted'] });

d.write(import.meta.url);
