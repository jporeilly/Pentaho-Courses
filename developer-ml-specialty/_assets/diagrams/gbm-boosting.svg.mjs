// How a Gradient Boosting Machine trains: one small tree after another,
// each fitted to what the trees before it still get wrong. It is the
// figure in 03-automl/guide.md, in the "Gradient Boosting Machine" tab,
// above "How the training proceeds".
//
// Facts it encodes, and where each comes from:
//   - 03-automl, "How the training proceeds": start with a baseline (often
//     the average of the target); measure the errors (the residuals); fit
//     a shallow tree to the errors, not the original target; add the new
//     tree's output scaled by the learning rate (new prediction = old
//     prediction + learning rate x the tree's output); repeat hundreds of
//     times.
//   - 03-automl: the fraud data has about one fraud in a hundred, so the
//     baseline is about 1%.
//   - 04-credit-card GBM settings: ntrees 500 at most, max_depth 4,
//     learn_rate 0.05, early stopping when five scoring rounds in a row do
//     not improve the AUC.
//
// Colors: blue the starting point, amber the errors, teal the tree, violet
// the update, slate the loop, green the finished model.
//
// Run from this folder:   node gbm-boosting.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const d = new Diagram(800, 300);
const COL = [32, 288, 544];
const BW = 224, BH = 80;
const R1 = 72, R2 = 188;

d.panel({ x: 16, y: 16, w: 768, h: 268, role: 'model', iconName: 'trees', title: 'Gradient Boosting Machine', sub: 'one small tree at a time, each fitted to the errors that are left' });

const base = d.box({ x: COL[0], y: R1, w: BW, h: BH, role: 'source', iconName: 'percent', title: 'Baseline', lines: ['the same score for every', 'order: about 1% fraud'] });
const res = d.box({ x: COL[1], y: R1, w: BW, h: BH, role: 'check', iconName: 'triangle-alert', title: 'Measure the errors', lines: ['residuals: the actual', 'answer minus the score'] });
const tree = d.box({ x: COL[2], y: R1, w: BW, h: BH, role: 'join', iconName: 'git-fork', title: 'Fit a small tree', lines: ['to the residuals, not to', 'the fraud flag (depth 4)'] });
d.arrow({ x1: base.r, y1: base.cy, x2: res.x - 3, y2: res.cy });
d.arrow({ x1: res.r, y1: res.cy, x2: tree.x - 3, y2: tree.cy });

const fin = d.box({ x: COL[0], y: R2, w: BW, h: BH, role: 'write', iconName: 'circle-check', title: 'The model', lines: ['baseline + every tree\'s', 'small correction'] });
const rep = d.box({ x: COL[1], y: R2, w: BW, h: BH, role: 'support', iconName: 'repeat', title: 'Repeat', lines: ['up to 500 trees, or until', 'the AUC stops improving'] });
const upd = d.box({ x: COL[2], y: R2, w: BW, h: BH, role: 'engine', iconName: 'plus', title: 'Update the score', lines: ['score + learning rate', '(0.05) x the tree\'s output'] });
d.arrow({ x1: tree.cx, y1: tree.b, x2: upd.cx, y2: upd.y - 3, straight: true });
d.arrow({ x1: upd.x, y1: upd.cy, x2: rep.r + 3, y2: rep.cy });
d.arrow({ x1: rep.cx, y1: rep.y, x2: res.cx, y2: res.b + 3, straight: true, label: 'new residuals' });
d.arrow({ x1: rep.x, y1: rep.cy, x2: fin.r + 3, y2: fin.cy, label: 'done' });

d.write(import.meta.url);
