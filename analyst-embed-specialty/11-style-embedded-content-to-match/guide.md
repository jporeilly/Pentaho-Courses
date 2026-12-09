# Style Embedded Content to Match

> **Warning:**
>
> #### Workshop - Style Embedded Content to Match
>
> Put the report, the Analyzer view and the dashboard on one portal page, then make it look like one application. You write the portal's stylesheet, find out exactly where the host's CSS stops at an iframe, restyle the dashboard that lives in the page, and give its chart the portal's colors.
>
> **What you'll do**
>
> * Serve a portal page that holds all three kinds of embedded content.
> * Write the portal's brand tokens and layout in `portal.css`.
> * Fit the iframes into the portal's cards, and prove the host cannot style inside them.
> * Restyle the rendered dashboard from the portal's CSS.
> * Set the dashboard chart's colors to the portal's palette in CDE.
>
> **Prerequisites:** [Embed an Analyzer View](../07-embed-an-analyzer-view/guide.md), with `sales-by-line` saved; [Embed a CTools Dashboard](../08-embed-a-ctools-dashboard/guide.md), with `embed-sales` saved and CORS allowing `http://localhost:8000`; Chrome signed in to the User Console.
>
> **Estimated time:** 35 minutes

---

> **Note:**
>
> #### Style Embedded Content to Match
>
> The portal page, `styled.html`, is finished; its look is not. Everything you change in this workshop is in `portal.css` beside it, except the chart's colors, which belong to the dashboard.

:::: tabs

### 1. The Unstyled Portal

1. Open a terminal (**Ctrl+Alt+T**) and start the web server in this lab's folder:

```bash
cd ~/Workshop-EMB-Specialty/04-sign-on-and-styling/11-style-embedded-content-to-match
python3 serve.py
```

> **Success:** Checkpoint: `Serving /home/<you>/Workshop-EMB-Specialty/04-sign-on-and-styling/11-style-embedded-content-to-match at http://localhost:8000/  (Ctrl+C to stop)`. Leave the terminal open.

<div align="center">
<figure>
<img src="../_assets/images/l11-serve-started.png" alt="A terminal in the lab's folder after python3 serve.py, printing Serving, the lab folder's path, then at http://localhost:8000/ (Ctrl+C to stop)" width="800">
<figcaption>serve.py serving the lab's folder on port 8000</figcaption>
</figure>
</div>

2. In Chrome, go to the User Console tab and reload it. The restarts in [Pass Sign-On from the Host Application](../10-pass-sign-on-from-the-host-application/guide.md) ended its session: if the login page appears, sign in as `admin` again. Then, in a new tab beside it, open `http://localhost:8000/styled.html`.

> **Success:** Checkpoint: one long, plain page: the text **Steel Wheels** and three links, the heading **Sales by territory** over the dashboard with its blue template header and footer, then the Analyzer view and the inventory report in two small iframes.

<div align="center">
<figure>
<img src="../_assets/images/l11-unstyled.png" alt="Chrome at localhost:8000/styled.html with no styling: Steel Wheels and the links Orders Analytics Account in plain text, a large Sales by territory heading, the CDE dashboard with its blue Dashboard generated with CDE header and the territory pie, and the start of a small Analyzer frame under Sales by product line" width="800">
<figcaption>The portal with only the starter stylesheet</figcaption>
</figure>
</div>

The content works; nothing about it says "portal" yet.

### 2. The Brand and the Shell

1. Open `portal.css` from the lab's folder in Text Editor. In a second terminal (**Ctrl+Shift+T** opens a tab), run:

```bash
cd ~/Workshop-EMB-Specialty/04-sign-on-and-styling/11-style-embedded-content-to-match
gnome-text-editor portal.css &
```

2. Replace its `body` rule with the brand tokens and the page shell, below the header comment:

