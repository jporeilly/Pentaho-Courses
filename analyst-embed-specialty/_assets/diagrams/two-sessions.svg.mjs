// Overview of Sign-On for Embedded Content: two applications, two
// sessions. A sequence, Browser | Host application | Pentaho Server, of
// what happens when a signed-in host user's page embeds Pentaho content.
// It sits after the step table under "Two Applications, Two Sessions" in
// 09-overview-of-sign-on-for-embedded-content/guide.md; the table stays.
//
// Facts it encodes:
//   - Lesson 09, "Two Applications, Two Sessions": the host application
//     and the Pentaho Server each keep their own session, in their own
//     cookie. Step 1, the user signs in to the host, which sets its own
//     session cookie; step 2, the host page puts a Pentaho URL in an
//     iframe (or loads a dashboard from the Pentaho Server); step 3, the
//     browser requests the Pentaho URL, sending whatever cookies it holds
//     for localhost (browsers do not keep cookies apart by port); 4a, with a valid Pentaho session cookie
//     (JSESSIONID) the content runs as that user; 4b, with none, the
//     server answers with its login page, or HTTP 401 for an API URL.
//   - Lesson 09: sign-on for embedded content is the question of how the
//     browser gets a Pentaho session for the same person, without a
//     second sign-in and without a password passing through places it
//     should not.
//   - Lesson 10, parts 1 and 2: in a private window the generatedContent
//     request goes to localhost:8080 with no JSESSIONID in its Cookie
//     header, and the panels show the login page; signing in to the User
//     Console as suzy sets the JSESSIONID cookie, and the same host page
//     then shows the report.
//
// Run from this folder:   node two-sessions.svg.mjs
// It writes two-sessions.svg here and ../images/two-sessions.png at
// twice the size.
import { Diagram } from '../../../../scripts/diagram-kit.mjs';
import { lanes, msg, note } from './sequence.mjs';

const W = 800;
const d = new Diagram(W, 700);
const TOP = 16, H = 560;

// The three actors. Browser amber (the browser's role), the host
// application blue (a tool the user works in), the Pentaho Server violet.
const [br, host, ps] = lanes(d, {
  top: TOP, height: H, cols: [
    { x: 16, w: 240, role: 'browser', iconName: 'globe', title: 'Browser', sub: 'the user, signed in to the host' },
    { x: 280, w: 240, role: 'tool', iconName: 'app-window', title: 'Host application', sub: 'http://localhost:8000' },
    { x: 544, w: 240, role: 'server', iconName: 'server', title: 'Pentaho Server', sub: 'http://localhost:8080/pentaho' },
  ],
});

// Steps 1 and 2: the host's own sign-in and its page. Replies are dashed.
msg(d, br, host, 96, '1  sign in to the host');
msg(d, host, br, 140, "the host's own session cookie", { dashed: true });
msg(d, host, br, 190, ['2  the host page: an iframe', 'with a Pentaho URL'], { dashed: true });

// Step 3: the framed request crosses the host's lane, so its pill sits
// between the host and Pentaho lifelines, clear of the host's.
msg(d, br, ps, 252, ['3  GET the Pentaho URL, with the', 'cookies held for localhost'], { lx: 532 });

// Pentaho's own check, on its lifeline.
note(d, ps, 306, 'a valid JSESSIONID?');

/**
 * An outcome band behind a reply: a dashed, tinted rectangle across the
 * Browser and Pentaho lifelines with its caption at the bottom, drawn on
 * the panel layer so the reply arrow and its pill sit on top. Green for
 * the content, red for the login page.
 */
function band(y, h, stroke, fill, caption) {
  d.under.push(`<rect x="${br.cx - 24}" y="${y}" width="${ps.cx - br.cx + 48}" height="${h}" rx="10" fill="${fill}" fill-opacity="0.75" stroke="${stroke}" stroke-width="1.2" stroke-dasharray="6 4"/>`);
  d.under.push(`<text x="${(br.cx + ps.cx) / 2}" y="${y + h - 10}" text-anchor="middle" font-size="11.5" font-weight="600" fill="${stroke}">${caption}</text>`);
}

// 4a: a Pentaho session cookie came with the request.
band(336, 96, '#15803d', '#f0fdf4', 'it runs as whoever the Pentaho cookie names');
msg(d, ps, br, 374, ['4a  a valid JSESSIONID:', 'the content, as that user'], { lx: 532 });

// 4b: no Pentaho session cookie, whatever the host's cookie says.
band(448, 96, '#b91c1c', '#fef2f2', 'with none: the host\'s sign-in does not carry over');
msg(d, ps, br, 486, ['4b  no JSESSIONID: the login', 'page, or HTTP 401'], { lx: 532 });

// Underneath: the question the rest of the module answers.
d.bar({ x: 16, y: TOP + H + 20, w: W - 32, h: 70, role: 'support', iconName: 'log-in', title: 'Sign-on: a Pentaho session for the same person', line: 'with no second sign-in, and no password where it should not pass' });

// Size the canvas to the bar's foot.
d.h = TOP + H + 20 + 70 + 16;

d.write(import.meta.url);
