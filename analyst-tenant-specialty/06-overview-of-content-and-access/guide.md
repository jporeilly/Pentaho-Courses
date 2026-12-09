# Overview of Content and Access

<div class="pcm-intro">

Isolated rows are half the job: a tenant must also see only its own folders and reports, be able to do only what its role allows, and recognize the platform as its own. In this module you give each tenant a folder only it can open, set what each tenant role may do, and build a User Console theme per tenant. All of it is configuration of the Pentaho Server; no model changes.

</div>

**What You'll Learn**

* **Folder permissions** - the four permissions, inheritance, and the `Authenticated` role every user holds.
* **Operation permissions** - what a role may do on the platform, separate from what it may open.
* **Home folders** - why a multi-tenant platform hides them, and where the switch is.
* **Themes** - how the User Console chooses a theme, and where a tenant's theme lives on disk.

:::: tabs

### 1. Folder Permissions

> **Note:**
>
> #### **Folder Permissions**
>
> Every file and folder in the Pentaho repository carries an access control list (ACL): the users and roles that may use it, and what each may do. By default a folder inherits its parent's list, so most of the repository shares the list of **Public**.

| Permission | What it allows |
| ---------- | -------------- |
| **Read** | List the folder, open and run its content |
| **Write** | Read, and save content into the folder |
| **Delete** | Delete the folder or its content |
| **Manage Permissions** | Change the folder's ACL |

**Public** is readable by the built-in `Authenticated` role, which every signed-in user holds. A tenant folder must therefore stop inheriting, and lose `Authenticated`, before its own tenant role is added: otherwise every tenant reads every folder. The lab's plan:

| Folder | Inherits | Who | Permissions |
| ------ | -------- | --- | ----------- |
| `Public > Tenants` | Yes, from **Public** | `Authenticated` | Read: every user can open the parent |
| `Public > Tenants > EMEA` | No | `Tenant EMEA`; Administrator | Read and Write; all |
| `Public > Tenants > NA` | No | `Tenant NA`; Administrator | Read and Write; all |
| `Public > Tenants > APAC` | No | `Tenant APAC`; Administrator | Read and Write; all |

A user does not see a folder they cannot read, so each tenant opens **Tenants** and finds one folder in it.

<div align="center">
<figure>
<img src="../_assets/images/tenant-folders.png" alt="Public, readable by Authenticated, passes its ACL down to Public, Tenants, which inherits Authenticated with Read. Dashed arrows marked inheritance broken lead to three tenant folders, EMEA, NA and APAC, each with inheritance cleared, Authenticated removed, its tenant role with Read and Write, and Administrator with all permissions. Under each folder, its own user, emea_analyst, na_analyst or apac_analyst, opens Tenants and finds one folder." width="800">
<figcaption>Tenant folders: Tenants inherits from Public, and each tenant folder stops inheriting and is shared with its own tenant role only</figcaption>
</figure>
</div>

Read the diagram from the top. The solid arrow is inheritance: **Tenants** takes **Public**'s list, so every signed-in user can open it. The dashed arrows are where inheritance stops: each tenant folder keeps its own list, without `Authenticated`, with its tenant role's **Read** and **Write** and **Administrator**'s full set. Each user at the bottom reaches only the folder their tenant role is on, and the bar underneath is why that holds: a folder a user cannot read is not listed, and a later change to **Public** does not reach a folder that has stopped inheriting.

> **Under the hood:**
>
> #### An inheriting folder has no list of its own
>
> A folder that inherits stores no ACL entries; the repository uses the nearest parent's list that does not inherit. Clearing **Inherits folder permissions** gives the folder a copy of the list it was inheriting, as its own starting list. That is why `Authenticated` is still there afterwards, and has to be removed by hand.
>
> **Why it matters:** an entry added to **Public** later reaches **Tenants**, which still inherits, but never a tenant folder, which no longer does. Forget to remove `Authenticated` from the copy, and the tenant folder is open to every signed-in user anyway.

<div class="pcm-embed-card" data-href="https://docs.pentaho.com/pdia-admin/secure-the-pentaho-system/user-security/pentaho-server-security/restrict-or-share-files-and-folders" data-title="Restrict or share files and folders"></div>

### 2. Operation Permissions

> **Note:**
>
> #### **Operation Permissions**
>
> Folder permissions say what a user may open; operation permissions say what a role may do anywhere on the platform. They are set per role in **Administration > Users & Roles**, on the **Manage Roles** tab.

