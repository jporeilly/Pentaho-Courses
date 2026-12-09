# Folders, Roles and Permissions per Tenant

> **Warning:**
>
> #### Workshop - Folders, Roles and Permissions per Tenant
>
> Give each tenant a folder only it can open and save into, set what each tenant role may do on the platform, and hide the users' own Home folders so tenant work lives where the tenant can share it.
>
> **What you'll do**
>
> * Hide the Home folder of every new user, and of the three tenant users.
> * Complete each tenant role's operation permissions.
> * Create `Public > Tenants` with a folder per tenant.
> * Stop each tenant folder inheriting, and share it with its own tenant role only.
> * Sign in as a tenant and save a report into the tenant's folder.
>
> **Prerequisites:** [A Dynamic Schema Processor per Tenant](../04-a-dynamic-schema-processor-per-tenant/guide.md), for the tenant roles and users, and [Overview of Content and Access](../06-overview-of-content-and-access/guide.md).
>
> **Estimated time:** 40 minutes

---

> **Note:**
>
> #### Folders, Roles and Permissions per Tenant
>
> You work as `admin` in the User Console, apart from one line in a server file. The plan you build is in `tenant-access-plan.csv`, under **Lab Files**, and in this workshop's folder, `~/Workshop-MT-Specialty/03-content-and-access/07-folders-roles-and-permissions-per-tenant`.

:::: tabs

### 1. Hide Home Folders

> **Note:**
>
> #### Hide the Users' Home Folders
>
> One property hides the Home folder of every user created from now on. The three tenant users already exist, so you hide theirs by hand.

1. Stop the Pentaho Server, keep a copy of `system.properties`, and open it in the Text Editor. The file belongs to the server's folder, which is yours on the lab machine, so no `sudo` is needed to edit it:

```bash
sudo systemctl stop pentaho-server
f=/opt/pentaho/server/pentaho-server/pentaho-solutions/system/system.properties
cp "$f" "$f.bak"
gnome-text-editor "$f" &
```

2. Press `Ctrl+F` and search for `hideUserHomeFolderOnCreate`. Set it to `true`, and save the file (`Ctrl+S`):

```properties
hideUserHomeFolderOnCreate=true
```

<div align="center">
<figure>
<img src="../_assets/images/lab07-hide-home.png" alt="The Text Editor with system.properties from /opt/pentaho/server/pentaho-server/pentaho-solutions/system: the comment Whether or not to hide the user home folder on user creation, and hideUserHomeFolderOnCreate=true" width="701">
<figcaption>Hide the Home folder of every new user</figcaption>
</figure>
</div>

3. Start the server, and sign in to the User Console as `admin`. The server takes a minute or two to start:

```bash
sudo systemctl start pentaho-server
```

<button data-launch="puc">Log into Pentaho User Console</button>

4. Select **Browse Files**. Under **Folders**, expand **Home** and select **emea_analyst**.
5. In the **Folder Actions** pane, select **Properties...**. On the **General** tab, select **Hidden**, and select **OK**.

<div align="center">
<figure>
<img src="../_assets/images/lab07-hidden.png" alt="emea_analyst Properties, General tab: Name emea_analyst, Type Folder, Owner emea_analyst, Source /home/emea_analyst, and Hidden ticked, with OK and Cancel" width="672">
<figcaption>Hide emea_analyst's Home folder</figcaption>
</figure>
</div>

6. Repeat steps 4 and 5 for `na_analyst` and `apac_analyst`. The folder tree closes up after each **OK**: expand **Home** again each time.

A hidden folder is hidden from `admin` too, so the three folders leave the tree as you hide them.

7. Select **View > Show Hidden Files** to see them again.

> **Success:** Checkpoint: with **View > Show Hidden Files** selected, `admin` sees all the Home folders again; the three tenant users' folders are hidden from their owners, which you see in part 5.

<div align="center">
<figure>
<img src="../_assets/images/lab07-hidden-homes.png" alt="The Folders tree as admin with Show Hidden Files on: Home lists admin, apac_analyst, bob, emea_analyst, na_analyst, pat, suzy and tiffany" width="472">
<figcaption>Hidden folders, shown to admin on request</figcaption>
</figure>
</div>

### 2. Operation Permissions

> **Note:**
>
> #### Complete the Tenant Roles
>
> The tenant roles have **Read Content** and **Create Content** from [A Dynamic Schema Processor per Tenant](../04-a-dynamic-schema-processor-per-tenant/guide.md). Add scheduling, and check that nothing that crosses tenant lines is selected.

