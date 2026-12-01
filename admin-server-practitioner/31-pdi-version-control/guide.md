# Version Control & Comments

> **Warning:**
>
> #### Workshop - Version Control & Comments
>
> Out of the box, Pentaho 11 keeps only the latest copy of each file in the repository: a bad save overwrites a good one forever. Turn on version history and save comments, save a transformation twice with comments, and read the history the way a developer would, in Spoon.
>
> **What you'll do**
>
> * Find `versioningEnabled` and `versionCommentsEnabled` in `repository.spring.properties`
> * Turn both on and restart the server
> * Save a repository transformation with a comment, twice
> * Read the **Version History** in the Repository Explorer and from a terminal
>
> **Prerequisites:** [PDI Logging](../30-pdi-logging/guide.md), the repository connection from [Repository Connection](../28-pdi-repository-connection/guide.md), and `versions.sh` from **Lab Files** below
>
> **Estimated time:** 10 minutes

<figure>

<figcaption class="pcm-video-caption">Walkthrough: coming soon</figcaption>

</figure>

---

> **Note:**
>
> #### A server-wide switch
>
> Version history is one setting for the whole repository, not a per-folder choice, and it applies to everything saved after it is on. Turn it on before developers start, and plan the purge in [Purging the Repository](../32-pdi-purging/guide.md) at the same time: every version is a full copy.

:::: tabs

### 1. Read the Settings

1. Read the two settings:

```bash
grep -E '^version' /opt/pentaho/server/pentaho-server/pentaho-solutions/system/repository.spring.properties
```

> **Success:** Checkpoint: `versioningEnabled=false` and `versionCommentsEnabled=false`.

<div align="center">
<figure>
<img src="../_assets/images/adm-30-before.png" alt="Terminal: versioningEnabled=false and versionCommentsEnabled=false in the shipped repository.spring.properties" width="800">
<figcaption>Version history off, as shipped</figcaption>
</figure>
</div>

### 2. Turn On Versions and Comments

1. Close Spoon, and stop the Pentaho Server:

```bash
sudo systemctl stop pentaho-server
```

2. Open the file:

```bash
sudo nano /opt/pentaho/server/pentaho-server/pentaho-solutions/system/repository.spring.properties
```

3. Set both to `true`, and save the file:

<div align="center">
<figure>
<img src="../_assets/images/adm-30-props.png" alt="nano showing repository.spring.properties with versioningEnabled=true and versionCommentsEnabled=true" width="800">
<figcaption>Versions and comments switched on</figcaption>
</figure>
</div>

```properties
versioningEnabled=true
versionCommentsEnabled=true
```

4. Start the server, and wait for the login page:

```bash
sudo systemctl start pentaho-server
until curl -sf -o /dev/null http://localhost:8080/pentaho/Login; do sleep 5; done; echo ready
```

5. Ask the server how it now treats a file:

```bash
curl -s -u admin:password -H 'Accept: application/json' \
  'http://localhost:8080/pentaho/api/repo/files/:public:Sales:tr_regional_sales.ktr/properties' \
  | python3 -c 'import json,sys; d=json.load(sys.stdin); print(d["versioningEnabled"], d["versionCommentEnabled"], d["versionId"])'
```

> **Success:** Checkpoint: `True True` and the file's current version, such as `1.1`.

### 3. Save with Comments

1. Start Spoon with the **Start Pentaho Data Integration** button below, or from a terminal:

```bash
cd ~/Pentaho/design-tools/data-integration
./spoon.sh
```

<button data-launch="spoon" data-path="">Start Pentaho Data Integration</button>

2. Select **Connect > pentaho-server** at the top right, and log in as `admin` / `password`.
3. Select **Tools > Repository > Explore** (`Ctrl+E`), select **public > Sales**, and double-click **tr_regional_sales** to open it.

> **Success:** Checkpoint: the title bar reads **Spoon - [pentaho-server] tr_regional_sales v1.1** (or the version you saw in tab 2, step 5).

4. Select **Close** in the explorer. Save the transformation (`Ctrl+S`).

> **Success:** Checkpoint: **Enter comment** asks **Enter a comment :**, with `Checked in` filled in.

<div align="center">
<figure>
<img src="../_assets/images/adm-30-comment.png" alt="Spoon's Enter comment dialog over tr_regional_sales, asking Enter a comment with Checked in filled in" width="574">
<figcaption>Spoon asks for a comment on save</figcaption>
</figure>
</div>

5. Replace the text with `Reviewed for the admin course`, and select **OK**.
6. Save again (`Ctrl+S`), enter `Second save, version history test`, and select **OK**.

> **Under the hood:**
>
> #### Each save is a new version, not an overwrite
>
> With versioning on, the repository (Jackrabbit) keeps the previous content of a file as a numbered version whenever it is saved, and records the user, the time and the comment. The title bar's `v1.n` is the version you have open. Saves through the REST API and `import-export.sh` make versions too, without a comment.
>
> **Why it matters:** when a change breaks a job at night, you restore yesterday's version in a minute instead of rebuilding it from memory.

### 4. Read the History

1. Select **Tools > Repository > Explore**, **public > Sales**, then **tr_regional_sales**. Open the **Version History** tab under the file list.

> **Success:** Checkpoint: a **Version** / **Date Created** / **Comment** / **User** table with your two comments, by `admin`, on the two newest versions. Right-click a version to **Open** or **Restore** it. Select **Close**.

<div align="center">
<figure>
<img src="../_assets/images/adm-30-history.png" alt="The Repository explorer with tr_regional_sales selected and the Version History tab listing Version, Date Created, Comment and User" width="800">
<figcaption>The Version History tab</figcaption>
</figure>
</div>

2. Read the same history from a terminal with the course's helper:

```bash
bash ~/Downloads/versions.sh /public/Sales/tr_regional_sales.ktr
```

> **Success:** Checkpoint: `<n> versions`, the last two with `Reviewed for the admin course` and `Second save, version history test`. Every line shows the same date: in 11.0.0.3 the service returns the file's creation time for each version, so go by the version number, not the date.

::::

## On a Windows 11 Laptop <!-- no-step -->

Tabs 1 and 2 change the server, so you do them on the server whatever the client runs on. Tabs 3 and 4 are the same Spoon dialogs on Windows. For the terminal view of the history, run `versions.sh` on the server over SSH, or rely on Spoon's **Version History** tab.

## Lab Files

Click a file to download. It saves to your **Downloads** folder, where this lab's commands expect it.

A helper that lists a repository file's versions, dates, authors and comments, through the web service the Repository Explorer uses:

[versions.sh](./files/versions.sh)

### Solution <!-- no-step -->

The server-side change as a script: it sets both settings to `true` and restarts the server. Run it with `sudo bash ~/Downloads/enable-versioning.sh`, then do the saves in Spoon.

[enable-versioning.sh](./files/solution/enable-versioning.sh)