| Operation permission | A tenant analyst | Why |
| -------------------- | ---------------- | --- |
| **Read Content** | Yes | Browse and open content |
| **Create Content** | Yes | See the list of data sources and create reports |
| **Schedule Content** | Yes | Schedule their own reports |
| **Publish Content** | No | Publishing from the design tools puts models on the shared platform: the platform owner's job |
| **Manage Data Sources** | No | It would let a tenant edit the shared data sources, including the processor's parameters |
| **Administer Security** | No | It reaches every tenant's users and content |
| **Execute Schedules** | No | It shows every user's schedules, from every tenant |

The four marked No are the ones to watch. Each one crosses tenant lines, so a tenant role that holds one is no longer isolated, whatever its folders say.

### 3. Home Folders

> **Note:**
>
> #### **Home Folders**
>
> Every user gets a Home folder, and the User Console lists, under **Home**, the Home folders the signed-in user may read. On a multi-tenant platform, the usual choice is to hide them, so that each tenant's work is saved in the tenant's own folder, where the tenant's colleagues and the platform owner can find it.

The switch is `hideUserHomeFolderOnCreate` in `pentaho-solutions/system/system.properties`. When it is set to `true`, every user created afterwards has a hidden Home folder; users who already exist keep theirs. A user with a hidden Home folder saves into a folder where they have **Write**, which is why each tenant role gets **Write** on its own folder.

<div class="pcm-embed-card" data-href="https://docs.pentaho.com/pdia-admin/secure-the-pentaho-system/user-security/pentaho-server-security/hiding-user-folders-in-puc-and-pdi-cp" data-title="Hiding user folders in PUC and PDI"></div>

### 4. Themes

> **Note:**
>
> #### **Themes**
>
> The User Console's look is a theme: a set of style sheets and scripts that every page loads. Pentaho ships Ruby, the default, and Crystal and Sapphire. A tenant's theme is a copy of Ruby with the tenant's colors and name.

| Piece | Where |
| ----- | ----- |
| The system-wide part of a theme, shared by the User Console, Analyzer, Interactive Reports and Dashboard Designer | `pentaho-solutions/system/common-ui/resources/themes/<theme>` |
| The User Console's own part | `tomcat/webapps/pentaho/mantle/themes/<theme>` |
| The list of themes and their files | A `themes.xml` in each of those two places |
| The default theme for everyone | `<default-theme>` in `pentaho-solutions/system/pentaho.xml` |

The picture follows one tenant theme, `tenantemea`, from its two `themes.xml` entries to a User Console page.

<div align="center">
<figure>
<img src="../_assets/images/theme-assembly.png" alt="Two themes.xml entries for tenantemea: in common-ui, display-name=&quot;EMEA&quot;, what View &gt; Themes lists, with ../base.css, globalRuby.css, bootstrap-namespaced.css and then tenant.css; in mantle, no display-name, like Ruby's own entry, and one file, mantleTenantemea.css. The Pentaho Server reads every themes.xml into one list at start-up only, each theme filed under its name. Which theme a page gets: theme= on the URL, then the session, then View &gt; Themes, then Ruby. The page in tenantemea gets the system-wide files first, then the mantle file, tenant.css last on top of Ruby: a blue header, Steel Wheels Analytics - EMEA. Underneath, in red: a mantle entry with display-name=&quot;EMEA&quot; is filed as EMEA, so the console, asking for tenantemea, never loads mantleTenantemea.css and the header falls apart" width="800">
<figcaption>One tenant theme, from themes.xml to the page</figcaption>
</figure>
</div>

The User Console decides which theme to show, in this order: a `theme=` parameter on the page's URL, for that page only; the `pentaho-user-theme` session variable, which a session startup action or single sign-on sets per user; the theme the user chose in **View > Themes**; and the default theme. The workshop uses the URL and the user's choice. Setting the session variable from the user's tenant role is the production pattern, and needs a startup action written by a developer.

<div class="pcm-embed-card" data-href="https://docs.pentaho.com/pdia-admin/customize-pentaho-products-cp/customize-the-pentaho-user-console" data-title="Customize the Pentaho User Console"></div>

> **Under the hood:**
>
> #### The theme is chosen again for every page
>
> The choice in **View > Themes** is stored on the server as the user's own setting, `pentaho-user-theme`, so it follows the user to any browser and lasts across sign-ins. The session variable has the same name and wins over it, because the server looks in the session first; a `theme=` on the URL wins over both, for that page only.
>
> **Why it matters:** a theme is a look, not a permission. A user who types another tenant's theme name sees that tenant's colors and nothing else, so isolation never depends on the theme.

::::

---

> **Tip:** Next, you build the tenant folders and set each tenant role's permissions: [Folders, Roles and Permissions per Tenant](../07-folders-roles-and-permissions-per-tenant/guide.md).
