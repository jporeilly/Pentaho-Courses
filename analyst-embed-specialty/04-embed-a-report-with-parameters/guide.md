# Embed a Report with Parameters

> **Warning:**
>
> #### Workshop - Embed a Report with Parameters
>
> Publish a parameterized report to the Pentaho Server, then put it inside a host application's page, with the host's own drop-downs choosing the product line and country. The prompt panel never shows: the host page owns the controls, and the report only renders.
>
> **What you'll do**
>
> * Upload the course's inventory report to a new **Public > Embed** folder.
> * Run it by URL, first in the report viewer and then as output only.
> * Serve a host page from its own origin with `serve.py`.
> * Build the report's URL in JavaScript from the host page's pickers.
> * Try values the report does not expect, and see what a URL parameter can and cannot protect.
>
> **Prerequisites:** [Overview of Report URLs and Parameters](../03-overview-of-report-urls-and-parameters/guide.md); the Pentaho Server running, as in [Before You Start](../01-before-you-start/guide.md).
>
> **Estimated time:** 35 minutes

---

> **Note:**
>
> #### Embed a Report with Parameters
>
> The report is the product-line and country report from the Report Designer course, shipped here as `embed-inventory.prpt`. It reads the Steel Wheels sample database through its own connection, so it runs on any Pentaho Server with the samples.

:::: tabs

### 1. Publish the Report

1. Open the User Console in Chrome and sign in as `admin`.

<button data-launch="puc">Log into Pentaho User Console</button>

2. Select **Browse Files**. Under **Folders**, select **Public**.
3. Under **Folder Actions**, select **New Folder...**, enter `Embed` and select **OK**.

<div align="center">
<figure>
<img src="../_assets/images/l04-new-folder.png" alt="Browse Files with Public selected under Folders and the New Folder dialog open, Name Embed, with OK and Cancel" width="800">
<figcaption>A new Embed folder under Public</figcaption>
</figure>
</div>

4. Select **Embed**. Under **Folder Actions**, select **Upload...**, then **Browse...**.
5. In the file chooser, go to `Workshop-EMB-Specialty/02-embedding-reports/04-embed-a-report-with-parameters/solution` in your home folder, select `embed-inventory.prpt` and select **Open**:

<div align="center">
<figure>
<img src="../_assets/images/l04-upload-choose.png" alt="The file chooser at pentaho, Workshop-EMB-Specialty, 02-embedding-reports, 04-embed-a-report-with-parameters, solution, listing embed-inventory.prpt (selected), report.html and serve.py, with Cancel and Open" width="800">
<figcaption>The report in the lab's solution folder</figcaption>
</figure>
</div>

6. The **Upload** dialog now names the file. Select **OK**.

<div align="center">
<figure>
<img src="../_assets/images/l04-upload-dialog.png" alt="The Upload dialog over Browse Files, with Embed selected under Public and File embed-inventory.prpt, Browse, Advanced Options, OK and Cancel" width="800">
<figcaption>Uploading embed-inventory.prpt to Public &gt; Embed</figcaption>
</figure>
</div>

> **Success:** Checkpoint: **embed-inventory** is listed under **Files** for the **Embed** folder.

<div align="center">
<figure>
<img src="../_assets/images/l04-uploaded.png" alt="Browse Files with Public, Embed selected and embed-inventory listed under Files" width="800">
<figcaption>The report in Public &gt; Embed</figcaption>
</figure>
</div>

7. Under **Files**, double-click **embed-inventory**.

> **Success:** Checkpoint: the report opens in a User Console tab, with prompts **Select a Productline:** set to `Classic Cars`, **Select a Country:** set to `Australia` and **Output Type**, and the report **Steel Wheels Sales Report** under them, grouped under **Product Line: Classic Cars**.

