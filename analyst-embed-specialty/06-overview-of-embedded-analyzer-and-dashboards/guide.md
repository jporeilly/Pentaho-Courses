# Overview of Embedded Analyzer and Dashboards

<div class="pcm-intro">

Reports are read; Analyzer views and dashboards are used. A user drills, filters and clicks, and expects the host application's own controls to steer what they see. This module embeds both: an Analyzer view in a frame, driven by its URL, and a CDE dashboard rendered straight into the host page, driven by its parameters. The two take different paths into the page, and the difference decides what the host can do with them.

</div>

**What You'll Learn**

* **Analyzer in a frame** - the viewer and editor endpoints, filters that take a parameter from the URL, and exports.
* **CDE dashboards, two ways** - the whole dashboard in a frame, or a RequireJS dashboard rendered into a host `<div>`.
* **Driving a dashboard from the host** - parameters, `fireChange`, and one dashboard class with several instances.
* **The cross-origin settings** - the two lines an administrator adds before a host page on another origin can render a dashboard.

:::: tabs

### 1. Analyzer in a Frame

> **Note:**
>
> #### **Analyzer in a Frame**
>
> An Analyzer view is a `.xanalyzer` file in the repository. Like a report, it answers on its repository id, and the endpoint decides how much of Analyzer the user gets.

| URL after `/api/repos/<id>` | What the user gets |
| --------------------------- | ------------------ |
| `/viewer` | The view, with limited interaction; the user cannot change or save it |
| `/editor` | The full Analyzer interface: the field list, the layout panel, filters, saving |
| `/service/export?format=PDF` | The view exported on the server, as a PDF; `format=CSV` gives CSV |

A **filter** in the view becomes a parameter when it has a **Parameter Name**, as in the BA Practitioner course's prompts. The URL then sets its value by that name, repeated for several values, and with `_START` and `_END` for a range:

```text
.../service/export?TERRITORY=NA&TERRITORY=EMEA&format=PDF
.../service/export?YEAR_START=2004&YEAR_END=2005&format=CSV
```

The Pentaho documentation describes these arguments for the export service. [Embed an Analyzer View](../07-embed-an-analyzer-view/guide.md) checks how the viewer and editor take them in Pentaho 11.

The editor endpoint also creates a new view on a cube, `xanalyzer/editor?catalog=SteelWheels&cube=SteelWheelsSales`, which is how a host application offers "start a new analysis" without the User Console around it. Analyzer also has a JavaScript API that a page on the same origin can call inside the frame; the Pentaho SDK's integration examples show it. This course stays with URLs, which work across origins.

<div class="pcm-embed-card" data-href="https://docs.pentaho.com/pba/pentaho-analyzer-cp/advanced-topics/export-an-analyzer-report-through-a-url-cp" data-title="Export an Analyzer report through a URL"></div>

### 2. CDE Dashboards, Two Ways

> **Note:**
>
> #### **CDE Dashboards, Two Ways**
>
> A CDE dashboard is a `.wcdf` file with its `.cdfde` and `.cda` beside it, as the CTools course showed. It reaches a host page as a whole page in a frame, or as a JavaScript class the host page renders itself.

| | In a frame | Rendered into the page |
| - | ---------- | ---------------------- |
| How | An iframe whose `src` is the dashboard's URL | The host loads `cde-embed.js` from the Pentaho Server, then `require`s the dashboard |
| Dashboard setting | Any | **RequireJS Support** selected in the dashboard's **Settings** |
| Host's CSS reaches it | No | Yes: the dashboard is part of the host page |
| Host's JavaScript reaches it | No, across origins | Yes: the host holds the dashboard object |
| Server settings | Framing allowed | Cross-origin requests (CORS) allowed for the host's origin |

<div align="center">
<figure>
<img src="../_assets/images/frame-vs-page.png" alt="Side by side. In a frame: host CSS and JavaScript stop at the frame's edge, where contentDocument is null; behind it is a Pentaho page with its own styles, scripts and origin; the host controls only the frame; the server must allow framing. Rendered into the page: the host loads cde-embed.js, calls require with the dash! loader, getDashboard answers with a class, new SalesDash makes an instance, render draws it into the div; the server must allow CORS." width="800">
<figcaption>In a frame, the host stops at the frame's edge; rendered into the page, the dashboard is part of the host page</figcaption>
</figure>
</div>

