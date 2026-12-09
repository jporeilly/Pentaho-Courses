# Embedding Options in Pentaho 11

<div class="pcm-intro">

Every piece of content on a Pentaho Server has an address. Embedding is the craft of putting that address inside another application's page, with the right parameters, a signed-in user, and a look that matches. This page lays out the three ways content gets in, the URLs behind each, and the questions every one of them raises, so the rest of the course can take them one at a time.

</div>

**What You'll Learn**

* **Three ways in** - a URL in an iframe, a dashboard rendered into the host page, and a server-side call that fetches a file.
* **The URL shapes** - the repository path written with colons, and the endpoints reports, Analyzer views and dashboards answer on.
* **What every approach needs** - a signed-in user, and a browser that agrees to let two origins work together.
* **Choosing an approach** - which one fits a read-only report, an interactive analysis, a branded dashboard or a nightly PDF.

:::: tabs

### 1. Three Ways In

> **Note:**
>
> #### **Three Ways In**
>
> The host application is the web application your users already work in: a customer portal, an intranet, a line-of-business tool. It reaches Pentaho content in one of three ways.

| Way in | How it works | Used for | Taught in |
| ------ | ------------ | -------- | --------- |
| **An iframe** | The host page sets an `<iframe>`'s `src` to a Pentaho URL. The Pentaho Server renders the page inside the frame | Reports, Analyzer views, Interactive Reports, whole CDE dashboards | Embedding Reports; Embed an Analyzer View |
| **Rendered into the page** | The host page loads Pentaho's RequireJS set-up, asks for a CDE dashboard as a JavaScript class, and renders it into one of its own `<div>` elements | CDE dashboards built with RequireJS support | Embed a CTools Dashboard |
| **A server-side call** | The host application's server calls a Pentaho URL and passes the result on: a PDF to download, a CSV to process | Exports, attachments, scheduled documents | Output Formats and Rendering |

<div align="center">
<figure>
<img src="../_assets/images/three-ways-in.png" alt="The three ways in. From the host page on localhost:8000 in the browser: an iframe gets a Pentaho page rendered in the frame, meeting the framing and cookie rules; a div filled through cde-embed.js and the dash! loader gets a dashboard class from getDashboard, meeting the CORS and cookie rules. From the host application's server, a server-side call gets a PDF or CSV file and meets no browser rule. Underneath: localhost:8000 and localhost:8080 are two origins." width="800">
<figcaption>Three ways in: two through the browser, each meeting its own browser rules, and one from the host's server, with no browser involved</figcaption>
</figure>
</div>

Read the diagram row by row. The first two ways start in the browser, on the host page served from `localhost:8000`: the iframe asks the Pentaho Server for a whole page, and the `<div>` asks it for a dashboard class that the host page draws itself. Each crossing carries a tag naming the browser rules it has to satisfy, because the host page and the Pentaho Server are two origins. The third way starts on the host application's server instead, with no browser and no user session, so none of the browser's rules apply to it.

An iframe keeps Pentaho's page and the host's page apart: each has its own styles, scripts and origin, which is safe and robust but limits how far the host can restyle or resize what is inside. Rendering into the page removes that wall, which is what makes a dashboard look native, and is also why it needs the server's cross-origin settings.

Pentaho also offers a Java software development kit (SDK) for running the reporting engine inside a Java application, with no Pentaho Server at all. This course does not use it: everything here embeds content from a running server.

### 2. The URL Shapes

> **Note:**
>
> #### **The URL Shapes**
>
> The Pentaho Server's REST API addresses a repository file by its path, with every `/` written as `:`. The endpoint after the path says what you want back.

The report `/public/Embed/embed-inventory.prpt` has the id `:public:Embed:embed-inventory.prpt`, which a URL carries encoded as `%3Apublic%3AEmbed%3Aembed-inventory.prpt`:

```text
http://localhost:8080/pentaho/api/repos/%3Apublic%3AEmbed%3Aembed-inventory.prpt/generatedContent
```

