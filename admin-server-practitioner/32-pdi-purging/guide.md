# Purging the Repository

> **Warning:**
>
> #### Workshop - Purging the Repository
>
> Version history costs space: every save keeps a full copy. Use the PDI client's purge utility to delete old versions, keep the newest, and check the result. In production you run it on a schedule.
>
> **What you'll do**
>
> * Count the versions of a transformation
> * Run `purge-utility.sh` to keep one version of every file
> * Count again: in 11.0.0.3 the version list, not the purge log, is your proof
>
> **Prerequisites:** [Version Control & Comments](../31-pdi-version-control/guide.md), with at least three versions of `tr_regional_sales`
>
> **Estimated time:** 10 minutes

<figure>

<figcaption class="pcm-video-caption">Walkthrough: coming soon</figcaption>

</figure>

---

> **Danger:**
>
> #### Purging cannot be undone
>
> The purge utility deletes versions, files or shared objects permanently: they do not go to the trash. Take a repository backup first ([Upgrading the Pentaho Server](../39-support-upgrading/guide.md) shows how), and start with the gentlest option, `-versionCount`, which never touches the current version of a file.

:::: tabs

### 1. Count the Versions

1. List the transformation's versions:

```bash
bash ~/Downloads/versions.sh /public/Sales/tr_regional_sales.ktr
```

> **Success:** Checkpoint: three or more versions, the newest two with your comments from the last workshop.

<div align="center">
<figure>
<img src="../_assets/images/adm-31-versions.png" alt="Terminal: the versions of tr_regional_sales with their dates, authors and comments" width="800">
<figcaption>Counting the versions</figcaption>
</figure>
</div>

### 2. Purge Old Versions

1. Run the purge utility from the PDI client folder, keeping one version of every file:

```bash
cd ~/Pentaho/design-tools/data-integration
./purge-utility.sh -url=http://localhost:8080/pentaho -user=admin -password=password \
  -versionCount=1 -logLevel=INFO -logFileName=$HOME/purge-utility.log
```

> **Success:** Checkpoint: `Operation completed successfully, /home/<you>/purge-utility.log generated.` In 11.0.0.3 a `java.lang.IllegalMonitorStateException` stack trace follows that line; it comes after the purge has finished and does not undo it. The log file holds a single line, the client's response object (`org.glassfish.jersey.client.internal.HttpUrlConnector$2@...`), so count the versions to see what the purge did.

<div align="center">
<figure>
<img src="../_assets/images/adm-31-purge.png" alt="Terminal: Operation completed successfully, then the IllegalMonitorStateException stack trace 11.0.0.3 prints afterwards" width="800">
<figcaption>The purge succeeds, then prints a harmless stack trace</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### Four ways to purge
>
> The command needs `-url`, `-user`, `-password` and exactly one of: `-versionCount=n` (keep the newest n versions of each file), `-purgeBeforeDate=MM/DD/YYYY` (delete versions older than the date), `-purgeRevisions` (delete every old version, keep the current file) or `-purgeFiles` (delete the transformations and jobs themselves; with `-purgeSharedObjects` also the connections). It works through the server's web services, so the server must be running.
>
> **Why it matters:** `-versionCount` or `-purgeBeforeDate` in a monthly `cron` job keeps history useful and the repository database small.

### 3. Check the Result

1. Count the versions again:

```bash
bash ~/Downloads/versions.sh /public/Sales/tr_regional_sales.ktr
```

> **Success:** Checkpoint: `1 version`, the newest, still with its comment `Second save, version history test`.

<div align="center">
<figure>
<img src="../_assets/images/adm-31-after.png" alt="Terminal: 1 version left" width="800">
<figcaption>One version left</figcaption>
</figure>
</div>

2. In Spoon's **Tools > Repository > Explore**, select **public > Sales > tr_regional_sales** and open **Version History**.

> **Success:** Checkpoint: one row. If Spoon was connected during the purge, disconnect and connect again to see it.

::::

## On a Windows 11 Laptop <!-- no-step -->

Run the purge from the PDI client folder with `purge-utility.bat` and the same options (over HTTPS it trusts only the certificates in its Java's `cacerts`; see [PDI Client](../25-pdi-overview/guide.md)): `-url=` the server's address, `-user`, `-password`, `-versionCount=1`, `-logLevel=INFO` and `-logFileName=` a path on the laptop. Check the result in Spoon's **Version History**, or with `versions.sh` on the server over SSH.

## Lab Files

Click a file to download. It saves to your **Downloads** folder, where this lab's commands expect it.

### Solution <!-- no-step -->

The purge as a script: it lists the versions, runs the purge utility with `-versionCount=1` and lists them again, with the `versions.sh` helper. Download both into the same folder, then run `bash ~/Downloads/purge-old-versions.sh`.

[purge-old-versions.sh](./files/solution/purge-old-versions.sh)

[versions.sh](./files/solution/versions.sh)