<div align="center">
<figure>
<img src="../_assets/images/l04-report-puc.png" alt="The embed-inventory tab in the User Console: the page and row-limit toolbar, Select a Productline Classic Cars, Select a Country Australia, Output Type HTML (Paginated), View Report and Auto-Submit, and the Steel Wheels Sales Report for Product Line: Classic Cars" width="800">
<figcaption>The report with its prompts in the User Console</figcaption>
</figure>
</div>

8. Set **Select a Country:** to `France`.

> **Success:** Checkpoint: the report runs again for Classic Cars bought by customers in France. If it does not refresh by itself, select **View Report**.

<div align="center">
<figure>
<img src="../_assets/images/l04-report-france.png" alt="The same tab with Select a Country set to France and the report run again for Classic Cars in France" width="800">
<figcaption>The report for France</figcaption>
</figure>
</div>

### 2. Run It by URL

1. Go back to **Browse Files**, select **embed-inventory**, and under **File Actions** select **Open in a new window**.

<div align="center">
<figure>
<img src="../_assets/images/l04-file-actions.png" alt="Browse Files with embed-inventory selected and File Actions listing Open, Open in a new window, Run in background, Cut, Copy, Move to Trash, Rename, Download, Share, Schedule, Add to Favorites and Properties" width="800">
<figcaption>File Actions for the report</figcaption>
</figure>
</div>

> **Success:** Checkpoint: a Chrome window with the report and its prompts, and nothing else of the User Console, at this address:
>
> ```text
> http://localhost:8080/pentaho/api/repos/%3Apublic%3AEmbed%3Aembed-inventory.prpt/viewer
> ```

<div align="center">
<figure>
<img src="../_assets/images/l04-viewer-window.png" alt="A Chrome window at localhost:8080/pentaho/api/repos/%3Apublic%3AEmbed%3Aembed-inventory.prpt/viewer showing the prompts Classic Cars, Australia and HTML (Paginated), View Report, and the report under them" width="800">
<figcaption>The report's /viewer: prompts and report, no User Console</figcaption>
</figure>
</div>

2. Close that window. In a new tab of the User Console's window (**Ctrl+T**), open this address, which asks for the output only, with both parameters set:

```text
http://localhost:8080/pentaho/api/repos/%3Apublic%3AEmbed%3Aembed-inventory.prpt/generatedContent?product_var=Motorcycles&country_var=France&output-target=table/html;page-mode=stream
```

> **Success:** Checkpoint: the report alone, with no prompt panel and no toolbar, grouped under **Product Line: Motorcycles**.

<div align="center">
<figure>
<img src="../_assets/images/l04-generated-content.png" alt="A Chrome tab at the generatedContent address for Motorcycles and France: the Steel Wheels Sales Report alone, with no prompts, under Product Line: Motorcycles" width="800">
<figcaption>generatedContent: the report and nothing else</figcaption>
</figure>
</div>

3. Remove `&country_var=France` from the address and open it again.

> **Success:** Checkpoint: the report runs for Motorcycles in the default country, Australia: the missing parameter took its default. The total at the end reads **Total for Product Line: Motorcycles** 138,975.

<div align="center">
<figure>
<img src="../_assets/images/l04-default-country.png" alt="The generatedContent address with product_var=Motorcycles and no country_var: the report for Product Line: Motorcycles, ending Total for Product Line: Motorcycles 138,975" width="800">
<figcaption>No country_var: the report's default, Australia</figcaption>
</figure>
</div>

The two endpoints run the same report; what differs is the page around it.

> **Under the hood:**
>
> #### The viewer is a page; generatedContent is the report
>
> `/viewer` returns an HTML page that builds the prompt panel from the report's parameter definition, then requests the report itself, with the values from the prompts, as a second call. `/generatedContent` skips the page: the reporting plugin reads the parameters from the request, validates them against the report's lists, runs the report as the signed-in user and streams the exporter's output back. Both run under the Pentaho session Chrome already has from the User Console.
>
> **Why it matters:** a host page that owns its own controls wants `generatedContent`, so the user never sees two sets of drop-downs that can disagree.

