# Embed a CTools Dashboard

> **Warning:**
>
> #### Workshop - Embed a CTools Dashboard
>
> Build a small CDE dashboard with RequireJS support and a `productLine` parameter, allow the host application's origin on the Pentaho Server, and render the dashboard into the host page itself, with no iframe. Then a drop-down that belongs to the host page drives the dashboard's chart.
>
> **What you'll do**
>
> * Build a RequireJS CDE dashboard with one chart on the SteelWheelsSales cube.
> * Give its query a `productLine` parameter that the chart listens to.
> * Allow `http://localhost:8000` in the Pentaho Server's CORS setting.
> * Render the dashboard into a host `<div>` with `cde-embed.js` and the `dash!` loader.
> * Drive the chart from the host page's own picker with `fireChange`.
>
> **Prerequisites:** [Overview of Embedded Analyzer and Dashboards](../06-overview-of-embedded-analyzer-and-dashboards/guide.md); the CTools course's My First Dashboard and Carrier Dashboard workshops, or the same CDE skills; **Public > Embed** from [Embed a Report with Parameters](../04-embed-a-report-with-parameters/guide.md).
>
> **Estimated time:** 45 minutes

---

> **Note:**
>
> #### Embed a CTools Dashboard
>
> The dashboard is deliberately small: one chart and one parameter. Everything this workshop teaches is in how it reaches the host page, and that works the same for a dashboard of any size.

:::: tabs

### 1. Build the Dashboard

1. In Google Chrome, sign in to the User Console as `admin`. You build and save the dashboard as `admin`, who can edit files in **Public**.

<button data-launch="puc">Log into Pentaho User Console</button>

2. Select **File > New > CDE Dashboard**.

<div align="center">
<figure>
<img src="../_assets/images/l08-file-new.png" alt="The User Console with the File menu open on New, and the submenu listing CDE Dashboard, Analysis Report, Interactive Report, Pipeline Designer, Dashboard and Data Source" width="800">
<figcaption>File > New > CDE Dashboard</figcaption>
</figure>
</div>

CDE opens in a **New CDE Dashboard** tab, on an empty **Layout Structure**:

<div align="center">
<figure>
<img src="../_assets/images/l08-cde-new.png" alt="A New CDE Dashboard tab: the CDE toolbar with New, Save, Save as, Reload and Settings, the title New Dashboard, and an empty Layout Structure with its toolbar of icons and an empty Properties table" width="800">
<figcaption>A new, empty CDE dashboard</figcaption>
</figure>
</div>

3. In the **Layout Structure** toolbar, select the **Apply Template** icon, the second icon from the left. In **Apply Template**, select **2 Columns Template** and select **Ok**. When CDE asks whether you are sure, select **Ok**.

<div align="center">
<figure>
<img src="../_assets/images/l08-apply-template.png" alt="The Apply Template dialog with six templates: Empty Sample, 2 Columns Template (selected), 3 Columns Template, 4 Columns Template, Filter Template and Filter 2 Cols Template, and Ok and Cancel" width="800">
<figcaption>Apply Template: 2 Columns Template</figcaption>
</figure>
</div>

The layout now has five rows: **Header**, **Spacer**, **Body**, **Small_Space** and **Footer**.

<div align="center">
<figure>
<img src="../_assets/images/l08-template-applied.png" alt="Layout Structure listing five rows named Header, Spacer, Body, Small_Space and Footer" width="800">
<figcaption>The template's five rows</figcaption>
</figure>
</div>

4. Expand **Body**. It holds two columns, **Panel_1** on the left and **Panel_2** on the right. The chart goes in **Panel_2**.

<div align="center">
<figure>
<img src="../_assets/images/l08-body-panels.png" alt="The Body row selected and expanded, showing two Column entries named Panel_1 and Panel_2, with the row's properties on the right" width="800">
<figcaption>Body holds Panel_1 and Panel_2</figcaption>
</figure>
</div>

5. On the CDE toolbar, select **Settings**. Set **Title** to `Embed Sales`. **RequireJS Support** is already selected and **Dashboard Type** is `bootstrap`; leave both. Select **Ok**.

