# Tenant Branding

> **Warning:**
>
> #### Workshop - Tenant Branding
>
> Give each tenant a User Console in its own color and with its own name, built as a copy of the Ruby theme plus one small style sheet, so every page of the console keeps working.
>
> **What you'll do**
>
> * Lay down a copy of the Ruby theme per tenant with a shell script.
> * Register the three themes in the two `themes.xml` files the server reads.
> * Open the User Console in each tenant's theme from its URL.
> * Inspect the header with the browser's developer tools, to see the style that changes.
> * Choose each tenant's theme as that tenant's user.
>
> **Prerequisites:** [Folders, Roles and Permissions per Tenant](../07-folders-roles-and-permissions-per-tenant/guide.md), and the theme pieces in [Overview of Content and Access](../06-overview-of-content-and-access/guide.md).
>
> **Estimated time:** 45 minutes

---

> **Note:**
>
> #### Tenant Branding
>
> A theme lives in two places, `common-ui` for the styles every tool shares and `mantle` for the User Console's own, and each place has a `themes.xml` that lists its themes. The server reads them when it starts, so you stop it first. This workshop's folder is `~/Workshop-MT-Specialty/03-content-and-access/08-tenant-branding`.

:::: tabs

### 1. Lay Down the Theme Folders

> **Note:**
>
> #### Copy Ruby Once per Tenant
>
> `new-tenant-theme.sh` copies the Ruby theme in both places, names the copy `tenant` plus the tenant code in lower case, renames the mantle style sheet to match, and puts the tenant's CSS file beside the copy. Theme names are lower case: the server matches them that way.

1. Stop the Pentaho Server:

```bash
sudo systemctl stop pentaho-server
```

2. Open `tenant-emea.css` from this workshop's folder in the Text Editor and read it. It colors the header and the buttons, turns the header's menus white, and writes the tenant's name at the right of the header. `tenant-na.css` and `tenant-apac.css` differ only in the color and the name.

```bash
cd ~/Workshop-MT-Specialty/03-content-and-access/08-tenant-branding
gnome-text-editor tenant-emea.css &
```

3. Run the script once per tenant. Wait for each run to end before you start the next:

```bash
./new-tenant-theme.sh EMEA
./new-tenant-theme.sh NA
./new-tenant-theme.sh APAC
```

<div align="center">
<figure>
<img src="../_assets/images/lab08-run-script.png" alt="A terminal in the workshop folder: ./new-tenant-theme.sh EMEA, NA and APAC, each copying ruby to tenant&lt;code&gt; in common-ui and mantle, renaming mantleRuby.css to mantleTenant&lt;code&gt;.css, copying tenant-&lt;code&gt;.css as tenant&lt;code&gt;/tenant.css, and ending with Done. Now register tenant&lt;code&gt; in both themes.xml files." width="800">
<figcaption>Three themes, laid down</figcaption>
</figure>
</div>

4. List the tenant style sheets:

```bash
ls /opt/pentaho/server/pentaho-server/pentaho-solutions/system/common-ui/resources/themes/tenant*/tenant.css
```

> **Success:** Checkpoint: each run ended with `Done. Now register tenantemea in both themes.xml files.` (`tenantna` and `tenantapac` for the others), and `ls` lists a `tenant.css` in `tenantapac`, `tenantemea` and `tenantna`.

<div align="center">
<figure>
<img src="../_assets/images/lab08-theme-folders.png" alt="A terminal: ls lists tenant.css in the common-ui themes folders tenantapac, tenantemea and tenantna" width="800">
<figcaption>Each tenant's style sheet, in place</figcaption>
</figure>
</div>

The script copies from `common-ui/resources/themes/ruby` and `mantle/themes/ruby`, the Ruby theme's two folders in Pentaho 11, and renames Ruby's `mantleRuby.css`.

### 2. Register the Themes in common-ui

> **Note:**
>
> #### The System-wide themes.xml
>
> Each theme in `themes.xml` is an element named after the theme, with a `display-name` and one `<file>` per style sheet or script, in load order. A copy of the `<ruby>` entry with the tenant's name, plus the tenant's CSS last, gives Ruby with the tenant's colors on top.

