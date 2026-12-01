# Upload & Download Content

> **Warning:**
>
> #### Workshop - Upload & Download Content
>
> Content moves in and out of the Pentaho Repository all the time: a developer hands over a transformation, an auditor wants a copy of a folder, a server is rebuilt. Do it in the User Console, then do the same from the command line with the server's `import-export.sh`, the tool you script backups and promotions with.
>
> **What you'll do**
>
> * Create a folder in **Browse Files** and upload a transformation into it
> * Download the folder as a zip, and read what the zip holds
> * Export the folder with `import-export.sh`, trash it, and import it back
>
> **Prerequisites:** [Users & Roles](../18-repository-users-and-roles/guide.md), and the lab file `tr_regional_sales.ktr` from **Lab Files** below in your **Downloads** folder
>
> **Estimated time:** 15 minutes

<figure>

<figcaption class="pcm-video-caption">Walkthrough: coming soon</figcaption>

</figure>

---

> **Note:**
>
> #### Files and folders in the repository
>
> The repository is a Jackrabbit content store inside PostgreSQL, not a folder on disk: you cannot copy files into it with `cp`. **Browse Files** and `import-export.sh` both go through the server's repository REST API, and both carry a manifest of each file's owner and permissions with the content.

:::: tabs

### 1. Upload a File

1. In the User Console, open the perspective menu and select **Browse Files**.
2. In **Folders**, select **Public**. In **Folder Actions**, select **New Folder...**, set **Name** to `Sales`, and select **OK**.
3. With **Sales** selected, select **Upload...** in **Folder Actions**.
4. In **Upload**, select **Browse...** and select `tr_regional_sales.ktr` in your **Downloads** folder. Select **Advanced Options** and read the defaults, then select **OK**.

> **Success:** Checkpoint: **Advanced Options** shows **If file with same name exist in this location: Replace the existing file**, **File permissions: Do not change permissions**, **File ownership: Do not change owner** and **Logging: None**; after **OK**, **Files** lists **tr_regional_sales**.

<div align="center">
<figure>
<img src="../_assets/images/adm-19-upload.png" alt="The Upload dialog with Advanced Options open: replace the existing file, do not change permissions, do not change owner, logging none" width="800">
<figcaption>Upload, with its advanced options</figcaption>
</figure>
</div>

### 2. Download the Folder

1. In **Folders**, select **Sales**, and select **Download...** in **Folder Actions**.
2. List the zip the browser saved:

```bash
unzip -l ~/Downloads/Sales.zip
```

> **Success:** Checkpoint: three entries: the folder `Sales/`, `Sales/tr_regional_sales.ktr` (15,336 bytes) and `exportManifest.xml`.

3. Read the manifest's first entry for the transformation:

```bash
unzip -p ~/Downloads/Sales.zip exportManifest.xml | grep -A12 'path="Sales/tr_regional_sales.ktr"' | head -14
```

> **Success:** Checkpoint: an `EntityMetaData` line with `title="tr_regional_sales"` and `isSchedulable="true"`, then an `EntityAcl` with `<owner>admin</owner>` and `<entriesInheriting>true</entriesInheriting>`.

<div align="center">
<figure>
<img src="../_assets/images/adm-19-zip.png" alt="Terminal: Sales.zip holds the folder Sales/, Sales/tr_regional_sales.ktr (15,336 bytes) and exportManifest.xml" width="800">
<figcaption>The downloaded folder, with its manifest</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### The manifest carries what the file system cannot
>
> A repository file has an owner, an access control list and properties such as its title, none of which a plain zip can hold. `exportManifest.xml` records them for every entry, and an import applies them again when you ask it to. The transformation itself grew from 4,901 bytes uploaded to 15,336 downloaded: the repository stores PDI content as nodes and writes the file back out with every setting at its default value.
>
> **Why it matters:** a download is a faithful copy of the content *and* its security. Keep the manifest when you move content between servers.

### 3. Export and Import from the Command Line

1. Export the folder with the server's tool:

```bash
cd /opt/pentaho/server/pentaho-server
./import-export.sh --export --url=http://localhost:8080/pentaho --username=admin --password=password \
  --path=/public/Sales --file-path=$HOME/Sales-export.zip --charset=UTF-8 --logfile=$HOME/import-export.log
```

> **Success:** Checkpoint: `Export Completed`, `Response Status: 200`, `Export written to: /home/<you>/Sales-export.zip` and `Export was successful`.

<div align="center">
<figure>
<img src="../_assets/images/adm-19-import.png" alt="Terminal: import-export.sh reporting Export Completed, Response Status: 200, Export written to Sales-export.zip and Export was successful" width="800">
<figcaption>The export from the command line</figcaption>
</figure>
</div>

2. In **Browse Files**, select **Sales**, select **Move to Trash** in **Folder Actions**, and select **Yes**.
3. Import the zip back into `/public`:

```bash
./import-export.sh --import --url=http://localhost:8080/pentaho --username=admin --password=password \
  --path=/public --file-path=$HOME/Sales-export.zip --charset=UTF-8 --overwrite=true \
  --permission=true --retainOwnership=true --logfile=$HOME/import-export.log | grep -E 'Import was successful|ERROR'
```

> **Success:** Checkpoint: `Import was successful`.

4. Select the refresh icon above **Folders**.

> **Success:** Checkpoint: **Public > Sales** is back, holding **tr_regional_sales**.

<div align="center">
<figure>
<img src="../_assets/images/adm-19-imported.png" alt="Terminal: import-export.sh --import of Sales-export.zip into /public, printing Import was successful" width="800">
<figcaption>The folder imported back from the zip</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### import-export.sh is a REST client with a command line
>
> The script starts a small Java client that calls the same `/api/repo/files` services as **Browse Files**, so the server must be running and the user must have the rights the console would need. `--permission=true` applies the manifest's access control lists and `--retainOwnership=true` keeps the original owner instead of making the importing user the owner. With `--backup` the same tool writes a full system backup.
>
> **Why it matters:** this is how you promote content from a test server to production, and how a scheduled job keeps an off-server copy of the repository.

::::

## Lab Files

Click a file to download. It saves to your **Downloads** folder, where this lab's commands expect it.

The transformation you upload in step 1:

[tr_regional_sales.ktr](./files/tr_regional_sales.ktr)

### Solution <!-- no-step -->

The command-line half as a script: it exports `/public/Sales` to `~/Sales-export.zip`, moves the folder to the trash through the REST API and imports the zip back. It needs the `Sales` folder from step 1. Run it as yourself with `bash ~/Downloads/export-and-restore.sh`.

[export-and-restore.sh](./files/solution/export-and-restore.sh)