<div align="center">
<figure>
<img src="../_assets/images/l08-settings.png" alt="The Settings dialog: Title Embed Sales, Author, Description, Style Select, Dashboard Type bootstrap, and RequireJS Support ticked" width="800">
<figcaption>Settings: the title, with RequireJS Support ticked</figcaption>
</figure>
</div>

6. Select **Save as...**. In **Save as**, set these values and select **Ok**:

| Setting | Value |
| --- | --- |
| **Choose Format** | **Dashboard** |
| **Choose Folder** | public > Embed |
| **File Name** | `embed-sales` |
| **Title** | `Embed Sales` |

<div align="center">
<figure>
<img src="../_assets/images/l08-save-as.png" alt="The Save as dialog: Dashboard chosen as the format, the Embed folder under public highlighted, File Name embed-sales and Title Embed Sales" width="800">
<figcaption>Save as embed-sales in public > Embed</figcaption>
</figure>
</div>

> **Success:** Checkpoint: the CDE title bar reads **Embed Sales**, and **Browse Files** shows **Embed Sales** in **Public > Embed**.

> **Under the hood:**
>
> #### RequireJS Support decides whether a dashboard can be embedded
>
> A dashboard saved with **RequireJS Support** is generated as a RequireJS module: a JavaScript class that any page can load and create. The saved `embed-sales.wcdf` records it as `<require>true</require>`. A dashboard without it is generated as a whole HTML page, which a host can only show in an iframe.
>
> **Why it matters:** this one setting is what lets part 4 put the dashboard in the host page itself. An older dashboard saved without it has to be opened, given RequireJS Support and saved again before it can be embedded this way.

### 2. A Chart With a Parameter

1. Select the **Datasources Panel**, the third icon at the top right. In the list on the left, expand **Wizards** and select **OLAP Chart Wizard**.
2. In **OLAP Wizard**, set **Catalog** to `SteelWheels`, **Cube** to `SteelWheelsSales`, **Name** to `Territory_Sales`, **Html Object** to `Panel_2` and **Chart Type** to `Pie Chart`.
3. Under **Dimensions**, expand **Markets** and drag **Territory** to **Rows**. Under **Measures**, drag **Sales** to **Columns**. The preview draws a pie of the four territories. Select **Ok**.

<div align="center">
<figure>
<img src="../_assets/images/l08-olap-wizard.png" alt="The OLAP Wizard: Catalog SteelWheels, Cube SteelWheelsSales, Name Territory_Sales, Html Object Panel_2, Chart Type Pie Chart, Territory in Rows and Sales in Columns, and a preview pie of APAC, EMEA, Japan and NA" width="800">
<figcaption>The OLAP Chart Wizard, with its preview pie</figcaption>
</figure>
</div>

The wizard adds a data source, **Territory_SalesQuery**, and a chart that reads it, **Territory_SalesChart**.

4. Select the **Components Panel**, the second icon at the top right. In the list on the left, expand **Parameters** and select **Simple Parameter**. Set **Name** to `productLine` and **Property value** to `Classic Cars`.

<div align="center">
<figure>
<img src="../_assets/images/l08-parameter.png" alt="The Components panel with a Simple Parameter selected under a Parameters group, and its properties Name productLine and Property value Classic Cars" width="800">
<figcaption>The dashboard parameter productLine</figcaption>
</figure>
</div>

5. Select the **Datasources Panel** and select **Territory_SalesQuery**. Select the **...** button in the **Query** value. In **Sql Editor**, replace the query with this one and select **Ok**:

```text
SELECT NON EMPTY {[Measures].[Sales]} ON COLUMNS,
       NON EMPTY [Markets].[Territory].Members ON ROWS
FROM [SteelWheelsSales]
WHERE [Product].[${productLine}]
```

<div align="center">
<figure>
<img src="../_assets/images/l08-mdx-editor.png" alt="The Sql Editor dialog with Functions and Parameters on the left and the four-line MDX query ending WHERE [Product].[${productLine}]" width="800">
<figcaption>The query, filtered by ${productLine}</figcaption>
</figure>
</div>

