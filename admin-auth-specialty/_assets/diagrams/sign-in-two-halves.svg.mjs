// Authentication in Pentaho 11: every sign-in answers two questions, and
// two different parts of Pentaho answer them.
// Facts it encodes, from lessons 02 and 03:
//   - "Who is this?" is answered by an authentication mechanism: Pentaho's
//     own login form, an identity provider through OpenID Connect
//     (Keycloak, Entra ID), or a Kerberos ticket from the Windows domain.
//   - Whichever mechanism is used, it hands Pentaho only a username.
//   - "What may they do?" is answered by the security provider set by
//     provider= in security.properties: Jackrabbit (the default), or LDAP,
//     which also covers Active Directory. It supplies the user's roles.
//   - Roles never come from the identity provider, so the same username
//     has to exist in the security provider.
// Run: node sign-in-two-halves.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const d = new Diagram(1000, 336);
const BH = 72; // every box the same height, as in the other diagrams

// The two halves of a sign-in, one panel each.
d.panel({ x: 16, y: 16, w: 468, h: 304, role: 'check', iconName: 'log-in', title: '1. Who is this?', sub: 'the authentication mechanism' });
d.panel({ x: 516, y: 16, w: 468, h: 304, role: 'store', iconName: 'book-user', title: '2. What may they do?', sub: 'the security provider' });

// Left half: the three mechanisms the course teaches, stacked, each
// colored by its role elsewhere in the course (teal for an identity
// provider, slate for the domain's services).
const form = d.box({ x: 32, y: 72, w: 214, h: BH, role: 'check', iconName: 'rectangle-ellipsis', title: 'Login form', lines: ['Pentaho checks the', 'password itself'] });
const oidc = d.box({ x: 32, y: 156, w: 214, h: BH, role: 'join', iconName: 'key-round', title: 'OpenID Connect', lines: ['Keycloak or Entra ID', 'checks it'] });
const krb = d.box({ x: 32, y: 240, w: 214, h: BH, role: 'support', iconName: 'ticket', title: 'Kerberos ticket', lines: ['the Windows domain', 'checks it'] });

// All three narrow down to the one thing Pentaho is handed: a username.
const user = d.box({ x: 290, y: 156, w: 178, h: BH, role: 'result', iconName: 'user', title: 'A username', lines: ['for example suzy'] });
for (const m of [form, oidc, krb]) {
  d.arrow({ x1: m.r, y1: m.cy, x2: user.x - 3, y2: user.cy });
}

// Right half: the security provider supplies the roles, and Pentaho
// signs the user in with them.
const prov = d.box({ x: 532, y: 108, w: 196, h: BH, role: 'store', iconName: 'book-user', title: 'Security provider', lines: ['Jackrabbit, or LDAP', '(OpenLDAP or AD)'] });
const ps = d.box({ x: 788, y: 108, w: 180, h: BH, role: 'server', iconName: 'server', title: 'Pentaho Server', lines: ['signs suzy in with', 'her roles'] });
d.arrow({ x1: user.r, y1: user.cy, x2: prov.x - 3, y2: prov.cy, label: ['look up'] });
d.arrow({ x1: prov.r, y1: prov.cy, x2: ps.x - 3, y2: ps.cy, straight: true, label: ['roles'] });

// The rule the rest of the course keeps returning to, under the right
// half: the identity provider never supplies roles.
d.bar({ x: 532, y: 228, w: 436, h: 72, role: 'result', iconName: 'shield', title: 'Roles never come from the identity provider', line: 'so the same username must exist in the security provider' });

d.write(import.meta.url);
