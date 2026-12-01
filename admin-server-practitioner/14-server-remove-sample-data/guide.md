# Remove Sample Data

> **Warning:**
>
> #### Workshop - Remove Sample Data
>
> The archive ships a sample database, Steel Wheels, that starts with the server on port `9001`, and a repository full of sample reports. A production server needs neither: the database is an open port with a published password, and the content confuses users. Remove both, and keep what you take out somewhere you can restore it from.
>
> **What you'll do**
>
> * Stop the HSQLDB sample database from starting with the server, in `web.xml`
> * Remove the `SystemStatusFilter`, a development aid
> * Move the `data` folder and the sample content zips out of the server
> * Move the Steel Wheels and plugin sample folders to the repository's trash
>
> **Prerequisites:** [Disable Home Perspective Widgets](../13-server-home-widgets/guide.md)
>
> **Estimated time:** 15 minutes

<figure>

<figcaption class="pcm-video-caption">Walkthrough: coming soon</figcaption>

</figure>

---

> **Note:**
>
> #### Keep the Operations Mart
>
> The Pentaho documentation also removes the **Pentaho Operations Mart** folder. Keep it: it is not sample data but the content of the server's own monitoring database, and you use it in [BA & PDI Operations Mart](../38-support-operations-mart/guide.md). Every server path below is under `/opt/pentaho/server/pentaho-server`.

:::: tabs

### 1. Look at the Samples

1. Find what listens on the sample database port, and the sample content:

```bash
ss -ltn | grep ':9001 '
ls /opt/pentaho/server/pentaho-server/pentaho-solutions/system/default-content
curl -s -u admin:password -H 'Accept: application/json' \
  'http://localhost:8080/pentaho/api/repo/files/:public/children?showHidden=true' \
  | python3 -c 'import json,sys; print([f["name"] for f in json.load(sys.stdin)["repositoryFileDto"]])'
```

> **Success:** Checkpoint: a `LISTEN` line on `*:9001` (all addresses); in `default-content`, `pentaho-samples-ee.zip.<date>` and `plugin-samples.zip.<date>` beside three `pentaho-operations-mart-*` zips; and in `/public`, `Steel Wheels`, `plugin-samples` and `pentaho-operations-mart` among your own folders.

<div align="center">
<figure>
<img src="../_assets/images/adm-14-shipped.png" alt="Terminal: ls of pentaho-solutions/system/default-content listing the three pentaho-operations-mart zips, pentaho-samples-ee.zip and plugin-samples.zip, each with its import date" width="800">
<figcaption>The sample zips beside the Operations Mart ones in default-content</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### Default content is imported once, then renamed
>
> At every start the server imports each `.zip` in `pentaho-solutions/system/default-content` into the repository and, when the import succeeds, appends the date to the file name, so the next start skips it. That is why the files end in `.zip.<date>`: deleting them now changes nothing in the repository, and the folders you see in `/public` are the copies they made.
>
> **Why it matters:** removing samples is two jobs, the files on disk and the content in the repository.

### 2. Edit web.xml

1. Stop the Pentaho Server, and keep a copy of `web.xml`:

```bash
sudo systemctl stop pentaho-server
cd /opt/pentaho/server/pentaho-server/tomcat/webapps/pentaho/WEB-INF
sudo -u pentaho cp web.xml web.xml.before-sample-removal
```

2. Open `web.xml`:

```bash
sudo nano /opt/pentaho/server/pentaho-server/tomcat/webapps/pentaho/WEB-INF/web.xml
```

3. Delete these four blocks, each one including its comment lines, and save the file. Use `Ctrl+W` to find each one; `Ctrl+K` cuts the current line.

```xml
  <!-- [BEGIN HSQLDB DATABASES] -->
  <context-param>
    <param-name>hsqldb-databases</param-name>
    <param-value>sampledata@../../data/hsqldb/sampledata</param-value>
  </context-param>
  <!-- [END HSQLDB DATABASES] -->
```

```xml
  <filter>
    <filter-name>SystemStatusFilter</filter-name>
    <filter-class>com.pentaho.ui.servlet.SystemStatusFilter</filter-class>
    <init-param>
      <param-name>initFailurePage</param-name>
      <param-value>InitFailure</param-value>
      <description>This page is displayed if the PentahoSystem fails to
        properly initialize.</description>
    </init-param>
  </filter>
```

```xml
  <filter-mapping>
    <filter-name>SystemStatusFilter</filter-name>
    <url-pattern>/*</url-pattern>
  </filter-mapping>
```

