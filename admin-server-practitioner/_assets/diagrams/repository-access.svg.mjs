// Pentaho Repository Management overview: one repository, three ways in.
// Facts it encodes, from the module:
//   - The User Console (Browse Files, Administration), import-export.sh and
//     the PDI client (Spoon, Pan, Kitchen) all go through the Pentaho
//     Server's REST API and web services; none writes to disk directly.
//   - The repository is Jackrabbit, stored in the jackrabbit PostgreSQL
//     database: folders (home, public, etc), the trash, users and roles,
//     and file versions when versioning is on.
// Run: node repository-access.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const d = new Diagram(1100, 330);
const W = 220;
const H = 80;

const puc = d.box({ x: 16, y: 20, w: W, h: H, role: 'browser', iconName: 'globe', title: 'User Console', lines: ['Browse Files,', 'Administration'] });
const ie = d.box({ x: 16, y: 125, w: W, h: H, role: 'tool', iconName: 'terminal', title: 'import-export.sh', lines: ['export and import', 'folders as zips'] });
const pdi = d.box({ x: 16, y: 230, w: W, h: H, role: 'tool', iconName: 'workflow', title: 'PDI client', lines: ['Spoon, Pan, Kitchen:', 'repositories.xml'] });
const srv = d.box({ x: 296, y: 125, w: W, h: H, role: 'server', iconName: 'server', title: 'Pentaho Server', lines: ['REST API and', 'web services'] });
const jr = d.box({ x: 636, y: 125, w: W, h: H, role: 'model', iconName: 'folder-tree', title: 'Jackrabbit', lines: ['the content repository'] });
const db = d.box({ x: 636, y: 230, w: W, h: H, role: 'store', iconName: 'database', title: 'jackrabbit', lines: ['PostgreSQL database'] });
d.tableBox({ x: 900, y: 20, w: 184, role: 'model', iconName: 'folder', title: 'What it holds', cols: ['kept in it'], rows: [
  { tone: 'model', cells: ['home, public, etc'] },
  { tone: 'model', cells: ['the trash'] },
  { tone: 'model', cells: ['users and roles'] },
  { tone: 'model', cells: ['permissions'] },
  { tone: 'model', cells: ['file versions'] },
] });

d.arrow({ x1: puc.r, y1: puc.cy, x2: srv.x - 3, y2: srv.cy - 16 });
d.arrow({ x1: ie.r, y1: ie.cy, x2: srv.x - 3, y2: srv.cy, straight: true });
d.arrow({ x1: pdi.r, y1: pdi.cy, x2: srv.x - 3, y2: srv.cy + 16 });
d.arrow({ x1: srv.r, y1: srv.cy, x2: jr.x - 3, y2: jr.cy, straight: true, label: ['reads, writes'] });
d.arrow({ x1: jr.cx, y1: jr.b, x2: db.cx, y2: db.y - 3, vertical: true, straight: true, label: ['stored in'] });
d.arrow({ x1: jr.r, y1: jr.cy, x2: 897, y2: jr.cy, straight: true, dashed: true, head: false });

d.write(import.meta.url);
