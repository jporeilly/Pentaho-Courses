// The lab machine: what runs on the course's Ubuntu VM and how the
// pieces talk. It sits in 01-before-you-start/guide.md, under "Your lab
// machine".
//
// Every fact comes from the course's own lessons:
//   - 01-before-you-start: Google Chrome opens the Pentaho User Console at
//     localhost:8080; the Pentaho Server runs as a systemd service
//     (restarted with systemctl); DBeaver connects to MySQL sampledata as
//     pentaho_admin on port 3306 ("Steel Wheels (MySQL)").
//   - 04-mondrian-sql-and-mdx-logging: mondrian_sql.log and
//     mondrian_mdx.log in the server's logs folder, switched on in
//     log4j2.xml; 07 and 10: mondrian.properties.
//   - 03 and 12: the cubes read MySQL through the SampleDataMySQL data
//     source; ORDERFACT_BIG and ORDERFACT_REVIEW are built in DBeaver.
//
// Icons follow the other courses' diagrams: globe the browser, cog
// Mondrian, database MySQL, terminal the terminal, scroll-text the log
// and config files. See this folder's README.
//
// Run from this folder:   node lab-machine.svg.mjs
// It writes lab-machine.svg here and ../images/lab-machine.png at twice
// the size.
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const d = new Diagram(800, 514);

// --- The desktop: three tools ---------------------------------------------
d.panel({ x: 16, y: 16, w: 768, h: 130, role: 'support', iconName: 'monitor', title: 'The Ubuntu desktop', sub: 'everything runs on this one machine' });
const ff = d.box({ x: 32, y: 72, w: 260, h: 58, role: 'browser', iconName: 'globe', title: 'Google Chrome', lines: ['User Console and Analyzer'] });
const term = d.box({ x: 308, y: 72, w: 260, h: 58, role: 'tool', iconName: 'terminal', title: 'Terminal', lines: ['logs, properties, systemctl'] });
const dbv = d.box({ x: 584, y: 72, w: 184, h: 58, role: 'tool', iconName: 'table', title: 'DBeaver', lines: ['SQL and plans'] });

// --- The Pentaho Server --------------------------------------------------
d.panel({ x: 16, y: 184, w: 552, h: 144, role: 'server', iconName: 'server', title: 'Pentaho Server', sub: 'a systemd service' });
const mon = d.box({ x: 32, y: 240, w: 252, h: 72, role: 'engine', iconName: 'cog', title: 'Mondrian', lines: ['MDX in, SQL out,', 'cells cached'] });
const files = d.box({ x: 300, y: 240, w: 252, h: 72, role: 'support', iconName: 'scroll-text', title: 'Logs and settings', lines: ['mondrian_sql.log, _mdx.log', 'mondrian.properties, log4j2.xml'] });

// --- MySQL --------------------------------------------------------------
d.panel({ x: 16, y: 366, w: 768, h: 130, role: 'store', iconName: 'database', title: 'MySQL sampledata, port 3306', sub: 'Steel Wheels, and the tables the course builds' });
const db = d.box({ x: 32, y: 422, w: 736, h: 58, role: 'store', iconName: 'database', title: 'Steel Wheels star schema', lines: ['ORDERFACT_BIG, ORDERFACT_REVIEW, the aggregates and indexes'] });

// --- The connections ------------------------------------------------
// Each arrow ends at the panel it enters, so its pill sits in the gap
// between panels, clear of the title strips.
d.arrow({ x1: ff.cx, y1: ff.b, x2: ff.cx, y2: 184 - 3, straight: true, label: 'localhost:8080' });
d.arrow({ x1: term.cx, y1: term.b, x2: term.cx, y2: 184 - 3, straight: true, label: 'edit, restart' });
d.arrow({ x1: mon.r, y1: mon.cy, x2: files.x - 3, y2: files.cy, straight: true, dashed: true });
d.arrow({ x1: mon.cx, y1: mon.b, x2: mon.cx, y2: 366 - 3, straight: true, label: 'SampleDataMySQL' });
d.arrow({ x1: dbv.cx, y1: dbv.b, x2: dbv.cx, y2: 366 - 3, straight: true, label: 'pentaho_admin' });

d.write(import.meta.url);