1. Keep a copy of the common-ui `themes.xml`, and open it:

```bash
f=/opt/pentaho/server/pentaho-server/pentaho-solutions/system/common-ui/themes.xml
cp "$f" "$f.bak"
gnome-text-editor "$f" &
```

2. Find the `<ruby ...>` element, `<ruby display-name="Ruby" system="true" responsive="true">`. Copy the whole element, from `<ruby` to `</ruby>`, and paste it three times after it.
3. In the first copy, rename both tags to `tenantemea`, set `display-name="EMEA"`, and add this line just before `</tenantemea>`:

```xml
<file>tenant.css</file>
```

4. Do the same in the second copy for `tenantna` and `NA`, and in the third for `tenantapac` and `APAC`.
5. Save the file.

> **Success:** Checkpoint: the file holds `<tenantemea`, `<tenantna` and `<tenantapac` entries, each a copy of the Ruby entry with `<file>tenant.css</file>` as its last file. `themes-entries.xml`, under **Lab Files**, shows the shape.

<div align="center">
<figure>
<img src="../_assets/images/lab08-common-ui-themes.png" alt="The Text Editor with common-ui themes.xml: the ruby entry with ../base.css, globalRuby.css and bootstrap/css/bootstrap-namespaced.css, then tenantemea display-name=&quot;EMEA&quot; and tenantna display-name=&quot;NA&quot; with the same three files and tenant.css last" width="779">
<figcaption>The common-ui entries: Ruby plus tenant.css</figcaption>
</figure>
</div>

### 3. Register the Themes in mantle

> **Note:**
>
> #### The User Console's themes.xml
>
> The mantle copy of each theme has its own style sheet, which the script renamed to `mantleTenantemea.css` and so on. The mantle `themes.xml` must name it. Its entries carry no `display-name`, and the tenant copies must not either.

1. Keep a copy of the mantle `themes.xml`, and open it:

```bash
f=/opt/pentaho/server/pentaho-server/tomcat/webapps/pentaho/mantle/themes.xml
cp "$f" "$f.bak"
gnome-text-editor "$f" &
```

2. Find the `<ruby>` element: it has no attributes, and one file, `mantleRuby.css`. Copy it three times, as in part 2, and rename the copies `tenantemea`, `tenantna` and `tenantapac`. Do not add a `display-name`.
3. In each copy, replace `mantleRuby.css` with the tenant's file: `mantleTenantemea.css`, `mantleTenantna.css` and `mantleTenantapac.css`.

<div align="center">
<figure>
<img src="../_assets/images/lab08-mantle-themes.png" alt="The Text Editor with mantle themes.xml: crystal, sapphire and ruby entries, each with one mantle style sheet, then tenantemea, tenantna and tenantapac with mantleTenantemea.css, mantleTenantna.css and mantleTenantapac.css, and no display-name on any of them" width="638">
<figcaption>The mantle entries: one style sheet each, no display name</figcaption>
</figure>
</div>

4. Save the file, and start the server:

```bash
sudo systemctl start pentaho-server
```

Open `http://localhost:8080/pentaho` in Chrome once the server has started, after a minute or two.

> **Success:** Checkpoint: the User Console sign-in page loads, in Ruby as before.

Ruby stays the default theme: nothing in `pentaho.xml` changed.

> **Under the hood:**
>
> #### The server finds every themes.xml when it starts
>
> On start-up, the Pentaho Server looks for a `themes.xml` in every plugin and every top-level folder of the web application, and builds one list of themes from them. Any page that loads `webcontext.js` gets the active theme's files inserted for it, system-wide files first and then the local ones for that page's context. That is why one theme name, `tenantemea`, reaches the User Console, Analyzer and Interactive Reports together.
>
> The server files each theme under its `display-name` when it has one, and under its element name when it has none. The User Console asks for its mantle files by the theme's name, `tenantemea`, so a mantle entry with `display-name="EMEA"` is filed where the console never looks: the page loads without `mantleTenantemea.css`, and the header falls apart.
>
> **Why it matters:** the server reads the theme files only at start-up. A change to a `themes.xml` or a CSS file shows only after a restart, and after the browser's cache is cleared.

