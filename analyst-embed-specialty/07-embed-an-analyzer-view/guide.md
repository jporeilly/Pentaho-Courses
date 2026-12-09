# Embed an Analyzer View

> **Warning:**
>
> #### Workshop - Embed an Analyzer View
>
> Build an Analyzer view whose territory filter takes a parameter, save it in **Public > Embed**, and put it in a host page. The host page picks the territory, switches the frame between Analyzer's read-only viewer and its full editor, and offers the view as PDF and CSV files.
>
> **What you'll do**
>
> * Open a sample Analyzer view by URL, in the viewer and in the editor.
> * Build a view of Sales by product line, with a Territory filter named `TERRITORY`.
> * Embed it in a host page, with the territory chosen by the host.
> * Switch the frame between viewer and editor, and see what each lets the user do.
> * Export the view as PDF and CSV from links on the host page.
>
> **Prerequisites:** [Overview of Embedded Analyzer and Dashboards](../06-overview-of-embedded-analyzer-and-dashboards/guide.md); [Embed a Report with Parameters](../04-embed-a-report-with-parameters/guide.md), which created **Public > Embed**; Analyzer on the Pentaho Server, as in the BA Practitioner course.
>
> **Estimated time:** 35 minutes

---

> **Note:**
>
> #### Embed an Analyzer View
>
> The view reads the SteelWheelsSales cube of the `SteelWheels` sample schema. Nothing in this workshop changes the server's configuration: an Analyzer view in a frame needs only a signed-in browser.

:::: tabs

### 1. A Sample View by URL

1. In Google Chrome, sign in to the User Console as `admin`.

<button data-launch="puc">Log into Pentaho User Console</button>

2. Open a new tab (**Ctrl+T**) and open the sample view **Country Performance (heat grid)** in the viewer:

```text
http://localhost:8080/pentaho/api/repos/%3Apublic%3ASteel%20Wheels%3ACountry%20Performance%20%28heat%20grid%29.xanalyzer/viewer
```

> **Success:** Checkpoint: the heat grid fills the tab, under a strip with **2 Filters** and an **Actions** menu. There is no **Available Fields** panel, no **Layout** panel and no toolbar.

<div align="center">
<figure>
<img src="../_assets/images/l07-sample-viewer.png" alt="Chrome showing the Country Performance (heat grid) view at its /viewer address: a strip with 2 Filters, the view's title and an Actions menu, over a heat grid of countries against years and quarters, with no Analyzer panels or toolbar" width="800">
<figcaption>The sample view in the viewer: the report and nothing else</figcaption>
</figure>
</div>

3. Change `/viewer` at the end of the address to `/editor`, and open it.

> **Success:** Checkpoint: the same heat grid under Analyzer's toolbar: undo and redo, the buttons that show the field list, the layout and the filters, and **View As** on the right.

<div align="center">
<figure>
<img src="../_assets/images/l07-sample-editor.png" alt="The same view at its /editor address: Analyzer's toolbar with undo, redo, the field list, layout and filter buttons and View As, above the 2 Filters strip and the heat grid" width="800">
<figcaption>The same file at /editor: Analyzer's toolbar appears above the view</figcaption>
</figure>
</div>

This sample was saved with its **Available Fields** and **Layout** panels closed, so the editor opens without them; the first two buttons after redo open them. The file and the user are the same; the endpoint decides how much of Analyzer the user gets.

### 2. Build the View

1. In the User Console tab, select **Create New > Analysis Report**.

<div align="center">
<figure>
<img src="../_assets/images/l07-create-new.png" alt="The User Console Home page with the Create New menu open, listing Analysis Report, Pipeline Designer, Interactive Report, Dashboard, CDE Dashboard and Data Source" width="800">
<figcaption>Create New > Analysis Report</figcaption>
</figure>
</div>

2. In **Select Data Source**, select **SteelWheels: SteelWheelsSales** and select **OK**.