| Content | Endpoint | What comes back |
| ------- | -------- | --------------- |
| Report (`.prpt`) | `/generatedContent?<parameters>` | The report's output only, in the format `output-target` names |
| Report (`.prpt`) | `/viewer?<parameters>` | The report viewer: the prompt panel and the report |
| Analyzer view (`.xanalyzer`) | `/viewer` | The view, with limited interaction and no editing |
| Analyzer view (`.xanalyzer`) | `/editor` | The full Analyzer user interface |
| Analyzer view (`.xanalyzer`) | `/service/export?format=PDF` | The view exported as a PDF, CSV or Excel file |
| Interactive Report (`.prpti`) | `/prpti.view` | The report, read-only |
| CDE dashboard (`.wcdf`) | `/generatedContent` | The whole dashboard as a page |

A new Analyzer view on a cube has an address of its own, with the schema and cube as parameters:

```text
http://localhost:8080/pentaho/api/repos/xanalyzer/editor?catalog=SteelWheels&cube=SteelWheelsSales
```

A CDE dashboard opens on its own at its `generatedContent` address, the same endpoint a report uses: on the lab server, `http://localhost:8080/pentaho/api/repos/%3Apublic%3AEmbed%3Aembed-sales.wcdf/generatedContent` answers with the dashboard's whole page. [Embed a CTools Dashboard](../08-embed-a-ctools-dashboard/guide.md) shows why a host page usually renders the dashboard into its own page instead.

<div class="pcm-embed-card" data-href="https://docs.pentaho.com/pdia-admin/embed-and-extend-pentaho-functionality-cp/embed-pentaho-server-functionality-into-web-applications" data-title="Embed Pentaho Server functionality into web applications"></div>

### 3. What Every Approach Needs

> **Note:**
>
> #### **What Every Approach Needs**
>
> Whatever way content gets in, two questions come with it: who is the user, and will the browser let the two applications work together. Both get a module of their own later; here is their shape.

**A signed-in user.** Every URL above runs as a Pentaho user, with that user's permissions on the file and the data. A browser that has no Pentaho session gets `HTTP Status 401 – Unauthorized`, or the login page, instead of the report. How the host application's user becomes a Pentaho user, without a second login and without putting a password where it can leak, is the subject of [Overview of Sign-On for Embedded Content](../09-overview-of-sign-on-for-embedded-content/guide.md).

**Two origins.** An origin is a scheme, host and port: `http://localhost:8000` and `http://localhost:8080` are two origins, even on one machine. Browsers keep origins apart by default, and three rules decide how far they let a host page reach into Pentaho:

| Rule | What it governs | Where it bites |
| ---- | --------------- | -------------- |
| Framing (`X-Frame-Options`, `Content-Security-Policy: frame-ancestors`) | Whether a Pentaho page may appear in another origin's iframe | Every iframe |
| Cross-origin resource sharing (CORS) | Whether the host page's JavaScript may read a response from the Pentaho Server | A dashboard rendered into the page; any `fetch` call |
| Cookies (`SameSite`, third-party cookie blocking) | Whether the browser sends the Pentaho session cookie on a request the host page makes | Every approach that runs in the browser, once the two sit on different sites |

**A matching look.** An iframe's content is styled by Pentaho, not by the host; a dashboard rendered into the page takes the host's CSS. [Style Embedded Content to Match](../11-style-embedded-content-to-match/guide.md) works through both.

### 4. Choosing an Approach

> **Note:**
>
> #### **Choosing an Approach**
>
> Start from what the user does with the content, not from the tool that built it.

| The user wants to | Reach for | Why |
| ----------------- | --------- | --- |
| Read a fixed report, with values the host chooses | A report's `generatedContent` in an iframe | The host sets every parameter; Pentaho's prompt panel never shows |
| Pick a report's parameters themselves | A report's `viewer` in an iframe | Pentaho's prompt panel does the validation and the lists |
| Download the report as a file | A link to `generatedContent` with `output-target=pageable/pdf` | The browser handles the file; nothing to frame |
| Explore a cube: drill, pivot, filter | An Analyzer view's `viewer` or `editor` in an iframe | Analyzer's own interface, inside the host |
| See a branded dashboard that reacts to the host's controls | A CDE dashboard rendered into the page | It shares the host's page, styles and events |
| Receive a document by email or in another system | A server-side call, or a Pentaho schedule | No browser and no user session involved |

The capstone, [Capstone: Analytics Inside a Customer Portal](../12-capstone-analytics-inside-a-customer-portal/guide.md), uses four of these on one page.

::::

---

> **Tip:** Next, the report URL in detail: its path, its parameters and its output formats: [Overview of Report URLs and Parameters](../03-overview-of-report-urls-and-parameters/guide.md).
