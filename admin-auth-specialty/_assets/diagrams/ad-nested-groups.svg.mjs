// Active Directory with a Simulated Domain: how the populator follows
// nested groups. Facts it encodes, from lesson 05 and pentaho-domain.sh:
//   - maria is a direct member of Sales Analysts only, and Sales
//     Analysts is a member of Power User; all five groups sit in
//     OU=Pentaho Groups,DC=pentaho,DC=lab.
//   - With the direct filter (member={0}), the search returns Sales
//     Analysts alone, a role with no permissions: maria has no Power
//     User role.
//   - With AD's in-chain matching rule 1.2.840.113556.1.4.1941 the
//     domain controller walks the chain, so the one search returns
//     Sales Analysts and Power User, and maria gets Power User.
// Run: node ad-nested-groups.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const d = new Diagram(1000, 470);
const BW = 300, BH = 74;

// Left: the chain as the directory holds it.
d.panel({ x: 16, y: 16, w: 332, h: 438, role: 'store', iconName: 'book-user', title: 'Active Directory', sub: 'the PENTAHO.LAB domain' });
const ma = d.box({ x: 32, y: 82, w: BW, h: BH, role: 'browser', iconName: 'user', title: 'maria', lines: ['CN=maria,CN=Users,', 'DC=pentaho,DC=lab'] });
const sa = d.box({ x: 32, y: 222, w: BW, h: BH, role: 'store', iconName: 'users', title: 'Sales Analysts', lines: ['in OU=Pentaho Groups,', 'a role with no permissions'] });
const pu = d.box({ x: 32, y: 362, w: BW, h: BH, role: 'store', iconName: 'users', title: 'Power User', lines: ['in OU=Pentaho Groups,', 'a Pentaho role group'] });
d.arrow({ x1: ma.cx, y1: ma.b, x2: sa.cx, y2: sa.y - 3, vertical: true, label: 'member of' });
d.arrow({ x1: sa.cx, y1: sa.b, x2: pu.cx, y2: pu.y - 3, vertical: true, label: 'member of' });

// Right: the same search with the two populator filters.
d.panel({ x: 384, y: 16, w: 600, h: 438, role: 'server', iconName: 'server', title: 'populator.groupSearchFilter', sub: 'one search for maria\'s groups, two ways to write it' });
const f1 = d.box({ x: 400, y: 82, w: 300, h: BH, role: 'server', iconName: 'search', title: 'Direct members only', lines: ['(member={0})'] });
const r1 = d.box({ x: 732, y: 82, w: 236, h: BH, role: 'reject', iconName: 'user-x', title: 'Sales Analysts', lines: ['no Power User role'] });
const f2 = d.box({ x: 400, y: 222, w: 300, h: 88, role: 'server', iconName: 'search', title: 'The whole chain', lines: ['(member:1.2.840.113556', '.1.4.1941:={0})'] });
const r2 = d.box({ x: 732, y: 222, w: 236, h: 88, role: 'result', iconName: 'user-check', title: 'Sales Analysts', lines: ['+ Power User', 'role: Power User'] });
d.arrow({ x1: f1.r, y1: f1.cy, x2: r1.x - 3, y2: r1.cy, straight: true });
d.arrow({ x1: f2.r, y1: f2.cy, x2: r2.x - 3, y2: r2.cy, straight: true });
// One caption under each pair, saying who does the walking.
d.raw(`<text x="400" y="184" font-size="12" fill="#3b0764">Finds only the groups that list maria herself.</text>`);
d.raw(`<text x="400" y="332" font-size="12" fill="#3b0764">The domain controller walks every group above her:</text>`);
d.raw(`<text x="400" y="348" font-size="12" fill="#3b0764">still one search from Pentaho, however deep the nesting.</text>`);

// The rule is Active Directory's own: a grey box, because it does not
// apply to the OpenLDAP lab directory.
d.box({ x: 400, y: 374, w: 568, h: 62, role: 'off', iconName: 'info', title: 'OpenLDAP has no such rule', lines: ['the in-chain matching rule is Active Directory\'s own'] });

d.write(import.meta.url);
