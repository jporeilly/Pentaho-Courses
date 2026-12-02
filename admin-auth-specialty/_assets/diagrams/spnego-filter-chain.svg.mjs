// Enable Kerberos SPNEGO Silent Login: what the SPNEGO beans add to
// Pentaho's Spring Security, in applicationContext-spring-security.xml.
// Facts it encodes, from lesson 15 and files/solution/spnego-beans.xml:
//   - spnegoAuthenticationProcessingFilter goes into the filterChainProxy's
//     last chain, pattern="/**", just before authenticationProcessingFilter
//     (the login form); basicProcessingFilter follows, as before. The OAuth
//     filters stay where they are.
//   - The filter hands the ticket to the authenticationManager, whose
//     list gains kerberosServiceAuthenticationProvider. That provider
//     checks the ticket with SunJaasKerberosTicketValidator (service
//     principal HTTP/pentaho.pentaho.lab@PENTAHO.LAB, keytab
//     /etc/pentaho/pentaho.keytab), then asks UserDetailsService, the LDAP
//     provider on Active Directory, for the roles.
//   - In userNavigationAwareAuthenticationEntryPoint, the browser entry
//     now points at spnegoEntryPoint: 401 with WWW-Authenticate:
//     Negotiate, and the /Login page in the same response. Other requests
//     (API calls, the design tools) still get Basic authentication.
//   - The classes come from spring-security-kerberos 2.2.0 (core, web).
// Run: node spnego-filter-chain.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const d = new Diagram(1120, 520);
const BW = 310, BH = 88;
const ROW = [96, 226, 356];
const COL = [16, 388, 760]; // panel x; boxes sit 23px inside

d.panel({ x: COL[0], y: 16, w: 344, h: 456, role: 'server', iconName: 'filter', title: 'filterChainProxy', sub: 'the last chain, pattern="/**"' });
d.panel({ x: COL[1], y: 16, w: 344, h: 456, role: 'server', iconName: 'shield-check', title: 'authenticationManager', sub: 'one more provider in its list' });
d.panel({ x: COL[2], y: 16, w: 344, h: 456, role: 'server', iconName: 'door-open', title: 'When nobody is signed in', sub: 'the entry point a browser page meets' });

// Column 1: the filters, in order. Only the first is new.
const f1 = d.box({ x: COL[0] + 17, y: ROW[0], w: BW, h: BH, role: 'check', iconName: 'ticket', title: 'SPNEGO filter  (new)', lines: ['spnegoAuthenticationProcessingFilter', 'reads Authorization: Negotiate'] });
const f2 = d.box({ x: COL[0] + 17, y: ROW[1], w: BW, h: BH, role: 'server', iconName: 'log-in', title: 'Form login', lines: ['authenticationProcessingFilter', 'the login page, as before'] });
const f3 = d.box({ x: COL[0] + 17, y: ROW[2], w: BW, h: BH, role: 'server', iconName: 'lock', title: 'Basic authentication', lines: ['basicProcessingFilter', 'API calls and tools, as before'] });
d.arrow({ x1: f1.cx, y1: f1.b, x2: f2.cx, y2: f2.y - 3, straight: true, label: 'no ticket: next filter' });
d.arrow({ x1: f2.cx, y1: f2.b, x2: f3.cx, y2: f3.y - 3, straight: true });

// Column 2: the provider, and the two parts it calls.
const p1 = d.box({ x: COL[1] + 17, y: ROW[0], w: BW, h: BH, role: 'check', iconName: 'ticket-check', title: 'Kerberos provider  (new)', lines: ['kerberosServiceAuthentication', 'Provider'] });
const p2 = d.box({ x: COL[1] + 17, y: ROW[1], w: BW, h: BH, role: 'support', iconName: 'file-key', title: 'Ticket validator', lines: ['SunJaasKerberosTicketValidator', 'keytab /etc/pentaho/pentaho.keytab'] });
const p3 = d.box({ x: COL[1] + 17, y: ROW[2], w: BW, h: BH, role: 'store', iconName: 'book-user', title: 'User lookup: the roles', lines: ['UserDetailsService: the LDAP', 'provider, on Active Directory'] });
d.arrow({ x1: f1.r, y1: f1.cy, x2: p1.x - 3, y2: p1.cy, straight: true });
d.pill((f1.r + p1.x) / 2, f1.cy - 24, 'ticket');
d.arrow({ x1: p1.cx, y1: p1.b, x2: p2.cx, y2: p2.y - 3, straight: true, label: '1  decrypt' });
// The provider's second call skips past the validator, so it curves
// round the right-hand side of the column, inside the panel.
d.raw(`<path d="M${p1.r} ${p1.cy + 20}C${p1.r + 20} ${p1.cy + 20} ${p3.r + 20} ${p3.cy} ${p3.r + 3} ${p3.cy}" fill="none" stroke="#64748b" stroke-width="1.7" marker-end="url(#arrow)"/>`);
d.pill(p1.r - 40, (p1.b + p3.y) / 2 + 66, '2  roles');

// Column 3: the entry point now sends the Negotiate challenge.
const e1 = d.box({ x: COL[2] + 17, y: ROW[0], w: BW, h: BH, role: 'server', iconName: 'door-open', title: 'Browser page requests', lines: ['userNavigationAwareAuthentication', 'EntryPoint, first entry'] });
const e2 = d.box({ x: COL[2] + 17, y: ROW[1], w: BW, h: BH, role: 'check', iconName: 'ticket', title: 'spnegoEntryPoint  (new)', lines: ['401 + WWW-Authenticate: Negotiate,', 'with the /Login page in the body'] });
d.box({ x: COL[2] + 17, y: ROW[2], w: BW, h: BH, role: 'off', iconName: 'lock', title: 'Every other request', lines: ['API calls and the design tools', 'still get Basic authentication'] });
d.arrow({ x1: e1.cx, y1: e1.b, x2: e2.cx, y2: e2.y - 3, straight: true, label: 'value-ref' });

d.raw(`<text x="16" y="500" font-size="12" fill="#64748b">Amber marks what the workshop adds. The classes come from spring-security-kerberos 2.2.0 (core and web), in WEB-INF/lib; the OAuth filters stay where they are.</text>`);

d.write(import.meta.url);
