// Enable OAuth and Register the Pentaho Client: what signing out does,
// with enable-global-logout=true (this lab) and false (as shipped).
// Facts it encodes, from lessons 06 and 08:
//   - enable-global-logout sits at the top of
//     applicationContext-spring-security-oauth.properties, outside any
//     registration, and ships as false.
//   - true: signing out also ends the session at the identity provider,
//     through the registration's end-session-endpoint, and the browser
//     lands on post-logout-redirect-uri (http://localhost:8080/pentaho).
//     The next Keycloak sign-in asks for a password again.
//   - false: only the Pentaho session ends. Keycloak's session stays
//     open, so the Keycloak button signs the user straight back in
//     without a password.
// Run: node global-logout.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';
import { lanes, msg, note } from './sequence.mjs';

const d = new Diagram(1000, 860);
const TOP = 16, H = 828;

const [br, ps, kc] = lanes(d, {
  top: TOP, height: H, cols: [
    { x: 16, w: 300, role: 'tool', iconName: 'globe', title: 'Browser', sub: 'suzy, signed in through Keycloak' },
    { x: 350, w: 300, role: 'server', iconName: 'server', title: 'Pentaho Server', sub: 'the User Console session' },
    { x: 684, w: 300, role: 'join', iconName: 'key-round', title: 'Keycloak', sub: 'the identity provider session' },
  ],
});

// A heading band across all three lanes for each case, drawn on the
// panel layer so the arrows and pills draw over it.
function band(y, title, color) {
  d.under.push(`<rect x="24" y="${y}" width="952" height="30" rx="8" fill="#ffffff" stroke="${color}" stroke-width="1.4"/>`);
  d.under.push(`<text x="500" y="${y + 20}" text-anchor="middle" font-size="13.5" font-weight="700" fill="${color}">${title}</text>`);
}

// Case 1: global logout on, as this lab sets it.
band(80, 'enable-global-logout=true  (this lab): both sessions end', '#15803d');
msg(d, br, ps, 140, '1  sign out of the User Console');
note(d, ps, 184, '2  Pentaho ends its session');
msg(d, ps, br, 228, '3  redirect to the end-session-endpoint');
msg(d, br, kc, 272, '4  the end-session request', { lx: 667 });
note(d, kc, 316, '5  Keycloak ends its session');
msg(d, kc, br, 360, '6  redirect to the post-logout-redirect-uri', { lx: 667 });
msg(d, br, ps, 404, 'GET http://localhost:8080/pentaho', { dashed: true });
note(d, br, 448, ['next Keycloak sign-in:', 'the password is asked again']);

// Case 2: global logout off, as Pentaho ships it.
band(496, 'enable-global-logout=false  (as shipped): only Pentaho\'s session ends', '#b91c1c');
msg(d, br, ps, 556, '1  sign out of the User Console');
note(d, ps, 600, '2  only the Pentaho session ends');
note(d, kc, 600, 'Keycloak\'s session stays open');
msg(d, br, ps, 644, '3  select the Keycloak button');
msg(d, ps, br, 688, '4  302 to the authorization-uri');
msg(d, br, kc, 732, '5  Keycloak still knows suzy', { lx: 667 });
msg(d, kc, br, 776, '6  a code at once: no password asked', { lx: 667 });
msg(d, br, ps, 820, '7  callback: suzy is silently back in', { dashed: true });

d.write(import.meta.url);
