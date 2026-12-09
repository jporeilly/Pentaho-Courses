# Capstone: Analytics Inside a Customer Portal

> **Capstone Project — bring it all together.**

You're the Pentaho developer at Steel Wheels, and Mobile Classics, a dealer group that sells Steel Wheels models across France, is getting a portal. Its buyers want to see, without leaving the portal or signing in twice, what they buy by product line, how sales run across Steel Wheels' territories, and what stock they can order from, in Mobile Classics' own colors. The portal team has handed you an empty page and their brand; the analytics are yours.

This capstone exercises every module of the course: Embedding Reports, Embedding Analyzer and Dashboards, and Sign-On and Styling.

> **Objectives:**
>
> - Build one portal page, served from its own origin, that embeds a parameterized report with a PDF download, an Analyzer view in read-only mode with a CSV export, and a CDE dashboard rendered into the page.
> - Drive all three from the portal: one product-line picker sets the report and the dashboard; the territory is fixed by the portal for the dealer.
> - Keep every credential out of the portal: no password in a file, a URL or a script, and URL parameter authentication off.
> - Match the portal's brand, and document what the portal's CSS can and cannot reach.
> - Produce something portfolio-worthy ("I built this for my Specialty course accreditation").
>
> **Estimated time:** 90-120 minutes for a clean, documented portal.

---

## Inputs

You start from the server as [Style Embedded Content to Match](../11-style-embedded-content-to-match/guide.md) left it: `embed-inventory.prpt`, `sales-by-line` and `embed-sales` in **Public > Embed**, and CORS allowing `http://localhost:8000`. The capstone ships the portal team's starter:

| File | What it is | Where you use it |
| ---- | ---------- | ---------------- |
| [index.html](./files/index.html) | The portal page with three empty cards, each naming the requirement it holds | Every stage |
| [portal.css](./files/portal.css) | Mobile Classics' brand tokens, fixed by the portal team | Stage 6 |
| [serve.py](./files/serve.py) | The static web server from the workshops | Stage 1 |
| [capstone-decisions-template.md](./files/capstone-decisions-template.md) | The headings of the decision record the portal team expects | Stage 7 |

| Fact | Value |
| ---- | ----- |
| The dealer's country | `France` |
| The dealer's territory | `EMEA` |
| The portal's user | `suzy`, standing for a Mobile Classics buyer |
| The portal's origin | `http://localhost:8000` |

The picture shows what you are building, from the server's content to the portal's three cards.

<div align="center">
<figure>
<img src="../_assets/images/capstone-mobile-classics.png" alt="Mobile Classics' portal at http://localhost:8000, signed in to Pentaho as suzy: a header in the brand from portal.css whose product-line picker sets the dashboard and the report, and three cards; Our sales by territory is embed-sales, the CDE dashboard, rendered into a div with no iframe and its productLine from the picker; What we buy is sales-by-line, the Analyzer view, read-only for EMEA in an iframe with a CSV link; Stock to order is embed-inventory.prpt, the parameterized report, output only for France and the picker's product line in an iframe with a PDF link; all three come from Public &gt; Embed on the Pentaho Server at http://localhost:8080, with sign-on through suzy's own Pentaho session, URL parameter authentication off, CORS allowing http://localhost:8000 and no password anywhere; capstone/solution holds index.html, portal.css, the screenshot portal.png and decisions.md" width="800">
<figcaption>Mobile Classics: one page, three cards, no password</figcaption>
</figure>
</div>

Read it from the bottom up: every card's content stays on the Pentaho Server, and the portal only decides which content, with which values, in which way it reaches the page.

## Required behavior

Each stage names the module that taught it. The steps are yours to choose: the brief says what done looks like, not how to get there.

### 1. The portal shell *(Getting Started)*

The workshop folder already holds `index.html`, `portal.css`, `serve.py` and the decisions template in `~/Workshop-EMB-Specialty/capstone/solution/`; if it does not, copy them there from **Lab Files**. Serve that folder at `http://localhost:8000` with `python3 serve.py`. Keep the portal's script in `index.html`: the accreditation checks read it there.

**Done when** `http://localhost:8000/` opens the Mobile Classics page with its three empty cards.

