// Identifying & Reproducing Issues: the page's four steps, in order, and
// where they lead (a fix, or a ticket built in Getting Help).
// Facts it encodes, from the page: 1 Define the Problem (what, who, since
// when, what changed); 2 Find the Evidence (each layer's log, read in time
// order); 3 Reproduce It (small, repeatable, separate the layers, compare
// with a working case); 4 Change Logging Carefully (one logger, no restart,
// note the times).
// Run: node triage-method.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const d = new Diagram(1112, 200);
const W = 186;
const H = 104;
const gap = 37;
const x = (i) => 16 + i * (W + gap);
const steps = [
  ['check', 'list-checks', '1. Define it', ['what, who,', 'since when,', 'what changed']],
  ['check', 'file-search', '2. Find evidence', ['each layer\'s log,', 'in time order']],
  ['check', 'repeat', '3. Reproduce it', ['small, repeatable,', 'one layer at a time']],
  ['check', 'filter', '4. Log carefully', ['one logger, no', 'restart, note times']],
  ['result', 'ticket', 'Fix, or a ticket', ['with the evidence', 'and diagnostics']],
];
const boxes = steps.map(([role, iconName, title, lines], i) => d.box({ x: x(i), y: 48, w: W, h: H, role, iconName, title, lines }));
for (let i = 0; i < boxes.length - 1; i++) {
  d.arrow({ x1: boxes[i].r, y1: boxes[i].cy, x2: boxes[i + 1].x - 3, y2: boxes[i + 1].cy, straight: true });
}

d.write(import.meta.url);