<div align="center">
<figure>
<img src="../_assets/images/l07-select-datasource.png" alt="The Select Data Source dialog with SteelWheels: SteelWheelsSales selected at the foot of the Data Sources list, and OK and Cancel" width="800">
<figcaption>The SteelWheelsSales cube</figcaption>
</figure>
</div>

> **Success:** Checkpoint: an empty **Analysis Report** tab, with **Available fields (15) for: SteelWheelsSales** on the left, the **Layout** panel beside it, and **Drag an available field to the required layout zones** in the middle.

<div align="center">
<figure>
<img src="../_assets/images/l07-analyzer-new.png" alt="A new Analysis Report: the Available fields list grouped into Customers, Markets, Measures, Order Status, Product and Time, the Layout panel with empty Rows, Columns and Measures drop zones, and a message to drag an available field to the required layout zones" width="800">
<figcaption>A new, empty Analyzer report</figcaption>
</figure>
</div>

3. Drag **Line** (under **Product**) from **Available Fields** to the **Rows** drop zone of the **Layout** panel.

<div align="center">
<figure>
<img src="../_assets/images/l07-line-rows.png" alt="Line in the Rows drop zone, and a one-column table listing the seven product lines from Classic Cars to Vintage Cars" width="800">
<figcaption>Line on the rows</figcaption>
</figure>
</div>

4. Drag **Sales** (under **Measures**) to the **Measures** drop zone.

<div align="center">
<figure>
<img src="../_assets/images/l07-sales-measures.png" alt="Sales in the Measures drop zone, and the table now showing each product line's Sales for all territories, Classic Cars 4,091,420 at the top" width="800">
<figcaption>Sales for every territory, before the filter</figcaption>
</figure>
</div>

5. On the toolbar, select **Show all filters in use and add new filters** (the funnel), and drag **Territory** (under **Markets**) from **Available Fields** to the filters area that opens: **To add a new filter, drag a field from Available Fields to this area.**

<div align="center">
<figure>
<img src="../_assets/images/l07-filters-panel.png" alt="The funnel button selected on the toolbar and the filters area open under No Filters, reading To add a new filter, drag a field from Available Fields to this area" width="800">
<figcaption>The filters area, waiting for a field</figcaption>
</figure>
</div>

6. In the **Filter on Territory** dialog, keep **Select from a list** and **Currently: Included**. Select **EMEA** in the left list and select the right arrow (**>**) to move it to the right.
7. Set **Parameter Name** to `TERRITORY`, and select **OK**.

<div align="center">
<figure>
<img src="../_assets/images/l07-filter-dialog.png" alt="The Filter on Territory dialog: Select from a list chosen, Parameter Name TERRITORY, the five territories on the left with EMEA highlighted, Currently: Included above a list holding EMEA, and 1 value selected" width="800">
<figcaption>EMEA included, and the filter named TERRITORY</figcaption>
</figure>
</div>

> **Success:** Checkpoint: the filter strip shows **Territory includes EMEA**, and the table lists the seven product lines with their EMEA Sales, from **Classic Cars** 2,091,601 to **Vintage Cars** 851,081.

<div align="center">
<figure>
<img src="../_assets/images/l07-filter-emea.png" alt="The filter strip reading 1 Filter, Territory includes EMEA, and the table of the seven product lines with their EMEA Sales" width="800">
<figcaption>The view filtered to EMEA</figcaption>
</figure>
</div>

8. On the User Console toolbar, select the **Save** icon. In the **Save** dialog, set **Filename** to `sales-by-line`. In **Location**, go up to the repository's top with the up-folder icon and open **Public > Embed**, so **Location** reads `/Public/Embed`. Select **Save**.

<div align="center">
<figure>
<img src="../_assets/images/l07-save-dialog.png" alt="The Save dialog: Filename sales-by-line, Location /Public/Embed, the folder already holding embed-inventory, and Save and Cancel" width="800">
<figcaption>Saved beside the report from Embed a Report with Parameters</figcaption>
</figure>
</div>

