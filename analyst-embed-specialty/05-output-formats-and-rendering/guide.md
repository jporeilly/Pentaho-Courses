# Output Formats and Rendering

> **Warning:**
>
> #### Workshop - Output Formats and Rendering
>
> One report, six formats, three ways to deliver them. You extend a host page so each format goes where it belongs: HTML and PDF in a frame, a page as a picture, spreadsheets as downloads. Then you run the same report by POST, and from a terminal with `curl`, as a host application's server would.
>
> **What you'll do**
>
> * Compare what the browser does with each `output-target` in a frame.
> * Route each format to the frame, an image element or a download link.
> * Ask for one physical page of a paged HTML report.
> * Run the report from an HTML form by POST, with no parameters in the URL.
> * Fetch a PDF with `curl`, signed in with Basic authentication, and reuse its session.
>
> **Prerequisites:** [Embed a Report with Parameters](../04-embed-a-report-with-parameters/guide.md), with `embed-inventory.prpt` in **Public > Embed**; Chrome signed in to the User Console.
>
> **Estimated time:** 30 minutes

---

> **Note:**
>
> #### Output Formats and Rendering
>
> Every format in this workshop comes from the same `generatedContent` URL. Only `output-target` changes, and with it the exporter the reporting engine uses and the content type the browser receives.

:::: tabs

### 1. Every Format in a Frame

1. Open a terminal in this lab's folder and start the web server:

```bash
cd ~/Workshop-EMB-Specialty/02-embedding-reports/05-output-formats-and-rendering
python3 serve.py
```

> **Success:** Checkpoint: `Serving /home/<you>/Workshop-EMB-Specialty/02-embedding-reports/05-output-formats-and-rendering at http://localhost:8000/  (Ctrl+C to stop)`. If it says `Address already in use`, the last workshop's server is still running: stop it with **Ctrl+C** in its terminal.

<div align="center">
<figure>
<img src="../_assets/images/l05-serve-started.png" alt="A terminal in the lab's folder after python3 serve.py, printing Serving, the lab folder's path, then at http://localhost:8000/ (Ctrl+C to stop)" width="800">
<figcaption>serve.py serving this lab's folder</figcaption>
</figure>
</div>

2. In Chrome, where you are signed in to the User Console, open `http://localhost:8000/formats.html`.

> **Success:** Checkpoint: the header **Steel Wheels Portal - Output Formats**, a **Format** picker set to **HTML, one page**, and the report for Classic Cars in Australia in the frame.

<div align="center">
<figure>
<img src="../_assets/images/l05-formats-start.png" alt="formats.html with Format set to HTML, one page, the generatedContent URL ending output-target=table/html;page-mode=stream, and the Steel Wheels Sales Report for Product Line: Classic Cars in the frame, above The same report, POSTed and its Run Motorcycles in France by POST button" width="800">
<figcaption>The host page, as it starts</figcaption>
</figure>
</div>

3. Set **Format** to each value in turn, and note what the frame does:

| Format | What Chrome does with it in a frame |
| ------ | ----------------------------------- |
| **HTML, one page** | Shows the whole report as one long page |
| **HTML, paged** | Shows the first physical page only |
| **PDF** | Shows Chrome's PDF viewer, with its own toolbar and page thumbnails |
| **PNG, first page** | Shows the first page as a picture, at its own pixel size |
| **Excel (XLSX)** | Downloads `embed-inventory.xlsx`; the frame never shows the spreadsheet, only what is left of the last format |
| **CSV** | Downloads `embed-inventory.csv`; the frame keeps what it showed before |

<div align="center">
<figure>
<img src="../_assets/images/l05-frame-pdf.png" alt="formats.html with Format set to PDF: the frame holds Chrome's PDF viewer for embed-inventory.pdf, page 1 of 2 at 100%, with page thumbnails on the left and the Classic Cars report on the right" width="800">
<figcaption>PDF: Chrome's viewer inside the frame</figcaption>
</figure>
</div>

<div align="center">
<figure>
<img src="../_assets/images/l05-frame-png.png" alt="formats.html with Format set to PNG, first page: the URL ends output-target=pageable/X-AWT-Graphics;image-type=png&amp;accepted-page=0, and the frame shows the report's first page as a picture" width="800">
<figcaption>PNG: the first page as a picture</figcaption>
</figure>
</div>

<div align="center">
<figure>
<img src="../_assets/images/l05-frame-xlsx.png" alt="formats.html with Format set to Excel (XLSX): Chrome's download bubble shows embed-inventory.xlsx, 38.2 KB, Done, and the frame holds only a broken-image icon left from the PNG" width="800">
<figcaption>XLSX: a download, not a view</figcaption>
</figure>
</div>

