// How OIDC Sign-On Works in Pentaho 11: the authorization code flow as
// the lab runs it, Browser | Pentaho Server | Keycloak, in ten numbered
// steps. Facts it encodes, all from lessons 06-09:
//   - Pentaho redirects to the registration's authorization-uri, and
//     Keycloak sends the browser back to the callback
//     /pentaho/login/oauth2/code/<registration-id>, here .../keycloak.
//   - The user's password goes only to Keycloak's page.
//   - Pentaho POSTs the code with its client-id and client-secret to the
//     token-uri (the back channel, server to server), gets an ID token,
//     and checks its signature against the jwk-set-uri keys.
//   - The username is the claim user-name-attribute-name names:
//     preferred_username. The roles always come from the security
//     provider (Jackrabbit or LDAP), never from Keycloak.
// Run: node oidc-code-flow.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';
import { lanes, msg, note } from './sequence.mjs';

const d = new Diagram(1000, 750);
const TOP = 16, H = 610;

// The three actors, left to right as the user asked for them.
const [br, ps, kc] = lanes(d, {
  top: TOP, height: H, cols: [
    { x: 16, w: 300, role: 'tool', iconName: 'globe', title: 'Browser', sub: 'the user at the User Console' },
    { x: 350, w: 300, role: 'server', iconName: 'server', title: 'Pentaho Server', sub: 'the OAuth client, registration keycloak' },
    { x: 684, w: 300, role: 'join', iconName: 'key-round', title: 'Keycloak', sub: 'the identity provider, realm pentaho' },
  ],
});

// The back channel: steps 5-7 run between the two servers only. A light
// band behind those arrows, drawn on the panel layer so arrows sit on it.
d.under.push(`<rect x="${ps.cx - 20}" y="336" width="${kc.cx - ps.cx + 40}" height="168" rx="10" fill="#ffffff" fill-opacity="0.7" stroke="#0f766e" stroke-width="1.2" stroke-dasharray="6 4"/>`);
d.under.push(`<text x="${(ps.cx + kc.cx) / 2}" y="496" text-anchor="middle" font-size="11.5" font-weight="600" fill="#0f766e">back channel: server to server, the browser never sees it</text>`);

// The front channel: everything the browser carries.
msg(d, br, ps, 96, '1  GET /pentaho');
msg(d, ps, br, 140, '2  302 to the authorization-uri');
// Arrows 3 and 4 cross Pentaho's lane, so their pills sit between
// Pentaho and Keycloak, clear of Pentaho's lifeline.
msg(d, br, kc, 184, ['3  suzy signs in on Keycloak\'s page:', 'the password goes only here'], { lx: 667 });
msg(d, kc, br, 236, '4  302 back to the redirect-uri, with a code', { lx: 667 });
// Still step 4: the browser follows that redirect and hands the code to
// Pentaho's callback, so this arrow carries no number of its own.
msg(d, br, ps, 284, ['the browser follows it: GET /pentaho/', 'login/oauth2/code/keycloak?code=...'], { dashed: true });

// The back channel.
msg(d, ps, kc, 368, ['5  POST the code + client-id', 'and client-secret to the token-uri']);
msg(d, kc, ps, 414, '6  ID token');
msg(d, ps, kc, 456, ['7  fetch the jwk-set-uri keys, and', 'check the ID token\'s signature']);

// Pentaho's own steps, then the answer to the browser.
note(d, ps, 528, ['8  username = the preferred_username', 'claim (user-name-attribute-name)']);
msg(d, ps, br, 598, '10  signed in: the User Console opens');

// Step 9: roles from the security provider, below all three lanes.
const sp = d.bar({ x: 16, y: TOP + H + 24, w: 968, h: 70, role: 'store', iconName: 'book-user', title: 'Security provider: Jackrabbit or LDAP (provider= in security.properties)', line: 'gives suzy her roles: an identity provider proves who she is, never what she may do' });
d.arrow({ x1: ps.cx + 24, y1: 550, x2: ps.cx + 24, y2: sp.y - 3, straight: true });
d.pill(ps.cx + 100, 568, ['9  suzy\'s roles?']);

d.write(import.meta.url);