> **Success:** Checkpoint: **Browse Files** shows **sales-by-line** in **Public > Embed**, beside **embed-inventory**.

<div align="center">
<figure>
<img src="../_assets/images/l07-saved-browse.png" alt="Browse Files with Public > Embed selected in Folders and two files listed: embed-inventory and sales-by-line" width="800">
<figcaption>Public > Embed now holds the report and the view</figcaption>
</figure>
</div>

The view is saved with EMEA in its filter, and that is only its starting value.

> **Under the hood:**
>
> #### A named filter is a slot the URL can fill
>
> The `.xanalyzer` file stores the view's definition: the cube, the levels on each axis, the measures, and each filter with its members. **Parameter Name** labels the Territory filter as a parameter. When the view is requested with `TERRITORY=NA`, Analyzer puts the member `NA` in the filter in place of `EMEA` before it generates the MDX query for the Mondrian engine; without the argument, the saved member stays.
>
> **Why it matters:** the host page reuses one saved view for every territory, instead of a copy per territory that someone has to keep in step.

### 3. Embed It in a Host Page

1. Open a terminal (**Ctrl+Alt+T**) and start the web server in this lab's folder:

```bash
cd ~/Workshop-EMB-Specialty/03-embedding-analyzer-and-dashboards/07-embed-an-analyzer-view
python3 serve.py
```

> **Success:** Checkpoint: `Serving /home/<you>/Workshop-EMB-Specialty/03-embedding-analyzer-and-dashboards/07-embed-an-analyzer-view at http://localhost:8000/  (Ctrl+C to stop)`. Leave the terminal open.

<div align="center">
<figure>
<img src="../_assets/images/l07-serve-started.png" alt="A terminal in the lab's folder after python3 serve.py, printing Serving, the lab folder's path, then at http://localhost:8000/ (Ctrl+C to stop)" width="800">
<figcaption>serve.py serving the lab's folder on port 8000</figcaption>
</figure>
</div>

2. Open `analyzer.html` from that folder in Text Editor. The starter's `show` function sets the frame to `about:blank`:

<div align="center">
<figure>
<img src="../_assets/images/l07-editor-starter.png" alt="Text Editor with analyzer.html open at the script: the PENTAHO, VIEW_PATH and BASE constants, a TODO comment for part 3, and a show function that sets the url text and the frame's src to about:blank" width="800">
<figcaption>The starter: show() points the frame at nothing yet</figcaption>
</figure>
</div>

Replace the whole starter `show` function, with the TODO comment above it, with this one:

```javascript
    function show() {
      const territory = document.getElementById("territory").value;
      const mode = document.getElementById("mode").value;
      const params = new URLSearchParams({ TERRITORY: territory });

      const url = BASE + "/" + mode + "?" + params.toString();
      document.getElementById("url").textContent = url;
      document.getElementById("analysis").src = url;

      // service/export runs the view on the server and returns a file.
      document.getElementById("pdf").href = BASE + "/service/export?" + params.toString() + "&format=PDF";
      document.getElementById("csv").href = BASE + "/service/export?" + params.toString() + "&format=CSV";
    }
```

<div align="center">
<figure>
<img src="../_assets/images/l07-editor-finished.png" alt="Text Editor with the finished show function: territory and mode read from the two selects, a TERRITORY URLSearchParams, the frame's src set to BASE plus the mode plus the parameters, and the PDF and CSV links pointed at service/export" width="800">
<figcaption>show() after the edit</figcaption>
</figure>
</div>

3. Save the file (**Ctrl+S**), and in Chrome, where you are signed in, open:

```text
http://localhost:8000/analyzer.html
```

> **Success:** Checkpoint: the header **Steel Wheels Portal - Sales by Product Line**, **Territory** set to **APAC**, the frame's address ending `/viewer?TERRITORY=APAC` under the controls, and the view in the frame with APAC's Sales: **Classic Cars** 411,956, not EMEA's 2,091,601. The viewer has filled the saved filter from the URL.