6. Click in the **Parameters** value. **Parameters** opens with one row ready. Set its **Name** to `productLine` and its **Value** to `Classic Cars`, leave **Type** as `String`, and select **Ok**.

<div align="center">
<figure>
<img src="../_assets/images/l08-query-params.png" alt="The data source's Parameters dialog with one row: Name productLine, Value Classic Cars, Type String" width="800">
<figcaption>The data source's own productLine parameter</figcaption>
</figure>
</div>

7. Select the **Components Panel**, expand **Charts**, and select **Territory_SalesChart**. Click in the **Parameters** value, select **Add**, set **Arg** to `productLine`, type `productLine` in **Value** and pick it from the list, and select **Ok**.

<div align="center">
<figure>
<img src="../_assets/images/l08-chart-params.png" alt="The chart's Parameters dialog with one row: Arg productLine and Value productLine" width="800">
<figcaption>The chart passes productLine to its data source</figcaption>
</figure>
</div>

8. Click in the **Listeners** value, select the drop-down arrow, tick `productLine`, and select **OK**.

<div align="center">
<figure>
<img src="../_assets/images/l08-chart-wired.png" alt="Territory_SalesChart selected, with Listeners [&quot;productLine&quot;] highlighted, Parameters [[&quot;productLine&quot;,&quot;pro...]], Datasource Territory_SalesQuery and HtmlObject Panel_2" width="800">
<figcaption>The chart's Listeners and Parameters set</figcaption>
</figure>
</div>

9. Still on **Territory_SalesChart**, click in the **HtmlObject** value. Delete it, type `Panel`, and pick **Panel_2** from the list.

<div align="center">
<figure>
<img src="../_assets/images/l08-htmlobject.png" alt="The HtmlObject value being edited, Panel typed in it, and a list offering Panel_1 and Panel_2" width="800">
<figcaption>Pick Panel_2 from the list, even though it already says Panel_2</figcaption>
</figure>
</div>

It looks the same, but the wizard stored the plain text `Panel_2` and the list stores a reference to the layout's `Panel_2`. Part 4 shows why the difference matters.

10. Select **Save**, then **Preview your Dashboard**, the last icon at the top right.

<div align="center">
<figure>
<img src="../_assets/images/l08-preview.png" alt="The dashboard preview: a blue header reading Dashboard generated with CDE, an empty left panel, a pie of APAC, EMEA, Japan and NA in the right panel titled Territory_Sales, and a footer" width="800">
<figcaption>The preview: Classic Cars sales by territory in Panel_2</figcaption>
</figure>
</div>

> **Success:** Checkpoint: the template's blue header **Dashboard generated with CDE**, an empty left panel, and in the right-hand panel a pie of Classic Cars sales with four slices: `APAC`, `EMEA`, `Japan` and `NA`. EMEA is the largest slice (2,091,601) and Japan the smallest (181,601).

11. Close the preview.

> **Under the hood:**
>
> #### Three names join the host's value to the chart
>
> The dashboard parameter `productLine` holds the value. The chart's **Parameters** pass it to the data source under the name `productLine`, and the data source's own `productLine` parameter replaces `${productLine}` in the MDX before CDA sends it to Mondrian. **Listeners** makes the chart redraw when the dashboard parameter changes. A host page that changes the dashboard parameter starts that whole chain.
>
> **Why it matters:** a host page never touches queries or charts. It sets one named value, and the dashboard's own wiring does the rest, as it does for a CDE selector.

### 3. Allow the Host's Origin

The host page runs at `http://localhost:8000` and the dashboard comes from `http://localhost:8080`. A browser lets a page read another origin's answers only when that origin says so, through CORS. The Pentaho Server's CORS setting is in `pentaho.xml`.

1. Open a terminal (**Ctrl+Alt+T**). Stop the Pentaho Server, go to its `system` folder, keep a copy of `pentaho.xml`, and find the line that opens `<pentaho-system>`:

```bash
sudo systemctl stop pentaho-server
cd /opt/pentaho/server/pentaho-server/pentaho-solutions/system
cp -p pentaho.xml pentaho.xml.bak
grep -n "<pentaho-system>" pentaho.xml
```