### 3. Serve the Host Page

1. Open a terminal (**Ctrl+Alt+T**) and start the host's web server in this lab's folder:

```bash
cd ~/Workshop-EMB-Specialty/02-embedding-reports/04-embed-a-report-with-parameters
python3 serve.py
```

> **Success:** Checkpoint: `Serving /home/<you>/Workshop-EMB-Specialty/02-embedding-reports/04-embed-a-report-with-parameters at http://localhost:8000/  (Ctrl+C to stop)`. Leave the terminal open.

<div align="center">
<figure>
<img src="../_assets/images/l04-serve-started.png" alt="A terminal in the lab's folder after python3 serve.py, printing Serving, the lab folder's path, then at http://localhost:8000/ (Ctrl+C to stop)" width="800">
<figcaption>serve.py serving the lab's folder on port 8000</figcaption>
</figure>
</div>

2. In Chrome, in a new tab beside the User Console, open `http://localhost:8000/report.html`.

> **Success:** Checkpoint: a green header **Steel Wheels Portal - Inventory by Product Line**, two pickers, a **Show report** button, the text `about:blank`, and an empty frame. The terminal logs `200 GET /report.html`.

<div align="center">
<figure>
<img src="../_assets/images/l04-host-page-empty.png" alt="Chrome at localhost:8000/report.html: the green Steel Wheels Portal - Inventory by Product Line header, the Product line and Country pickers, Show report, and an empty frame" width="800">
<figcaption>The host page before part 4</figcaption>
</figure>
</div>

The page comes from `http://localhost:8000`, a different origin from the Pentaho Server, as a real host application would.

### 4. Build the URL in JavaScript

1. Open `report.html` in Text Editor. In a second terminal tab (**Ctrl+Shift+T**), run:

```bash
cd ~/Workshop-EMB-Specialty/02-embedding-reports/04-embed-a-report-with-parameters
gnome-text-editor report.html &
```

2. Find the `<script>` block at the end. The starter's `repoId` and `reportUrl` functions are marked `TODO (part 4)`:

<div align="center">
<figure>
<img src="../_assets/images/l04-editor-starter.png" alt="Text Editor with report.html open at the script: the PENTAHO and REPORT_PATH constants, repoId returning an empty string and reportUrl returning about:blank, each under a TODO (part 4) comment, and the show function" width="800">
<figcaption>The starter's script</figcaption>
</figure>
</div>

3. Replace the starter `repoId` function with one that turns a repository path into its encoded id:

```javascript
    // The repository path with ":" for every "/", URL-encoded as one path segment.
    function repoId(path) {
      return encodeURIComponent(path.replace(/\//g, ":"));
    }
```

4. Replace the starter `reportUrl` function with one that builds the `generatedContent` URL:

```javascript
    // generatedContent runs the report and returns its output only: no prompt panel.
    function reportUrl(params) {
      const query = new URLSearchParams(params);
      return PENTAHO + "/api/repos/" + repoId(REPORT_PATH) + "/generatedContent?" + query.toString();
    }
```

5. Replace the starter `show` function with one that reads the pickers:

```javascript
    function show() {
      const url = reportUrl({
        product_var: document.getElementById("productLine").value,
        country_var: document.getElementById("country").value,
        "output-target": "table/html;page-mode=stream"
      });
      document.getElementById("url").textContent = url;
      document.getElementById("report").src = url;
    }
```

<div align="center">
<figure>
<img src="../_assets/images/l04-editor-finished.png" alt="Text Editor with the finished script: repoId with encodeURIComponent and replace, reportUrl building PENTAHO /api/repos/ repoId /generatedContent? with URLSearchParams, and show reading the productLine and country pickers" width="800">
<figcaption>The three functions replaced</figcaption>
</figure>
</div>

6. Save the file (**Ctrl+S**), and reload `http://localhost:8000/report.html` in Chrome.

