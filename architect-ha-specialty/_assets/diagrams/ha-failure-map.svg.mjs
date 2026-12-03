// The course's topology, with a numbered red marker on each thing the
// Failure Scenarios workshop breaks. It is the figure under the warning
// at the top of 05-failure-scenarios/guide.md.
//
// Facts it encodes, and where each comes from:
//   - The hosts, addresses and ports are ha-topology's (01-ha-overview,
//     "Server roles"; 02-ha-deploy, part 1; 03-carte-cluster, part 2),
//     drawn the same way, without Tray.io, which no part touches.
//   - 05-failure-scenarios, part 1: pentaho-node-02 stopped while node 1
//     writes; part 2: the node running the ha-tick schedule killed with
//     pkill -9; part 3: both nodes stopped, the VIP answers 503; part 4:
//     PostgreSQL stopped on db-01; part 5: iptables on lb-02 drops VRRP
//     (IP protocol 112); part 6: Carte stopped on carte-slave-02.
//   - Part 2 crashes whichever node runs the schedule, so its marker sits
//     on the node panel's edge between the two nodes; part 3 stops both,
//     so its marker is on the panel's title strip.
//
// Colors as ha-topology: amber the clients, teal the VIP, slate the
// balancers, violet the nodes and Carte slaves, amber the Carte master,
// green db-01. Red only for the markers and the legend: what breaks.
//
// Run from this folder:   node ha-failure-map.svg.mjs
// It writes ha-failure-map.svg here and ../images/ha-failure-map.png at
// twice the size.
import { Diagram, ROLE, esc } from '../../../../scripts/diagram-kit.mjs';

const d = new Diagram(800, 690);
const BW = 210;
const RED = ROLE.reject;

// A numbered marker: a red disc with a white number, centred on (x, y).
function marker(n, x, y) {
  d.raw(`<circle cx="${x}" cy="${y}" r="13" fill="${RED.stroke}" stroke="#ffffff" stroke-width="2"/>`);
  d.raw(`<text x="${x}" y="${y + 5}" text-anchor="middle" font-size="14" font-weight="700" fill="#ffffff">${n}</text>`);
}

// --- The Pentaho cluster, left column (as ha-topology) -----------------
const cl = d.box({ x: 146, y: 16, w: 240, h: 56, role: 'browser', iconName: 'globe', title: 'Clients', lines: ['http://10.0.1.100/pentaho'] });
const vip = d.box({ x: 161, y: 112, w: BW, h: 60, role: 'join', iconName: 'radio-tower', title: 'VIP 10.0.1.100', lines: ['held by one balancer'] });
d.arrow({ x1: cl.cx, y1: cl.b, x2: vip.cx, y2: vip.y - 3, vertical: true, label: '80, 443' });

const lbp = d.panel({ x: 16, y: 222, w: 500, h: 152, role: 'support', iconName: 'scale', title: 'Load balancers', sub: 'statistics page :8888' });
const lb1 = d.box({ x: 32, y: 278, w: BW, h: 72, role: 'support', iconName: 'scale', title: 'lb-01', lines: ['10.0.1.20', 'Keepalived MASTER, 112'] });
const lb2 = d.box({ x: 290, y: 278, w: BW, h: 72, role: 'support', iconName: 'scale', title: 'lb-02', lines: ['10.0.1.21', 'Keepalived BACKUP, 102'] });
d.arrow({ x1: vip.cx - 40, y1: vip.b, x2: lb1.cx, y2: lbp.y - 3, vertical: true, label: 'on lb-01', ly: 200 });
d.arrow({ x1: vip.cx + 40, y1: vip.b, x2: lb2.cx, y2: lbp.y - 3, vertical: true, dashed: true, label: 'on failover', ly: 200 });
d.edges.push(`<path d="M${lb1.r + 3} ${lb1.cy}L${lb2.x - 3} ${lb2.cy}" fill="none" stroke="#64748b" stroke-width="1.7" marker-start="url(#arrow)" marker-end="url(#arrow)"/>`);
d.pill((lb1.r + lb2.x) / 2, lb1.cy, ['VRRP', '112']);