> **Success:** Checkpoint: `grep` prints `23:<pentaho-system>`.

<div align="center">
<figure>
<img src="../_assets/images/l08-terminal-stop.png" alt="A terminal after sudo systemctl stop pentaho-server, cd to the system folder, cp -p pentaho.xml pentaho.xml.bak and grep, which prints 23:<pentaho-system>" width="800">
<figcaption>The server stopped, pentaho.xml backed up, and &lt;pentaho-system&gt; on line 23</figcaption>
</figure>
</div>

2. Open `pentaho.xml` in Text Editor:

```bash
gnome-text-editor pentaho.xml &
```

3. Add these two lines straight after `<pentaho-system>`, then save the file (**Ctrl+S**) and close Text Editor:

```xml
  <cors-requests-allowed>true</cors-requests-allowed>
  <cors-requests-allowed-domains>http://localhost:8000</cors-requests-allowed-domains>
```

<div align="center">
<figure>
<img src="../_assets/images/l08-editor-cors.png" alt="Text Editor with pentaho.xml open: the licence notice, then &lt;pentaho-system&gt; followed by the two new lines cors-requests-allowed true and cors-requests-allowed-domains http://localhost:8000, then the kiosk-mode setting" width="800">
<figcaption>The two CORS lines, first inside &lt;pentaho-system&gt;</figcaption>
</figure>
</div>

4. Start the Pentaho Server, and check it is running:

```bash
sudo systemctl start pentaho-server
systemctl is-active pentaho-server
```

<div align="center">
<figure>
<img src="../_assets/images/l08-terminal-start.png" alt="The same terminal after sudo systemctl start pentaho-server and systemctl is-active pentaho-server, which prints active" width="800">
<figcaption>The server started again</figcaption>
</figure>
</div>

> **Success:** Checkpoint: `systemctl is-active` prints `active`, and after a few minutes `http://localhost:8080/pentaho` shows the login page again. Sign in as `admin`.

The server now answers cross-origin requests from the host page, and from no other origin: a request from any other origin is refused with `403`.

> **Warning:** Allow exact origins only, scheme and port included, never `*`. Every origin on this list can make a signed-in user's browser fetch Pentaho content and read it.

> **Under the hood:**
>
> #### One server-wide setting covers CDF, CDE and CDA
>
> With `cors-requests-allowed` on, the Pentaho Server adds `Access-Control-Allow-Origin: http://localhost:8000` and `Access-Control-Allow-Credentials: true` to its answers for a request from that origin, for CDE's `cde-embed.js`, CDF's libraries and CDA's queries alike. The credentials header is what lets the browser send the Pentaho session cookie with those requests and let the page read the answers.
>
> **Why it matters:** the plugins' own `settings.xml` files have older cross-domain settings of their own, and Pentaho 11 does not need them for this. Two lines in one file, with `pentaho.xml.bak` beside it to undo them, are easier to review than edits to four.

### 4. Render It Into the Host Page

1. In the terminal, start the web server in this lab's folder:

```bash
cd ~/Workshop-EMB-Specialty/03-embedding-analyzer-and-dashboards/08-embed-a-ctools-dashboard
python3 serve.py
```

> **Success:** Checkpoint: `Serving /home/<you>/Workshop-EMB-Specialty/03-embedding-analyzer-and-dashboards/08-embed-a-ctools-dashboard at http://localhost:8000/  (Ctrl+C to stop)`. Leave the terminal open.

<div align="center">
<figure>
<img src="../_assets/images/l08-serve-started.png" alt="A terminal in the lab's folder after python3 serve.py, printing Serving, the lab folder's path, then at http://localhost:8000/ (Ctrl+C to stop)" width="800">
<figcaption>serve.py serving the lab's folder on port 8000</figcaption>
</figure>
</div>

2. Open `dashboard.html` from that folder in Text Editor. In the `<head>`, the starter has a `TODO` comment where the script goes:

