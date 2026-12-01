// PDI Client overview: the files the PDI client
// reads at start, and what each one connects it to.
// Facts it encodes, from workshops 26-30:
//   - JDBC drivers are jars in data-integration/lib (26).
//   - ~/.kettle/shared.xml holds the System database connections, such as
//     pg_hibernate and live_logging_info, with encrypted passwords (27, 30).
//   - ~/.kettle/repositories.xml defines the pentaho-server repository
//     connection to the Pentaho Server (28).
//   - ~/.kettle/kettle.properties holds global variables, including the
//     logging-table variables (29, 30). KETTLE_HOME moves the folder.
// Run: node pdi-client-files.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const d = new Diagram(856, 380);
const W = 236;
const H = 78;

const pdi = d.box({ x: 16, y: 150, w: 200, h: H, role: 'tool', iconName: 'workflow', title: 'PDI client', lines: ['Spoon, Pan, Kitchen'] });

d.panel({ x: 268, y: 16, w: 268, h: 348, role: 'support', iconName: 'folder', title: '~/.kettle', sub: 'or $KETTLE_HOME/.kettle' });
const kp = d.box({ x: 284, y: 70, w: W, h: H, role: 'support', iconName: 'dollar-sign', title: 'kettle.properties', lines: ['global variables:', 'workshops 29, 30'] });
const sx = d.box({ x: 284, y: 168, w: W, h: H, role: 'support', iconName: 'database', title: 'shared.xml', lines: ['System connections:', 'workshops 27, 30'] });
const rx = d.box({ x: 284, y: 266, w: W, h: H, role: 'support', iconName: 'server', title: 'repositories.xml', lines: ['repository connections:', 'workshop 28'] });

const lib = d.box({ x: 16, y: 286, w: 200, h: H, role: 'support', iconName: 'hard-drive', title: 'lib/', lines: ['JDBC drivers:', 'workshop 26'] });

const pg = d.box({ x: 600, y: 150, w: W, h: H, role: 'store', iconName: 'database', title: 'hibernate database', lines: ['pg_hibernate,', 'live_logging_info'] });
const srv = d.box({ x: 600, y: 266, w: W, h: H, role: 'server', iconName: 'server', title: 'Pentaho Server', lines: ['the pentaho-server', 'repository'] });
const logs = d.box({ x: 600, y: 34, w: W, h: H, role: 'store', iconName: 'scroll-text', title: 'pentaho_dilogs', lines: ['where runs are logged'] });

d.arrow({ x1: pdi.r, y1: pdi.cy - 10, x2: kp.x - 3, y2: kp.cy, label: ['reads at start'], lx: 238, ly: 150 });
d.arrow({ x1: pdi.r, y1: pdi.cy, x2: sx.x - 3, y2: sx.cy });
d.arrow({ x1: pdi.r, y1: pdi.cy + 10, x2: rx.x - 3, y2: rx.cy });
d.arrow({ x1: lib.cx, y1: lib.y, x2: pdi.cx, y2: pdi.b + 3, vertical: true, straight: true, label: ['loads'] });
d.arrow({ x1: kp.r, y1: kp.cy, x2: logs.x - 3, y2: logs.cy, dashed: true, label: ['names'] });
d.arrow({ x1: sx.r, y1: sx.cy, x2: pg.x - 3, y2: pg.cy, straight: true, label: ['connects to'] });
d.arrow({ x1: rx.r, y1: rx.cy, x2: srv.x - 3, y2: srv.cy, straight: true, label: ['connects to'] });

d.write(import.meta.url);
