// Pentaho Server Configuration overview: which file decides what, and the
// workshops that change it. Paths are under /opt/pentaho/server/pentaho-server.
// Facts it encodes, from the workshops:
//   tomcat/: conf/server.xml (ports, TLS, shutdown, valves: 2, 3, 4, 7, 37),
//   conf/web.xml (HTTPS only: 5), conf/context.xml (cookie SameSite: 6),
//   bin/setenv.sh (heap, GC log, heap dumps: 8).
//   webapps/pentaho/: META-INF/context.xml (database connections: 2),
//   WEB-INF/web.xml (session cookie, HSQLDB start: 6, 14),
//   WEB-INF/classes/log4j2.xml (logging: 16, 36, 37),
//   mantle/home/properties/config.properties (Home widgets: 13).
//   pentaho-solutions/system/: server.properties (the server's own URL: 2, 5),
//   pentaho.xml (login page and hint: 11, 12), security.properties
//   (password rules: 20), repository.spring.properties (versions: 31).
// Run: node config-files.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const d = new Diagram(1080, 420);
const W = 316;
const H = 70;
const cols = [
  { x: 16, role: 'support', iconName: 'shield', title: 'Tomcat', sub: 'tomcat/', files: [
    ['conf/server.xml', 'ports, TLS, shutdown, valves', '2, 3, 4, 7, 37'],
    ['conf/web.xml', 'HTTPS for every URL', '5'],
    ['conf/context.xml', 'the cookie\'s SameSite', '6'],
    ['bin/setenv.sh', 'heap, GC log, heap dumps', '8'],
  ] },
  { x: 372, role: 'server', iconName: 'server', title: 'The Pentaho web application', sub: 'tomcat/webapps/pentaho/', files: [
    ['META-INF/context.xml', 'database connections', '2'],
    ['WEB-INF/web.xml', 'session cookie, HSQLDB', '6, 14'],
    ['WEB-INF/classes/log4j2.xml', 'what is logged, and where', '16, 36, 37'],
    ['home config.properties', 'Home page widgets', '13'],
  ] },
  { x: 728, role: 'model', iconName: 'settings', title: 'The platform', sub: 'pentaho-solutions/system/', files: [
    ['server.properties', 'the server\'s own URL', '2, 5'],
    ['pentaho.xml', 'login page and hint', '11, 12'],
    ['security.properties', 'password rules', '20'],
    ['repository.spring.properties', 'version history', '31'],
  ] },
];
for (const c of cols) {
  d.panel({ x: c.x, y: 16, w: W + 20, h: 388, role: c.role, iconName: c.iconName, title: c.title, sub: c.sub });
  c.files.forEach(([file, what, labs], i) => {
    d.box({ x: c.x + 10, y: 72 + i * 82, w: W, h: H, role: c.role, iconName: 'file-cog', title: file, lines: [what, `${labs.includes(",") ? "workshops" : "workshop"} ${labs}`] });
  });
}

d.write(import.meta.url);
