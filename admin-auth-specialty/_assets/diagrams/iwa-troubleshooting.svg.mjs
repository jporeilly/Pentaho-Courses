// Troubleshooting IWA Login Failures: a decision tree for "no silent sign-in"
// (checks 1-4 leave the login page; 5-6 end on an HTTP 500 page, seen on the
// lab VM 2026-11-30). Originally written for "the login page
// appeared instead of silent sign-in". Every check and fix comes from
// lessons 14-16:
//   1. A ticket: klist; "No credentials cache found" -> kinit suzy.
//   2. The SPN: samba-tool spn list pentaho-http shows
//      HTTP/pentaho.pentaho.lab; an SPN belongs to one account only.
//   3. The name: the site opened as pentaho.pentaho.lab, never localhost
//      or an IP address, which have no SPN.
//   4. Browser trust: network.negotiate-auth.trusted-uris is .pentaho.lab,
//      then Firefox restarted.
//   5. Clock skew: "Clock skew too great" in catalina.out; turn on time
//      sync with timedatectl set-ntp true on both machines.
//   6. The keytab's KVNO: "Checksum failed" or "Specified version of key
//      is not available" -> export the keytab again, restart Pentaho.
//   If all pass and pentaho.log shows no SPNEGO filter, compare
//   applicationContext-spring-security.xml with the solution file.
// Run: node iwa-troubleshooting.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const d = new Diagram(980, 790);
const QX = 32, QW = 440, FX = 560, FW = 388, BH = 66, STEP = 96;
const Y0 = 136;

// Where the tree starts: what the user sees.
const start = d.bar({ x: 16, y: 16, w: 948, h: 60, role: 'browser', iconName: 'circle-help', title: 'No silent sign-in: the login page, or an HTTP 500 page', line: 'work down the checks in order; the first "no" is the cause' });
d.panel({ x: 16, y: 96, w: 472, h: 608, role: 'support', iconName: 'list-checks', title: 'Check, in order', sub: '' });
d.panel({ x: 528, y: 96, w: 436, h: 608, role: 'reject', iconName: 'wrench', title: 'If not: the fix', sub: '' });

const CHECKS = [
  ['ticket', 'Does the user hold a ticket?', ['klist shows one, in the', "home folder's krb5cc"],
    'kinit suzy, or sign in to the domain', ['none, or in /tmp, where the snap', 'Firefox cannot see it']],
  ['id-card', 'Is the SPN registered?', ['samba-tool spn list pentaho-http', 'shows HTTP/pentaho.pentaho.lab'],
    'samba-tool spn add', ['HTTP/pentaho.pentaho.lab pentaho-http;', 'one account per SPN']],
  ['globe', 'Opened by its DNS name?', ['the address bar says pentaho.pentaho.lab,', 'not localhost or an IP address'],
    'Open the full name', ['http://pentaho.pentaho.lab:8080/pentaho;', 'localhost and an IP have no SPN']],
  ['badge-check', 'Does the browser trust the site?', ['network.negotiate-auth.trusted-uris', 'covers .pentaho.lab'],
    'Set it to .pentaho.lab', ['in about:config, then restart Firefox']],
  ['clock', 'Clocks within five minutes?', ['catalina.out has no', '"Clock skew too great"'],
    'Turn on time sync', ['sudo timedatectl set-ntp true on both', 'machines, then check with timedatectl']],
  ['file-key', 'Is the keytab\'s key version current?', ['no "Checksum failed", no "Specified', 'version of key is not available"'],
    'Export the keytab again', ['samba-tool domain exportkeytab, then', 'restart the Pentaho Server']],
];

// One row per check: the question on the left, its fix on the right,
// "no" across to the fix and "yes" down to the next check.
let prev = null;
CHECKS.forEach(([ic, q, ql, fix, fl], i) => {
  const y = Y0 + i * STEP;
  const qb = d.box({ x: QX, y, w: QW, h: BH, role: 'support', iconName: ic, title: `${i + 1}  ${q}`, lines: ql });
  const fb = d.box({ x: FX, y, w: FW, h: BH, role: 'reject', iconName: 'wrench', title: fix, lines: fl });
  d.arrow({ x1: qb.r, y1: qb.cy, x2: fb.x - 3, y2: fb.cy, straight: true, label: 'no' });
  if (prev) d.arrow({ x1: prev.cx, y1: prev.b, x2: qb.cx, y2: qb.y - 3, straight: true, label: 'yes', ly: (prev.b + qb.y) / 2 });
  else d.arrow({ x1: start.cx - 240, y1: start.b, x2: qb.cx, y2: qb.y - 3, vertical: true });
  prev = qb;
});

// All six pass: the SPNEGO wiring itself.
const last = d.box({ x: 16, y: 724, w: 948, h: 52, role: 'off', iconName: 'scroll-text', title: 'All six pass, and pentaho.log shows no SPNEGO filter?', lines: ['compare applicationContext-spring-security.xml with the solution file, spnego-beans.xml'] });
d.arrow({ x1: prev.cx, y1: prev.b, x2: prev.cx, y2: last.y - 3, straight: true });

d.write(import.meta.url);