> **Success:** Checkpoint: the frame shows the report for Classic Cars in Australia, and the URL above it starts with `http://localhost:8080/pentaho/api/repos/%3Apublic%3AEmbed%3Aembed-inventory.prpt/generatedContent?product_var=Classic+Cars`.

<div align="center">
<figure>
<img src="../_assets/images/l04-host-report.png" alt="The host page with Classic Cars and Australia picked, the generatedContent URL above the frame, starting product_var=Classic+Cars&amp;country_var=Australia, and the report for Product Line: Classic Cars in the frame" width="800">
<figcaption>The host page drives the report</figcaption>
</figure>
</div>

7. Set **Product line** to `Trucks and Buses` and **Country** to `USA`, and select **Show report**.

> **Success:** Checkpoint: the report is grouped under **Product Line: Trucks and Buses**, and the URL carries `product_var=Trucks+and+Buses&country_var=USA`.

<div align="center">
<figure>
<img src="../_assets/images/l04-host-trucks-usa.png" alt="The host page with Trucks and Buses and USA picked, the URL carrying product_var=Trucks+and+Buses&amp;country_var=USA, and the report for Product Line: Trucks and Buses" width="800">
<figcaption>Trucks and Buses in the USA</figcaption>
</figure>
</div>

The host page now drives the report, and the report never knows a host page exists.

8. Press `F12`, open the **Network** tab, and select **Show report** again. Select the `generatedContent` request, and in its **Headers** scroll to the request headers.

> **Success:** Checkpoint: the request went to `localhost:8080`, its **Cookie** carries a `JSESSIONID`, and **Sec-Fetch-Dest** is `iframe`.

<div align="center">
<figure>
<img src="../_assets/images/l04-network-cookie.png" alt="The Network tab beside the host page: report.html, the generatedContent request selected and two getImage requests; its request headers show Cookie JSESSIONID=..., Host localhost:8080, Referer http://localhost:8000/, Sec-Fetch-Dest iframe and Sec-Fetch-Site same-site" width="800">
<figcaption>The frame's request carries Pentaho's session cookie</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### The iframe makes its own request, with Pentaho's cookie
>
> Setting the iframe's `src` makes Chrome request the Pentaho URL directly, as if you had typed it in a tab. The host page's server, `serve.py`, never sees the report: its terminal logs only `report.html`, and the `generatedContent` request goes to `localhost:8080`, carrying the Pentaho session cookie Chrome got when you signed in to the User Console. `URLSearchParams` wrote the spaces in `Trucks and Buses` as `+`, which the server decodes back to spaces.
>
> **Why it matters:** the iframe works because Chrome is already signed in to Pentaho. Open the page in an incognito window and the frame shows `HTTP Status 401 - Unauthorized` instead, which is the problem the sign-on module solves.

<div align="center">
<figure>
<img src="../_assets/images/l04-serve-log.png" alt="The serve.py terminal logging 200 GET /report.html several times and 404s for favicon.ico and a Chrome devtools file, and no request for the report" width="800">
<figcaption>serve.py serves the page, never the report</figcaption>
</figure>
</div>

### 5. Test the Parameters

1. In the User Console's tab, open the report with a product line the report does not have:

```text
http://localhost:8080/pentaho/api/repos/%3Apublic%3AEmbed%3Aembed-inventory.prpt/generatedContent?product_var=Spaceships&country_var=France&output-target=table/html;page-mode=stream
```

> **Success:** Checkpoint: the report for **Product Line: Classic Cars**, the parameter's default. `product_var` has **Reset to default value on invalid selections** selected in Report Designer, so an unknown value is replaced, not refused.

<div align="center">
<figure>
<img src="../_assets/images/l04-invalid-product.png" alt="The generatedContent address with product_var=Spaceships and country_var=France, and the report for Product Line: Classic Cars" width="800">
<figcaption>An unknown product line falls back to the default</figcaption>
</figure>
</div>