The diagram from [Overview of Content and Access](../06-overview-of-content-and-access/guide.md) shows the two entries side by side, and in red the display-name trap this panel describes.

<div align="center">
<figure>
<img src="../_assets/images/theme-assembly.png" alt="Two themes.xml entries for tenantemea: in common-ui, display-name=&quot;EMEA&quot;, what View &gt; Themes lists, with ../base.css, globalRuby.css, bootstrap-namespaced.css and then tenant.css; in mantle, no display-name, like Ruby's own entry, and one file, mantleTenantemea.css. The Pentaho Server reads every themes.xml into one list at start-up only, each theme filed under its name. Which theme a page gets: theme= on the URL, then the session, then View &gt; Themes, then Ruby. The page in tenantemea gets the system-wide files first, then the mantle file, tenant.css last on top of Ruby: a blue header, Steel Wheels Analytics - EMEA. Underneath, in red: a mantle entry with display-name=&quot;EMEA&quot; is filed as EMEA, so the console, asking for tenantemea, never loads mantleTenantemea.css and the header falls apart" width="800">
<figcaption>One tenant theme, from themes.xml to the page</figcaption>
</figure>
</div>

### 4. Open Each Tenant's Theme

> **Note:**
>
> #### Load a Theme from the URL
>
> A `theme=` parameter on the User Console's URL loads that theme for the page, whoever signs in. It is the quickest way to check a theme, and a link a tenant can bookmark.

1. Open `http://localhost:8080/pentaho/Home?theme=tenantemea` and sign in as `admin`.

> **Success:** Checkpoint: the header is blue, with `Steel Wheels Analytics - EMEA` at its right.

<div align="center">
<figure>
<img src="../_assets/images/lab08-theme-emea.png" alt="The User Console at /pentaho/Home?theme=tenantemea as admin: a blue header with Home and admin in white, and Steel Wheels Analytics - EMEA at its right" width="800">
<figcaption>The EMEA theme, from the URL</figcaption>
</figure>
</div>

2. Press `F12` to open Chrome's developer tools. In the **Elements** panel, press `Ctrl+F`, search for `pucHeader`, and select the line `<div id="pucHeader" ...>`. In the **Styles** panel, enter `background-color` in **Filter**.

> **Success:** Checkpoint: the **Styles** panel shows the `#pucHeader` rule from `tenant.css`, with `background-color: #1565c0 !important` and `border-top-color: #1565c0 !important`. Above it, Ruby's own rule sets the red top line that the tenant's color replaces.

<div align="center">
<figure>
<img src="../_assets/images/lab08-devtools.png" alt="Chrome with developer tools open on the EMEA theme: the Elements panel selects div id=&quot;pucHeader&quot;, and the Styles panel, filtered on background-color, shows the #pucHeader rule from tenant.css:6 with background-color #1565c0 !important and border-top-color #1565c0 !important, below Ruby's border-top in #cc0000" width="800">
<figcaption>The tenant's rule, on top of Ruby's</figcaption>
</figure>
</div>

3. Press `F12` again to close the developer tools. Open `http://localhost:8080/pentaho/Home?theme=tenantna` and `http://localhost:8080/pentaho/Home?theme=tenantapac`.

> **Success:** Checkpoint: NA's header is red, with `Steel Wheels Analytics - NA`; APAC's is green, with `Steel Wheels Analytics - APAC`.

<div align="center">
<figure>
<img src="../_assets/images/lab08-theme-na.png" alt="The User Console in the tenantna theme: a red header with Steel Wheels Analytics - NA" width="800">
<figcaption>The NA theme</figcaption>
</figure>
</div>
<div align="center">
<figure>
<img src="../_assets/images/lab08-theme-apac.png" alt="The User Console in the tenantapac theme: a green header with Steel Wheels Analytics - APAC" width="800">
<figcaption>The APAC theme</figcaption>
</figure>
</div>

### 5. Each Tenant's User in Its Theme

