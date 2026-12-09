// Governing Shared Models, section 4 (Change Control): what a routine
// publish does to a shared cube, and the steps that must follow it. On
// the left, the gap a skipped check leaves; on the right, the platform
// owner's steps 2 to 4 after every publish or import.
//
// Facts it encodes:
//   - Lesson 10, section 4: the most common way to lose isolation is a
//     routine publish. Importing or publishing a schema again replaces
//     its data source's parameters, so the processor silently stops
//     running. (The course said "every tenant sees every territory" until
//     2026-12-09; the walk showed Mondrian sending '%TENANT%' as it is,
//     which no row holds, so every report is empty.) After every change:
//     1. publish or import; 2. for a cube, Edit... in Manage Data
//     Sources, check the Parameters list still shows
//     DynamicSchemaProcessor and UseContentChecksum, add them again if
//     not, then Save; 3. Tools > Refresh > Mondrian Schema Cache (or
//     Reporting Metadata for a domain); 4. run the whole test plan, and
//     keep the results with the change.
//   - Lesson 04, "Under the hood": set both parameters again after every
//     re-import, because an import replaces the data source's parameters.
//   - The capstone walk: an import left '%TENANT%' in the SQL until the
//     parameters were added again.
//
// Run from this folder:   node change-control.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const W = 800, PW = 376, PX = [16, 408];
const d = new Diagram(W, 640);
const IX = (i) => PX[i] + 16, IW = PW - 32;

// 1. The change itself: violet, the server.
const pub = d.box({ x: 200, y: 16, w: 400, h: 76, role: 'server', iconName: 'server', title: '1. Publish or import the shared model',
  lines: ['the data source\'s parameters are', 'replaced by the import\'s own'] });

// Left: the checks skipped. A red panel.
const PY = 140, PH = 392;
d.panel({ x: PX[0], y: PY, w: PW, h: PH, role: 'reject', iconName: 'circle-x', title: 'Skip the checks', sub: 'nothing warns you' });
const l1 = d.box({ x: IX(0), y: PY + 56, w: IW, h: 76, role: 'off', iconName: 'file-cog', title: 'Parameters gone',
  lines: ['no DynamicSchemaProcessor,', 'no UseContentChecksum'] });
const l2 = d.box({ x: IX(0), y: PY + 172, w: IW, h: 76, role: 'engine', iconName: 'cog', title: 'The processor is not called',
  lines: ['Mondrian sends \'%TENANT%\'', 'to the database as it is'] });
const l3 = d.box({ x: IX(0), y: PY + 288, w: IW, h: 76, role: 'reject', iconName: 'circle-x', title: 'Every report comes back empty',
  lines: ['no row holds \'%TENANT%\':', 'every tenant\'s cube is broken'] });
d.arrow({ x1: l1.cx, y1: l1.b, x2: l2.cx, y2: l2.y - 2, vertical: true });
d.arrow({ x1: l2.cx, y1: l2.b, x2: l3.cx, y2: l3.y - 2, vertical: true });

// Right: the platform owner's steps. A green panel.
d.panel({ x: PX[1], y: PY, w: PW, h: PH, role: 'store', iconName: 'circle-check', title: 'Follow every publish', sub: 'the platform owner\'s steps' });
const r1 = d.box({ x: IX(1), y: PY + 56, w: IW, h: 76, role: 'support', iconName: 'file-cog', title: '2. Edit... the data source',
  lines: ['check both processor parameters', 'are listed; add them, then Save'] });
const r2 = d.box({ x: IX(1), y: PY + 172, w: IW, h: 76, role: 'engine', iconName: 'cog', title: '3. Refresh the cache',
  lines: ['Mondrian Schema Cache for a cube,', 'Reporting Metadata for a domain'] });
const r3 = d.box({ x: IX(1), y: PY + 288, w: IW, h: 76, role: 'store', iconName: 'list-checks', title: '4. Run the whole test plan',
  lines: ['and keep the results', 'with the change'] });
d.arrow({ x1: r1.cx, y1: r1.b, x2: r2.cx, y2: r2.y - 2, vertical: true });
d.arrow({ x1: r2.cx, y1: r2.b, x2: r3.cx, y2: r3.y - 2, vertical: true });

d.arrow({ x1: pub.x + 80, y1: pub.b, x2: PX[0] + PW / 2, y2: PY - 2, vertical: true, dashed: true });
d.arrow({ x1: pub.r - 80, y1: pub.b, x2: PX[1] + PW / 2, y2: PY - 2, vertical: true });

d.h = PY + PH + 16;
d.write(import.meta.url);