### 2. Stock to order from *(Embedding Reports)*

The **Stock to order from** card embeds `embed-inventory.prpt` as output only, for the dealer's country, and for the product line the portal's picker shows. Beside it, a link downloads the same report, with the same values, as a PDF.

**Done when** changing the picker changes the report, the frame shows no prompt panel, and the PDF link gives a PDF for the same product line in France.

### 3. What we buy *(Embedding Analyzer and Dashboards)*

The **What we buy, by product line** card embeds `sales-by-line` in Analyzer's read-only viewer, for the dealer's territory. A link exports the same view as CSV.

**Done when** the card shows the view with no **Available Fields** or **Save**, for EMEA, and the CSV link gives the EMEA figures.

### 4. Our sales by territory *(Embedding Analyzer and Dashboards)*

The **Our sales by territory** card renders `embed-sales` into the page, with no iframe, and the portal's product-line picker drives the dashboard's `productLine` parameter.

**Done when** one change of the picker updates both the report and the dashboard's pie, and the **Elements** tab shows the dashboard inside the card.

### 5. Signed in, safely *(Sign-On and Styling)*

The portal works for a browser signed in to Pentaho as `suzy`, and for nobody else.

**Done when** `requestParameterAuthenticationEnabled` is `false` on the server; no file in `capstone/solution/` contains a password, and no URL the portal builds carries one; and an incognito window with no Pentaho session gets no data: the frames answer `401`, and the dashboard does not load.

### 6. Mobile Classics' look *(Sign-On and Styling)*

**Done when** the page uses the brand tokens in `portal.css` throughout (header, cards, fonts); the iframes sit in their cards with no border of their own; the dashboard's template header and footer are hidden; and the pie uses colors from the brand.

### 7. Hand-over *(the whole course)*

Write the decision record from the template, and take a screenshot of the finished page. See **Deliverables** for the exact list.

---

## Suggested shape

```text
http://localhost:8000/                         ~/Workshop-EMB-Specialty/capstone/solution/
├── header                                     Mobile Classics brand, product-line picker
├── Our sales by territory (wide card)         embed-sales.wcdf, rendered into a <div>, productLine from the picker
├── What we buy, by product line               sales-by-line.xanalyzer, /viewer, TERRITORY=EMEA; CSV export link
└── Stock to order from                        embed-inventory.prpt, /generatedContent, country_var=France,
                                               product_var from the picker; PDF link

~/Workshop-EMB-Specialty/capstone/solution/
├── index.html          the portal page, with its script
├── portal.css          the brand tokens, and your layout and embedding rules
├── serve.py
├── decisions.md        the decision record
└── portal.png          a screenshot of the finished page
```

---

## Hints for the tricky bits

- **One picker, two listeners.** The picker's change handler is the one place that knows the product line; have it set the report frame's URL and call the dashboard's parameter method. Keep the dashboard object in a variable the handler can reach.
- **Build URLs from parts.** A product line such as `Trucks and Buses` has spaces. Build query strings with `URLSearchParams`, and the repository id with `encodeURIComponent`, as in [Embed a Report with Parameters](../04-embed-a-report-with-parameters/guide.md).
- **The PDF is the same URL with one value changed.** Only `output-target` differs, as in [Output Formats and Rendering](../05-output-formats-and-rendering/guide.md).
- **Viewer, not editor.** The dealer must not edit or save Steel Wheels' content: [Embed an Analyzer View](../07-embed-an-analyzer-view/guide.md) shows what each endpoint allows.
- **The dashboard loads before the picker can drive it.** `require` is asynchronous: the dashboard object exists only inside its callback. Wire the handler there, or guard it until the dashboard is ready.
- **Test sign-on in an incognito window.** Your usual window is signed in as `admin`, which hides every sign-on mistake. Sign in as `suzy` in an incognito window (**Ctrl+Shift+N**), as in [Pass Sign-On from the Host Application](../10-pass-sign-on-from-the-host-application/guide.md), and open the portal in the same window.
- **Search for secrets before you hand in.** `grep -ril password ~/Workshop-EMB-Specialty/capstone/solution/` should list nothing but `decisions.md`, for its prose.
- **The dashboard brings stylesheets of its own.** `cde-embed.js` adds CDE's CSS to your page after `portal.css` has loaded. If anything about the portal's look changes when the dashboard arrives, select the element in the **Elements** tab and read the **Styles** pane: it names the file whose rule won.
- **The brand is in tokens.** Use the `var(--...)` values in your rules rather than copying colors, so the portal team can change the brand in one place, as in [Style Embedded Content to Match](../11-style-embedded-content-to-match/guide.md).