const np = d.panel({ x: 16, y: 430, w: 500, h: 132, role: 'server', iconName: 'server', title: 'Pentaho Server nodes', sub: 'the schedule fires on one of them' });
const n1 = d.box({ x: 32, y: 486, w: BW, h: 60, role: 'server', iconName: 'server', title: 'pentaho-node-01', lines: ['10.0.1.10'] });
const n2 = d.box({ x: 290, y: 486, w: BW, h: 60, role: 'server', iconName: 'server', title: 'pentaho-node-02', lines: ['10.0.1.11'] });
d.arrow({ x1: lbp.cx - 20, y1: lbp.b, x2: n1.cx, y2: np.y - 3, vertical: true, label: ':8080', lx: 130, ly: 402 });
d.arrow({ x1: lbp.cx + 20, y1: lbp.b, x2: n2.cx, y2: np.y - 3, vertical: true, label: ':8080', lx: 402, ly: 402 });

const db = d.box({ x: 141, y: 608, w: 250, h: 72, role: 'store', iconName: 'database', title: 'db-01  10.0.1.30', lines: ['PostgreSQL 17:', 'jackrabbit, quartz, hibernate'] });
d.arrow({ x1: n1.cx, y1: np.b, x2: db.cx - 50, y2: db.y - 3, vertical: true, label: '5432', ly: 586 });
d.arrow({ x1: n2.cx, y1: np.b, x2: db.cx + 50, y2: db.y - 3, vertical: true, label: '5432', ly: 586 });

// --- The Carte cluster, right column -----------------------------------
const cp = d.panel({ x: 556, y: 222, w: 228, h: 340, role: 'engine', iconName: 'cpu', title: 'Carte cluster', sub: 'separate, for PDI execution' });
const cm = d.box({ x: 572, y: 278, w: 180, h: 72, role: 'check', iconName: 'network', title: 'carte-master', lines: ['10.0.1.40:9001'] });
const s1 = d.box({ x: 572, y: 404, w: 180, h: 60, role: 'engine', iconName: 'cpu', title: 'carte-slave-01', lines: ['10.0.1.41:9002'] });
const s2 = d.box({ x: 572, y: 486, w: 180, h: 60, role: 'engine', iconName: 'cpu', title: 'carte-slave-02', lines: ['10.0.1.42:9002'] });
d.arrow({ x1: cm.cx - 20, y1: s1.y, x2: cm.cx - 20, y2: cm.b + 3, straight: true });
const cx = cm.r + 18;
d.edges.push(`<path d="M${s2.r} ${s2.cy}H${cx - 6}Q${cx} ${s2.cy} ${cx} ${s2.cy - 6}V${cm.cy + 6}Q${cx} ${cm.cy} ${cx - 6} ${cm.cy}H${cm.r + 3}" fill="none" stroke="#64748b" stroke-width="1.7" marker-end="url(#arrow)"/>`);
d.pill(cm.cx + 24, (cm.b + s1.y) / 2, 'register, 9001');

// --- The legend, top right: one line per part -------------------------
const lg = d.panel({ x: 556, y: 16, w: 228, h: 190, role: 'reject', iconName: 'octagon-x', title: 'What each part breaks' });
const parts = [
  'node 2 stopped, then rejoins',
  'the schedule’s node crashes',
  'both nodes stopped',
  'db-01 stopped',
  'VRRP dropped on lb-02',
  'carte-slave-02 stopped',
];
parts.forEach((t, i) => {
  const y = lg.y + 56 + i * 24;
  marker(i + 1, lg.x + 24, y);
  d.raw(`<text x="${lg.x + 46}" y="${y + 4}" font-size="12" fill="${RED.text}">${esc(t)}</text>`);
});

// --- The markers, on what each part breaks ----------------------------
marker(1, n2.r - 6, n2.y + 2);
marker(2, (n1.r + n2.x) / 2, n1.cy);
marker(3, np.r - 22, np.y + 22);
marker(4, db.r - 6, db.y + 2);
marker(5, (lb1.r + lb2.x) / 2, lb1.cy - 30);
marker(6, s2.r - 6, s2.y + 2);

d.write(import.meta.url);
