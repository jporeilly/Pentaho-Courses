# Overview of Report URLs and Parameters

<div class="pcm-intro">

A report published to the Pentaho Server runs whenever something requests its URL. In this module the host application makes that request: it chooses the report, sets its parameters from its own controls, and picks the format the answer comes back in. This page takes the URL apart, so the two workshops that follow can put it back together in JavaScript.

</div>

**What You'll Learn**

* **The anatomy of a report URL** - the server, the repository id, the endpoint and the query string.
* **Parameters** - how a URL value reaches a report parameter, multi-value parameters, validation, and why a URL parameter is never a security control.
* **Output formats** - what `output-target` selects, and which formats belong in a page.
* **GET or POST** - when the parameters belong in the URL, and when in the request body.

:::: tabs

### 1. The Anatomy of a Report URL

> **Note:**
>
> #### **The Anatomy of a Report URL**
>
> One URL runs one report, as the signed-in user, with one set of parameter values, in one format. Every part of it is something the host application can set.

```text
http://localhost:8080/pentaho/api/repos/%3Apublic%3AEmbed%3Aembed-inventory.prpt/generatedContent?product_var=Motorcycles&country_var=France&output-target=table%2Fhtml%3Bpage-mode%3Dstream
```

<div align="center">
<figure>
<img src="../_assets/images/report-url-anatomy.png" alt="The report URL as five parts, left to right: the server, http://localhost:8080/pentaho; the API, /api/repos/, which runs files by their path; the repository id, the report's path with each slash as a colon, URL-encoded; the endpoint, /generatedContent for the output only or /viewer for the prompt panel and the report; the query string, the parameters by Name and output-target for the format. Underneath: one URL is one report, one user, one set of values, one format." width="800">
<figcaption>The anatomy of a report URL: five parts, in the order they appear, and what each one controls</figcaption>
</figure>
</div>

The diagram splits the URL above into its five parts, in the order they appear. The first two never change for a server: where the Pentaho Server is, and the repository API that runs files by their path. The last three are what the host application chooses for each request: which report, what to return (the output alone or the prompt panel with it), and which parameter values and format. The table below gives each part's value in this URL.

| Part | Value here | What it is |
| ---- | ---------- | ---------- |
| Server | `http://localhost:8080/pentaho` | The Pentaho Server's web application |
| API | `/api/repos/` | The repository REST API, which runs files by their path |
| Repository id | `%3Apublic%3AEmbed%3Aembed-inventory.prpt` | `/public/Embed/embed-inventory.prpt`, with `/` written as `:` and the whole id URL-encoded |
| Endpoint | `/generatedContent` | Run the report and return only its output. `/viewer` returns the prompt panel and the report instead |
| Query string | `product_var=...&country_var=...` | The report's parameters, by name |
| Rendering parameter | `output-target=table/html;page-mode=stream` | The format of the output |

In JavaScript, `encodeURIComponent` turns the id into its encoded form, and `URLSearchParams` builds the query string, encoding each value. Build URLs that way rather than by joining strings: a product line such as `Trucks and Buses` has spaces, and a value with `&` in it would otherwise start a parameter of its own.

### 2. Parameters

> **Note:**
>
> #### **Parameters**
>
> A query-string argument reaches the report parameter with the same **Name**, the one you set in Report Designer's **Add Parameter** dialog, never its **Label**. A name the report does not have is ignored.

The course's report, `embed-inventory.prpt`, is the Report Designer course's product-line and country report. It has two parameters:

| Name | Label in the prompt | Type | Default | Values from |
| ---- | ------------------- | ---- | ------- | ----------- |
| `product_var` | `Select a Productline:` | String | `Classic Cars` | The query `prod_list`: the seven product lines |
| `country_var` | `Select a Country:` | String | `Australia` | The query `country_list`: the customers' countries |

What the engine does with a value:

* **A missing parameter** takes its default value, here `Classic Cars` or `Australia`.
* **Validation.** Both parameters have **Validate Values** selected (`strict-values="true"` in the report), so the engine checks a value against the parameter's list before the report runs. What it does with a value that is not in the list depends on the parameter's other options: `product_var` also has **Reset to default value on invalid selections** selected, and `country_var` does not. The workshop tries both.
* **Several values.** A parameter that allows several values takes the argument once per value: `product_var=Ships&product_var=Trains`. This report's parameters are single-valued drop-downs.
* **Dates and numbers** travel as text in the URL, and the engine converts them to the parameter's **Value Type**. Before you build a URL with a date in it, run the report in the viewer, pick a date in its prompt, and read the value the viewer sends in its own `generatedContent` request (the **Network** tab, `F12`): that is the form your server accepts.

> **Warning:** A URL parameter is not a security control. The user can read every argument in the iframe's address, change it, and request the URL again. If a customer must see only their own rows, the report or its data model has to enforce that from the signed-in user, never from a value the host page hides in a URL.

### 3. Output Formats

> **Note:**
>
> #### **Output Formats**
>
> The rendering parameter `output-target` chooses the exporter. Some formats are made for a page, some for a download, and one is a picture.

| `output-target` | Output | Belongs in |
| --------------- | ------ | ---------- |
| `table/html;page-mode=stream` | HTML as one page; page breaks ignored | An iframe |
| `table/html;page-mode=page` | HTML as a sequence of physical pages | An iframe, with paging |
| `pageable/pdf` | PDF | An iframe (the browser's PDF viewer) or a download link |
| `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;page-mode=flow` | Excel 2007 workbook (XLSX) | A download link |
| `table/csv;page-mode=stream` | CSV | A download link, or the host's own code |
| `pageable/X-AWT-Graphics;image-type=png` | One report page as PNG | An image element on the host page |

The full list also has Excel 97, rich text, plain text, two XML forms and a MIME email. [Output Formats and Rendering](../05-output-formats-and-rendering/guide.md) tries the six above from one host page.

### 4. GET or POST

> **Note:**
>
> #### **GET or POST**
>
> `generatedContent` accepts its parameters either way: in the query string of a `GET`, or in the body of a `POST` from an HTML form.

| | GET (the URL) | POST (a form) |
| - | ------------- | ------------- |
| How | Set the iframe's `src`, or a link's `href` | A `<form method="post" target="frameName">` with one field per parameter |
| Parameters visible in | The address, browser history, proxy and server access logs | The request body only |
| Bookmarkable, shareable | Yes | No |
| Length | Limited by browsers and servers | Not limited in practice |

Use `GET` for most embedding: it is the iframe's natural form, and the parameters are not sensitive. Use `POST` when a parameter list is long, or when a value should not end up in logs. Neither one hides values from the signed-in user, whose browser sends them.

<div class="pcm-embed-card" data-href="https://docs.pentaho.com/pdia-admin/embed-and-extend-pentaho-functionality-cp/embed-pentaho-server-functionality-into-web-applications" data-title="Report Designer samples: render a report in an iframe"></div>

::::

---

> **Tip:** Next, you publish the report and build a host page that sets its parameters: [Embed a Report with Parameters](../04-embed-a-report-with-parameters/guide.md).
