// Metadata Security Constraints by Tenant, part 3 (One Constraint per
// Tenant): how the metadata engine turns the model's role-based entries
// into a WHERE clause for three users. Each user's roles are matched
// against the entries; the matching formulas are joined with OR; a user
// who matches none gets no rows.
//
// Facts it encodes:
//   - Lesson 05 part 3: the model's Data Constraints hold four entries,
//     Tenant EMEA, Tenant NA and Tenant APAC with their territory
//     formulas, and admin with TRUE(). "Under the hood": the engine
//     collects the formula of every entry that names the user or one of
//     their roles, joins them with OR, and translates the result into the
//     WHERE clause, TERRITORY = 'EMEA' for Tenant EMEA, with
//     CUSTOMER_W_TER joined into the query when it was not there.
//   - Lesson 03, section 3: a user who matches no entry gets no rows;
//     there is no administrator bypass; a constraint on a business table
//     or column is ignored.
//   - Lesson 09: two_tenants (Tenant EMEA and Tenant NA) gets EMEA and
//     NA from the domain (T12); no_tenant holds only Portal Users.
//
// Run from this folder:   node constraint-resolution.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const W = 800, CW = 248, CG = 12;
const CX = [16, 16 + CW + CG, 16 + 2 * (CW + CG)];
const d = new Diagram(W, 640);

// Three users, blue.
const users = [
  { t: 'emea_analyst', l: ['role Tenant EMEA'] },
  { t: 'two_tenants', l: ['roles Tenant EMEA', 'and Tenant NA'] },
  { t: 'no_tenant', l: ['role Portal Users'] },
].map((u, i) => d.box({ x: CX[i], y: 16, w: CW, h: 66, role: 'source', iconName: 'user', title: u.t, lines: u.l }));

// The model's entries: teal, a model.
const TY = 130;
const tb = d.tableBox({
  x: 16, y: TY, w: W - 32, role: 'model', iconName: 'shapes', title: 'Tenant Orders: Data Constraints',
  sub: 'Role Based Constraints, a property of the business model',
  cols: ['Role or user', 'Formula'],
  rows: [
    { tone: 'model', cells: ['Tenant EMEA', '[...TERRITORY] = "EMEA"'] },
    { tone: 'model', cells: ['Tenant NA', '[...TERRITORY] = "NA"'] },
    { tone: 'model', cells: ['Tenant APAC', '[...TERRITORY] = "APAC"'] },
    { tone: 'support', cells: ['admin', 'TRUE()'] },
  ],
});

users.forEach((u, i) => d.arrow({ x1: u.cx, y1: u.b, x2: u.cx, y2: tb.y - 2, vertical: true }));

// What each gets: green isolated, amber two tenants, red nothing.
const RY = tb.b + 60;
const res = [
  { role: 'store', icon: 'circle-check', t: 'EMEA\'s rows', l: ['WHERE TERRITORY = \'EMEA\',', 'CUSTOMER_W_TER joined in'], p: 'one entry matches' },
  { role: 'check', icon: 'merge', t: 'EMEA\'s and NA\'s rows', l: ['the two formulas', 'joined with OR'], p: 'two entries match' },
  { role: 'reject', icon: 'circle-x', t: 'No rows', l: ['no entry matches, and', 'there is no bypass'], p: 'no entry matches' },
].map((r, i) => {
  const b = d.box({ x: CX[i], y: RY, w: CW, h: 76, role: r.role, iconName: r.icon, title: r.t, lines: r.l });
  d.arrow({ x1: b.cx, y1: tb.b, x2: b.cx, y2: b.y - 2, vertical: true, label: r.p });
  return b;
});

// Underneath: the filter is in the model.
const BY = res[0].b + 24;
d.bar({ x: 16, y: BY, w: W - 32, h: 62, role: 'support', iconName: 'list-filter', title: 'The filter is in the model, so every report on it is filtered',
  line: 'admin keeps TRUE() to see every row; an entry on a business table or column is ignored' });

d.h = BY + 62 + 16;
d.write(import.meta.url);