<div align="center">
<figure>
<img src="../_assets/images/l05-frame-csv.png" alt="formats.html with Format set to CSV and its URL ending output-target=table/csv;page-mode=stream: the frame still shows the previous format's Classic Cars report" width="800">
<figcaption>CSV: downloaded, while the frame keeps the last report</figcaption>
</figure>
</div>

4. Open the **Files** app and its **Downloads** folder, and open `embed-inventory.csv` with **Text Editor**.

> **Success:** Checkpoint: the file starts with the report's title lines, then the columns **Product Code**, **Product Name**, **Quantity in Stock** and **Buy Price**, one line per order line for Classic Cars in Australia.

A frame is the right place for half of these formats and the wrong place for the rest.

> **Under the hood:**
>
> #### The exporter sets the content type, and the browser decides
>
> For each `output-target` the reporting plugin picks an exporter and sends its output with a matching `Content-Type`: `text/html`, `application/pdf`, `image/png`, `text/csv`, or the spreadsheet type. Chrome renders the types it can display in place, and saves the others as downloads. Open the **Network** tab (`F12`), select the `generatedContent` request, and compare **Content-Type** under **Response Headers** for each format.
>
> **Why it matters:** the host page never needs to know how a PDF or an XLSX is built. It needs to know which element to give the URL to.

### 2. Route Each Format

1. Open a second terminal tab (`Ctrl+Shift+T`), and open `formats.html` in **Text Editor**:

```bash
cd ~/Workshop-EMB-Specialty/02-embedding-reports/05-output-formats-and-rendering
gnome-text-editor formats.html &
```

2. Find the `show` function in the `<script>` block, under the comment `// TODO (part 2)`.

<div align="center">
<figure>
<img src="../_assets/images/l05-editor-starter.png" alt="Text Editor with formats.html: the constants BASE, IN_FRAME and AS_IMAGE, the reportUrl function that sets accepted-page to 0 for the picture, the TODO (part 2) comment above a show function that sends every URL to the frame, and the TODO (part 4) comment" width="800">
<figcaption>The starter: every format goes to the frame</figcaption>
</figure>
</div>

3. Replace the comment and the function with this version, which sends inline formats to the frame, the PNG to the image element and the rest to the **Download** link:

```javascript
    function show() {
      const target = document.getElementById("format").value;
      const url = reportUrl(target);
      const frame = document.getElementById("frame");
      const picture = document.getElementById("picture");
      const download = document.getElementById("download");
      document.getElementById("url").textContent = url;

      frame.classList.toggle("hidden", !IN_FRAME.includes(target));
      picture.classList.toggle("hidden", target !== AS_IMAGE);
      download.classList.toggle("hidden", IN_FRAME.includes(target) || target === AS_IMAGE);

      if (IN_FRAME.includes(target)) frame.src = url;
      else if (target === AS_IMAGE) picture.src = url;
      else download.href = url;
    }
```

<div align="center">
<figure>
<img src="../_assets/images/l05-editor-routed.png" alt="Text Editor with formats.html after the change: the show function toggles the hidden class on the frame, the picture and the download link, then gives the URL to the one that shows" width="800">
<figcaption>The new show function</figcaption>
</figure>
</div>

4. Save the file (`Ctrl+S`) and reload the page in Chrome. Set **Format** to **PNG, first page**, then to **CSV**.

> **Success:** Checkpoint: for **PNG, first page** the frame disappears and the first page shows as a picture under the URL; for **CSV** a **Download** link appears beside the picker and nothing loads until you select it.

<div align="center">
<figure>
<img src="../_assets/images/l05-routed-png.png" alt="formats.html with Format set to PNG, first page: no frame border, and the report's first page as a picture, Classic Cars rows down to page number 1" width="800">
<figcaption>PNG in an image element, not a frame</figcaption>
</figure>
</div>

<div align="center">
<figure>
<img src="../_assets/images/l05-routed-csv.png" alt="formats.html with Format set to CSV: a Download link beside the picker, the CSV URL under it, no frame, and the POST form straight below" width="800">
<figcaption>CSV behind a Download link</figcaption>
</figure>
</div>

`IN_FRAME` and `AS_IMAGE`, near the top of the script, are the lists the function checks. `reportUrl` already adds `accepted-page=0` for the picture: the PNG exporter draws one physical page, and has to be told which.

### 3. One Page at a Time

1. Set **Format** to **HTML, paged**, and copy the URL shown above the frame.

<div align="center">
<figure>
<img src="../_assets/images/l05-html-paged.png" alt="formats.html with Format set to HTML, paged: the URL ends output-target=table/html;page-mode=page, and the frame shows the first page of the Classic Cars report" width="800">
<figcaption>Paged HTML: the first physical page</figcaption>
</figure>
</div>