```css
/* 1. Brand tokens */
:root {
  --brand: #2e7d32;
  --brand-dark: #1b5e20;
  --surface: #ffffff;
  --page: #f4f6f4;
  --line: #d7e0d7;
  --text: #1b1b1b;
  --muted: #5f6b5f;
  --font: "Segoe UI", Arial, sans-serif;
  --radius: 8px;
}

/* 2. The portal shell */
body { margin: 0; background: var(--page); color: var(--text); font-family: var(--font); }

.portal-header {
  display: flex; justify-content: space-between; align-items: center;
  background: var(--brand); color: #fff; padding: 12px 24px;
}
.portal-brand { font-size: 20px; font-weight: 600; }
.portal-header nav a { color: #e8f5e9; text-decoration: none; margin-left: 16px; }
.portal-header nav a.active { color: #fff; border-bottom: 2px solid #fff; }

.portal-grid {
  display: grid; gap: 16px; padding: 16px 24px;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.card {
  background: var(--surface); border: 1px solid var(--line);
  border-radius: var(--radius); padding: 12px 16px;
}
.card-wide { grid-column: 1 / -1; }
.card h2 { font-size: 15px; font-weight: 600; color: var(--brand-dark); margin: 0 0 8px; }

.portal-footer { color: var(--muted); font-size: 12px; padding: 8px 24px 24px; }

@media (max-width: 900px) {
  .portal-grid { grid-template-columns: 1fr; }
}
```

<div align="center">
<figure>
<img src="../_assets/images/l11-css-shell.png" alt="Text Editor with portal.css open: the starter's header comment, then the root block of brand tokens, the body rule and the portal-header rules" width="800">
<figcaption>Sections 1 and 2 of portal.css</figcaption>
</figure>
</div>

3. Save the file (**Ctrl+S**) and reload the page in Chrome.

> **Success:** Checkpoint: a green portal header with **Steel Wheels** on the left and the links on the right, the dashboard in a full-width white card, and the Analyzer view and the report side by side in cards below it.

<div align="center">
<figure>
<img src="../_assets/images/l11-shell.png" alt="The portal with its shell styled: a green header with Steel Wheels and Orders, Analytics underlined, and Account; a white card titled Sales by territory holding the dashboard, whose blue header now reads Dashboard generated with CDE in small bold text; and two cards below, Sales by product line with a narrow Analyzer frame and Inventory with a small report frame" width="800">
<figcaption>The brand and the shell</figcaption>
</figure>
</div>

Every color is a token in `:root`, so a rebrand is one block of the file.

Look at the dashboard's blue header: its text, **Dashboard generated with CDE**, is now small and bold. The template draws it as an `h2`, and it sits inside the card, so `.card h2` matched it as well as the portal's own card titles. The dashboard is part of this page, and the page's rules reach it, wanted or not. Part 4 uses that on purpose.

### 3. Where the Host's CSS Stops

1. Add the iframe rule to the end of `portal.css`:

```css
/* 3. Iframes: no border of their own, the card's width, a fixed height.
   A cross-origin page cannot tell the host its height, so the host sets it. */
.embed-frame {
  display: block; width: 100%; height: 460px;
  border: 0; background: var(--surface);
}
```

2. Save and reload. Scroll down to the two lower cards.

> **Success:** Checkpoint: both iframes fill their cards' width, 460 pixels high, with no frame border, and the portal's footer, **Steel Wheels, Inc. - analytics by Pentaho**, is below them.

<div align="center">
<figure>
<img src="../_assets/images/l11-frames.png" alt="The lower half of the portal: the Sales by product line card with the Analyzer table of seven product lines, Classic Cars 2,091,601 first, and the Inventory card with the Steel Wheels report for Classic Cars, both frames filling their cards, and the footer Steel Wheels, Inc. - analytics by Pentaho" width="800">
<figcaption>The frames fill their cards</figcaption>
</figure>
</div>

3. Try to reach inside one. Press `F12`, open the **Console** tab, and run:

```javascript
document.querySelector(".embed-frame").contentDocument
```

> **Success:** Checkpoint: the console prints `null`. The host page cannot read, or style, the document inside the frame.