<div align="center">
<figure>
<img src="../_assets/images/l08-editor-starter.png" alt="Text Editor with dashboard.html open: the header comment, then in the head the line &lt;!-- TODO (part 4): load cde-embed.js from the Pentaho Server here. --&gt; above the style block" width="800">
<figcaption>The starter's TODO in the &lt;head&gt;</figcaption>
</figure>
</div>

Replace the comment `<!-- TODO (part 4): load cde-embed.js from the Pentaho Server here. -->` with:

```html
  <script src="http://localhost:8080/pentaho/plugin/pentaho-cdf-dd/api/renderer/cde-embed.js"></script>
```

<div align="center">
<figure>
<img src="../_assets/images/l08-editor-part4.png" alt="The same head with the TODO replaced by a script tag whose src is http://localhost:8080/pentaho/plugin/pentaho-cdf-dd/api/renderer/cde-embed.js" width="800">
<figcaption>cde-embed.js loaded from the Pentaho Server</figcaption>
</figure>
</div>

3. In the `<script>` block at the end, replace the two `TODO` comment lines with:

```javascript
    require(["dash!/public/Embed/embed-sales.wcdf"], function (SalesDash) {
      const dashboard = new SalesDash("salesDash");
      dashboard.render();
      document.getElementById("status").textContent = "Dashboard loaded from the Pentaho Server.";
    }, function (err) {
      document.getElementById("status").textContent =
        "The dashboard did not load: " + err + ". Check that you are signed in to the Pentaho Server and that CORS allows http://localhost:8000.";
    });
```

<div align="center">
<figure>
<img src="../_assets/images/l08-editor-part4-script.png" alt="The script block at the end of dashboard.html: require with dash!/public/Embed/embed-sales.wcdf, new SalesDash(&quot;salesDash&quot;), dashboard.render() and the status line, and a second function that reports the error in the status line" width="800">
<figcaption>require loads the dashboard as a class; the second function reports a failure</figcaption>
</figure>
</div>

4. Save the file. Before the page's first visit, clear Chrome's cached files, which still hold CDF's libraries from before CORS was on. In Chrome, press **Ctrl+Shift+Delete**, set the time range to **All time**, tick **only Cached images and files**, and select **Delete from this device**. Leave **Cookies and other site data** clear: that keeps `admin` signed in.

<div align="center">
<figure>
<img src="../_assets/images/l08-clear-cache.png" alt="Chrome's Delete browsing data dialog with All time selected and only Cached images and files ticked; Browsing history, Cookies and other site data and Download history are clear, and the Delete from this device button is at the bottom right" width="512">
<figcaption>Only the cached files go; the sign-in stays</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### Why a copy from before CORS breaks the page
>
> CDF's libraries come back from the Pentaho Server with a cache lifetime of a month and no `Vary: Origin` header. Each time the User Console loaded them, Chrome kept a copy, and those copies were made before part 3, with no `Access-Control-Allow-Origin` in them. Chrome counts `localhost:8000` and `localhost:8080` as one site for its cache, so the host page is handed those same copies, finds no CORS header, and refuses them. Clearing the cache makes Chrome fetch each file again, and this time the server answers with the header. Copies fetched from now on carry it, so the User Console and the host page can share them.

5. In Chrome, where `admin` is signed in, open `http://localhost:8000/dashboard.html` in a new tab.

<div align="center">
<figure>
<img src="../_assets/images/l08-host-dashboard.png" alt="Chrome at localhost:8000/dashboard.html: the green Steel Wheels Portal - Sales by Territory header, the Product line picker on Classic Cars, the line Dashboard loaded from the Pentaho Server, and below it the CDE dashboard with its blue header and the territory pie in the right-hand panel" width="800">
<figcaption>The dashboard inside the host page</figcaption>
</figure>
</div>

> **Success:** Checkpoint: under the green header **Steel Wheels Portal - Sales by Territory**, the line **Dashboard loaded from the Pentaho Server.** and the dashboard itself, with its pie of Classic Cars sales, inside the host page.

The broken image at the bottom right is the template's footer logo, which the template asks for from the host page's own server. The terminal shows `404` lines for it and for a language file; both are harmless.

6. Press `F12`, open the **Elements** tab, and expand `<div id="salesDash">`.