```xml
  <!-- [BEGIN HSQLDB STARTER] -->
  <listener>
    <listener-class>org.pentaho.platform.web.http.context.HsqldbStartupListener</listener-class>
  </listener>
  <!-- [END HSQLDB STARTER] -->
```

4. Check that none of them is left:

```bash
grep -c 'HSQLDB\|SystemStatusFilter' /opt/pentaho/server/pentaho-server/tomcat/webapps/pentaho/WEB-INF/web.xml
```

> **Success:** Checkpoint: `0`.

<div align="center">
<figure>
<img src="../_assets/images/adm-14-webxml-before.png" alt="nano showing the HSQLDB DATABASES block in web.xml: a context-param hsqldb-databases with sampledata@../../data/hsqldb/sampledata" width="800">
<figcaption>One of the four blocks to delete</figcaption>
</figure>
</div>

### 3. Move the Files Out

1. Create a folder for what you remove, and move the sample database folder and the two sample zips into it:

```bash
sudo install -d -o pentaho -g pentaho /opt/pentaho/removed-samples/default-content
sudo mv /opt/pentaho/server/pentaho-server/data /opt/pentaho/removed-samples/
sudo mv /opt/pentaho/server/pentaho-server/pentaho-solutions/system/default-content/*samples* \
        /opt/pentaho/removed-samples/default-content/
```

> **Under the hood:**
>
> #### data/ holds more than the sample database
>
> Besides `data/hsqldb`, the folder holds the scripts that start HSQLDB on its own and the SQL scripts that create a repository on PostgreSQL, MySQL, Oracle or SQL Server (`data/postgresql/create_*.sql`). The documentation deletes the whole folder. Moving it keeps those scripts for the day you rebuild a repository database.
>
> **Why it matters:** a removal you can reverse is one you can make on a Friday.

2. Start the server, and wait for the login page:

```bash
sudo systemctl start pentaho-server
until curl -sf -o /dev/null http://localhost:8080/pentaho/Login; do sleep 5; done; echo ready
ss -ltn | grep -c ':9001 '
```

> **Success:** Checkpoint: `ready` and `0`: nothing listens on 9001 anymore.

<div align="center">
<figure>
<img src="../_assets/images/adm-14-moved.png" alt="Terminal: data and default-content in /opt/pentaho/removed-samples, the two sample zips, and 0 listeners on 9001" width="800">
<figcaption>The sample database folder moved out, and port 9001 closed</figcaption>
</figure>
</div>

### 4. Trash the Sample Content

1. In the User Console, log in as `admin` and open **Browse Files**.
2. Select **View > Show Hidden Files**.
3. In **Folders**, expand **Public** and select **Steel Wheels**. In **Folder Actions**, select **Move to Trash**, and select **Yes**.
4. Select the hidden **plugin-samples** folder, and move it to the trash the same way.

> **Success:** Checkpoint: **Public** shows **Pentaho Operations Mart** and your own folders; **Trash** holds **Steel Wheels** and **plugin-samples**.

5. Check the trash from a terminal:

```bash
curl -s -u admin:password -H 'Accept: application/json' http://localhost:8080/pentaho/api/repo/files/deleted \
  | python3 -c 'import json,sys; print([f["name"] for f in json.load(sys.stdin)["repositoryFileDto"]])'
```

> **Success:** Checkpoint: `['Steel Wheels', 'plugin-samples']`.

<div align="center">
<figure>
<img src="../_assets/images/adm-14-trash.png" alt="Terminal: the repository trash listing Steel Wheels and plugin-samples" width="800">
<figcaption>The sample folders in the trash</figcaption>
</figure>
</div>

6. Select **View > Show Hidden Files** again to hide hidden files.

> **Under the hood:**
>
> #### The trash is still the repository
>
> **Move to Trash** marks the folders deleted in the Jackrabbit repository; they stay in the database, restorable from **Trash**, until you empty it. The Steel Wheels data sources (the `SampleData` connection and the `SteelWheels` analysis) are separate repository objects and stay too; you remove the connection in [Settings & Data Sources](../23-repository-settings-data-sources/guide.md).
>
> **Why it matters:** if a business user turns out to depend on a sample, you restore it in a minute. Empty the trash once nobody has asked for a few weeks.

::::

## Lab Files

Click a file to download. It saves to your **Downloads** folder, where this lab's commands expect it.

### Solution <!-- no-step -->

The whole removal as a script: it edits `web.xml` (keeping a copy), moves `data` and the sample zips to `/opt/pentaho/removed-samples`, restarts the server and moves the two sample folders to the trash through the repository's REST API, as `admin` / `password`. Run it with `sudo bash ~/Downloads/remove-sample-data.sh`.

[remove-sample-data.sh](./files/solution/remove-sample-data.sh)