<div align="center">
<figure>
<img src="../_assets/images/l11-console-null.png" alt="The Console tab beside the page: the dashboard's log lines, two red SecurityError lines saying a frame with origin http://localhost:8080 was blocked from accessing a cross-origin frame, then the typed document.querySelector(&quot;.embed-frame&quot;).contentDocument and the answer null" width="800">
<figcaption>contentDocument is null</figcaption>
</figure>
</div>

The console also holds red `SecurityError` lines from `API.js`: *Blocked a frame with origin "http://localhost:8080" from accessing a cross-origin frame*. That is the Analyzer view, inside its frame, trying to read the host window, and being stopped by the same rule from the other side. They are expected, and the view works without it.

4. Add this rule to the end of `portal.css`, save, and reload:

```css
table { font-family: Georgia, serif; }
```

> **Success:** Checkpoint: nothing inside the iframes changes: the Analyzer table keeps its own sans-serif font. Delete the rule again and save.

<div align="center">
<figure>
<img src="../_assets/images/l11-table-rule.png" alt="The two framed cards with the table rule in place, unchanged: the Analyzer table still in its own sans-serif font and the report as before" width="800">
<figcaption>The table rule does not reach the frames</figcaption>
</figure>
</div>

The rule is valid CSS; it never reaches the frames' documents.

> **Under the hood:**
>
> #### An iframe from another origin is a sealed page
>
> Each iframe holds a separate document, loaded from `localhost:8080`, with its own styles. The browser's same-origin policy stops the host page, from `localhost:8000`, from reading or changing that document, so `contentDocument` is `null`, no host CSS rule applies inside it, and the host cannot measure its height to resize the frame. The seal works in both directions, which is what the Analyzer's `SecurityError` lines show. What the host controls is the frame: its size, border, background and position.
>
> **Why it matters:** the look of an embedded report or Analyzer view is set where it is made: the report's styles in Report Designer, and Analyzer's own options. Plan for that before promising a pixel-perfect match.

### 4. Restyle the Dashboard

1. In the developer tools, select the **Elements** tab and expand `<div id="salesDash" class="embed-dashboard">`, then the `<div>` inside it. Note the `id` values of the rows.

> **Success:** Checkpoint: the rows are `embed-sales_alias1_Header`, `embed-sales_alias1_Spacer`, `embed-sales_alias1_Body`, and further down `embed-sales_alias1_Small_Space` and `embed-sales_alias1_Footer`.

<div align="center">
<figure>
<img src="../_assets/images/l11-elements-ids.png" alt="The Elements tab: section class card card-wide holding the h2 Sales by territory and div id=salesDash class=embed-dashboard, inside it div class=embed-sales_alias1_container with rows embed-sales_alias1_Header, embed-sales_alias1_Spacer and embed-sales_alias1_Body, and inside the body embed-sales_alias1_Panel_1 selected" width="800">
<figcaption>Every id carries the dashboard's alias</figcaption>
</figure>
</div>

The template's rows are called `Header` and `Footer` in CDE, but an embedded dashboard puts its alias in front of every id, as you saw in [Embed a CTools Dashboard](../08-embed-a-ctools-dashboard/guide.md). A rule for `#Header` would match nothing.

2. Add the dashboard rules to the end of `portal.css`:

```css
/* 4. The CDE dashboard: inside this page, so the portal's font applies,
   and the template's own header and footer rows are hidden.
   An embedded dashboard prefixes every id with an alias, so the Header
   row is embed-sales_alias1_Header: match the end of the id, which
   holds whatever alias number the dashboard is given. */
.embed-dashboard { font-family: var(--font); min-height: 380px; }
.embed-dashboard [id$="_Header"],
.embed-dashboard [id$="_Footer"] { display: none; }
/* CCC writes each label's font inline (style="font: 10px OpenSansRegular"),
   which beats any stylesheet rule that is not !important. */
.embed-dashboard svg text { font-family: var(--font) !important; fill: var(--text); }
```

