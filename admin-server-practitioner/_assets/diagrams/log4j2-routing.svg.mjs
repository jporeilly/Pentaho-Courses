// Logging Framework: how log4j2.xml routes a message, as the lab server's
// file is shipped (WEB-INF/classes/log4j2.xml, monitorInterval 30).
// Facts it encodes, read from the file with comments stripped:
//   - Loggers: org.pentaho and org.springframework at ERROR (no appender of
//     their own: they pass to the root's); org.pentaho.di.job.Job at INFO
//     and org.hibernate at ERROR -> pdi-execution-appender; com.pentaho.dsc.elm
//     at INFO -> license-execution-appender; Root at ERROR -> PENTAHOCONSOLE
//     and PENTAHOFILE.
//   - Appenders: PENTAHOFILE -> logs/pentaho.log, pdi-execution-appender ->
//     logs/pdi.log, license-execution-appender -> logs/license.log,
//     PENTAHOCONSOLE -> the console (standard output).
// Run: node log4j2-routing.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const d = new Diagram(1080, 420);
const W = 236;
const H = 62;

const msg = d.box({ x: 16, y: 170, w: 210, h: 84, role: 'tool', iconName: 'send', title: 'A message', lines: ['a logger name', 'and a level'] });

d.panel({ x: 270, y: 16, w: 268, h: 388, role: 'model', iconName: 'filter', title: 'Loggers', sub: 'the most specific name decides' });
const L = [
  ['org.pentaho.di.job.Job', 'INFO'],
  ['com.pentaho.dsc.elm', 'INFO'],
  ['org.pentaho', 'ERROR'],
  ['org.springframework', 'ERROR'],
  ['Root (everything else)', 'ERROR'],
].map(([n, lvl], i) => d.box({ x: 286, y: 72 + i * 66, w: W, h: H - 8, role: 'model', title: n, lines: [`level ${lvl}`] }));

d.panel({ x: 600, y: 16, w: 464, h: 388, role: 'store', iconName: 'scroll-text', title: 'Appenders', sub: 'where messages are written' });
const A = [
  ['pdi-execution-appender', 'logs/pdi.log', 80],
  ['license-execution-appender', 'logs/license.log', 170],
  ['PENTAHOFILE', 'logs/pentaho.log', 260],
  ['PENTAHOCONSOLE', 'the console (stdout)', 340],
].map(([n, f, y]) => d.box({ x: 616, y, w: 432, h: H - 8, role: 'store', iconName: 'file-text', title: n, lines: [f] }));

d.arrow({ x1: msg.r, y1: msg.cy, x2: L[2].x - 3, y2: L[2].cy, straight: true });
d.arrow({ x1: L[0].r, y1: L[0].cy, x2: A[0].x - 3, y2: A[0].cy });
d.arrow({ x1: L[1].r, y1: L[1].cy, x2: A[1].x - 3, y2: A[1].cy });
// org.pentaho and org.springframework have no appender of their own:
// their messages go on to Root's appenders (a dashed bracket into Root).
{
  const bx = L[2].r + 16;
  const top = L[2].cy, mid = L[3].cy, end = L[4].y + 10;
  d.raw(`<path d="M${L[2].r} ${top}H${bx}M${L[3].r} ${mid}H${bx}M${bx} ${top}V${end}H${L[4].r + 7}" fill="none" stroke="#64748b" stroke-width="1.6" stroke-dasharray="5 4"/>`);
  d.raw(`<path d="M${L[4].r + 1} ${end}l8 -5v10z" fill="#64748b"/>`);
}
d.pill(160, 296, ['org.pentaho and', 'org.springframework', 'write through Root']);
d.arrow({ x1: L[4].r, y1: L[4].cy, x2: A[2].x - 3, y2: A[2].cy });
d.arrow({ x1: L[4].r, y1: L[4].cy, x2: A[3].x - 3, y2: A[3].cy });

d.write(import.meta.url);