1. Select **Administration > Users & Roles**, and open the **Manage Roles** tab.
2. Select **Tenant EMEA**, and select **Schedule Content** under **Operation Permissions**.
3. Check that every other permission is cleared: **Administer Security**, **Execute Schedules**, **Publish Content**, **Manage Data Sources**, and each **Display Pentaho ... in Modern User Console** permission.
4. Repeat steps 2 and 3 for **Tenant NA** and **Tenant APAC**.

> **Success:** Checkpoint: each tenant role has exactly three operation permissions: **Read Content**, **Create Content** and **Schedule Content**.

<div align="center">
<figure>
<img src="../_assets/images/lab07-role-permissions.png" alt="Manage Roles: Tenant EMEA selected, with Read Content, Schedule Content and Create Content ticked and every other Operation Permission, the Display Pentaho ... in Modern User Console ones included, cleared" width="715">
<figcaption>A tenant role's three permissions</figcaption>
</figure>
</div>

### 3. Tenant Folders

> **Note:**
>
> #### Create Public > Tenants and a Folder per Tenant
>
> `Tenants` keeps inheriting from **Public**, so every user can open it. The three folders inside it are what you lock down in the next part.

1. Select **Browse Files**, and select **Public** under **Folders**.
2. In the **Folder Actions** pane, select **New Folder...**, enter `Tenants` in **Name**, and select **OK**.

<div align="center">
<figure>
<img src="../_assets/images/lab07-new-folder.png" alt="The New Folder dialog with Name Tenants, OK and Cancel" width="416">
<figcaption>A folder for the tenants</figcaption>
</figure>
</div>

3. Select **Tenants**, and create three folders inside it the same way: `EMEA`, `NA` and `APAC`.

> **Success:** Checkpoint: **Public > Tenants** holds the folders **APAC**, **EMEA** and **NA**.

<div align="center">
<figure>
<img src="../_assets/images/lab07-tenant-folders.png" alt="The Folders tree as admin: Public holds bi-developers, cde, Pentaho Operations Mart, plugin-samples, Steel Wheels and Tenants, and Tenants holds APAC, EMEA and NA" width="472">
<figcaption>Public > Tenants and its three folders</figcaption>
</figure>
</div>

### 4. Share Each Folder with Its Tenant

> **Note:**
>
> #### Stop Inheriting, Remove Authenticated, Add the Tenant
>
> Each tenant folder gets its own access control list (ACL): the tenant's role with **Read** and **Write**, and the Administrator role with every permission. `Authenticated`, which the folder inherited from **Public**, must go.

1. Select **Public > Tenants > EMEA**, and in the **Folder Actions** pane select **Properties...**.
2. Open the **Share** tab, and clear **Inherits folder permissions**. The inherited entries stay in the list, and can now be changed.

<div align="center">
<figure>
<img src="../_assets/images/lab07-share-inherit-off.png" alt="EMEA Properties, Share tab: Inherits folder permissions cleared, Users and Roles lists Authenticated and Administrator, with Add... and Remove buttons, and Permissions for Authenticated below" width="672">
<figcaption>Inheritance off: the inherited entries stay, and can be changed</figcaption>
</figure>
</div>

3. Select **Authenticated** in the list, and select **Remove**.
4. Select **Add...**. In **Select User or Role**, select the role **Tenant EMEA** under **Roles**, and select **OK**. When you repeat this for NA and APAC, scroll the **Roles** list: **Tenant NA** is below the fold.

<div align="center">
<figure>
<img src="../_assets/images/lab07-select-role.png" alt="The Select User or Role dialog: a Users list, and a Roles list with Tenant EMEA selected" width="448">
<figcaption>Add the tenant's role</figcaption>
</figure>
</div>

5. With **Tenant EMEA** selected, select **Write** under its permissions. **Read** is already selected, and cannot be cleared while the role is in the list. Leave **Delete** and **Manage Permissions (Full Control)** cleared.
6. Select **Administrator**, and check that every permission is selected.
7. Select **OK**.
8. Repeat steps 1 to 7 for **NA** with **Tenant NA**, and for **APAC** with **Tenant APAC**.

> **Success:** Checkpoint: each tenant folder's **Share** tab shows **Inherits folder permissions** cleared, its own tenant role with **Read** and **Write**, **Administrator** with all permissions, and no **Authenticated**. `expected-permissions.csv`, under **Lab Files**, lists the same entries.

<div align="center">
<figure>
<img src="../_assets/images/lab07-share-emea.png" alt="EMEA Properties, Share tab: Inherits folder permissions cleared, Users and Roles lists Administrator and Tenant EMEA, and Permissions for Tenant EMEA shows Read and Write ticked, Delete and Manage Permissions cleared" width="672">
<figcaption>EMEA's folder, shared with its own tenant only</figcaption>
</figure>
</div>