<div align="center">
<figure>
<img src="../_assets/images/l11-css-dashboard.png" alt="Text Editor with the end of portal.css: section 3's embed-frame rule, then section 4 with its comment, the embed-dashboard rule, the two id-ends-with selectors for _Header and _Footer set to display none, and the svg text rule with !important" width="800">
<figcaption>Section 4 of portal.css</figcaption>
</figure>
</div>

3. Save and reload.

> **Success:** Checkpoint: the dashboard card shows its two panels and the pie without the template's blue header or its footer, and the legend and the **Territory_Sales** label are in the portal's sans-serif font.

<div align="center">
<figure>
<img src="../_assets/images/l11-dashboard-styled.png" alt="The portal with the dashboard restyled: the Sales by territory card holds the two grey panels and the pie with no blue header and no footer, the legend APAC, EMEA, Japan, NA and the Territory_Sales label in a sans-serif font" width="800">
<figcaption>The dashboard restyled by the portal</figcaption>
</figure>
</div>

The same stylesheet reached the dashboard and could not reach the iframes: that is the difference between rendering into the page and framing.

> **Under the hood:**
>
> #### Two selectors that survive the dashboard
>
> `[id$="_Header"]` matches any element whose id *ends* with `_Header`, so it holds whatever the alias is: `embed-sales_alias1_Header` today, `embed-sales_alias2_Header` if the page ever renders a second copy. The chart's labels needed `!important` for a different reason: CCC writes each label's font into the element itself, `style="font: 10px OpenSansRegular"`, and an inline style beats every stylesheet rule that is not `!important`. That font is a webfont from the Pentaho Server, which answers the host page's request for it with `401` (the console lists both), so in the host the labels fall back to a serif.
>
> **Why it matters:** style an embedded dashboard by the parts of its ids that you named in CDE, never by the alias the renderer adds, and expect to need `!important` for anything a chart library draws inline.

### 5. The Chart's Colors

1. Go to the User Console tab. Open **Browse Files**, select the **Embed** folder under **Public**, and select **Embed Sales**.

<div align="center">
<figure>
<img src="../_assets/images/l11-browse-edit.png" alt="Browse Files with Public, Embed selected in Folders, Embed Sales selected in Files, the other Embed files below it, and File Actions listing Open, Open in a new window, Edit, Cut, Copy, Move to Trash and more" width="800">
<figcaption>Embed Sales selected in Browse Files</figcaption>
</figure>
</div>

2. Under **File Actions**, select **Edit**. The dashboard opens in CDE, on its layout.
3. Select the **Components Panel** (the second icon at the top right), expand **Charts**, and select **Territory_SalesChart**. Select **Advanced Properties** over the property list.
4. Select the value of **colors**, which is `[]`. A **String Array** editor opens with one empty row. Type `#2e7d32` in it, select **Add**, type `#66bb6a` in the new row, and the same for `#a5d6a7` and `#1b5e20`:

<div align="center">
<figure>
<img src="../_assets/images/l11-colors-editor.png" alt="The String Array dialog over CDE with Ok, Cancel and Add, and four rows: #2e7d32, #66bb6a, #a5d6a7 and #1b5e20" width="800">
<figcaption>The four greens, one per row</figcaption>
</figure>
</div>

5. Select **Ok**.

> **Success:** Checkpoint: **colors** reads `["#2e7d32","#66bb6a" (...)`.

<div align="center">
<figure>
<img src="../_assets/images/l11-colors-set.png" alt="CDE's Components panel with Territory_SalesChart selected under Charts, and in Advanced Properties the colors row highlighted with the value [&quot;#2e7d32&quot;,&quot;#66bb6a&quot; (...)" width="800">
<figcaption>The chart's colors property set</figcaption>
</figure>
</div>

6. Select **Save** in the CDE toolbar. Go to the portal tab and reload it.

> **Success:** Checkpoint: the pie's four slices are the portal's four greens, APAC the first, `#2e7d32`.

