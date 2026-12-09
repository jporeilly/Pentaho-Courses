// A Dynamic Schema Processor per Tenant, part 2 (Build the Processor):
// how TenantSchemaProcessor picks the code it writes in place of
// '%TENANT%'. The session variable first, then the user's Tenant roles,
// then clean(); NO_TENANT whenever the tenant is not clear. Underneath,
// what four of the course's users get.
//
// Facts it encodes (files/src/.../TenantSchemaProcessor.java):
//   - filter() takes the schema text from FilterDynamicSchemaProcessor
//     and replaces every PLACEHOLDER, "%TENANT%", with resolveTenant().
//   - resolveTenant(): 1. the session attribute "tenant", set by a
//     startup action or single sign-on, cleaned; 2. the user's roles that
//     start with "Tenant ", the code after the prefix; exactly one gives
//     clean(code), none or more than one gives NO_TENANT.
//   - clean(): trims and upper-cases, keeps A-Z, 0-9 and _, and returns
//     NO_TENANT when nothing is left. The code goes inside a SQL literal.
//   - Lesson 04 part 6: emea_analyst sees EMEA; admin (no tenant role)
//     sees no rows. Lesson 09: two_tenants gets NO_TENANT. Lesson 10:
//     Tenant Japan is cleaned to JAPAN, which no row holds.
//
// Run from this folder:   node tenant-resolution.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const W = 800;
const d = new Diagram(W, 600);

// Mondrian hands the schema text over: violet, an engine.
const top = d.bar({ x: 16, y: 16, w: W - 32, h: 58, role: 'engine', iconName: 'cog', title: 'Mondrian calls filter() with the schema text',
  line: 'before it parses the schema; the processor decides one tenant code' });

// Three columns: where the code comes from, clean(), the schema text.
const L = { x: 16, w: 216 }, M = { x: 320, w: 220 }, R = { x: 564, w: 220 };

// 1. The session variable: slate, a definition set elsewhere.
const ses = d.box({ x: L.x, y: 112, w: L.w, h: 86, role: 'support', iconName: 'id-card', title: '1. Session variable',
  lines: ['tenant, set by single', 'sign-on or a startup', 'action'] });
// 2. The user's tenant roles: blue, the role that names the tenant.
const rol = d.box({ x: L.x, y: 236, w: L.w, h: 76, role: 'source', iconName: 'key-round', title: '2. Tenant roles',
  lines: ['the user\'s roles named', '"Tenant <code>"'] });
// Neither gives one tenant: red.
const nt = d.box({ x: L.x, y: 356, w: L.w, h: 66, role: 'reject', iconName: 'circle-x', title: 'NO_TENANT',
  lines: ['a code no row has'] });

// clean(): violet, the processor's code.
const cln = d.box({ x: M.x, y: 116, w: M.w, h: 196, role: 'engine', iconName: 'code', title: 'clean(code)',
  lines: ['trims, upper-cases,', 'keeps A-Z, 0-9 and _', 'only: no quote can', 'end the SQL literal;', 'nothing left: NO_TENANT'] });

// The result: the schema text with the code in it, white.
const txt = d.box({ x: R.x, y: 116, w: R.w, h: 196, role: 'result', iconName: 'replace', title: 'The schema text',
  lines: ['every \'%TENANT%\'', 'becomes the code:', '"TERRITORY" = \'EMEA\';', 'Mondrian parses it as', 'an ordinary schema'] });

d.arrow({ x1: top.x + 108, y1: top.b, x2: ses.cx, y2: ses.y - 2, vertical: true });
d.arrow({ x1: ses.r, y1: ses.cy, x2: cln.x - 2, y2: ses.cy, label: 'set' });
d.arrow({ x1: ses.cx, y1: ses.b, x2: rol.cx, y2: rol.y - 2, vertical: true, label: 'not set' });
d.arrow({ x1: rol.r, y1: rol.cy, x2: cln.x - 2, y2: rol.cy, label: 'exactly one' });
d.arrow({ x1: rol.cx, y1: rol.b, x2: nt.cx, y2: nt.y - 2, vertical: true, label: 'none, or several' });
d.arrow({ x1: cln.r, y1: cln.cy, x2: txt.x - 2, y2: cln.cy });
d.arrow({ x1: nt.r, y1: nt.cy, x2: txt.cx, y2: txt.b + 2, elbow: true });

// Four users and the code each gets, in a slate panel.
const PY = nt.b + 34;
d.panel({ x: 16, y: PY, w: W - 32, h: 40 + 66 + 16, role: 'support', iconName: 'users', title: 'What four of the course\'s users get' });
const BG = 12, BW = (W - 64 - 3 * BG) / 4, BY = PY + 40;
const who = [
  { t: 'emea_analyst', l: ['Tenant EMEA:', 'EMEA'], role: 'store', icon: 'circle-check' },
  { t: 'two_tenants', l: ['two roles:', 'NO_TENANT'], role: 'reject', icon: 'circle-x' },
  { t: 'admin', l: ['no Tenant role:', 'NO_TENANT'], role: 'reject', icon: 'circle-x' },
  { t: 'Tenant Japan', l: ['cleaned to JAPAN:', 'no row holds it'], role: 'check', icon: 'key-round' },
];
who.forEach((u, i) => d.box({ x: 32 + i * (BW + BG), y: BY, w: BW, h: 66, role: u.role, iconName: u.icon, title: u.t, lines: u.l }));

d.h = BY + 66 + 16 + 16;
d.write(import.meta.url);