**Tenants** itself still inherits from **Public**, so every signed-in user can open it.

> **Under the hood:**
>
> #### The repository checks the ACL on every request
>
> The Pentaho repository stores each folder's ACL with the folder. When a user lists **Tenants** or opens a file, the repository checks the user's name and roles against the ACL of each item, and an item the user cannot read is left out of the listing, not shown locked. An item that inherits takes the nearest parent's ACL that does not, so an entry added to **Public** later never reaches a tenant folder that has stopped inheriting.
>
> **Why it matters:** clearing inheritance is what isolates a tenant folder. A tenant folder that still inherits is one change on **Public** away from being open to everyone.

The diagram from [Overview of Content and Access](../06-overview-of-content-and-access/guide.md) draws what you have just built: each tenant folder cut off from **Public**, with its own entries.

<div align="center">
<figure>
<img src="../_assets/images/tenant-folders.png" alt="Public, readable by Authenticated, passes its ACL down to Public, Tenants, which inherits Authenticated with Read. Dashed arrows marked inheritance broken lead to three tenant folders, EMEA, NA and APAC, each with inheritance cleared, Authenticated removed, its tenant role with Read and Write, and Administrator with all permissions. Under each folder, its own user, emea_analyst, na_analyst or apac_analyst, opens Tenants and finds one folder." width="800">
<figcaption>Tenant folders: Tenants inherits from Public, and each tenant folder stops inheriting and is shared with its own tenant role only</figcaption>
</figure>
</div>

### 5. Test as a Tenant

> **Note:**
>
> #### Save a Report into the Tenant's Folder
>
> A tenant user should find one folder under **Tenants**, no Home folder of their own, and be able to save there.

1. Sign out, and sign in as `emea_analyst`.
2. Select **Browse Files**, and expand **Public > Tenants**.

> **Success:** Checkpoint: **Tenants** holds one folder, **EMEA**. Under **Home**, `emea_analyst` sees no folder of their own.

<div align="center">
<figure>
<img src="../_assets/images/lab07-emea-tree.png" alt="The Folders tree as emea_analyst: Home, and Public with Pentaho Operations Mart, Steel Wheels and Tenants, where Tenants holds only EMEA" width="472">
<figcaption>emea_analyst sees one tenant folder</figcaption>
</figure>
</div>

3. Select **Create New > Analysis Report**. Select **SteelWheelsTenant: TenantSales**, and select **OK**. Drag **Territory** to **Rows** and **Sales** to **Measures**.

> **Success:** Checkpoint: one row, **EMEA**, with Sales of **5,008,224**.

4. Select **Save As**. With the Home folder hidden, the dialog opens on **/Public**: select **Tenants**, then **EMEA**, set **Filename** to `EMEA Sales by Territory`, and select **Save**.

<div align="center">
<figure>
<img src="../_assets/images/lab07-save-as.png" alt="The Save As dialog: Filename EMEA Sales by Territory, Location /Public/Tenants/EMEA, Save and Cancel" width="672">
<figcaption>Save into the tenant's folder</figcaption>
</figure>
</div>

> **Success:** Checkpoint: **Public > Tenants > EMEA** holds `EMEA Sales by Territory`.

5. Sign out, sign in as `na_analyst`, select **Browse Files**, and expand **Public > Tenants**.

> **Success:** Checkpoint: `na_analyst` sees one folder, **NA**, and not `EMEA Sales by Territory`.

<div align="center">
<figure>
<img src="../_assets/images/lab07-na-tree.png" alt="The Folders tree as na_analyst: Public &gt; Tenants holds only NA" width="472">
<figcaption>na_analyst sees only NA</figcaption>
</figure>
</div>

::::

## Lab Files

Click a file to download. Every file is also on disk in this workshop's folder, `~/Workshop-MT-Specialty/03-content-and-access/07-folders-roles-and-permissions-per-tenant`.

The plan this workshop builds: each tenant's role, users, folder and permissions:

[tenant-access-plan.csv](./files/tenant-access-plan.csv)

### Solution <!-- no-step -->

The folder permissions a finished server shows on each **Share** tab. Compare it with your own folders.

Also on disk at `~/Workshop-MT-Specialty/03-content-and-access/07-folders-roles-and-permissions-per-tenant/solution`.

[expected-permissions.csv](./files/solution/expected-permissions.csv)

---

> **Tip:** Each tenant has its own folder. Next, give each its own look, a User Console theme per tenant: [Tenant Branding](../08-tenant-branding/guide.md).
