# Course diagrams

The Multi-tenant Analytics Specialty course's diagrams are hand-laid SVG,
drawn with the shared kit every course uses,
[`scripts/diagram-kit.mjs`](../../../../scripts/diagram-kit.mjs): panels
with a colored title strip, same-size boxes with a Lucide icon in a white
disc, full-width bars, and arrows with their labels in white pills. Icons
come from the app's own `lucide-react` package, so they match the icons
in the guide. They follow one tenant, EMEA, and its user `emea_analyst`
through the course's own roles, classes, parameters, folders and totals,
and draw only what the lessons state.

* Each diagram is `<name>.svg.mjs`, ending in `d.write(import.meta.url)`.
  Run it from this folder, and it writes `<name>.svg` and renders
  `../images/<name>.png` at twice its size through headless Chrome or
  Edge:

  ```bash
  # Rebuild one diagram: writes dsp-sequence.svg and ../images/dsp-sequence.png.
  node dsp-sequence.svg.mjs
  ```

* The Dynamic Schema Processor flow is a sequence diagram.
  [`sequence.mjs`](sequence.mjs) draws it with the kit's own parts: one
  panel per actor as a tall lane with a dashed lifeline, one kit arrow
  per message, and a pill on a lifeline for a step an actor takes alone.
  It is a copy of the Integrating Authentication Mechanisms course's
  helper, kept here so the course stands on its own. It is a helper, not
  a diagram, so it has no `.svg` of its own.
* Each script's header comment lists the facts it draws, and the lessons
  they come from. Change a fact in a lesson, and change the diagram too.
* The kit sizes a pill at 6.3px a character, a little narrow for quotes
  and capitals, so a pill holding `'%TENANT%'` pads it with spaces each
  side.

Color by role: blue a tool you use or a source the platform reads
(Analyzer, a tenant's user and the role that names the tenant), violet
an engine or a server (Mondrian, the Dynamic Schema Processor, the data
side of multi-tenancy), teal a join or a model (a metadata domain, a
table that carries the tenant filter), green a store or a write (the
repository's folders, the `SampleData` database, the isolated outcome
with both filters written), amber the browser or what a user sees in it
(a theme, Analyzer's Territory list), red a reject or a failure (a
filter placement that leaks, `NO_TENANT`), slate a supporting service or
definition (the analysis data source and its parameters, the listing
rule), stone something not involved (an unfiltered table, another
tenant's folders), and white a result (a grand total, the rule that ties
the three kinds together). Keep one icon per thing across the diagrams,
following the other courses' diagrams where they overlap:

| Icon | Stands for |
| --- | --- |
| `user` | a tenant's user (`emea_analyst`, `na_analyst`, `apac_analyst`) |
| `chart-column` | Analyzer, and what it shows on Territory |
| `cog` | Mondrian, and the cube it serves (`TenantSales`) |
| `code` | the Dynamic Schema Processor, `TenantSchemaProcessor` |
| `file-cog` | the analysis data source and its parameters (`SteelWheelsTenant`) |
| `shapes` | a metadata domain (`TenantOrders`) |
| `database` | the database (`SampleData`), and data multi-tenancy |
| `users` | `CUSTOMER_W_TER` |
| `table-2` | the fact table, `ORDERFACT` |
| `sigma` | a grand total |
| `folder` | a repository folder that inherits (`Public`, `Public > Tenants`) |
| `folder-lock` | a tenant folder that has stopped inheriting |
| `eye-off` | a folder a user cannot read, left out of the listing |
| `palette` | a theme (`tenantemea`), and user interface multi-tenancy |
| `monitor` | the User Console's choice of theme |
| `shield-check` | isolation, with all three kinds in place |
| `circle-check` | an isolated outcome |
| `circle-x` | a leak, or `NO_TENANT` |
| `layers` | a User Console page, with its style sheets stacked |
| `file-text` | an Interactive Report |
| `scale` | a rule the platform owner chooses |
| `server` | the Pentaho Server |
| `list-checks` | a test plan, and the capstone's hand-in folder |
| `id-card` | the `tenant` session variable |
| `key-round` | a role that names a tenant, and the role mapper that matches roles |
| `replace` | the schema text with `%TENANT%` replaced |
| `merge` | constraint formulas joined with `OR` |
| `list-filter` | a filter that lives in the model |
| `ban` | a refused user, or a schema that matches no rows |
| `archive` | a cached schema in Mondrian's pool |

The PNG is twice the SVG's size, so a figure's `width` is the SVG's
width, capped at 800 (the reading column). Edit the `.svg.mjs`, run it,
and commit the script, the `.svg` and the `.png` together.

| Diagram | Page |
| --- | --- |
| `three-kinds` | Multi-tenancy Patterns in Pentaho, section 1: one user's tenant role feeding data (the cube's DSP, the domain's constraints), content (folder ACLs) and the user interface (a theme), and isolation only with all three |
| `filter-placement` | Overview of Row-level Isolation, section 1: the filter on `CUSTOMER_W_TER` only, on `ORDERFACT` only, and on both, with what an EMEA analyst sees and the grand total of each |
| `dsp-sequence` | Overview of Row-level Isolation, section 2: Analyzer, the data source, Mondrian and `TenantSchemaProcessor`, through the five steps from `'%TENANT%'` to one cached schema per tenant |
| `tenant-folders` | Overview of Content and Access, section 1, again in Folders, Roles and Permissions per Tenant, part 4: `Public`, `Public > Tenants` and the three tenant folders with their ACLs, and the one folder each tenant user finds |
| `theme-assembly` | Overview of Content and Access, section 4: the common-ui and mantle `themes.xml` entries for `tenantemea`, the server's list built at start-up, the order that picks a page's theme, the page with `tenant.css` last, and the mantle `display-name` mistake; again in Tenant Branding, part 3 |
| `two-tenant-rules` | Governing Shared Models, section 3: `two_tenants` through the processor (`NO_TENANT`, no rows, T11) and the domain's constraints (`OR`, EMEA and NA, T12), and the one rule the owner writes down; again in Prove Isolation with Test Users, part 3 |
| `tenant-resolution` | A Dynamic Schema Processor per Tenant, part 2: the session variable, then the `Tenant` roles, `clean`, `NO_TENANT`, and what four of the course's users get |
| `schema-pool` | A Dynamic Schema Processor per Tenant, part 5: one file, one processed text per tenant, Mondrian's pool keyed by checksum, and what happens without `UseContentChecksum` |
| `constraint-resolution` | Metadata Security Constraints by Tenant, part 3: three users against the four constraint entries: one match, two joined with `OR`, none |
| `role-mapper` | Prove Isolation with Test Users, part 5: the sample schema without roles (T13 fails) and with an Administrator role through the One-to-One role mapper (T13 passes) |
| `change-control` | Governing Shared Models, section 4: a publish replaces the parameters; skipping the checks leaves every report empty, and the platform owner's steps 2 to 4 |
| `capstone-three-tenants` | The capstone: three partners on the shared cube, domain and folders, the data, the edge-case users and the hand-in folder |
