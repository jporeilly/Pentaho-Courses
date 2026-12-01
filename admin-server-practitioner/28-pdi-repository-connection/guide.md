# Repository Connection

> **Warning:**
>
> #### Workshop - Repository Connection
>
> Developers who share work save it in the Pentaho Repository, and the server schedules it from there. Register the server's repository in the PDI client, log in, browse it, and run a transformation stored in it from the command line, the way a scheduler on another machine would.
>
> **What you'll do**
>
> * Add the Pentaho Repository `pentaho-server` in Spoon's **Repository Manager**
> * Log in and browse it in the **Repository Explorer**
> * Find the file Spoon wrote, `repositories.xml`
> * List and run repository content with Pan
>
> **Prerequisites:** [Database Connections](../27-pdi-database-connections/guide.md), and `/public/Sales/tr_regional_sales` from [Upload & Download Content](../19-repository-upload-download/guide.md)
>
> **Estimated time:** 10 minutes

<figure>

<figcaption class="pcm-video-caption">Walkthrough: coming soon</figcaption>

</figure>

---

> **Note:**
>
> #### The repository is the server's
>
> A Pentaho Repository is not a separate product: it is the repository inside the Pentaho Server, reached at the server's URL. Spoon, Pan and Kitchen log in to it with the same users and roles as the User Console, so [Users & Roles](../18-repository-users-and-roles/guide.md) decide what each developer can see.

:::: tabs

### 1. Register the Repository

1. In Spoon, select **Connect** at the top right, then **Repository Manager...**.
2. In **Repositories**, select **Add**, then **Pentaho Repository (Recommended)**.
3. Fill in the form:

| Field | Value |
| --- | --- |
| **Display name** | `pentaho-server` |
| **URL** | `http://localhost:8080/pentaho` (the default) |
| **Description** | `Pentaho repository` |

Leave **Launch connection on startup** clear, and select **Save**.

> **Success:** Checkpoint: **pentaho-server** in the **Repositories** list, with **Pentaho repository | http://localhost:8080/pentaho** under it.

<div align="center">
<figure>
<img src="../_assets/images/adm-27-add.png" alt="Spoon's Repository Manager, Pentaho Repository form: Display name, URL http://localhost:8080/pentaho, Description, Launch connection on startup" width="701">
<figcaption>Adding the Pentaho Repository</figcaption>
</figure>
</div>

### 2. Log In and Browse

1. Select **pentaho-server**, and select **Connect**.
2. In **Login to Repository**, set **User name** to `admin` and **Password** to `password`, and select **Login**.

> **Success:** Checkpoint: the top right of Spoon says **admin | pentaho-server**, and the title bar **Spoon - [pentaho-server]**.

3. Select **Tools > Repository > Explore** (`Ctrl+E`).
4. On the **Browse** tab, expand **public** and select **Sales**.

> **Success:** Checkpoint: **tr_regional_sales**, type **TRANSFORMATION**, in the file list, and the **Access Control** tab below it. Under **home**, a folder for every user, including `tiffany`, whom you deleted.

<div align="center">
<figure>
<img src="../_assets/images/adm-27-explorer.png" alt="The Repository Explorer on pentaho-server: home with a folder per user, public with Pentaho Operations Mart, Sales and other folders, and Trash" width="800">
<figcaption>Browsing the repository from Spoon</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### Home folders outlive their users
>
> The repository creates `/home/<user>` when a user is created, and deleting the user does not delete the folder or its content. That is deliberate: reports and schedules a leaver owned must not vanish. An administrator moves what is worth keeping, then deletes the folder.
>
> **Why it matters:** add "check the leaver's home folder" to the process that deletes a user.

5. Select **Close**.

### 3. Find repositories.xml

1. Read the file Spoon wrote:

```bash
cat ~/.kettle/repositories.xml
```

> **Success:** Checkpoint: one `<repository>` with `<id>PentahoEnterpriseRepository</id>`, `<name>pentaho-server</name>` and `<repository_location_url>http://localhost:8080/pentaho</repository_location_url>`.

<div align="center">
<figure>
<img src="../_assets/images/adm-27-xml.png" alt="Terminal: repositories.xml with id PentahoEnterpriseRepository, name pentaho-server and URL http://localhost:8080/pentaho" width="800">
<figcaption>repositories.xml, written by Spoon</figcaption>
</figure>
</div>

### 4. Run Repository Content from the Command Line

1. List the repository's top-level folders, and the transformations in `/public/Sales`:

```bash
cd ~/Pentaho/design-tools/data-integration
./pan.sh -rep=pentaho-server -user=admin -pass=password -listdir 2>/dev/null | tail -3
./pan.sh -rep=pentaho-server -user=admin -pass=password -dir=/public/Sales -listtrans 2>/dev/null | tail -1
```

> **Success:** Checkpoint: `home`, `public` and `etc`, then `tr_regional_sales`.

2. Run it from the repository:

```bash
./pan.sh -rep=pentaho-server -user=admin -pass=password -dir=/public/Sales -trans=tr_regional_sales 2>/dev/null \
  | grep -E 'region = |Finished processing'
```

> **Success:** Checkpoint: `region = APAC`, `EMEA`, `LATAM` and `NA`, and `wtl-regions.0 - Finished processing (I=0, O=0, R=4, W=4, U=0, E=0)`.

<div align="center">
<figure>
<img src="../_assets/images/adm-27-pan.png" alt="Terminal: region = APAC, EMEA, LATAM and NA, and Finished processing (I=0, O=0, R=4, W=4, U=0, E=0)" width="800">
<figcaption>Running repository content with Pan</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### -rep names an entry in repositories.xml
>
> Pan and Kitchen look the repository name up in `~/.kettle/repositories.xml`, connect to its URL with the user and password you give, and load the transformation from the repository instead of a file. A scheduler on another machine needs the same `repositories.xml` and a user with **Execute** on the content. To keep the password out of its command line, it can use the `KETTLE_REPOSITORY`, `KETTLE_USER` and `KETTLE_PASSWORD` environment variables, which Pan and Kitchen use when `-rep`, `-user` and `-pass` are left out.
>
> **Why it matters:** every machine that runs repository content is a repository client: add it to your list of things to update when the server's URL changes.

::::

## On a Windows 11 Laptop <!-- no-step -->

The same dialogs, with these differences:

* The repository **URL** is the server's address, such as `http://<server>:8080/pentaho`, or `https://<server>:8443/pentaho` once HTTPS is enforced. HTTPS needs a certificate that names the server's address, trusted by the client's Java (see [PDI Client](../25-pdi-overview/guide.md)).
* `repositories.xml` is in `%USERPROFILE%\.kettle`; read it with `Get-Content $HOME\.kettle\repositories.xml`.
* Run Pan with `.\Pan.bat -rep=pentaho-server -user=admin -pass=password -listdir`, and the other commands the same way.

## Lab Files

Click a file to download. It saves to your **Downloads** folder, where this lab's commands expect it.

### Solution <!-- no-step -->

The `repositories.xml` the steps above produce. On a machine with no `repositories.xml` yet, copy it into place with `cp ~/Downloads/repositories.xml ~/.kettle/`; Spoon's **Connect** menu then lists **pentaho-server**.

[repositories.xml](./files/solution/repositories.xml)
