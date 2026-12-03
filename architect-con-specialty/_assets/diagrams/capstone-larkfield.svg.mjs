// Capstone: what Larkfield Retail asks for, from layer to hand-over.
//
// Facts it draws, and where each comes from:
//   - The image's entrypoint copies each softwareOverride folder over the
//     server in alphabetical order, so a 5_ folder lands after the shipped
//     2_repository and 4_others (03-image-build files, docker-entrypoint.sh).
//     Tomcat deploys a folder under tomcat/webapps at startup
//     (server.xml: autoDeploy="false", deployOnStartup by default).
//   - build.sh tags the image from IMAGE_TAG in .env; Podman names a local
//     build localhost/... (03-image-build).
//   - K3s runs only what is in its own containerd: podman save piped into
//     sudo k3s ctr images import (08-k3s-deploy).
//   - The pentaho chart puts everything in global.namespace and routes any
//     path through Traefik on port 80 with its host-less ingress rule; its
//     revisions are Secrets in the release's namespace, default (09).
//   - The capstone's brief: release larkfield, namespace larkfield, a 7Gi
//     limit, the superuser password in a second values file kept back.
//
// Run: node capstone-larkfield.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const d = new Diagram(800, 640);

// --- The image, built with Podman -----------------------------------------
const pm = d.panel({ x: 16, y: 16, w: 768, h: 130, role: 'engine', iconName: 'container', title: 'Podman: Larkfield\'s image', sub: 'built from ~/pentaho-image' });
const layer = d.box({ x: 32, y: 72, w: 340, h: 58, role: 'source', iconName: 'folder-plus', title: 'softwareOverride/5_larkfield', lines: ['a status page, after 2_ and 4_'] });
const img = d.box({ x: 428, y: 72, w: 340, h: 58, role: 'engine', iconName: 'package', title: 'larkfield/pentaho-server', lines: ['tag 11.0.0.3-312, from .env'] });
d.arrow({ x1: layer.r, y1: layer.cy, x2: img.x - 3, y2: img.cy, label: './build.sh' });

// --- Helm's inputs ---------------------------------------------------------
const vals = d.box({ x: 32, y: 196, w: 250, h: 76, role: 'tool', iconName: 'file-code', title: 'values-larkfield.yaml', lines: ['namespace, image,', 'the 7Gi limit'] });
const sec = d.box({ x: 298, y: 196, w: 250, h: 76, role: 'check', iconName: 'lock', title: 'secrets-larkfield.yaml', lines: ['the superuser password,', 'kept back'] });

// --- K3s -------------------------------------------------------------------
const k3 = d.panel({ x: 16, y: 316, w: 768, h: 220, role: 'join', iconName: 'boxes', title: 'K3s: release larkfield', sub: 'helm install larkfield ./pentaho -f ... -f ...' });
const ns = d.box({ x: 32, y: 372, w: 484, h: 58, role: 'join', iconName: 'layers', title: 'namespace larkfield', lines: ['postgres, pentaho-server (7Gi), volume claims'] });
const ctr = d.box({ x: 548, y: 372, w: 220, h: 58, role: 'join', iconName: 'package', title: 'containerd', lines: ['the imported image'] });
const ing = d.box({ x: 32, y: 462, w: 484, h: 58, role: 'browser', iconName: 'globe', title: 'Traefik ingress, port 80', lines: ['/pentaho/Login and /larkfield/ on localhost'] });
d.box({ x: 548, y: 462, w: 220, h: 58, role: 'join', iconName: 'history', title: 'namespace default', lines: ["the release's revisions"] });
d.arrow({ x1: ctr.x, y1: ctr.cy, x2: ns.r + 3, y2: ns.cy, label: 'runs' });
d.arrow({ x1: ns.cx, y1: ns.b, x2: ns.cx, y2: ing.y - 3, vertical: true });

d.arrow({ x1: 658, y1: pm.b, x2: 658, y2: k3.y - 3, vertical: true, label: 'import into K3s' });
d.arrow({ x1: vals.cx, y1: vals.b, x2: vals.cx, y2: k3.y - 3, vertical: true });
d.arrow({ x1: sec.cx, y1: sec.b, x2: sec.cx, y2: k3.y - 3, vertical: true });

// --- Hand-over ---------------------------------------------------------------
d.bar({ x: 16, y: 572, w: 768, h: 52, role: 'store', iconName: 'folder-check', title: '~/capstone/handover', line: 'values-larkfield.yaml, helm-status.txt, runbook.md: no password' });

d.write(import.meta.url);
