// Before You Start: the lab machine. Facts, from lesson 01 (The lab machine):
//   - Everything runs on one Ubuntu server, Microsoft Entra ID included, as
//     a simulator (setup-auth-lab.sh).
//   - Pentaho Server 11 on :8080 (pentaho.pentaho.lab from the Kerberos
//     module on); OpenLDAP :389 (dc=pentaho,dc=local); Keycloak :8180;
//     Samba AD domain controller dc1 (10.89.10.10, PENTAHO.LAB), a container;
//     the Entra ID simulator :8280, tenant pentahoacademylab.onmicrosoft.com.
// Run: node lab-setup.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const d = new Diagram(940, 540);
const ROW = [86, 196, 306, 416], BH = 100;

d.panel({ x: 16, y: 16, w: 220, h: 508, role: 'browser', iconName: 'globe', title: 'You', sub: 'the lab browser' });
d.panel({ x: 260, y: 16, w: 664, h: 508, role: 'server', iconName: 'server', title: 'One Ubuntu lab server', sub: 'localhost is always this machine' });

const you = d.box({ x: 28, y: ROW[1], w: 196, h: BH, role: 'browser', iconName: 'globe', title: 'Firefox', lines: ['User Console,', 'admin consoles'] });
const pen = d.box({ x: 276, y: ROW[0], w: 250, h: ROW[3] + BH - ROW[0], role: 'server', iconName: 'server', title: 'Pentaho Server 11', lines: ['localhost:8080/pentaho', 'pentaho.pentaho.lab:8080', 'from the Kerberos module', 'systemd: pentaho-server'] });
const ldap = d.box({ x: 664, y: ROW[0], w: 244, h: BH, role: 'store', iconName: 'book-user', title: 'OpenLDAP', lines: ['ldap://localhost:389', 'dc=pentaho,dc=local'] });
const kc = d.box({ x: 664, y: ROW[1], w: 244, h: BH, role: 'join', iconName: 'key-round', title: 'Keycloak', lines: ['localhost:8180', 'realm pentaho'] });
const en = d.box({ x: 664, y: ROW[2], w: 244, h: BH, role: 'join', iconName: 'shield-check', title: 'Entra ID simulator', lines: ['localhost:8280', 'pentahoacademylab tenant'] });
const dc = d.box({ x: 664, y: ROW[3], w: 244, h: BH, role: 'support', iconName: 'building-2', title: 'Domain controller dc1', lines: ['10.89.10.10, PENTAHO.LAB', 'a Podman container'] });

d.arrow({ x1: you.r, y1: you.cy, x2: pen.x - 3, y2: you.cy, straight: true });
d.arrow({ x1: pen.r, y1: ldap.cy, x2: ldap.x - 3, y2: ldap.cy, straight: true, label: 'LDAP' });
d.arrow({ x1: pen.r, y1: kc.cy, x2: kc.x - 3, y2: kc.cy, straight: true, label: 'OIDC' });
d.arrow({ x1: pen.r, y1: en.cy, x2: en.x - 3, y2: en.cy, straight: true, label: 'OIDC' });
d.arrow({ x1: pen.r, y1: dc.cy, x2: dc.x - 3, y2: dc.cy, straight: true, label: 'LDAP, Kerberos' });

d.write(import.meta.url);