---

## Lab Files

These are already in `~/Workshop-EMB-Specialty/capstone/solution/`; copy them there if they are not. The portal page and its brand:

[index.html](./files/index.html)

[portal.css](./files/portal.css)

The static web server:

[serve.py](./files/serve.py)

In stage 7, copy it to `decisions.md` in the same folder, and fill it in:

[capstone-decisions-template.md](./files/capstone-decisions-template.md)

The capstone ships no solution: the portal is yours to build, and the decisions yours to argue.

---

## Verification checks

Check your own build against these before you hand it in. Each comes from a requirement above.

| # | Check | Requirement |
| - | ----- | ----------- |
| 1 | `http://localhost:8000/` serves your `index.html` from `capstone/solution/` | 1 |
| 2 | With **Classic Cars** picked, the report frame shows the report grouped under **Product Line: Classic Cars** for France, with no prompt panel | 2 |
| 3 | Picking **Ships** changes the report to **Product Line: Ships** and redraws the pie, with one change of the picker | 2, 4 |
| 4 | The PDF link opens a PDF for the product line the picker shows, in France | 2 |
| 5 | The Analyzer card shows EMEA's Sales for the seven product lines, with no **Available Fields** panel; the CSV link downloads the same figures | 3 |
| 6 | The **Elements** tab shows the dashboard's `<svg>` inside the dashboard card, and no iframe for it | 4 |
| 7 | In an incognito window with no Pentaho session, the two frames show `HTTP Status 401 - Unauthorized` and no data, and the dashboard card stays empty | 5 |
| 8 | Searching `capstone/solution/` for `password=` finds nothing, and the server's `security.properties` has `requestParameterAuthenticationEnabled=false` | 5 |
| 9 | Header, cards and fonts use the brand tokens; no iframe border shows; the dashboard's template header and footer are hidden; the pie uses brand colors | 6 |

> **Under the hood:**
>
> #### One page, three trust relationships
>
> The finished portal holds three different arrangements with the Pentaho Server. The report and the Analyzer view are separate Pentaho pages in frames: the portal sets their URLs and nothing else, and each runs as the session the browser sends. The dashboard runs inside the portal's own page, fetched through the CORS permission the server gives the portal's origin. The PDF and CSV links are plain downloads the browser makes on the user's behalf. All three rest on the same Pentaho session cookie, which is why the sign-on stage decides whether any of them works.
>
> **Why it matters:** when a portal breaks after a change, the first question is which of the three arrangements the broken card uses: framing, CORS, or the session.

---

## Deliverables

In `~/Workshop-EMB-Specialty/capstone/solution/`:

* [ ] `index.html`: the portal page, with all three cards embedded and the product-line picker driving the report and the dashboard, its script in the page.
* [ ] `portal.css`: Mobile Classics' tokens, unchanged, and your layout and embedding rules using them.
* [ ] `decisions.md`: every heading of the template answered, in a sentence or two each.
* [ ] `portal.png`: a screenshot of the finished page, signed in as `suzy`, with **Ships** picked.
* [ ] No password, token or secret anywhere in the folder, and none in any URL the portal builds.

> **Note:** Your course accreditation depends on this capstone. When you pass the exam, the guide checks `~/Workshop-EMB-Specialty/capstone/solution/` before it issues the accreditation: that `index.html` renders `embed-sales.wcdf`, uses Analyzer's viewer, runs the report by `generatedContent` with a `pageable/pdf` link and calls `fireChange`, and that `decisions.md` and `portal.png` are there. The checks read your own files on this machine; they confirm the work is done, not how well it is done.

---

> **Tip:** Finished? Take the course exam from the sidebar: 30 questions drawn from across the course, 80% to pass. Passing it, with this capstone in place, earns the course accreditation.