2. In a new tab, open that URL with `&accepted-page=1` added at the end.

> **Success:** Checkpoint: the second physical page, with no logo or title: the column headings, the rest of the Classic Cars rows, **Total for Product Line: Classic Cars** of **310,536**, and the page number **2** at the foot. `accepted-page` counts from `0`.

<div align="center">
<figure>
<img src="../_assets/images/l05-accepted-page-1.png" alt="A Chrome tab at the generatedContent URL with accepted-page=1: the Product Code to Buy Price headings, Classic Cars rows from S18_3278 to S700_2824, Total for Product Line: Classic Cars 310,536, and page number 2 at the bottom" width="800">
<figcaption>accepted-page=1 is the second page</figcaption>
</figure>
</div>

Paged HTML is what the report viewer uses for its page buttons. A host page that wants page buttons of its own changes `accepted-page`; most host pages use `page-mode=stream` and let the frame scroll.

3. Close the tab and go back to `formats.html`.

### 4. Run It by POST

1. In `formats.html`, find the comment `// TODO (part 4)` and replace it with these lines:

```javascript
    document.getElementById("postForm").action = BASE;
    document.getElementById("postForm").addEventListener("submit", function () {
      document.getElementById("format").value = "table/html;page-mode=stream";
      document.getElementById("frame").classList.remove("hidden");
      document.getElementById("picture").classList.add("hidden");
      document.getElementById("download").classList.add("hidden");
      document.getElementById("url").textContent = "POST " + BASE + " (parameters in the request body)";
    });
```

<div align="center">
<figure>
<img src="../_assets/images/l05-editor-post.png" alt="Text Editor with formats.html: below the show function, the form's action set to BASE and a submit listener that sets the picker to HTML, one page, shows the frame and writes the POST line" width="800">
<figcaption>The form, pointed at the report</figcaption>
</figure>
</div>

2. Save the file and reload the page. Under **The same report, POSTed**, select **Run Motorcycles in France by POST**.

> **Success:** Checkpoint: the frame shows the report grouped under **Product Line: Motorcycles**, and the line above it reads `POST http://localhost:8080/pentaho/api/repos/%3Apublic%3AEmbed%3Aembed-inventory.prpt/generatedContent (parameters in the request body)`.

<div align="center">
<figure>
<img src="../_assets/images/l05-post-result.png" alt="formats.html after Run Motorcycles in France by POST: the POST line above the frame, and the report for Product Line: Motorcycles in the frame" width="800">
<figcaption>The report, run by POST</figcaption>
</figure>
</div>

3. Open the **Network** tab (`F12`), select the button again, and select the new `generatedContent` request.

> **Success:** Checkpoint: under **Headers** the **Request Method** is `POST` and the **Request URL** has no query string; under **Payload**, **Form data** shows `product_var` **Motorcycles**, `country_var` **France** and `output-target` **table/html;page-mode=stream**.

<div align="center">
<figure>
<img src="../_assets/images/l05-post-network.png" alt="The Network tab beside the page: the generatedContent request's Headers show Request URL ending generatedContent with no query string, Request Method POST, Status Code 200 OK, and Content-Type text/html;charset=UTF-8" width="800">
<figcaption>A POST, with nothing after the path</figcaption>
</figure>
</div>

<div align="center">
<figure>
<img src="../_assets/images/l05-post-payload.png" alt="The same request's Payload tab: Form data with product_var Motorcycles, country_var France and output-target table/html;page-mode=stream" width="800">
<figcaption>The parameters, in the request body</figcaption>
</figure>
</div>

The form's `target="frame"` names the iframe (its `name="frame"`), so the response loads there and the host page stays where it is.

4. Close the developer tools (`F12`).

### 5. Fetch a File From a Server

1. In the serve.py terminal, stop the web server with **Ctrl+C**. Then set the report's URL, and fetch it as a PDF signed in as `suzy`; `curl` asks for her password, and nothing writes it down:

```bash
URL="http://localhost:8080/pentaho/api/repos/%3Apublic%3AEmbed%3Aembed-inventory.prpt/generatedContent?product_var=Ships&country_var=USA&output-target=pageable/pdf"
curl -u suzy -c ~/pentaho-session.txt -o ~/Downloads/ships-usa.pdf "$URL"
```

<div align="center">
<figure>
<img src="../_assets/images/l05-curl-password-prompt.png" alt="The terminal after the curl command, waiting at Enter host password for user 'suzy':" width="800">
<figcaption>curl asks for the password</figcaption>
</figure>
</div>

2. Type `suzy`'s password and press **Enter**.

> **Success:** Checkpoint: `curl`'s progress table ends with 100 and about 17,000 bytes received.

