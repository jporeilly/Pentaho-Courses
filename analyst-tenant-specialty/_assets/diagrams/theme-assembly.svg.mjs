// Overview of Content and Access, section 4 (Themes), and Tenant
// Branding: how one tenant theme, tenantemea, reaches a User Console
// page. Two themes.xml entries, the server's list of themes, the choice
// of theme for the page, and the page with tenant.css last on top of
// Ruby; underneath, the one mistake that breaks it.
//
// Facts it encodes:
//   - Lesson 06, "Themes": a theme is a set of style sheets every page
//     loads; the system-wide part is common-ui/resources/themes/<theme>,
//     the User Console's own part mantle/themes/<theme>, and a
//     themes.xml in each place lists them. The order of choice: a
//     theme= parameter on the URL, for that page only; the
//     pentaho-user-theme session variable; the user's View > Themes
//     choice, stored on the server as the user's own setting; the
//     default theme, Ruby.
//   - Lesson 08, parts 2 and 3: the common-ui entry is the Ruby entry
//     renamed, display-name="EMEA", with ../base.css, globalRuby.css,
//     bootstrap/css/bootstrap-namespaced.css and tenant.css last; the
//     mantle entry has no display-name and one file, mantleTenantemea.css.
//   - Lesson 08, "Under the hood": the server reads every themes.xml at
//     start-up and builds one list; a page gets the active theme's
//     system-wide files first, then the local ones. It files a theme
//     under its display-name when it has one, so a mantle entry with
//     display-name="EMEA" is filed where the console never looks, and
//     the page loads without mantleTenantemea.css.
//   - Lesson 08, part 4: tenantemea gives a blue header with
//     "Steel Wheels Analytics - EMEA".
//
// Run from this folder:   node theme-assembly.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const W = 800;
const d = new Diagram(W, 520);

// The two themes.xml entries: amber, as a theme is in the course's
// other diagrams.
const cui = d.box({ x: 16, y: 16, w: 376, h: 96, role: 'browser', iconName: 'palette', title: 'common-ui themes.xml: tenantemea',
  lines: ['display-name="EMEA", what View > Themes lists', '../base.css, globalRuby.css,', 'bootstrap-namespaced.css, then tenant.css'] });
const man = d.box({ x: 408, y: 16, w: 376, h: 96, role: 'browser', iconName: 'palette', title: 'mantle themes.xml: tenantemea',
  lines: ['no display-name, like Ruby\'s own entry', 'one file: mantleTenantemea.css'] });

// The server's list, built once at start-up: violet, an engine.
const srv = d.box({ x: 16, y: 176, w: 376, h: 76, role: 'server', iconName: 'server', title: 'Pentaho Server, at start-up',
  lines: ['reads every themes.xml into one list,', 'each theme filed under its name'] });
// The choice for a page: slate, with the User Console's monitor icon.
const pick = d.box({ x: 408, y: 176, w: 376, h: 76, role: 'support', iconName: 'monitor', title: 'Which theme this page gets',
  lines: ['theme= on the URL, then the session,', 'then View > Themes, then Ruby'] });

d.arrow({ x1: cui.cx, y1: cui.b, x2: srv.cx - 60, y2: srv.y - 2, vertical: true });
d.arrow({ x1: man.cx, y1: man.b, x2: srv.cx + 60, y2: srv.y - 2, vertical: true, label: 'read at start-up only', ly: (man.b + srv.y) / 2 });

// The page: amber, what the user sees, with the style sheets stacked.
const page = d.box({ x: 116, y: 316, w: 568, h: 92, role: 'browser', iconName: 'layers', title: 'A User Console page in tenantemea',
  lines: ['system-wide files first, then the mantle file,', 'tenant.css last, on top of Ruby:', 'a blue header, "Steel Wheels Analytics - EMEA"'] });
d.arrow({ x1: srv.cx, y1: srv.b, x2: page.cx - 120, y2: page.y - 2, vertical: true, label: 'the theme\'s files' });
d.arrow({ x1: pick.cx, y1: pick.b, x2: page.cx + 120, y2: page.y - 2, vertical: true, label: 'tenantemea' });

// The mistake: red.
const BY = page.b + 28;
d.bar({ x: 16, y: BY, w: W - 32, h: 62, role: 'reject', iconName: 'circle-x', title: 'A mantle entry with display-name="EMEA" is filed as EMEA',
  line: 'the console asks for tenantemea, never loads mantleTenantemea.css, and the header falls apart' });

d.h = BY + 62 + 16;
d.write(import.meta.url);
