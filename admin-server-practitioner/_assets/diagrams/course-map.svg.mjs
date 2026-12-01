// The Administrator Level 1 course map: the server you configure, and the
// module that covers each part of it.
// Facts it encodes, from the course:
//   - Users reach the Pentaho User Console in a browser, over HTTP or HTTPS,
//     through Tomcat (module: Tomcat Hardening & Configuration).
//   - Tomcat hosts the Pentaho Server web application (module: Pentaho
//     Server Configuration).
//   - The server keeps users, roles, content, schedules, data sources and settings in
//     the Pentaho Repository on PostgreSQL (module: Pentaho Repository
//     Management).
//   - The PDI client (Spoon), Pan and Kitchen connect to the same repository
//     through the server (module: PDI Client).
//   - Logs, the Operations Mart, support and upgrades keep it all running
//     (module: Support, Troubleshooting & Upgrades).
// Run: node course-map.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const d = new Diagram(1080, 336);
const W = 196;
const H = 88;

const browser = d.box({ x: 16, y: 40, w: W, h: H, role: 'browser', iconName: 'globe', title: 'Browser', lines: ['the User Console', 'for every user'] });
const tomcat = d.box({ x: 304, y: 40, w: W, h: H, role: 'support', iconName: 'shield', title: 'Tomcat', lines: ['ports, TLS, cookies,', 'memory: module 1'] });
const server = d.box({ x: 592, y: 40, w: W, h: H, role: 'server', iconName: 'server', title: 'Pentaho Server', lines: ['login, Home, samples,', 'logging: module 2'] });
const repo = d.box({ x: 868, y: 40, w: W, h: H, role: 'store', iconName: 'database', title: 'Pentaho Repository', lines: ['users, content,', 'schedules: module 3'] });

d.arrow({ x1: browser.r, y1: browser.cy, x2: tomcat.x - 3, y2: tomcat.cy, straight: true, label: ['HTTP(S)'] });
d.arrow({ x1: tomcat.r, y1: tomcat.cy, x2: server.x - 3, y2: server.cy, straight: true, label: ['hosts'] });
d.arrow({ x1: server.r, y1: server.cy, x2: repo.x - 3, y2: repo.cy, straight: true, label: ['stores in'] });

const pdi = d.box({ x: 868, y: 224, w: W, h: H, role: 'tool', iconName: 'workflow', title: 'PDI client', lines: ['drivers, connections,', 'logging: module 4'] });
d.arrow({ x1: pdi.cx, y1: pdi.y, x2: repo.cx, y2: repo.b + 3, vertical: true, straight: true, label: ['repository', 'connection'] });

const support = d.box({ x: 448, y: 224, w: W, h: H, role: 'check', iconName: 'life-buoy', title: 'Keeping it running', lines: ['logs, Ops Mart, backups,', 'upgrades: module 5'] });
d.arrow({ x1: server.cx, y1: server.b, x2: support.r - 40, y2: support.y - 3, dashed: true, label: ['logs and audit'] });

d.write(import.meta.url);