> **Note:**
>
> #### Choose the Theme as the Tenant
>
> In the lab, each tenant's user chooses their theme once in **View > Themes**. On a production platform a session startup action sets the `pentaho-user-theme` session variable from the tenant role instead, so no user can choose another tenant's look.

1. Open `http://localhost:8080/pentaho`, and sign in as `emea_analyst`.
2. Select **View > Themes > EMEA**. The menu lists the themes by their display names. When the User Console warns that changing the theme loses any unsaved changes, select **Yes, Change Theme**.

<div align="center">
<figure>
<img src="../_assets/images/lab08-view-themes.png" alt="The View menu open on Themes: APAC, Crystal, EMEA, NA, Ruby (ticked) and Sapphire" width="634">
<figcaption>The tenant themes, by display name</figcaption>
</figure>
</div>
<div align="center">
<figure>
<img src="../_assets/images/lab08-change-theme.png" alt="A warning: Changing your theme will cause you to lose any unsaved changes. Are you sure you want to continue? with Yes, Change Theme and No" width="642">
<figcaption>Confirm the change</figcaption>
</figure>
</div>

> **Success:** Checkpoint: the Home page refreshes with the blue EMEA header.

<div align="center">
<figure>
<img src="../_assets/images/lab08-emea-user.png" alt="The User Console as emea_analyst, without a theme parameter: the blue EMEA header with emea_analyst and Steel Wheels Analytics - EMEA" width="800">
<figcaption>emea_analyst's own theme</figcaption>
</figure>
</div>

3. Sign out, and sign in as `emea_analyst` again. The choice is stored on the server as that user's setting, so it lasts across sign-ins and browsers.

> **Success:** Checkpoint: the console opens in the EMEA theme without a `theme=` parameter.

4. Sign out, and repeat steps 1 to 3 for `na_analyst` with **NA**, and `apac_analyst` with **APAC**.

> **Success:** Checkpoint: each tenant's user opens the console in its own color and name; `admin` still opens in Ruby.

To keep the tenant themes out of other users' **View > Themes** menus, add `hidden="true"` to the theme's entry in the common-ui `themes.xml`, and restart the server. Hidden themes can still be set by URL or by the session variable.

::::

## Troubleshooting <!-- no-step -->

<details>

<summary>The header does not change color</summary>

Clear the browser's cache and reload: the server caches style sheets, and so does the browser. If it still does not change, check in the developer tools that `tenant.css` is loaded at all: if it is missing, the `<file>tenant.css</file>` line is not in the common-ui entry, or the server was not restarted.

</details>

<details>

<summary>The header's items are stacked, and the menu at its left has no label</summary>

The User Console loaded the theme without its mantle style sheet. Check that the theme's entry in the **mantle** `themes.xml` has no `display-name`, that its `<file>` names the renamed style sheet, `mantleTenantemea.css`, and restart the server.

</details>

<details>

<summary>The sign-in page appears blank, with the fields at the left</summary>

The server cannot find a theme's files: usually a theme name in `themes.xml` that does not match its folder, or a capital letter in a theme name. Compare the names with the folders the script created, or restore the `.bak` copies and start again.

</details>

## Lab Files

Click a file to download. Every file is also on disk in this workshop's folder, `~/Workshop-MT-Specialty/03-content-and-access/08-tenant-branding`.

The three tenants' style sheets, which the script copies into each theme as `tenant.css`:

[tenant-emea.css](./files/tenant-emea.css)

[tenant-na.css](./files/tenant-na.css)

[tenant-apac.css](./files/tenant-apac.css)

The script that copies the Ruby theme for one tenant, run in part 1:

[new-tenant-theme.sh](./files/new-tenant-theme.sh)

### Solution <!-- no-step -->

The three tenant entries as the two `themes.xml` files hold them after the workshop. Compare them with your own files.

Also on disk at `~/Workshop-MT-Specialty/03-content-and-access/08-tenant-branding/solution`.

[themes-entries.xml](./files/solution/themes-entries.xml)

---

> **Tip:** Rows, folders and looks are all per tenant. Next, you try to break the isolation on purpose, with users built to find the gaps: [Prove Isolation with Test Users](../09-prove-isolation-with-test-users/guide.md).
