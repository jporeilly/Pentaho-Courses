# Course diagrams

The Embedding Pentaho Analytics course's diagrams are hand-laid SVG,
drawn with the shared kit every course uses,
[`scripts/diagram-kit.mjs`](../../../../scripts/diagram-kit.mjs): panels
with a colored title strip, same-size boxes with a Lucide icon in a white
disc, full-width bars, and arrows with their labels in white pills. Icons
come from the app's own `lucide-react` package, so they match the icons
in the guide. They name the course's own host page, ports, endpoints,
files and settings, and draw only what the lessons state.

* Each diagram is `<name>.svg.mjs`, ending in `d.write(import.meta.url)`.
  Run it from this folder, and it writes `<name>.svg` and renders
  `../images/<name>.png` at twice its size through headless Chrome or
  Edge:

  ```bash
  # Rebuild one diagram: writes two-sessions.svg and ../images/two-sessions.png.
  node two-sessions.svg.mjs
  ```

* The sign-on flow is a sequence diagram. [`sequence.mjs`](sequence.mjs)
  draws it with the kit's own parts: one panel per actor as a tall lane
  with a dashed lifeline, one kit arrow per numbered message, and a pill
  on a lifeline for a step an actor takes alone. It is a copy of the
  Integrating Authentication Mechanisms course's helper, kept here so the
  course stands on its own. It is a helper, not a diagram, so it has no
  `.svg` of its own.
* `report-url-anatomy` draws its five cards with the kit's `raw()`, in
  the kit's box style, because five icon-left boxes are too narrow for
  their text across an 800px figure.
* Each script's header comment lists the facts it draws, and the lessons
  they come from. Change a fact in a lesson, and change the diagram too.

Color by role: blue a tool you use (the host application, the host
page's own JavaScript calls, the query string the host sets), violet the
Pentaho Server and what it answers with, teal an identity provider
(shared single sign-on), green a store (the report file in the
repository), amber the browser and the host page in it (and the tags
naming the browser's rules), red a reject or a failure (the frame's
edge, a request with no Pentaho session, URL parameter authentication),
slate a supporting service (the host's server, the reverse proxy, a
server setting, the repository API), stone something not involved (a way
in that meets no browser rule), and white a result (the endpoint, which
decides what comes back). Keep one icon per thing across the diagrams:

| Icon | Stands for |
| --- | --- |
| `globe` | the browser |
| `globe-lock` | two origins kept apart by the browser |
| `app-window` | the host application and its page, or an iframe in it |
| `server` | the Pentaho Server, and a page or answer it sends |
| `server-cog` | the host application's server, a trusted host |
| `key-round` | an identity provider: shared single sign-on |
| `waypoints` | a reverse proxy |
| `triangle-alert` | URL parameter authentication |
| `log-in` | sign-on, in general |
| `file-cog` | a configuration file's settings (`security.properties`, the CORS files, framing) |
| `folder-tree` | the repository REST API, `/api/repos/` |
| `file-text` | a report in the repository, by its id |
| `file-output` | an endpoint (`generatedContent`, `viewer`) |
| `list-filter` | a query string: parameters and `output-target` |
| `braces` | the host's own JavaScript (`require`, `new`), and building a URL in it |
| `file-code` | `cde-embed.js` |
| `layout-dashboard` | a dashboard rendered into the host's `<div>` |
| `brick-wall` | the frame's edge, where the host stops |
| `frame` | the frame itself, which the host controls |

The PNG is twice the SVG's size, so a figure's `width` is the SVG's
width, capped at 800 (the reading column). Edit the `.svg.mjs`, run it,
and commit the script, the `.svg` and the `.png` together.

| Diagram | Page |
| --- | --- |
| `three-ways-in` | Embedding Options in Pentaho 11: the iframe, the `<div>` and the server-side call, each with the browser rules it meets |
| `report-url-anatomy` | Overview of Report URLs and Parameters: the server, `/api/repos/`, the encoded repository id, the endpoint and the query string |
| `frame-vs-page` | Overview of Embedded Analyzer and Dashboards: a Pentaho page in a frame beside a CDE dashboard rendered into the host's `<div>`, and the server setting each needs |
| `two-sessions` | Overview of Sign-On for Embedded Content: Browser, Host application and Pentaho Server, and what a request with and without a `JSESSIONID` gets |
| `sign-on-approaches` | Overview of Sign-On for Embedded Content: shared single sign-on, a reverse proxy, a trusted host and URL parameter authentication, from the one to prefer to the one to avoid |
