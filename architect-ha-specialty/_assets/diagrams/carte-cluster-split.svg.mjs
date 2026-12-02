// A clustered run of tr_ha_cluster_rows.ktr: one transformation, split
// into a master transformation and one slave transformation per slave.
// It is the figure in 03-carte-cluster/guide.md, part 4 "Run a
// Transformation on the Cluster", after "One transformation, three
// transformations".
//
// Facts it encodes (03-carte-cluster, part 4, and the solution files):
//   - Kitchen on the lab machine runs jb_run_clustered.kjb, whose
//     transformation entry has Run clustered set; it sends the parts to
//     the servers and monitors all three until they finish.
//   - Generate Rows (100,000 rows) and Count rows are clustered on
//     HA_Carte_Cluster: each slave runs them. Add up the counts and Write
//     to log run on the master.
//   - Where a hop crosses from a clustered step to an unclustered one,
//     each slave gets a remote output step and the master a remote input
//     step, joined by sockets from the schema's Port, 40000 up.
//   - The status names: tr_ha_cluster_rows (master) on 10.0.1.40:9001,
//     tr_ha_cluster_rows (HA_Carte_Cluster:CarteSlaveOne) on
//     10.0.1.41:9002, ... CarteSlaveTwo on 10.0.1.42:9002.
//   - The master's log: total_rows = 200000, slaves = 2.
//
// Colors: blue the tool (Kitchen on the lab machine), amber the Carte
// master, violet the slaves (engines), white the result.
//
// Run from this folder:   node carte-cluster-split.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const d = new Diagram(800, 560);

// Kitchen, top left.
const kt = d.box({ x: 16, y: 16, w: 280, h: 76, role: 'tool', iconName: 'square-terminal', title: 'Kitchen, lab machine', lines: ['jb_run_clustered.kjb', 'Run clustered: split, send, monitor'] });

// The master transformation, top right.
const mp = d.panel({ x: 336, y: 16, w: 448, h: 200, role: 'check', iconName: 'network', title: 'tr_ha_cluster_rows (master)', sub: 'CarteMaster, 10.0.1.40:9001' });
const ri = d.box({ x: 352, y: 72, w: 130, h: 60, role: 'check', title: 'Remote input', lines: ['from both slaves'] });
const au = d.box({ x: 498, y: 72, w: 130, h: 60, role: 'check', title: 'Add up the', lines: ['counts'] });
const wl = d.box({ x: 644, y: 72, w: 124, h: 60, role: 'check', title: 'Write to log', lines: [] });
d.arrow({ x1: ri.r, y1: ri.cy, x2: au.x - 3, y2: au.cy, straight: true });
d.arrow({ x1: au.r, y1: au.cy, x2: wl.x - 3, y2: wl.cy, straight: true });
const res = d.box({ x: 498, y: 148, w: 270, h: 52, role: 'result', title: 'total_rows = 200000', lines: ['slaves = 2'] });

// The two slave transformations, bottom.
function slave(x, name, ip) {
  const p = d.panel({ x, y: 296, w: 376, h: 196, role: 'engine', iconName: 'cpu', title: `(HA_Carte_Cluster:${name})`, sub: ip });
  const g = d.box({ x: x + 16, y: 352, w: 150, h: 60, role: 'engine', title: 'Generate Rows', lines: ['100,000 rows'] });
  const c = d.box({ x: x + 210, y: 352, w: 150, h: 60, role: 'engine', title: 'Count rows', lines: ['its own count'] });
  const o = d.box({ x: x + 210, y: 432, w: 150, h: 48, role: 'engine', title: 'Remote output', lines: [] });
  d.arrow({ x1: g.r, y1: g.cy, x2: c.x - 3, y2: c.cy, straight: true });
  d.arrow({ x1: c.cx, y1: c.b, x2: o.cx, y2: o.y - 3, straight: true });
  return { p, o };
}
const s1 = slave(16, 'CarteSlaveOne', '10.0.1.41:9002');
const s2 = slave(408, 'CarteSlaveTwo', '10.0.1.42:9002');

// Each slave's count travels over a socket to the master's remote input.
d.arrow({ x1: s1.o.cx, y1: s1.p.y, x2: ri.cx - 20, y2: mp.b + 3, straight: true, label: ['socket', '40000 up'], lx: 345, ly: 258 });
d.arrow({ x1: s2.o.cx, y1: s2.p.y, x2: ri.cx + 20, y2: mp.b + 3, straight: true });

// Kitchen sends each part and monitors it (dashed).
d.arrow({ x1: kt.cx, y1: kt.b, x2: kt.cx, y2: s1.p.y - 3, straight: true, dashed: true, label: ['sends each part,', 'monitors all three'], ly: 200 });

// The footer: what the job reports.
d.pill(400, 528, ['All transformations in the cluster have finished.']);

d.write(import.meta.url);