3. Fetch the CSV with the same session, and no credentials, and look at its first lines:

```bash
curl -b ~/pentaho-session.txt -o ~/Downloads/ships-usa.csv "${URL/pageable\/pdf/table/csv;page-mode=stream}"
head -3 ~/Downloads/ships-usa.csv
```

> **Success:** Checkpoint: a second progress table with no password prompt, and the CSV starts with the report's title lines, `Steel Wheels Sales Report` and `As of` with today's date.

<div align="center">
<figure>
<img src="../_assets/images/l05-curl-done.png" alt="The terminal: the PDF fetched, 17078 bytes, after the password prompt; the CSV fetched with -b and no prompt, 3168 bytes; and head -3 showing Steel Wheels Sales Report and As of 12-08-2026 among commas" width="800">
<figcaption>The PDF with a password, the CSV with the session</figcaption>
</figure>
</div>

4. Find the column names and the first rows, then delete the session file:

```bash
grep -m 4 -E "Product Code|S[0-9]+_" ~/Downloads/ships-usa.csv
rm ~/pentaho-session.txt
```

> **Success:** Checkpoint: `Product Code,Product Name,,,Quantity in Stock,,Buy Price`, then ships such as `1999 Yamaha Speed Boat`, `HMS Bounty` and `The USS Constitution Ship`.

<div align="center">
<figure>
<img src="../_assets/images/l05-curl-csv.png" alt="The terminal: grep prints Product Code,Product Name,,,Quantity in Stock,,Buy Price and the rows for S18_3029 1999 Yamaha Speed Boat, S700_2047 HMS Bounty and S700_2610 The USS Constitution Ship, then rm removes the session file" width="800">
<figcaption>The CSV's columns and rows</figcaption>
</figure>
</div>

5. Open the PDF:

```bash
evince ~/Downloads/ships-usa.pdf &
```

> **Success:** Checkpoint: `ships-usa.pdf` opens at page 1 of 3, with the report grouped under **Product Line: Ships**.

<div align="center">
<figure>
<img src="../_assets/images/l05-ships-pdf.png" alt="Document Viewer with ships-usa.pdf, page 1 of 3: the Steel Wheels Sales Report for Product Line: Ships, starting with S18_3029 1999 Yamaha Speed Boat" width="800">
<figcaption>The PDF a server fetched</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### Basic authentication signs in once, and the session cookie does the rest
>
> The first request carried an `Authorization: Basic` header, which the Pentaho Server checked against its security provider before running the report. Its response set a `JSESSIONID` cookie, which `-c` saved in `~/pentaho-session.txt`; the second request sent only that cookie, with `-b`. Every new session costs the server memory and start-up work, and lasts 30 minutes by default, so a script that signs in on every call fills the server with sessions it never uses again. The cookie file is as good as a password while the session lasts, which is why you deleted it.
>
> **Why it matters:** a host application's server that fetches Pentaho files keeps one session per service account and reuses it, and keeps that account's password in its own secret store, never in code.

::::

## Troubleshooting

<details>

<summary>The frame shows HTTP Status 401 - Unauthorized</summary>

Chrome has no Pentaho session: the User Console signed you out, or the page is open in an incognito window. Sign in to the User Console at `http://localhost:8080/pentaho` in the same Chrome window, and reload `formats.html`.

</details>

<details>

<summary>curl saves a small file that is not a PDF</summary>

The password was wrong, so the server sent its 401 page instead of the report. Run `file ~/Downloads/ships-usa.pdf`: a real report says `PDF document`. Run the `curl -u suzy` command again.

</details>

<details>

<summary>serve.py fails with "Address already in use"</summary>

Another program, often the last workshop's `serve.py`, is listening on port `8000`. Stop it with **Ctrl+C** in its terminal, or start this one on another port with `python3 serve.py --port 8001` and open `http://localhost:8001/formats.html`.

</details>

## Lab Files

Click a file to download. Every file is also on disk in this workshop's folder, `~/Workshop-EMB-Specialty/02-embedding-reports/05-output-formats-and-rendering`.

The host page you extend in parts 2 and 4:

[formats.html](./files/formats.html)

The static web server:

[serve.py](./files/serve.py)

### Solution <!-- no-step -->

The finished host page, with every format routed and the POST form wired. Serve the `solution` folder with `python3 serve.py --root solution` to compare.

[formats.html](./files/solution/formats.html)

---

> **Tip:** Reports are done: by URL, with parameters, in any format. Next, the two kinds of content users interact with, Analyzer views and CTools dashboards: [Overview of Embedded Analyzer and Dashboards](../06-overview-of-embedded-analyzer-and-dashboards/guide.md).
