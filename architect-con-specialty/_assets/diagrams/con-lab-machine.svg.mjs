// Before You Start: the lab machine, and the two container runtimes on it.
//
// Facts it draws, and where each comes from:
//   - One Ubuntu 24.04 machine runs the whole course: the guide, a terminal
//     as your own account with sudo, a browser, and the licensed archive in
//     ~/Downloads (00-before-you-start, "The lab: one Ubuntu machine").
//   - Podman is rootless: containers run as your own user, with no daemon.
//     The image build and the Compose workshop use it; its image store
//     names a local build localhost/pentaho/pentaho-server:11.0.0.3-312
//     (00; 03-image-build, part 3).
//   - K3s is a single-node Kubernetes with its own image store, containerd.
//     deploy.sh copies the image across with podman save piped into
//     sudo k3s ctr images import (07-k3s-overview; 08-k3s-deploy, part 2).
//   - kubectl reads ~/.kube/config, which setup-con-lab.sh copies from
//     K3s; Helm uses the same file; Traefik serves the ingress on port 80
//     (00, "Set up the lab"; 07-k3s-overview).
//   - setup-con-lab.sh installs and checks all of it, once, with sudo
//     (00, "Set up the lab").
//
// Run: node con-lab-machine.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const d = new Diagram(800, 624);

// --- What you work with ------------------------------------------------
const lm = d.panel({ x: 16, y: 16, w: 768, h: 150, role: 'tool', iconName: 'monitor', title: 'Your lab machine', sub: 'Ubuntu 24.04 LTS, the same machine for every workshop' });
const BW = 172;
d.box({ x: 32, y: 72, w: BW, h: 76, role: 'tool', iconName: 'book-open', title: 'This guide', lines: ["every workshop's", 'project files'] });
d.box({ x: 220, y: 72, w: BW, h: 76, role: 'tool', iconName: 'square-terminal', title: 'Terminal', lines: ['your own account,', 'sudo when asked'] });
d.box({ x: 408, y: 72, w: BW, h: 76, role: 'browser', iconName: 'globe', title: 'Browser', lines: ['localhost:8080', 'and :8090/pentaho'] });
d.box({ x: 596, y: 72, w: BW, h: 76, role: 'source', iconName: 'file-archive', title: '~/Downloads', lines: ['pentaho-server-ee-', '11.0.0.3-312.zip'] });

// --- Podman, as you ------------------------------------------------------
const pm = d.panel({ x: 16, y: 206, w: 560, h: 130, role: 'engine', iconName: 'container', title: 'Podman, rootless', sub: 'runs as you, with no daemon' });
const img = d.box({ x: 32, y: 262, w: 256, h: 58, role: 'engine', iconName: 'package', title: 'Image store', lines: ['localhost/pentaho/pentaho-server'] });
d.box({ x: 304, y: 262, w: 256, h: 58, role: 'engine', iconName: 'layers', title: 'podman-compose', lines: ['PostgreSQL, Vault, the server'] });

// --- K3s, as root --------------------------------------------------------
const k3 = d.panel({ x: 16, y: 400, w: 768, h: 130, role: 'join', iconName: 'boxes', title: 'K3s', sub: 'a single-node Kubernetes, with its own image store' });
const ctr = d.box({ x: 32, y: 456, w: 256, h: 58, role: 'join', iconName: 'package', title: 'containerd', lines: ['the images the pods run'] });
d.box({ x: 304, y: 456, w: 220, h: 58, role: 'join', iconName: 'square-terminal', title: 'kubectl', lines: ['~/.kube/config'] });
d.box({ x: 540, y: 456, w: 228, h: 58, role: 'join', iconName: 'ship-wheel', title: 'Helm', lines: ['the pentaho chart'] });

// --- Set up once ---------------------------------------------------------
d.bar({ x: 16, y: 564, w: 768, h: 44, role: 'check', iconName: 'wrench', title: 'setup-con-lab.sh', line: 'installs and checks all of this once, with sudo' });

// You drive Podman and K3s from the terminal; the image crosses between
// the two stores only when deploy.sh copies it.
d.arrow({ x1: 160, y1: lm.b, x2: 160, y2: pm.y - 3, vertical: true, label: 'podman, podman compose' });
d.arrow({ x1: 680, y1: lm.b, x2: 680, y2: k3.y - 3, vertical: true, label: 'kubectl, helm' });
d.arrow({ x1: img.cx, y1: pm.b, x2: ctr.cx, y2: k3.y - 3, vertical: true, label: 'podman save | sudo k3s ctr images import' });

d.write(import.meta.url);
