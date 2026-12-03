// Database Variants: what a swap of the repository database touches.
//
// Facts it draws, and where each comes from:
//   - Changes with the database, all outside the image: the database
//     service in compose.yaml (image, port, how it runs the setup
//     scripts), the five repository scripts in the database's SQL, the
//     JDBC driver in softwareOverride/1_drivers/tomcat/lib/ (the archive
//     carries only PostgreSQL's), and the connections in 2_repository:
//     context.xml, Jackrabbit's repository.xml, the Quartz and Hibernate
//     settings (06-compose-variants; Pentaho's pentaho-server-mysql,
//     -sqlserver and -oracle projects).
//   - Stays the same: the image build, the entrypoint that copies the
//     softwareOverride passes over the server in name order, the
//     server's health check on /pentaho/Login, and the Compose and
//     Kubernetes workflow (06-compose-variants; 02, 04).
//
// Run: node db-variants.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const d = new Diagram(800, 380);
const BW = 336, BH = 64;

const ch = d.panel({ x: 16, y: 16, w: 368, h: 348, role: 'store', iconName: 'database', title: 'Changes with the database', sub: 'files in the project folder' });
const c = [
  { iconName: 'container', title: 'Database service', lines: ['image, port, setup on first start'] },
  { iconName: 'file-code', title: 'Repository scripts', lines: ['the same five, in its own SQL'] },
  { iconName: 'plug', title: 'JDBC driver', lines: ['softwareOverride/1_drivers'] },
  { iconName: 'cable', title: 'Connections', lines: ['softwareOverride/2_repository'] },
].map((o, i) => d.box({ x: 32, y: 72 + i * 72, w: BW, h: BH, role: 'store', ...o }));

const st = d.panel({ x: 416, y: 16, w: 368, h: 348, role: 'engine', iconName: 'package', title: 'Stays the same', sub: 'one image for every database' });
const s = [
  { iconName: 'hammer', title: 'Image build', lines: ['the Containerfile, two stages'] },
  { iconName: 'layers', title: 'Entrypoint', lines: ['lays the passes over the server'] },
  { iconName: 'activity', title: 'Server health check', lines: ['curl /pentaho/Login'] },
  { iconName: 'ship-wheel', title: 'Compose and K3s workflow', lines: ['the same commands'] },
].map((o, i) => d.box({ x: 432, y: 72 + i * 72, w: BW, h: BH, role: 'engine', ...o }));

d.write(import.meta.url);
