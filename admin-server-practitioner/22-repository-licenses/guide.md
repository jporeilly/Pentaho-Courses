# Licenses

> **Warning:**
>
> #### Workshop - Licenses
>
> An expired Enterprise Edition license does not stop the server; it stops the features your users rely on, on the day it runs out. Read what this server is licensed for and until when, find where the license information lives, and build a check that warns you two months ahead.
>
> **What you'll do**
>
> * Read **Administration > Licenses**
> * Read the same list through the license manager's REST API
> * Find the license information file the server starts with
> * Run a report of the days left on every product, ready for `cron`
>
> **Prerequisites:** [Mail Server](../21-repository-mail-server/guide.md), and `license-report.sh` from **Lab Files** below in your **Downloads** folder
>
> **Estimated time:** 10 minutes

<figure>

<figcaption class="pcm-video-caption">Walkthrough: coming soon</figcaption>

</figure>

---

> **Note:**
>
> #### Look, don't touch
>
> This workshop changes nothing. Licenses are installed once, when the server is installed, with the key from Pentaho; adding one is the **+** icon on the Licenses page, or `install_license.sh` in `/opt/pentaho/server/license-installer`. Never edit the license information file by hand.

:::: tabs

### 1. Read the Licenses Page

1. In the User Console, open **Administration > Licenses**.

> **Success:** Checkpoint: a table of **Status**, **Product Name**, **Version**, **Begin Date** and **Exp. Date**: on the lab server, 11 products such as **BISERVER-EE**, **PDI-EE**, **ANALYSIS-EE** and **REPORTING-EE**, each **SUBSCRIPTION**, each with a green check mark.

<div align="center">
<figure>
<img src="../_assets/images/adm-22-licenses.png" alt="Administration &gt; Licenses: eleven products, each SUBSCRIPTION with a green check mark, from 10/22/2025 to 10/22/2027" width="800">
<figcaption>The licensed products and their dates</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### Each product checks its own license entry
>
> Each Enterprise Edition feature checks its own entry: **BISERVER-EE** for the platform, **ANALYSIS-EE** for Analyzer, **REPORTING-EE** for Interactive Reports, **DD-EE** for Dashboard Designer, **PDI-EE** and **SPOON-EE** for Data Integration. A missing or expired entry switches off that feature alone, which is why one team can report "Analyzer is broken" while everything else works.
>
> **Why it matters:** read the **Exp. Date** column as a list of feature outages with dates on them.

### 2. Read the List from the API

1. Ask the license manager for the same list:

```bash
curl -s -u admin:password -H 'Accept: application/json' http://localhost:8080/pentaho/api/licenseManager/getLicenses/ \
  | python3 -m json.tool | head -12
```

> **Success:** Checkpoint: a list of objects, the first with `"code"`, `"subject"`, `"notBefore"`, `"notAfter"` (`MM/DD/YYYY`), `"outOfBounds": false` and `"versionPattern": "SUBSCRIPTION"`.

<div align="center">
<figure>
<img src="../_assets/images/adm-22-api.png" alt="Terminal: the license list as JSON, with code, subject, notBefore, notAfter, outOfBounds false and versionPattern SUBSCRIPTION" width="800">
<figcaption>The same list from the license manager's API</figcaption>
</figure>
</div>

2. Ask as a user who is not an administrator:

```bash
curl -s -o /dev/null -w '%{http_code}\n' -u 'analyst1:Analyst#2026' http://localhost:8080/pentaho/api/licenseManager/getLicenses/
```

> **Success:** Checkpoint: `401`: only administrators may read the licenses.

### 3. Find the License Information File

1. Find the setting the server starts with:

```bash
grep PENTAHO_LICENSE_INFORMATION_PATH /etc/environment
ps -o args= -C java | tr ' ' '\n' | grep pentaho.license.information.file
```

> **Success:** Checkpoint: `PENTAHO_LICENSE_INFORMATION_PATH=/home/pentaho/.pentaho/.elmLicInfo.plt`, and the running server's `-Dpentaho.license.information.file=/home/pentaho/.pentaho/.elmLicInfo.plt`.

<div align="center">
<figure>
<img src="../_assets/images/adm-22-file.png" alt="Terminal: PENTAHO_LICENSE_INFORMATION_PATH in /etc/environment and the server's -Dpentaho.license.information.file option" width="800">
<figcaption>Where the server finds its license information</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### The variable becomes a Java system property
>
> `start-pentaho.sh` turns `PENTAHO_LICENSE_INFORMATION_PATH` into `-Dpentaho.license.information.file`, and the license manager reads the activated licenses from that file. The systemd unit gets the variable from `/etc/environment` through its `EnvironmentFile=` line. Start the server as another user, or from a shell without the variable, and the license manager looks somewhere else and finds no activated licenses.
>
> **Why it matters:** the file belongs in your backups, and the variable belongs in every way the server can be started.

### 4. Report the Days Left

1. Run the report script you downloaded from **Lab Files**:

```bash
bash ~/Downloads/license-report.sh
```

> **Success:** Checkpoint: `11 licensed products, checked <today>`, then one line per product with its end date, the days left and `ok`, or `WARNING` at 60 days or fewer.

<div align="center">
<figure>
<img src="../_assets/images/adm-22-report.png" alt="Terminal: 11 licensed products, each with its end date, 326 days left and ok" width="800">
<figcaption>Days left on every product</figcaption>
</figure>
</div>

2. Optionally, run it every Monday at 07:00 and keep the output:

```bash
( crontab -l 2>/dev/null; echo "0 7 * * 1 bash $HOME/Downloads/license-report.sh >> $HOME/license-report.log 2>&1" ) | crontab -
crontab -l | tail -1
```

> **Success:** Checkpoint: `0 7 * * 1 bash /home/<you>/Downloads/license-report.sh >> /home/<you>/license-report.log 2>&1`.

::::

## Lab Files

Click a file to download. It saves to your **Downloads** folder, where this lab's commands expect it.

### Solution <!-- no-step -->

The report as a script: it reads the license list through the REST API, prints the days left for each product and flags those within 60 days, and shows the license information file the server uses. It changes nothing. Run it as yourself with `bash ~/Downloads/license-report.sh`.

[license-report.sh](./files/solution/license-report.sh)
