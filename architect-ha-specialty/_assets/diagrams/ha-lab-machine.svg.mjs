// The course's lab: one machine that plays the eight hosts. It is the
// figure in 00-before-you-start/guide.md, "The lab: eight hosts on one
// machine", before "Containers that behave like servers".
//
// Facts it encodes (00-before-you-start, and setup-ha-lab.sh):
//   - The lab machine is 10.0.1.1 on the lab network ha-lab,
//     10.0.1.0/24. From it you ssh to the hosts as labuser, open the
//     User Console through the VIP and the statistics page in the
//     browser, run Spoon, and run the Tray.io workshop's workflows
//     (carte-flow).
//   - The package cache, apt-cacher-ng on 10.0.1.1:3142, which every
//     host's apt goes through.
//   - The hosts and addresses: pentaho-node-01 10.0.1.10,
//     pentaho-node-02 10.0.1.11, lb-01 10.0.1.20, lb-02 10.0.1.21,
//     VIP 10.0.1.100, db-01 10.0.1.30, carte-master 10.0.1.40,
//     carte-slave-01 10.0.1.41, carte-slave-02 10.0.1.42.
//   - Each host is a Podman container with systemd, sshd and sudo.
//
// Colors: blue the lab machine and the tools you use on it, teal the
// network (a link), slate the balancers and the cache (supporting
// services), violet the Pentaho nodes, green db-01, amber the Carte
// master, violet the Carte slaves. Icons as in the README's table, plus
// cable for the lab network and package for the package cache.
//
// Run from this folder:   node ha-lab-machine.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const d = new Diagram(800, 600);

// --- The lab machine, top -------------------------------------------
const lm = d.panel({ x: 16, y: 16, w: 768, h: 150, role: 'tool', iconName: 'monitor', title: 'Your lab machine', sub: '10.0.1.1 on ha-lab: your workstation for the whole course' });
const BW = 172;
const t1 = d.box({ x: 32, y: 72, w: BW, h: 76, role: 'tool', iconName: 'square-terminal', title: 'Terminal', lines: ['ssh <host>', 'as labuser, sudo'] });
const t2 = d.box({ x: 220, y: 72, w: BW, h: 76, role: 'browser', iconName: 'globe', title: 'Browser', lines: ['10.0.1.100/pentaho', ':8888/stats'] });
const t3 = d.box({ x: 408, y: 72, w: BW, h: 76, role: 'tool', iconName: 'workflow', title: 'Spoon', lines: ['the Carte cluster', 'schema'] });
const t4 = d.box({ x: 596, y: 72, w: BW, h: 76, role: 'tool', iconName: 'cloud', title: 'carte-flow', lines: ['the Tray.io', 'stand-in'] });

// --- The lab network --------------------------------------------------
const net = d.bar({ x: 16, y: 206, w: 560, h: 44, role: 'join', iconName: 'cable', title: 'ha-lab  10.0.1.0/24', line: 'every host has its own address and name' });
const pc = d.box({ x: 600, y: 200, w: 184, h: 56, role: 'support', iconName: 'package', title: 'Package cache', lines: ['10.0.1.1:3142'] });
d.arrow({ x1: 300, y1: lm.b, x2: 300, y2: net.y - 3, vertical: true });

// --- The Pentaho cluster, bottom left ---------------------------------
const pp = d.panel({ x: 16, y: 290, w: 500, h: 294, role: 'server', iconName: 'server', title: 'The Pentaho cluster', sub: 'Deploy Pentaho in HA' });
const HB = 150;
const l1 = d.box({ x: 32, y: 346, w: HB, h: 60, role: 'support', iconName: 'scale', title: 'lb-01', lines: ['10.0.1.20'] });
const vp = d.box({ x: 199, y: 346, w: 134, h: 60, role: 'join', iconName: 'radio-tower', title: 'VIP', lines: ['10.0.1.100'] });
const l2 = d.box({ x: 350, y: 346, w: HB, h: 60, role: 'support', iconName: 'scale', title: 'lb-02', lines: ['10.0.1.21'] });
const n1 = d.box({ x: 32, y: 430, w: 222, h: 60, role: 'server', iconName: 'server', title: 'pentaho-node-01', lines: ['10.0.1.10'] });
const n2 = d.box({ x: 278, y: 430, w: 222, h: 60, role: 'server', iconName: 'server', title: 'pentaho-node-02', lines: ['10.0.1.11'] });
const db = d.box({ x: 155, y: 512, w: 222, h: 60, role: 'store', iconName: 'database', title: 'db-01', lines: ['10.0.1.30'] });

// --- The Carte cluster, bottom right ----------------------------------
const cp = d.panel({ x: 540, y: 290, w: 244, h: 294, role: 'engine', iconName: 'cpu', title: 'The Carte cluster', sub: 'Carte Cluster, Tray.io Integration' });
const cm = d.box({ x: 556, y: 346, w: 212, h: 60, role: 'check', iconName: 'network', title: 'carte-master', lines: ['10.0.1.40'] });
const s1 = d.box({ x: 556, y: 430, w: 212, h: 60, role: 'engine', iconName: 'cpu', title: 'carte-slave-01', lines: ['10.0.1.41'] });
const s2 = d.box({ x: 556, y: 512, w: 212, h: 60, role: 'engine', iconName: 'cpu', title: 'carte-slave-02', lines: ['10.0.1.42'] });

// The network reaches both clusters; every host's apt goes through the cache.
d.arrow({ x1: 200, y1: net.b, x2: 200, y2: pp.y - 3, vertical: true, label: 'ssh, http, 5432' });
d.arrow({ x1: 556, y1: net.b, x2: 556, y2: cp.y - 3, vertical: true, label: 'ssh, 9001-9002' });
d.arrow({ x1: pc.x, y1: pc.cy, x2: net.r + 3, y2: pc.cy, straight: true, dashed: true });

d.write(import.meta.url);
