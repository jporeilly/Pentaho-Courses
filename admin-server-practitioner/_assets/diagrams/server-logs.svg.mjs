// Support overview: each layer of the server writes its evidence to its
// own place (the page's "The Evidence on a Linux Server" table), the JVM's
// garbage collections included (gc.log, from Increase Memory Limits).
// Facts it encodes: the service -> journalctl -u pentaho-server; Tomcat ->
// tomcat/logs/catalina.out and catalina.<date>.log; HTTP requests ->
// localhost_access.<date>.log; the platform -> pentaho.log; server-side PDI
// -> pdi.log and the pentaho_dilogs tables; usage and history -> the
// pentaho_operations_mart schema.
// Run: node server-logs.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const d = new Diagram(1000, 476);
const W = 250;
const H = 54;
const layers = [
  ['The service', 'systemd: pentaho-server', 'power', 'journalctl -u pentaho-server'],
  ['Tomcat', 'start, stop, errors', 'shield', 'catalina.out, catalina.<date>.log'],
  ['The JVM', 'memory, garbage collection', 'cpu', 'gc.log'],
  ['Requests', 'every HTTP request', 'arrow-right-left', 'localhost_access.<date>.log'],
  ['The platform', 'console, reports, Analyzer', 'server', 'pentaho.log'],
  ['Server-side PDI', 'jobs and transformations', 'workflow', 'pdi.log, pentaho_dilogs tables'],
  ['Usage and history', 'who ran what, how long', 'chart-column', 'pentaho_operations_mart schema'],
];
d.panel({ x: 16, y: 16, w: W + 32, h: 444, role: 'server', iconName: 'layers', title: 'The server, layer by layer' });
d.panel({ x: 600, y: 16, w: 384, h: 444, role: 'store', iconName: 'file-search', title: 'Where it writes' });
layers.forEach(([title, line, iconName, where], i) => {
  const y = 62 + i * 56;
  const b = d.box({ x: 32, y, w: W, h: H - 6, role: 'server', iconName, title, lines: [line] });
  const f = d.box({ x: 616, y, w: 352, h: H - 6, role: 'store', title: where, lines: [] });
  d.arrow({ x1: b.r, y1: b.cy, x2: f.x - 3, y2: f.cy, straight: true });
});

d.write(import.meta.url);