2. Open it again with a valid product line and a country the report does not have:

```text
http://localhost:8080/pentaho/api/repos/%3Apublic%3AEmbed%3Aembed-inventory.prpt/generatedContent?product_var=Classic%20Cars&country_var=Atlantis&output-target=table/html;page-mode=stream
```

> **Success:** Checkpoint: one line, **The parameters provided for this report are not valid.** `country_var` validates its values but does not reset them, so the report refuses to run.

<div align="center">
<figure>
<img src="../_assets/images/l04-invalid-country.png" alt="The generatedContent address with country_var=Atlantis, and the page reading only The parameters provided for this report are not valid." width="800">
<figcaption>An unknown country is refused</figcaption>
</figure>
</div>

3. On the host page, copy the URL shown above the frame into a new tab. Change `country_var` in the address to a country the host page's drop-down does not offer, `Italy`, and open it.

> **Success:** Checkpoint: the report runs for Classic Cars in Italy. The host page's drop-down limited what you could pick, not what you could request.

<div align="center">
<figure>
<img src="../_assets/images/l04-italy.png" alt="A tab at the generatedContent address with country_var=Italy and the report for Product Line: Classic Cars, run for Italy" width="800">
<figcaption>A country the host page never offered</figcaption>
</figure>
</div>

That is the lesson of this part: the host page chooses values for convenience, and the server decides what each user may see. Restricting a customer to their own rows belongs in the report's query or the data model's security, keyed on the signed-in user.

4. Close the developer tools (`F12`). In the serve.py terminal, stop the web server with **Ctrl+C**.

<div align="center">
<figure>
<img src="../_assets/images/l04-serve-stopped.png" alt="The serve.py terminal listing its requests, then ^C and the shell prompt again" width="800">
<figcaption>serve.py stopped</figcaption>
</figure>
</div>

::::

## Troubleshooting <!-- no-step -->

<details>

<summary>The frame shows HTTP Status 401 - Unauthorized</summary>

Chrome has no Pentaho session for this window. Sign in to the User Console in a tab of the same window (not an incognito one), then reload the host page. No sign-in prompt appears inside the frame. The sign-on module covers how a host application signs its users in.

</details>

<details>

<summary>The frame stays blank, and the Console says the page refused to be framed</summary>

Something in front of the Pentaho Server sent a framing header (`X-Frame-Options` or `Content-Security-Policy: frame-ancestors`) that does not allow `http://localhost:8000`. In the **Network** tab, select the `generatedContent` request and look at its **Response Headers**. The lab's Pentaho Server sends no such header with report output, which is why the frame works here; a proxy or a hardened server configuration may add one, and its administrator decides which origins may frame Pentaho pages.

</details>

<details>

<summary>serve.py fails with "Address already in use"</summary>

Another program, often the last workshop's `serve.py`, is listening on port `8000`. Stop it with **Ctrl+C** in its terminal, or start this one on another port with `python3 serve.py --port 8001` and open `http://localhost:8001/report.html`.

</details>

## Lab Files

Click a file to download. Every file is also on disk in this workshop's folder, `~/Workshop-EMB-Specialty/02-embedding-reports/04-embed-a-report-with-parameters` (the report in its `solution` subfolder).

The report you upload in part 1:

[embed-inventory.prpt](./files/embed-inventory.prpt)

The host page you finish in part 4:

[report.html](./files/report.html)

The static web server every workshop uses:

[serve.py](./files/serve.py)

### Solution <!-- no-step -->

The finished host page. Copy it over your own `report.html` to compare, or serve the `solution` folder with `python3 serve.py --root solution`.

[report.html](./files/solution/report.html)

---

> **Tip:** The report now runs inside the host page, with the host's own controls. Next, the same report as PDF, Excel, CSV and a picture, and by POST: [Output Formats and Rendering](../05-output-formats-and-rendering/guide.md).
