// LDAP with OpenLDAP: the files the workshop changes, and what each decides.
// Facts, from lesson 04:
//   - security.properties: provider=ldap (users and roles from the directory,
//     not Jackrabbit); also adminUser and adminRole (step 6).
//   - applicationContext-security-ldap.properties: the connection, the user
//     search, the group search and the role mapping (steps 4 and 5).
//   - repository.spring.properties: singleTenantAdminUserName must be the
//     sign-in name of the directory user that is the system administrator.
//   - jackrabbit/repository is deleted (repository.xml beside it stays), so
//     the Jackrabbit users are gone.
// Run: node ldap-config-files.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const d = new Diagram(1000, 540);
const ROW = [86, 196, 306, 416], BH = 100;

d.panel({ x: 16, y: 16, w: 440, h: 508, role: 'server', iconName: 'file-cog', title: 'Files you change', sub: 'pentaho-solutions/system; backed up first' });
d.panel({ x: 544, y: 16, w: 440, h: 508, role: 'store', iconName: 'book-user', title: 'What each one decides', sub: 'the server reads them only at startup' });

const a = [
  d.box({ x: 32, y: ROW[0], w: 408, h: BH, role: 'server', iconName: 'file-cog', title: 'security.properties', lines: ['provider=ldap', 'adminUser and adminRole'] }),
  d.box({ x: 32, y: ROW[1], w: 408, h: BH, role: 'server', iconName: 'file-cog', title: 'applicationContext-security-ldap.properties', lines: ['connection, user search,', 'group search, role mapping'] }),
  d.box({ x: 32, y: ROW[2], w: 408, h: BH, role: 'server', iconName: 'file-cog', title: 'repository.spring.properties', lines: ['singleTenantAdminUserName=admin'] }),
  d.box({ x: 32, y: ROW[3], w: 408, h: BH, role: 'reject', iconName: 'trash-2', title: 'jackrabbit/repository', lines: ['the folder is deleted;', 'repository.xml beside it stays'] }),
];
const b = [
  d.box({ x: 560, y: ROW[0], w: 408, h: BH, role: 'store', iconName: 'book-user', title: 'Where users and roles live', lines: ['the directory, not Jackrabbit;', 'which group is Administrator'] }),
  d.box({ x: 560, y: ROW[1], w: 408, h: BH, role: 'store', iconName: 'search', title: 'How Pentaho asks', lines: ['bind, find the user,', 'find her groups, name the roles'] }),
  d.box({ x: 560, y: ROW[2], w: 408, h: BH, role: 'store', iconName: 'user-check', title: 'Who owns the repository', lines: ['must be the directory user', 'that is the system administrator'] }),
  d.box({ x: 560, y: ROW[3], w: 408, h: BH, role: 'result', iconName: 'user-x', title: 'The old users are gone', lines: ['nobody signs in with a', 'Jackrabbit account any more'] }),
];
a.forEach((x, i) => d.arrow({ x1: x.r, y1: x.cy, x2: b[i].x - 3, y2: b[i].cy, straight: true }));

d.write(import.meta.url);