<div align="center">
<figure>
<img src="../_assets/images/l08-host-elements.png" alt="DevTools Elements tab beside the page: div id=salesDash holding div class=embed-sales_alias1_container, rows with ids embed-sales_alias1_Header, embed-sales_alias1_Spacer and embed-sales_alias1_Body, and inside embed-sales_alias1_Panel_2 a protovis div holding the chart's svg" width="800">
<figcaption>The dashboard's elements, ids prefixed with embed-sales_alias1_, inside salesDash</figcaption>
</figure>
</div>

> **Success:** Checkpoint: the dashboard's rows, columns and the chart's `<svg>` are elements of the host page itself, inside `salesDash`. Their ids start with `embed-sales_alias1_`. There is no `<iframe>`.

The dashboard came from the Pentaho Server, but it now lives in the host's page.

> **Under the hood:**
>
> #### The dash! loader turns a dashboard file into a JavaScript class
>
> `cde-embed.js` configured RequireJS with the paths to CDF, CDE and their libraries on `localhost:8080`. The `dash!` loader then asked CDE for `/public/Embed/embed-sales.wcdf`, which answered with a RequireJS module defining a dashboard class. `new SalesDash("salesDash")` bound an instance to the host's element, and `render()` drew the layout and ran the chart's CDA query. Those requests went from a page on `localhost:8000` to `localhost:8080`, which is why the server had to name the host's origin in part 3.
>
> An embedded dashboard also gives every element of its layout an **alias** prefix, here `embed-sales_alias1_`, so that two dashboards, or the same one twice, can share a page without their ids colliding. That is why part 2 re-picked **Panel_2**: a chart whose **HtmlObject** is the plain text `Panel_2` looks for an element called `Panel_2`, finds none, and draws nothing, with no error. Picked from the list, it is a reference to the layout's panel, and the embedded dashboard resolves it to `embed-sales_alias1_Panel_2`.
>
> **Why it matters:** in the host page, the dashboard is an object the host's code holds, so the host can set its parameters, call its methods, and style it with its own CSS, by the aliased ids.

### 5. Drive It From the Host

1. In `dashboard.html`, add the picker's event handler inside the `require` callback, after the `status` line:

```javascript
      // The host owns the picker; the dashboard owns the parameter.
      document.getElementById("productLine").addEventListener("change", function (e) {
        dashboard.fireChange("productLine", e.target.value);
      });
```

<div align="center">
<figure>
<img src="../_assets/images/l08-editor-part5.png" alt="The end of dashboard.html: the productLine select with its seven product lines, the status line and salesDash div, and the require callback now ending with an addEventListener for change that calls dashboard.fireChange(&quot;productLine&quot;, e.target.value)" width="800">
<figcaption>The host's picker calls fireChange</figcaption>
</figure>
</div>

2. Save the file. In Chrome's developer tools, open the **Network** tab and select **Fetch/XHR**. Reload the page, then select the **Clear** icon so the list is empty.
3. Set **Product line** to `Motorcycles`.

<div align="center">
<figure>
<img src="../_assets/images/l08-firechange-network.png" alt="The host page with Product line on Motorcycles and the pie redrawn with a larger NA slice, and the Network tab filtered to Fetch/XHR listing a single doQuery request with status 200" width="800">
<figcaption>Motorcycles: one CDA request, and no page reload</figcaption>
</figure>
</div>

> **Success:** Checkpoint: the pie redraws for Motorcycles, NA now the largest slice (524,549), with no page reload and no request for the host page: only CDA's `doQuery` request appears in the **Network** tab.

4. Set **Product line** to `Trains`.

<div align="center">
<figure>
<img src="../_assets/images/l08-firechange-trains.png" alt="The host page with Product line on Trains, the pie redrawn with EMEA as most of it, and a second doQuery request in the Network tab" width="800">
<figcaption>Trains: the pie redraws again</figcaption>
</figure>
</div>

> **Success:** Checkpoint: the pie redraws again, for Trains, EMEA now most of it (138,506), and a second `doQuery` request is listed.

5. Close the developer tools (`F12`). In the terminal, stop the web server with **Ctrl+C**.

