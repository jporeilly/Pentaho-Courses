// The balancer pair with its VRRP heartbeat, and with the heartbeat
// dropped on lb-02: a split brain, both balancers holding the VIP. It is
// the figure in 05-failure-scenarios/guide.md, part 5 "Split Brain",
// after its Under the hood panel.
//
// Facts it encodes, and where each comes from:
//   - 02-ha-deploy, part 5, keepalived.conf: advert_int 1, priorities
//     110 and 100, each raised by chk_haproxy's weight 2 to 112 and 102;
//     virtual_ipaddress 10.0.1.100/24.
//   - 05-failure-scenarios, part 5: `iptables -I INPUT -p vrrp -j DROP`
//     on lb-02; within about 4 seconds lb-02 logs "(VI_1) Entering MASTER
//     STATE" and both hold inet 10.0.1.100/24, while lb-01 keeps
//     advertising and keeps the VIP; the lab machine's `ip neigh show
//     10.0.1.100` gives one balancer's MAC, either one. Under the hood: adverts go to 224.0.0.18, and a
//     backup takes the VIP after three intervals without one.
//   - Healing: the higher priority wins, 112 against 102, and lb-02
//     enters BACKUP.
//
// Colors as keepalived-failover: teal a balancer holding the VIP, slate
// one standing by, red what blocks; blue the lab machine (a tool you use).
//
// Run from this folder:   node ha-split-brain.svg.mjs
// It writes ha-split-brain.svg here and ../images/ha-split-brain.png at
// twice the size.
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const d = new Diagram(800, 430);
const CW = 376, BX = 24;
const w = CW - 2 * BX;

// Normal: lb-01 advertises every second, and lb-02 hears it.
const L = 16;
d.panel({ x: L, y: 16, w: CW, h: 310, role: 'support', title: 'Normal', sub: 'the adverts reach lb-02' });
const a1 = d.box({ x: L + BX, y: 74, w, h: 72, role: 'join', iconName: 'scale', title: 'lb-01', lines: ['MASTER, 112', 'holds VIP 10.0.1.100'] });
const a2 = d.box({ x: L + BX, y: 236, w, h: 72, role: 'support', iconName: 'scale', title: 'lb-02', lines: ['BACKUP, 102', 'hears lb-01: stands by'] });
d.arrow({ x1: a1.cx, y1: a1.b, x2: a2.cx, y2: a2.y - 3, vertical: true, label: ['VRRP advert every 1 s', 'to 224.0.0.18'] });

// Split brain: the same adverts, dropped as they reach lb-02.
const R = 408;
d.panel({ x: R, y: 16, w: CW, h: 310, role: 'reject', title: 'Split brain', sub: 'iptables on lb-02 drops protocol 112' });
const b1 = d.box({ x: R + BX, y: 74, w, h: 72, role: 'join', iconName: 'scale', title: 'lb-01', lines: ['MASTER, 112', 'still holds VIP 10.0.1.100'] });
const blk = d.box({ x: R + 88, y: 172, w: 200, h: 40, role: 'reject', title: 'iptables: DROP vrrp', center: true });
const b2 = d.box({ x: R + BX, y: 236, w, h: 72, role: 'join', iconName: 'scale', title: 'lb-02', lines: ['no advert for ~3 s: MASTER', 'also holds VIP 10.0.1.100'] });
d.arrow({ x1: b1.cx, y1: b1.b, x2: blk.cx, y2: blk.y - 3, vertical: true });
// Nothing passes the rule: a short dashed stub with no head, ending on lb-02.
d.arrow({ x1: blk.cx, y1: blk.b, x2: b2.cx, y2: b2.y, vertical: true, dashed: true, head: false });

// Which balancer a client reaches: decided by its ARP entry for the VIP.
d.bar({ x: 16, y: 342, w: 768, h: 72, role: 'tool', iconName: 'monitor', title: 'Lab machine: ip neigh show 10.0.1.100', line: 'one MAC for the VIP: the balancer that answered or announced last, lb-01 or lb-02.' });

d.write(import.meta.url);
