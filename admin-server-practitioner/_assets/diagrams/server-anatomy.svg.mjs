// Tomcat Overview: the parts of the Pentaho Server this course configures.
// Facts it encodes, from the lab server (Pentaho 11.0.0.3 on Ubuntu 24.04):
//   - Tomcat listens on 8080 (HTTP), 8443 (HTTPS, from Enable SSL/TLS) and
//     the shutdown port (8005 as shipped, 127.0.0.1 only after workshop 7).
//   - tomcat/webapps holds pentaho (the server and User Console),
//     pentaho-style (themes) and ROOT (redirects / to /pentaho); workshop 9
//     moves sw-style out.
//   - The pentaho application's context.xml connects to three PostgreSQL
//     databases on 5432: jackrabbit (the repository), hibernate (settings,
//     audit, the logging tables and the Operations Mart), quartz (schedules).
// Run: node server-anatomy.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const d = new Diagram(1080, 400);
const W = 212;
const H = 76;

const browser = d.box({ x: 16, y: 70, w: 176, h: H, role: 'browser', iconName: 'globe', title: 'Browser', lines: ['the User Console'] });
const stop = d.box({ x: 16, y: 290, w: 176, h: H, role: 'support', iconName: 'terminal', title: 'Stop command', lines: ['stop-pentaho.sh,', 'systemctl stop'] });

d.panel({ x: 236, y: 16, w: 244, h: 368, role: 'support', iconName: 'shield', title: 'Tomcat connectors', sub: 'tomcat/conf/server.xml' });
const http = d.box({ x: 252, y: 70, w: W, h: H, role: 'support', iconName: 'arrow-right-left', title: 'HTTP :8080', lines: ['plain, or redirected', 'to HTTPS'] });
const https = d.box({ x: 252, y: 180, w: W, h: H, role: 'support', iconName: 'lock', title: 'HTTPS :8443', lines: ['keystore.p12,', 'TLS 1.2 and 1.3'] });
const shut = d.box({ x: 252, y: 290, w: W, h: H, role: 'support', iconName: 'power', title: 'Shutdown :8005', lines: ['127.0.0.1 only,', 'a secret command'] });

d.panel({ x: 524, y: 16, w: 244, h: 368, role: 'server', iconName: 'layers', title: 'Web applications', sub: 'tomcat/webapps' });
const app = d.box({ x: 540, y: 70, w: W, h: H, role: 'server', iconName: 'server', title: 'pentaho', lines: ['the Pentaho Server', 'and User Console'] });
const style = d.box({ x: 540, y: 180, w: W, h: H, role: 'server', iconName: 'file-code', title: 'pentaho-style', lines: ['the console\'s', 'themes'] });
const root = d.box({ x: 540, y: 290, w: W, h: H, role: 'server', iconName: 'route', title: 'ROOT', lines: ['sends / on to', '/pentaho'] });

d.panel({ x: 812, y: 16, w: 252, h: 368, role: 'store', iconName: 'database', title: 'PostgreSQL :5432', sub: 'META-INF/context.xml' });
const jr = d.box({ x: 828, y: 70, w: 220, h: H, role: 'store', iconName: 'folder-tree', title: 'jackrabbit', lines: ['the repository: content,', 'users and roles'] });
const hib = d.box({ x: 828, y: 180, w: 220, h: H, role: 'store', iconName: 'database', title: 'hibernate', lines: ['settings, audit, logs,', 'Operations Mart'] });
const qz = d.box({ x: 828, y: 290, w: 220, h: H, role: 'store', iconName: 'clock', title: 'quartz', lines: ['the scheduler\'s', 'jobs and triggers'] });

d.arrow({ x1: browser.r, y1: browser.cy, x2: http.x - 3, y2: http.cy, straight: true });
d.arrow({ x1: browser.cx, y1: browser.b, x2: https.x - 3, y2: https.cy, elbow: false, label: ['https'] , lx: 150, ly: 214 });
d.arrow({ x1: stop.r, y1: stop.cy, x2: shut.x - 3, y2: shut.cy, straight: true });
d.arrow({ x1: http.r, y1: http.cy, x2: app.x - 3, y2: app.cy, straight: true });
d.arrow({ x1: https.r, y1: https.cy, x2: app.x - 3, y2: app.cy + 14 });
d.arrow({ x1: app.r, y1: app.cy, x2: jr.x - 3, y2: jr.cy, straight: true });
d.arrow({ x1: app.r, y1: app.cy + 12, x2: hib.x - 3, y2: hib.cy });
d.arrow({ x1: app.r, y1: app.cy + 24, x2: qz.x - 3, y2: qz.cy });

d.write(import.meta.url);