Read each side top to bottom. On the left, the host page's styles and scripts reach the frame's edge and stop there: the Pentaho page behind it is a separate document from another origin, so all the host can change is the frame itself, and the server only has to allow framing. On the right, every step runs in the host page: it loads `cde-embed.js`, asks for the dashboard with `require`, gets a class back from `getDashboard`, makes an instance and renders it into its own `<div>`. Because those are JavaScript requests from `localhost:8000` that read answers from `localhost:8080`, the server has to allow cross-origin requests for the host's origin, in the four files listed under **The Cross-Origin Settings**.

Rendering into the page is three lines of the host's own JavaScript, once `cde-embed.js` is loaded:

```javascript
require(["dash!/public/Embed/embed-sales.wcdf"], function (SalesDash) {
  new SalesDash("salesDash").render();
});
```

`cde-embed.js`, at `/pentaho/plugin/pentaho-cdf-dd/api/renderer/cde-embed.js`, holds the RequireJS configuration for CDF, CDE and their libraries. The `dash!` loader asks the CDE endpoint `/pentaho/plugin/pentaho-cdf-dd/api/renderer/getDashboard?path=...` for the dashboard, which comes back as a RequireJS module: a class. Each `new` makes an instance bound to one element of the host page, so one dashboard can appear twice, with different parameters.

### 3. Driving a Dashboard From the Host

> **Note:**
>
> #### **Driving a Dashboard From the Host**
>
> The dashboard instance is a CDF dashboard object, with the same parameter methods the CTools course used inside dashboards. The host page calls them from its own events.

| Call | What it does |
| ---- | ------------ |
| `dashboard.setParameter("productLine", "Ships")` | Sets the parameter's value; nothing redraws |
| `dashboard.fireChange("productLine", "Ships")` | Sets the value and updates every component that lists `productLine` in its **Listeners** |
| `dashboard.getParameterValue("productLine")` | Reads the current value back |

So a host drop-down that drives a chart is one event handler: `select.addEventListener("change", e => dashboard.fireChange("productLine", e.target.value))`. The dashboard must declare the parameter, its query must use it, and the chart must listen to it: the same three links as inside CDE.

Parameter values set by the host are as visible and changeable as URL parameters: a user with the browser's developer tools can call `fireChange` with any value. The data's security still belongs on the server.

### 4. The Cross-Origin Settings

> **Note:**
>
> #### **The Cross-Origin Settings**
>
> A dashboard rendered into a host page on another origin loads its definition, its scripts and its data with JavaScript requests to the Pentaho Server. The browser lets the host page read those answers only if the server says the host's origin may. In Pentaho 11, one file says so for CDE, CDF and CDA alike: `pentaho-solutions/system/pentaho.xml`, with two lines inside `<pentaho-system>`.

| Setting | Value |
| ------- | ----- |
| `<cors-requests-allowed>` | `true` |
| `<cors-requests-allowed-domains>` | the host's origin, such as `http://localhost:8000` |

The plugins' own `settings.xml` files (`pentaho-cdf`, `pentaho-cdf-dd`, `cda`) carry older cross-domain settings, which some documentation still lists. [Embed a CTools Dashboard](../08-embed-a-ctools-dashboard/guide.md) renders a dashboard into a host page with `pentaho.xml` alone.

The server reads the file when it starts. List the exact origins, scheme and port included, such as `http://localhost:8000`, never a wildcard: every origin on the list can make the signed-in user's browser fetch Pentaho data and read the answer.

<div class="pcm-embed-card" data-href="https://docs.pentaho.com/pba-ctools/cde-advanced-solutions/embedding-dashboards-built-with-requirejs" data-title="Embedding dashboards built with RequireJS"></div>

::::

---

> **Tip:** Next, you build an Analyzer view with a parameterized filter and put it in a host page: [Embed an Analyzer View](../07-embed-an-analyzer-view/guide.md).
