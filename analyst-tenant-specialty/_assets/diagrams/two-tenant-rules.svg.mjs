// Governing Shared Models, section 3 (One Rule for Both Models): one
// user in two tenants, two_tenants, and what each model makes of it.
// The cube's processor needs exactly one tenant role and writes
// NO_TENANT; the domain joins every matching constraint with OR. The
// platform owner picks one rule, and the test plan holds it.
//
// Facts it encodes:
//   - Lesson 09, part 3 (T11, T12) and its "Under the hood": two_tenants
//     holds Tenant EMEA and Tenant NA. The processor returns one tenant
//     code or none, so the cube shows no rows; the metadata engine joins
//     the formulas of every matching entry with OR, so the domain shows
//     two rows, EMEA and NA. Neither is a bug.
//   - Lesson 04, "Build the Processor": with no tenant role, or more than
//     one, resolveTenant returns NO_TENANT.
//   - Lesson 05, "Under the hood": the engine collects the formula of
//     every entry that names the user or one of their roles and joins
//     them with OR.
//   - Lesson 10, section 3: two rules, exactly one tenant (fails closed:
//     less data, never more) or several tenants seen in both models;
//     keep T11 and T12 in the plan with the results the rule gives.
//
// Run from this folder:   node two-tenant-rules.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const W = 800;
const d = new Diagram(W, 520);

// The user, blue as a tenant's user is in the other diagrams.
const user = d.box({ x: 230, y: 16, w: 340, h: 66, role: 'source', iconName: 'user', title: 'two_tenants',
  lines: ['roles Tenant EMEA and Tenant NA'] });

// The two mechanisms: the processor violet (an engine), the domain
// teal (a model).
const dsp = d.box({ x: 16, y: 136, w: 376, h: 76, role: 'engine', iconName: 'code', title: 'The cube: TenantSchemaProcessor',
  lines: ['needs exactly one Tenant role;', 'with two, writes NO_TENANT'] });
const dom = d.box({ x: 408, y: 136, w: 376, h: 76, role: 'model', iconName: 'shapes', title: 'The domain: role-based constraints',
  lines: ['joins every matching entry with OR:', 'TERRITORY = "EMEA" OR "NA"'] });
d.arrow({ x1: user.cx - 60, y1: user.b, x2: dsp.cx, y2: dsp.y - 2, vertical: true });
d.arrow({ x1: user.cx + 60, y1: user.b, x2: dom.cx, y2: dom.y - 2, vertical: true });

// What each shows: the cube's empty result red (NO_TENANT), the
// domain's two territories white (a result).
const cube = d.box({ x: 16, y: 266, w: 376, h: 66, role: 'reject', iconName: 'circle-x', title: 'Analyzer, T11: no rows',
  lines: ['fails closed: less data, never more'] });
const ir = d.box({ x: 408, y: 266, w: 376, h: 66, role: 'result', iconName: 'file-text', title: 'Interactive Report, T12: EMEA and NA',
  lines: ['both tenants\' rows, by design'] });
d.arrow({ x1: dsp.cx, y1: dsp.b, x2: cube.cx, y2: cube.y - 2, vertical: true });
d.arrow({ x1: dom.cx, y1: dom.b, x2: ir.cx, y2: ir.y - 2, vertical: true });

// The decision: slate, a definition the platform owner writes down.
const BY = cube.b + 32;
d.bar({ x: 16, y: BY, w: W - 32, h: 62, role: 'support', iconName: 'scale', title: 'One rule, written down, both models made to follow it',
  line: 'exactly one tenant per user, or several seen in both; T11 and T12 stay in the plan' });

d.h = BY + 62 + 16;
d.write(import.meta.url);
