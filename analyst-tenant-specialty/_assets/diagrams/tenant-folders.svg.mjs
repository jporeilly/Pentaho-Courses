// Overview of Content and Access: the tenant folders and their access
// control lists (ACLs). Public, then Public > Tenants, which inherits,
// then one folder per tenant that stops inheriting, loses Authenticated
// and is shared with its own tenant role; under each, the tenant user
// who finds that one folder. It sits after the lab's plan table under
// "Folder Permissions" in 06-overview-of-content-and-access/guide.md;
// the table stays. Workshop 07 builds it.
//
// Facts it encodes:
//   - Lesson 06, "Folder Permissions": every file and folder carries an
//     ACL; by default a folder inherits its parent's list. Public is
//     readable by the built-in Authenticated role, which every signed-in
//     user holds, so a tenant folder must stop inheriting, and lose
//     Authenticated, before its own tenant role is added. The plan:
//       Public > Tenants: inherits from Public; Authenticated, Read;
//       Public > Tenants > EMEA: no inheritance; Tenant EMEA Read and
//         Write; Administrator all (and the same for NA with Tenant NA,
//         APAC with Tenant APAC).
//     A user does not see a folder they cannot read, so each tenant
//     opens Tenants and finds one folder in it.
//   - Lesson 07, part 4: clear Inherits folder permissions, remove
//     Authenticated, add the tenant role with Read and Write (Delete and
//     Manage Permissions cleared), and check Administrator has every
//     permission. Part 5: emea_analyst sees one folder, EMEA; na_analyst
//     sees one folder, NA. "Under the hood": an entry added to Public
//     later never reaches a tenant folder that has stopped inheriting.
//   - Lesson 07 files: tenant-access-plan.csv and
//     solution/expected-permissions.csv hold the same entries; the users
//     are emea_analyst, na_analyst and apac_analyst.
//
// Run from this folder:   node tenant-folders.svg.mjs
// It writes tenant-folders.svg here and ../images/tenant-folders.png at
// twice the size.
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

// Canvas and grid: three columns of the same width for the tenants,
// with Public and Tenants stacked and centered above them.
const W = 800, CW = 248, CG = 12;
const CX = [16, 16 + CW + CG, 16 + 2 * (CW + CG)];
const d = new Diagram(W, 720);

// Public and Tenants, green as repository folders (a store). Both carry
// the same entry, Authenticated with Read: Tenants inherits it.
const TW = 340, TX = W / 2 - TW / 2;
const pub = d.box({ x: TX, y: 16, w: TW, h: 66, role: 'store', iconName: 'folder', title: 'Public',
  lines: ['Authenticated: Read', '(every signed-in user)'] });
const ten = d.box({ x: TX, y: 128, w: TW, h: 66, role: 'store', iconName: 'folder', title: 'Public > Tenants',
  lines: ['inherits from Public:', 'Authenticated: Read'] });

// Public to Tenants: a plain inheritance arrow.
d.arrow({ x1: pub.cx, y1: pub.b, x2: ten.cx, y2: ten.y - 2, vertical: true, label: 'inherits', ly: (pub.b + ten.y) / 2 });

// The three tenant folders, each with its own ACL. A lock on the folder
// icon marks a folder that no longer inherits.
const FY = 270, FH = 106;
const tenants = [
  { code: 'EMEA', user: 'emea_analyst' },
  { code: 'NA', user: 'na_analyst' },
  { code: 'APAC', user: 'apac_analyst' },
];
const folders = tenants.map((t, i) => d.box({
  x: CX[i], y: FY, w: CW, h: FH, role: 'store', iconName: 'folder-lock', title: `Tenants > ${t.code}`,
  lines: ['inheritance cleared', 'Authenticated removed', `Tenant ${t.code}: Read, Write`, 'Administrator: all'],
}));

// Tenants to each tenant folder: dashed, because the folder has stopped
// inheriting, with the one label on the middle arrow.
folders.forEach((f, i) => d.arrow({
  x1: ten.cx + (i - 1) * 120, y1: ten.b, x2: f.cx, y2: f.y - 2, vertical: true, dashed: true,
  label: i === 1 ? 'inheritance broken' : [], ly: (ten.b + FY) / 2 + 4,
}));

// Under each folder, the tenant user who can read it: blue, as the user
// is in the course's other diagrams, with what they see in the User
// Console when they open Tenants.
const UY = FY + FH + 52, UH = 66;
const users = tenants.map((t, i) => d.box({
  x: CX[i], y: UY, w: CW, h: UH, role: 'source', iconName: 'user', title: t.user,
  lines: ['opens Tenants and finds', `one folder: ${t.code}`],
}));

// Each folder to its own user only, labelled with the role that gives
// the user Read on it.
folders.forEach((f, i) => d.arrow({
  x1: f.cx, y1: f.b, x2: users[i].cx, y2: users[i].y - 2, vertical: true, label: `via Tenant ${tenants[i].code}`,
}));

// Underneath: why breaking inheritance is the part that isolates.
const BY = UY + UH + 20;
d.bar({ x: 16, y: BY, w: W - 32, h: 62, role: 'support', iconName: 'eye-off', title: 'A folder a user cannot read is left out of the listing',
  line: 'and an entry added to Public later never reaches a folder that has stopped inheriting' });

// Size the canvas to the bar's foot.
d.h = BY + 62 + 16;

d.write(import.meta.url);