<div align="center">
<figure>
<img src="../_assets/images/l07-host-apac.png" alt="The host page at localhost:8000/analyzer.html: the green Steel Wheels Portal header, Territory APAC, Mode Viewer (read-only), Export PDF and Export CSV links, the viewer URL ending TERRITORY=APAC, and the sales-by-line view in the frame with Classic Cars at 411,956" width="800">
<figcaption>The host page: one saved view, shown for APAC</figcaption>
</figure>
</div>

4. Set **Territory** to **NA**.

> **Success:** Checkpoint: the frame reloads with the address ending `/viewer?TERRITORY=NA`, and the table shows the seven product lines with NA's Sales, **Classic Cars** 1,406,261.

<div align="center">
<figure>
<img src="../_assets/images/l07-host-na.png" alt="The host page with Territory NA, the URL ending TERRITORY=NA, and the view showing Classic Cars at 1,406,261" width="800">
<figcaption>The same view for NA</figcaption>
</figure>
</div>

5. In the frame, select the arrow beside **1 Filter**.

> **Success:** Checkpoint: the filter reads **Territory includes NA**: the saved EMEA was replaced, not added to.

<div align="center">
<figure>
<img src="../_assets/images/l07-host-filter-open.png" alt="The frame's filter strip expanded, reading Territory includes NA, above the NA table" width="800">
<figcaption>The URL's value, in the view's own filter</figcaption>
</figure>
</div>

### 4. Viewer or Editor

1. Set **Territory** to **EMEA** and **Mode** to **Editor (full Analyzer)**.

> **Success:** Checkpoint: the frame's address ends `/editor?TERRITORY=EMEA`, and the frame shows the full Analyzer interface: **Available fields**, the **Layout** panel with Line on **Rows** and Sales on **Measures**, and the toolbar, with **Territory includes EMEA**. This view was saved with its panels open, so the editor opens with them.

<div align="center">
<figure>
<img src="../_assets/images/l07-host-editor.png" alt="The host page in editor mode: inside the frame, the Available fields list, the Layout panel with Line on Rows and Sales on Measures, Analyzer's toolbar, Territory includes EMEA, and the EMEA table" width="800">
<figcaption>The whole of Analyzer, inside the host page</figcaption>
</figure>
</div>

2. In the frame's **Find** box, type `Years`, and drag **Years** from the list to the **Columns** drop zone. Do not save.

<div align="center">
<figure>
<img src="../_assets/images/l07-host-find-years.png" alt="The frame's Find box holding Years and the field list narrowed to Time > Years" width="800">
<figcaption>Find narrows the field list to Years</figcaption>
</figure>
</div>

> **Success:** Checkpoint: Years on **Columns**, and the table splits each product line's Sales across 2003, 2004 and 2005, inside the host page.

<div align="center">
<figure>
<img src="../_assets/images/l07-host-years.png" alt="Years on the Columns drop zone and the table splitting each product line's EMEA Sales across 2003, 2004 and 2005, Classic Cars at 691,273, 1,015,790 and 384,538" width="800">
<figcaption>An unsaved change, made in the frame</figcaption>
</figure>
</div>

3. Set **Mode** back to **Viewer (read-only)**.

> **Success:** Checkpoint: the view is back as it was saved, with no Years columns: the change in the editor was never saved, so the viewer reads the file unchanged.

<div align="center">
<figure>
<img src="../_assets/images/l07-host-back-viewer.png" alt="The host page back in viewer mode with Territory EMEA: the sales-by-line table with one Sales column and no Years" width="800">
<figcaption>Back in the viewer: the saved file, unchanged</figcaption>
</figure>
</div>

The editor is the whole of Analyzer, **Save** included, for whoever is signed in. Give it to users whose Pentaho permissions already allow them to create content; for everyone else, embed the viewer.

### 5. Export From the Host Page

1. With **Territory** set to **EMEA**, select **Export PDF**.

