// Overview of Directory Sign-On: the LDAP provider's round trips when
// suzy signs in on the login form, and the keys of
// applicationContext-security-ldap.properties behind each one. Facts it
// encodes, from lessons 03 and 04:
//   1. Pentaho binds as the service account: contextSource.providerUrl,
//      contextSource.userDn, contextSource.password.
//   2. It searches for the typed name: userSearch.searchBase and
//      userSearch.searchFilter, (uid={0}) for OpenLDAP.
//   3. It binds again as the entry it found, with the typed password.
//      No setting: the directory checks the password, Pentaho never
//      stores it.
//   4. It searches for the user's groups: populator.groupSearchBase and
//      populator.groupSearchFilter, (member={0}) with {0} the user's DN.
//   5. Each group's cn (populator.groupRoleAttribute) becomes a role;
//      adminRole maps one group to Administrator, adminUser names the
//      system administrator.
// Run: node ldap-sign-in.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';
import { lanes, msg, note } from './sequence.mjs';

const d = new Diagram(1060, 620);
const TOP = 16, H = 588;

const [br, ps, dir] = lanes(d, {
  top: TOP, height: H, cols: [
    { x: 16, w: 200, role: 'tool', iconName: 'globe', title: 'Browser', sub: 'the login form' },
    { x: 236, w: 240, role: 'server', iconName: 'server', title: 'Pentaho Server', sub: 'the LDAP provider' },
    { x: 496, w: 240, role: 'store', iconName: 'book-user', title: 'Directory', sub: 'OpenLDAP, dc=pentaho,dc=local' },
  ],
});

// The fourth column is not an actor: it lists the settings behind each
// step, on the same row as the step, so it is a panel with no lifeline.
const set = d.panel({ x: 756, y: TOP, w: 288, h: H, role: 'support', iconName: 'file-cog', title: 'The settings behind it', sub: 'applicationContext-security-ldap.properties' });
const SETTINGS = [
  // [row y, step number, lines]
  [148, '1', ['contextSource.providerUrl', 'contextSource.userDn', 'contextSource.password']],
  [222, '2', ['userSearch.searchBase', 'userSearch.searchFilter', '  = (uid={0})']],
  [326, '3', ['no setting: the directory', 'checks the password']],
  [420, '4', ['populator.groupSearchBase', 'populator.groupSearchFilter', '  = (member={0})']],
  [506, '5', ['populator.groupRoleAttribute', '  = cn', 'adminRole, adminUser']],
];
for (const [y, n, lines] of SETTINGS) {
  // A number disc ties the row to its step, then one key per line,
  // centered on the step's arrow and its reply.
  d.raw(`<circle cx="${set.x + 24}" cy="${y}" r="11" fill="#475569"/><text x="${set.x + 24}" y="${y + 4}" text-anchor="middle" font-size="12" font-weight="700" fill="#ffffff">${n}</text>`);
  const top = y - ((lines.length - 1) * 16) / 2 + 4;
  lines.forEach((l, i) => d.raw(`<text x="${set.x + 44}" y="${top + i * 16}" font-size="12" font-family="Consolas, Menlo, monospace" fill="#0f172a">${l.replace(/</g, '&lt;')}</text>`));
}

// What suzy types, then Pentaho's four trips to the directory.
msg(d, br, ps, 96, 'suzy + her password');
msg(d, ps, dir, 148, '1  bind as the service account');
msg(d, ps, dir, 206, '2  search for suzy');
msg(d, dir, ps, 246, 'uid=suzy,ou=users,...', { dashed: true });
msg(d, ps, dir, 306, ['3  bind as uid=suzy,...', 'with the password she typed']);
msg(d, dir, ps, 352, 'bind succeeds: password right', { dashed: true });
msg(d, ps, dir, 404, '4  search for her groups');
msg(d, dir, ps, 444, 'cn: Power User', { dashed: true });
note(d, ps, 506, ['5  each group\'s cn', 'becomes a role']);
msg(d, ps, br, 564, ['signed in as suzy,', 'role Power User']);

d.write(import.meta.url);
