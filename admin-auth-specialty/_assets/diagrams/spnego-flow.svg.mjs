// Overview of Kerberos and IWA: the SPNEGO handshake, Browser on a
// domain-joined PC | Domain controller (KDC) | Pentaho Server. Facts it
// encodes, from lessons 13-15:
//   - The user already holds a ticket-granting ticket from signing in to
//     the domain (in the lab, from kinit suzy on the Ubuntu server).
//   - Pentaho answers 401 with WWW-Authenticate: Negotiate; the browser
//     asks the KDC for a service ticket for HTTP/pentaho.pentaho.lab,
//     the SPN registered on pentaho-http, and resends the request with
//     Authorization: Negotiate <ticket>.
//   - Pentaho decrypts the ticket with the key in its keytab,
//     /etc/pentaho/pentaho.keytab, and gets suzy@PENTAHO.LAB.
//   - The roles come from Active Directory through the LDAP provider.
//   - No ticket, or a site the browser does not trust: the browser
//     cannot answer, and the normal login page appears.
// Run: node spnego-flow.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';
import { lanes, msg, note } from './sequence.mjs';

const d = new Diagram(1000, 720);
const TOP = 16, H = 596;

const [br, dc, ps] = lanes(d, {
  top: TOP, height: H, cols: [
    { x: 16, w: 300, role: 'tool', iconName: 'monitor', title: 'Browser', sub: 'on a domain-joined PC, user suzy' },
    { x: 350, w: 300, role: 'support', iconName: 'building-2', title: 'Domain controller', sub: 'the KDC, and Active Directory' },
    { x: 684, w: 300, role: 'server', iconName: 'server', title: 'Pentaho Server', sub: 'pentaho.pentaho.lab, with the keytab' },
  ],
});

// Arrows between the browser and Pentaho cross the domain controller's
// lane, so their pills sit between its lifeline and Pentaho's (lx).
const PX = 667;
msg(d, dc, br, 100, ['1  earlier, at domain sign-in (lab: kinit):', 'a ticket-granting ticket (TGT)'], { dashed: true });
msg(d, br, ps, 160, '2  GET /pentaho', { lx: PX });
msg(d, ps, br, 204, '3  401, WWW-Authenticate: Negotiate', { lx: PX });
msg(d, br, dc, 256, ['4  a service ticket for', 'HTTP/pentaho.pentaho.lab?']);
msg(d, dc, br, 312, ['5  the ticket, encrypted with', 'pentaho-http\'s key']);
msg(d, br, ps, 368, ['6  GET /pentaho, Authorization:', 'Negotiate <ticket>'], { lx: PX });
note(d, ps, 428, ['7  decrypt it with the keytab:', 'the user is suzy@PENTAHO.LAB']);
msg(d, ps, dc, 486, ['8  LDAP: suzy\'s groups', 'in Active Directory']);
msg(d, dc, ps, 532, 'Power User', { dashed: true });
msg(d, ps, br, 582, '9  signed in: no login page', { lx: PX });

// Step 10, the fallback, below the lanes: it replaces steps 4-9.
d.bar({ x: 16, y: TOP + H + 20, w: 968, h: 70, role: 'check', iconName: 'log-in', title: '10  Fallback: no ticket, or a site the browser does not trust', line: 'the browser cannot answer the Negotiate challenge, so the normal login page appears instead' });

d.write(import.meta.url);