<div align="center">
<figure>
<img src="../_assets/images/l11-dashboard-green.png" alt="The finished portal: green header, the Sales by territory card with the pie in four greens and the legend APAC, EMEA, Japan, NA in the same greens, and below it the Analyzer table and the inventory report in their cards" width="800">
<figcaption>The finished portal</figcaption>
</figure>
</div>

7. Close the developer tools (`F12`). In the serve.py terminal, stop the web server with **Ctrl+C**.

<div align="center">
<figure>
<img src="../_assets/images/l11-serve-stopped.png" alt="The serve.py terminal listing its requests, 200 for styled.html and portal.css and 404 for the footer logo, a language file and favicon.ico, then ^C and the shell prompt again" width="800">
<figcaption>serve.py stopped</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### CSS styles the page; CCC draws the chart
>
> CCC renders a chart as SVG from the component's properties, and sets each mark's fill color itself, from its color list. A CSS rule in the host page could override a fill, but by the order of the SVG elements, not by what the slice means, and the next CCC version could change that order. The chart's own color property keeps the meaning: the first territory always gets the first color.
>
> **Why it matters:** style the page around a chart with CSS, and the chart's data colors in the chart. The two then survive a dashboard or portal upgrade independently.

::::

## Troubleshooting <!-- no-step -->

<details>

<summary>The dashboard card stays empty</summary>

Open the **Console** tab (`F12`).

- `require is not defined`, and the two iframes showing `HTTP Status 401 – Unauthorized`: the browser has no Pentaho session, usually because the server restarted in [Pass Sign-On from the Host Application](../10-pass-sign-on-from-the-host-application/guide.md). Sign in to the User Console as `admin` in another tab of the same Chrome window, then reload.
- A message naming `Access-Control-Allow-Origin`, with the iframes showing their content (a frame does not need CORS): Chrome is using cached copies of CDF's files from before CORS was on, or the CORS setting is not in place. See **The status line says the dashboard did not load** in the troubleshooting of [Embed a CTools Dashboard](../08-embed-a-ctools-dashboard/guide.md).

</details>

<details>

<summary>A change to portal.css does not show</summary>

Chrome may be using its cached copy. Reload with **Ctrl+Shift+R**. Check also that you saved the file in Text Editor (**Ctrl+S**).

</details>

<details>

<summary>The template's header and footer are still there</summary>

The selectors must match the ends of the ids, with the underscore: `[id$="_Header"]` and `[id$="_Footer"]`, inside `.embed-dashboard`. A rule for `#Header` matches nothing in an embedded dashboard.

</details>

<details>

<summary>The pie's colors did not change</summary>

The dashboard was not saved, or the page still has the old one. In CDE, select **Save** again, then reload the portal with **Ctrl+Shift+R**. Each color must be its own row in the String Array editor, with its `#`.

</details>

<details>

<summary>The serve.py terminal lists 404 lines</summary>

They are expected. The dashboard asks for a few files by paths relative to the page, such as its footer logo and a language file, and those go to `localhost:8000`, which does not have them. The logo belongs to the footer row that part 4 hides, and the dashboard works without the language file.

</details>

## Lab Files

Click a file to download. Every file is also on disk in this workshop's folder, `~/Workshop-EMB-Specialty/04-sign-on-and-styling/11-style-embedded-content-to-match`.

The portal page, finished, which reads `portal.css` beside it:

[styled.html](./files/styled.html)

The stylesheet you write, as a starter:

[portal.css](./files/portal.css)

The static web server:

[serve.py](./files/serve.py)

### Solution <!-- no-step -->

The finished stylesheet. Copy it over your own `portal.css` to compare.

[portal.css](./files/solution/portal.css)

---

> **Tip:** The portal now has a report, an analysis and a dashboard, signed in and styled. Next, you build one for a customer on your own: [Capstone: Analytics Inside a Customer Portal](../12-capstone-analytics-inside-a-customer-portal/guide.md).
