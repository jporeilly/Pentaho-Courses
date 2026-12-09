// Multi-tenancy Patterns in Pentaho: the three kinds of multi-tenancy.
// One thing about the user names the tenant (the role `Tenant EMEA`; the
// DSP can also take it from a `tenant` session variable), and it feeds three independent mechanisms:
// data (the cube and the domain), content (folder ACLs) and the user
// interface (a theme). It sits after the table under "Three Kinds of
// Multi-tenancy" in 02-multi-tenancy-patterns-in-pentaho/guide.md; the
// table stays.
//
// Facts it encodes:
//   - Lesson 02, "Three Kinds of Multi-tenancy": data multi-tenancy
//     separates the rows a tenant's queries return, in the models (a
//     Mondrian schema for Analyzer, a metadata domain for Interactive
//     Reports); content multi-tenancy separates the folders, reports and
//     dashboards a tenant can open, in the repository's access control
//     lists (ACLs); user interface multi-tenancy separates the colors,
//     logo and name a tenant sees, in User Console themes. They are
//     independent: a platform can isolate data perfectly and still show
//     one tenant's report titles to another, so a tenant is isolated only
//     when all three are in place.
//   - Lesson 02, "Tying a User to a Tenant": a tenant role such as
//     `Tenant EMEA`, or a session variable; this course uses tenant
//     roles because the role is the one fact all three kinds of isolation
//     can key on (folder ACLs and role-based domain constraints name the
//     role itself); only the Dynamic Schema Processor also reads a
//     `tenant` session variable, first.
//   - Lesson 02, "Patterns per Model": the cube is filtered by a Dynamic
//     Schema Processor (DSP), the domain by role-based data constraints,
//     one formula per tenant role; a theme per tenant, chosen by the
//     `pentaho-user-theme` session variable or by the user.
//   - Lesson 04: the user `emea_analyst` holds `Tenant EMEA`; the DSP
//     writes the tenant's code, EMEA, into the schema's filters.
//   - Lesson 05: the domain is `TenantOrders`, with one role-based
//     constraint per tenant role.
//   - Lesson 06, "Folder Permissions" and lesson 07: the folder
//     `Public > Tenants > EMEA`, shared with `Tenant EMEA` with Read and
//     Write; a user does not see a folder they cannot read.
//   - Lesson 06, "Themes" and lesson 08: the tenant's theme `tenantemea`
//     is a copy of Ruby with the tenant's colors and name; the User
//     Console picks it from a `theme=` URL parameter, the
//     `pentaho-user-theme` session variable, or View > Themes.
//
// Run from this folder:   node three-kinds.svg.mjs
// It writes three-kinds.svg here and ../images/three-kinds.png at twice
// the size.
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

// Canvas and grid: three panels of the same width across the figure,
// with the user's box centered above them and a result bar underneath.
const W = 800, PW = 248, PG = 12;
const PX = [16, 16 + PW + PG, 16 + 2 * (PW + PG)];
const BW = PW - 24, BH = 78;
const d = new Diagram(W, 520);

// The user who names the tenant, blue as the source every mechanism
// reads. Centered over the middle panel.
const user = d.box({
  x: W / 2 - 170, y: 16, w: 340, h: 66, role: 'source', iconName: 'user', title: 'emea_analyst',
  lines: ['holds the role Tenant EMEA (the DSP also', 'reads a tenant session variable)'],
});

// The three panels, one per kind of multi-tenancy, each in the colour of
// the mechanism inside it: violet the engine that filters rows, green the
// repository store that holds folders, amber the browser-side look.
const PY = 152, PH = 244;
const panels = [
  { role: 'engine', iconName: 'database', title: 'Data', sub: 'the rows a query returns' },
  { role: 'store', iconName: 'folder', title: 'Content', sub: 'the folders a tenant opens' },
  { role: 'browser', iconName: 'palette', title: 'User interface', sub: 'the colors, logo and name' },
].map((p, i) => d.panel({ x: PX[i], y: PY, w: PW, h: PH, ...p }));

// Two boxes per panel: what each mechanism is, and what it does with EMEA.
// Data: the cube through the DSP (violet, Mondrian's cog) and the domain
// through its constraints (teal, a model).
const B1 = PY + 60, B2 = B1 + BH + 14;
d.box({ x: PX[0] + 12, y: B1, w: BW, h: BH, role: 'engine', iconName: 'cog', title: 'Cube: TenantSales',
  lines: ['the DSP writes EMEA', "into the schema's filters"] });
d.box({ x: PX[0] + 12, y: B2, w: BW, h: BH, role: 'model', iconName: 'shapes', title: 'Domain: TenantOrders',
  lines: ['a data constraint per', 'tenant role'] });

// Content: the tenant's own folder (green, a store) and everyone else's
// folders, which this user is not shown at all (stone, not involved).
d.box({ x: PX[1] + 12, y: B1, w: BW, h: BH, role: 'store', iconName: 'folder-lock', title: 'Tenants > EMEA',
  lines: ['its ACL gives Tenant', 'EMEA Read and Write'] });
d.box({ x: PX[1] + 12, y: B2, w: BW, h: BH, role: 'off', iconName: 'eye-off', title: 'NA and APAC',
  lines: ["no Read for EMEA: the", 'folders are not listed'] });

// User interface: the tenant's theme, and the three ways the User
// Console can pick it.
d.box({ x: PX[2] + 12, y: B1, w: BW, h: BH, role: 'browser', iconName: 'palette', title: 'Theme: tenantemea',
  lines: ['a copy of Ruby with', "EMEA's colors and name"] });
d.box({ x: PX[2] + 12, y: B2, w: BW, h: BH, role: 'browser', iconName: 'monitor', title: 'Chosen by',
  lines: ['theme= on the URL, the', 'pentaho-user-theme', 'variable, or View > Themes'] });

// One arrow from the user down into each panel's title strip, labelled
// with what reads the tenant there. The outer two leave the user box's
// sides; the middle one leaves its foot.
const AY = PY - 2;
d.arrow({ x1: user.x, y1: user.cy, x2: panels[0].cx, y2: AY, elbow: true, label: ['read by the DSP', 'and the constraints'], lx: panels[0].cx, ly: 118 });
d.arrow({ x1: user.cx, y1: user.b, x2: panels[1].cx, y2: AY, vertical: true, label: 'named in an ACL', ly: 118 });
d.arrow({ x1: user.r, y1: user.cy, x2: panels[2].cx, y2: AY, elbow: true, label: ['a startup action sets', 'its theme (production)'], lx: panels[2].cx, ly: 118 });

// Underneath: the rule that ties the three together, white as a result.
const BY = PY + PH + 16;
d.bar({ x: 16, y: BY, w: W - 32, h: 64, role: 'result', iconName: 'shield-check', title: 'Isolated only when all three are in place',
  line: "isolated data alone can still show one tenant's report titles to another" });

// Size the canvas to the bar's foot.
d.h = BY + 64 + 16;

d.write(import.meta.url);
