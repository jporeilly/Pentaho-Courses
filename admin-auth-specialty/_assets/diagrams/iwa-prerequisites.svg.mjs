// Configure IWA Prerequisites: who holds what before SPNEGO can work.
// Facts, from lesson 14:
//   - Domain controller dc1 (container): the pentaho-http service account,
//     the SPN HTTP/pentaho.pentaho.lab on it, and the keytab exported
//     from it (samba-tool domain exportkeytab).
//   - Ubuntu server: krb5.conf for realm PENTAHO.LAB + a hosts entry for
//     pentaho.pentaho.lab; the keytab at /etc/pentaho/pentaho.keytab,
//     owned by pentaho, mode 600; Firefox trusts .pentaho.lab.
// Run: node iwa-prerequisites.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const d = new Diagram(1000, 560);
const BW = 296, BH = 104, X = [32, 352, 672];

d.panel({ x: 16, y: 16, w: 968, h: 232, role: 'support', iconName: 'building-2', title: 'Domain controller dc1', sub: 'steps 2 to 4, through sudo podman exec dc1' });
d.panel({ x: 16, y: 292, w: 968, h: 252, role: 'server', iconName: 'server', title: 'Ubuntu server', sub: 'steps 1, 4 and 5' });

const acct = d.box({ x: X[0], y: 112, w: BW, h: BH, role: 'support', iconName: 'user', title: 'Service account', lines: ['pentaho-http, no expiry,', 'AES keys (type 24)'] });
const spn = d.box({ x: X[1], y: 112, w: BW, h: BH, role: 'support', iconName: 'ticket', title: 'Service name (SPN)', lines: ['HTTP/pentaho.pentaho.lab', 'on that one account'] });
const kt = d.box({ x: X[2], y: 112, w: BW, h: BH, role: 'support', iconName: 'file-key', title: 'Keytab exported', lines: ['the account\'s keys, in a file', 'that works like a password'] });
d.arrow({ x1: acct.r, y1: acct.cy, x2: spn.x - 3, y2: spn.cy, straight: true });
d.arrow({ x1: spn.r, y1: spn.cy, x2: kt.x - 3, y2: kt.cy, straight: true });

const krb = d.box({ x: X[0], y: 388, w: BW, h: BH, role: 'server', iconName: 'file-cog', title: 'Kerberos client', lines: ['krb5.conf: realm PENTAHO.LAB', 'hosts: pentaho.pentaho.lab'] });
const ff = d.box({ x: X[1], y: 388, w: BW, h: BH, role: 'browser', iconName: 'globe', title: 'Firefox trust', lines: ['negotiate-auth.trusted-uris', '= .pentaho.lab'] });
const key = d.box({ x: X[2], y: 388, w: BW, h: BH, role: 'server', iconName: 'file-key', title: 'Keytab in place', lines: ['/etc/pentaho/pentaho.keytab', 'owner pentaho, mode 600'] });
d.arrow({ x1: kt.cx, y1: kt.y + kt.h, x2: key.cx, y2: key.y - 3, vertical: true, label: ['copy out,', 'lock down'], ly: 270 });

d.write(import.meta.url);