<div align="center">
<figure>
<img src="../_assets/images/l08-serve-stopped.png" alt="The serve.py terminal listing its requests, 200 for dashboard.html and 404 for the footer logo and a language file, then ^C and the shell prompt again" width="800">
<figcaption>serve.py stopped</figcaption>
</figure>
</div>

`fireChange` is the same call a CDE selector makes inside a dashboard. From the host page it is also open to anyone with the browser's developer tools, so the data's security stays on the server, as it does for URL parameters.

::::

## Troubleshooting <!-- no-step -->

<details>

<summary>The status line stays at Loading the dashboard...</summary>

The browser has no Pentaho session. `cde-embed.js` was answered with the login page instead of a script, Chrome blocked it, and the **Console** tab (`F12`) shows `Uncaught ReferenceError: require is not defined`:

<div align="center">
<figure>
<img src="../_assets/images/l08-no-session.png" alt="The host page with the status line Loading the dashboard... and an empty frame, and the Console tab showing Uncaught ReferenceError: require is not defined at dashboard.html:47" width="800">
<figcaption>No Pentaho session: cde-embed.js never ran</figcaption>
</figure>
</div>

No login prompt appears. Sign in to the User Console in another tab of the same Chrome window, then reload the host page.

If the **Console** instead lists errors naming `Access-Control-Allow-Origin` for CDF's files, the session is fine and the cache is not: see the next entry.

</details>

<details>

<summary>The status line says the dashboard did not load</summary>

Open the **Console** tab (`F12`). A message naming `Access-Control-Allow-Origin` has two causes:

- **Chrome's cache**, the usual one when the setting is right: Chrome still holds copies of CDF's files from before CORS was on, without the header. Clear them as in part 4, step 4: **Ctrl+Shift+Delete**, **All time**, only **Cached images and files**, then reload the host page.
- **The setting did not take**: check the two lines from part 3, the exact origin `http://localhost:8000` with no trailing `/`, and that you restarted the server. In a terminal, `curl -sI -H "Origin: http://localhost:8000" http://localhost:8080/pentaho/plugin/pentaho-cdf-dd/api/renderer/cde-embed.js | grep -i access-control-allow` prints the two `Access-Control-Allow-...` lines when it did.

A `404` for `embed-sales.wcdf` means the path in `dash!` does not match the file's place in the repository.

</details>

<details>

<summary>The dashboard's header and panels appear, but no pie</summary>

The chart's **HtmlObject** is the plain text `Panel_2`, which the embedded dashboard cannot find under its aliased ids. In CDE, select **Territory_SalesChart**, delete the **HtmlObject** value, type `Panel`, pick **Panel_2** from the list, and save. Reload the host page.

</details>

<details>

<summary>The pie does not change when the picker changes</summary>

One of the three links from part 2 is missing. Check that the chart's **Listeners** include `productLine`, that its **Parameters** pass `productLine`, and that the data source has a `productLine` parameter. The name is case-sensitive everywhere.

</details>

<details>

<summary>The server does not start after editing pentaho.xml</summary>

The file is no longer valid XML. Put the copy back and start again:

```bash
cd /opt/pentaho/server/pentaho-server/pentaho-solutions/system
cp -p pentaho.xml.bak pentaho.xml
sudo systemctl start pentaho-server
```

</details>

## Lab Files

Click a file to download. Every file is also on disk in this workshop's folder, `~/Workshop-EMB-Specialty/03-embedding-analyzer-and-dashboards/08-embed-a-ctools-dashboard`.

The host page you finish in parts 4 and 5:

[dashboard.html](./files/dashboard.html)

The static web server:

[serve.py](./files/serve.py)

### Solution <!-- no-step -->

The finished host page. The dashboard it renders, `embed-sales`, is yours: build it in parts 1 and 2.

[dashboard.html](./files/solution/dashboard.html)

---

> **Tip:** Reports, Analyzer and dashboards are all in the host page now, each for a browser that is already signed in to Pentaho. Next, how the host application signs that user in: [Overview of Sign-On for Embedded Content](../09-overview-of-sign-on-for-embedded-content/guide.md).
