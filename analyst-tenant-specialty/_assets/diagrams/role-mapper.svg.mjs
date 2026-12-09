// Prove Isolation with Test Users, part 5 (Close the Sample Cube): why
// the unfiltered sample cube was open to every tenant, and why one
// Administrator role in its schema closes it. Before: no roles, so
// Mondrian applies no security. After: the One-to-One role mapper hands
// Mondrian the user's roles that the schema defines; admin has one,
// emea_analyst has none and is refused.
//
// Facts it encodes:
//   - Lesson 09 part 4, T13: emea_analyst opens SteelWheels:
//     SteelWheelsSales and sees four territories, APAC, EMEA, Japan and
//     NA, with every tenant's sales: a leak, a fail.
//   - Part 5: the sample schema defines no Mondrian roles, so Mondrian
//     applies no security. steelwheels-admin-role.xml adds
//     <Role name="Administrator"> with <SchemaGrant access="all">, pasted
//     before </Schema>, through Edit... and a schema cache refresh.
//   - "Under the hood": the One-to-One role mapper, on in
//     pentahoObjects.spring.xml, passes the user's Pentaho roles that the
//     schema also defines; for admin, Administrator; emea_analyst holds
//     none, and with failOnEmptyRoleList the connection fails instead of
//     falling back to no security. Checkpoint: the sample is no longer in
//     emea_analyst's list; admin still sees four territories; T13 passes.
//
// Run from this folder:   node role-mapper.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const W = 800, PW = 376, PX = [16, 408];
const d = new Diagram(W, 640);
const IX = (i) => PX[i] + 16, IW = PW - 32;

// Before: a red panel, the leak.
d.panel({ x: PX[0], y: 16, w: PW, h: 420, role: 'reject', iconName: 'circle-x', title: 'Before: no roles in the schema', sub: 'T13 fails' });
const s0 = d.box({ x: IX(0), y: 72, w: IW, h: 76, role: 'off', iconName: 'file-cog', title: 'SteelWheels: SteelWheelsSales',
  lines: ['the sample schema, with', 'no <Role> at all'] });
const m0 = d.box({ x: IX(0), y: 196, w: IW, h: 76, role: 'engine', iconName: 'cog', title: 'Mondrian',
  lines: ['a schema with no roles', 'gets no security'] });
const r0 = d.box({ x: IX(0), y: 320, w: IW, h: 92, role: 'reject', iconName: 'circle-x', title: 'emea_analyst reads it all',
  lines: ['APAC, EMEA, Japan and NA,', 'every tenant\'s sales: a leak'] });
d.arrow({ x1: s0.cx, y1: s0.b, x2: m0.cx, y2: m0.y - 2, vertical: true });
d.arrow({ x1: m0.cx, y1: m0.b, x2: r0.cx, y2: r0.y - 2, vertical: true, label: 'any user who lists it' });

// After: a green panel, closed.
d.panel({ x: PX[1], y: 16, w: PW, h: 420, role: 'store', iconName: 'circle-check', title: 'After: an Administrator role', sub: 'T13 passes' });
const s1 = d.box({ x: IX(1), y: 72, w: IW, h: 76, role: 'support', iconName: 'file-cog', title: 'The same schema, plus',
  lines: ['<Role name="Administrator">', 'with <SchemaGrant access="all">'] });
const m1 = d.box({ x: IX(1), y: 196, w: IW, h: 76, role: 'engine', iconName: 'key-round', title: 'One-to-One role mapper',
  lines: ['passes the user\'s roles', 'that the schema defines'] });
const HW = (IW - 12) / 2;
const a1 = d.box({ x: IX(1), y: 320, w: HW, h: 92, role: 'store', iconName: 'circle-check', title: 'admin',
  lines: ['Administrator:', 'four territories'] });
const e1 = d.box({ x: IX(1) + HW + 12, y: 320, w: HW, h: 92, role: 'result', iconName: 'ban', title: 'emea_analyst',
  lines: ['no role matches:', 'refused, and the', 'sample not listed'] });
d.arrow({ x1: s1.cx, y1: s1.b, x2: m1.cx, y2: m1.y - 2, vertical: true });
d.arrow({ x1: m1.cx - 40, y1: m1.b, x2: a1.cx, y2: a1.y - 2, vertical: true });
d.arrow({ x1: m1.cx + 40, y1: m1.b, x2: e1.cx, y2: e1.y - 2, vertical: true, label: 'failOnEmptyRoleList', ly: m1.b + 24 });

// Underneath: the rule.
const BY = 460;
d.bar({ x: 16, y: BY, w: W - 32, h: 62, role: 'support', iconName: 'shield-check', title: 'A schema without roles is open to everyone who can list it',
  line: 'every schema that is not tenant-filtered needs at least an administrator role, the samples included' });

d.h = BY + 62 + 16;
d.write(import.meta.url);