> **Success:** Checkpoint: Chrome opens **sales-by-line.pdf** in its PDF viewer, in the same tab: three pages, a title page **sales-by-line, By admin**, the table with the seven product lines and their EMEA Sales, and a page that lists the view's filter.

<div align="center">
<figure>
<img src="../_assets/images/l07-export-pdf.png" alt="Chrome's PDF viewer showing sales-by-line.pdf from the service/export address with TERRITORY=EMEA and format=PDF: page 1 of 3, the title sales-by-line By admin, and thumbnails of the table page and the filter page" width="800">
<figcaption>The PDF export, rendered on the server</figcaption>
</figure>
</div>

2. Go back to the host page (**Alt+Left**), check **Territory** is **EMEA**, and select **Export CSV**.

> **Success:** Checkpoint: Chrome downloads **sales-by-line.csv** (the download icon at the top right lights up) and the host page stays where it was.

<div align="center">
<figure>
<img src="../_assets/images/l07-export-csv.png" alt="The host page after Export CSV: the download icon highlighted in Chrome's toolbar and the status bar showing the service/export link with TERRITORY=EMEA and format=CSV" width="800">
<figcaption>The CSV arrives as a download</figcaption>
</figure>
</div>

3. In a terminal, look at the file:

```bash
cat ~/Downloads/sales-by-line.csv
```

> **Success:** Checkpoint: a header line `"Line","Sales"` and one line per product line, each value in quotes and the Sales figures formatted as on screen, with thousands separators: `"Classic Cars","2,091,601"`.

<div align="center">
<figure>
<img src="../_assets/images/l07-csv-terminal.png" alt="A terminal showing sales-by-line.csv: a Line, Sales header and the seven product lines with their EMEA Sales in quotes, Classic Cars 2,091,601 to Vintage Cars 851,081" width="800">
<figcaption>The CSV: the view's cells, as displayed</figcaption>
</figure>
</div>

The service also exports Excel: `format=EXCEL` returns `sales-by-line.xlsx`. The value is not case-sensitive (`excel` works too), while `format=XLSX` is refused with an error page.

> **Under the hood:**
>
> #### The export runs the view again on the server
>
> `service/export` loads the saved view, applies the URL's parameter values, runs its MDX query, and renders the result with the exporter for `format`, all on the server, as the signed-in user. Nothing of what the user did in the frame reaches it: it reads only the file and the URL. The response's `Content-Disposition` header names the file (`sales-by-line.pdf`, `.csv` or `.xlsx`); Chrome shows a PDF in its own viewer and saves the others to **Downloads**.
>
> **Why it matters:** the host page can offer a download of exactly the view it shows, with the same parameter values, from a plain link, with no Analyzer interface at all.

4. In the terminal running `serve.py`, stop the web server with **Ctrl+C**.

> **Success:** Checkpoint: one line per file the browser asked for (`200 GET /analyzer.html`), `^C`, and the prompt back.

<div align="center">
<figure>
<img src="../_assets/images/l07-serve-stopped.png" alt="The serve.py terminal after Ctrl+C: the Serving line, 200 GET /analyzer.html, ^C, and the shell prompt in the lab's folder" width="800">
<figcaption>serve.py stopped</figcaption>
</figure>
</div>

::::

## Lab Files

Click a file to download. Every file is also on disk in this workshop's folder, `~/Workshop-EMB-Specialty/03-embedding-analyzer-and-dashboards/07-embed-an-analyzer-view`.

The host page you finish in part 3:

[analyzer.html](./files/analyzer.html)

The static web server:

[serve.py](./files/serve.py)

### Solution <!-- no-step -->

The finished host page. The view it embeds, `sales-by-line`, is yours: build it in part 2.

[analyzer.html](./files/solution/analyzer.html)

---

> **Tip:** The Analyzer view now answers to the host page's controls, through its URL. Next, a CDE dashboard that the host page renders into itself, and drives through its parameters: [Embed a CTools Dashboard](../08-embed-a-ctools-dashboard/guide.md).
