// A Dynamic Schema Processor per Tenant, part 5 ("UseContentChecksum gives
// each tenant its own cached schema"): one schema file, processed once per
// connection, makes one text per tenant; Mondrian's schema pool keys each
// text by its checksum, so each tenant gets its own cached schema, shared
// by every user in that tenant.
//
// Facts it encodes:
//   - Lesson 04 part 5 "Under the hood": with UseContentChecksum=true,
//     Mondrian runs the processor on every connection request and keys the
//     pool by a checksum of the processed text. EMEA's text differs from
//     NA's in the filters, so each tenant gets its own cached schema and
//     its own member and cell caches, shared by every user in that tenant.
//     Without the checksum, Mondrian can cache the first processed schema
//     and serve it to everyone.
//   - Lesson 04 part 4: the schema holds %TENANT% three times.
//   - Lesson 04 part 6: admin holds no tenant role, so the processor
//     writes NO_TENANT and the report shows no rows.
//
// Run from this folder:   node schema-pool.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const W = 800, BG = 12, BW = (W - 32 - 3 * BG) / 4;
const BX = (i) => 16 + i * (BW + BG);
const d = new Diagram(W, 720);

// The one file: slate, a file on disk.
const file = d.box({ x: 210, y: 16, w: 380, h: 76, role: 'support', iconName: 'file-cog', title: 'SteelWheelsTenant.mondrian.xml',
  lines: ['one file, with %TENANT%', 'in three filters'] });

// The processor, on every connection: violet.
const PY = 132;
d.bar({ x: 16, y: PY, w: W - 32, h: 62, role: 'engine', iconName: 'code', title: 'TenantSchemaProcessor runs on every connection',
  line: 'and writes the signed-in user\'s tenant in place of %TENANT%' });
d.arrow({ x1: file.cx, y1: file.b, x2: file.cx, y2: PY - 2, vertical: true });

// One processed text per user: white results.
const UY = PY + 62 + 44;
const users = [
  { t: 'emea_analyst', c: 'EMEA' },
  { t: 'na_analyst', c: 'NA' },
  { t: 'apac_analyst', c: 'APAC' },
  { t: 'admin', c: 'NO_TENANT' },
].map((u, i) => {
  const b = d.box({ x: BX(i), y: UY, w: BW, h: 86, role: 'result', iconName: 'user', title: u.t,
    lines: ['a text with', `'${u.c}',`, 'and its checksum'] });
  d.arrow({ x1: b.cx, y1: PY + 62, x2: b.cx, y2: b.y - 2, vertical: true });
  return b;
});

// The pool: green, a store, one entry per checksum.
const PoY = UY + 86 + 52;
const PoH = 56 + 86 + 16;
d.panel({ x: 16, y: PoY, w: W - 32, h: PoH, role: 'store', iconName: 'database', title: 'Mondrian\'s schema pool', sub: 'one cached schema per checksum' });
const pool = [
  { t: 'EMEA\'s schema', l: ['own member', 'and cell caches'] },
  { t: 'NA\'s schema', l: ['own member', 'and cell caches'] },
  { t: 'APAC\'s schema', l: ['own member', 'and cell caches'] },
  { t: 'NO_TENANT', l: ['matches', 'no rows'] },
].map((p, i) => {
  const b = d.box({ x: BX(i) + 8, y: PoY + 60, w: BW - 16, h: 80, role: i === 3 ? 'off' : 'store', iconName: i === 3 ? 'ban' : 'archive', title: p.t, lines: p.l });
  d.arrow({ x1: users[i].cx, y1: users[i].b, x2: b.cx, y2: PoY - 2, vertical: true });
  return b;
});

// Underneath: why the checksum matters.
const B1 = PoY + PoH + 20;
d.bar({ x: 16, y: B1, w: W - 32, h: 62, role: 'check', iconName: 'user', title: 'The next EMEA user makes the same text, and so the same checksum',
  line: 'EMEA\'s cached schema is reused: one schema per tenant, not one per user' });
const B2 = B1 + 62 + 12;
d.bar({ x: 16, y: B2, w: W - 32, h: 62, role: 'reject', iconName: 'circle-x', title: 'Without UseContentChecksum, one cached schema can serve everyone',
  line: 'the first tenant to sign in after a restart decides what every tenant sees' });

d.h = B2 + 62 + 16;
d.write(import.meta.url);
