# Getting Help — Support Portal, Tickets & the Support Utility

> **Warning:**
>
> #### Workshop - Getting Help
>
> The quality of a support ticket decides how fast it is solved. Learn where Pentaho support starts and what a good ticket says. Then collect the facts Support asks for first into one archive, with every password masked, before you open the ticket.
>
> **What you'll do**
>
> * Find your way around the Pentaho Support Portal and its documentation
> * Gather versions, machine facts, logs and configuration with `collect-diagnostics.sh`
> * Check the archive for anything you would not want to send
> * Write a ticket from the course's template
>
> **Prerequisites:** The server you configured in the earlier modules, and `support-ticket-template.md` and `collect-diagnostics.sh` from **Lab Files** below in your **Downloads** folder
>
> **Estimated time:** 20 minutes

<figure>

<figcaption class="pcm-video-caption">Walkthrough: coming soon</figcaption>

</figure>

---

> **Note:**
>
> #### Where help comes from
>
> Customers with a subscription open cases on the Pentaho Support Portal, where they also download packages, service packs and license keys. Product documentation for 11.0 is at `docs.pentaho.com`, and the **Chat** tab of this guide searches it. Before you open a case, Support will want the product version, what changed, the exact error and the logs around it: this workshop builds that habit. The Pentaho 11 server and client archives ship no support-collection tool of their own, so the course's `collect-diagnostics.sh` is the support utility here; if Support sends you a tool of theirs, run that instead.

:::: tabs

### 1. Know the Sources

1. Open the Pentaho documentation and find the 11.0 administration guide's page on removing sample data, which you followed in [Remove Sample Data](../14-server-remove-sample-data/guide.md).

<div class="pcm-embed-card" data-href="https://docs.pentaho.com/pdia-admin/manage-the-pentaho-system/manage-the-pentaho-server/remove-sample-data-from-the-pentaho-server" data-title="Remove sample data from the Pentaho Server"></div>

2. Open the support site your organization uses for Pentaho, and find where it lists your open cases and where it offers downloads. If you have no account, read the steps, and continue with step 3.
3. Check that the server can reach the documentation:

```bash
curl -s -o /dev/null -w '%{http_code}\n' https://docs.pentaho.com/pdia-admin/manage-the-pentaho-system/manage-the-pentaho-server/remove-sample-data-from-the-pentaho-server
```

> **Success:** Checkpoint: `200`: the documentation, and the guide's **Chat** search, work from this machine.

<div align="center">
<figure>
<img src="../_assets/images/adm-33-docs.png" alt="Terminal: the Pentaho documentation page answers 200" width="800">
<figcaption>The documentation is reachable from the server</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### Severity is about business impact, not about how annoyed you are
>
> Support portals rank a case by its impact: production down, production degraded, a non-production problem, a question. The severity you choose decides how fast someone answers, so match it to the facts and say why in the first line ("all scheduled reports have failed since 02:00; finance month-end is today").
>
> **Why it matters:** an honest severity with a clear business reason gets the right engineer sooner than a "critical" that turns out to be a question.

### 2. Collect the Diagnostics

1. Run the collector from your home folder:

```bash
cd ~
sudo bash ~/Downloads/collect-diagnostics.sh
```

> **Success:** Checkpoint: `Wrote /home/<you>/pentaho-diagnostics-<host>-<date>-<time>.tar.gz` (about 200 KB).

2. List what it holds, and read the summary:

```bash
F=$(ls -t ~/pentaho-diagnostics-*.tar.gz | head -1)
sudo tar tzf "$F"
sudo tar xzf "$F" -O --wildcards '*/summary.txt' | head -25
```

> **Success:** Checkpoint: `summary.txt`, a `logs` folder (`pentaho.log`, `catalina.out`, the day's `catalina` and access logs, `pdi.log`, the service's journal) and a `config` folder (`server.xml`, both `context.xml` files, `log4j2.xml`, `setenv.sh` and three `.properties` files). Its **Pentaho** section shows `Server version: 11.0.0.3-312`, `Login page: HTTP 200` and the list of unmerged `*.post_upgrade` files.

<div align="center">
<figure>
<img src="../_assets/images/adm-33-summary.png" alt="Terminal: the archive written, and its summary starting with Server version 11.0.0.3-312, Login page HTTP 200 and the unmerged post_upgrade files" width="800">
<figcaption>The diagnostics archive and its summary</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### The archive answers Support's first five questions
>
> Which version? (`Server version`, from the platform jar.) Which Java and operating system? Is the service up, and what does `systemd` say? What do the logs say around the failure? What has been changed from the defaults? The last one is why the configuration is included, and why the unmerged `*.post_upgrade` files are listed: a half-merged service pack is a common cause of strange behavior.
>
> **Why it matters:** one attachment instead of five round trips of "can you also send...".

### 3. Check What You Are Sending

1. In the same terminal as tab 2, look for anything secret in the configuration copies:

```bash
sudo tar xzf "$F" -O --wildcards '*/config/server.xml' | grep -E 'shutdown=|certificateKeystorePassword'
sudo tar xzf "$F" -O --wildcards '*/config/pentaho-context.xml' | grep -o 'password="[^"]*"' | sort -u
```

> **Success:** Checkpoint: `shutdown="********"`, `certificateKeystorePassword="********"` and `password="********"`: the collector masked them.

<div align="center">
<figure>
<img src="../_assets/images/adm-33-masked.png" alt="Terminal: shutdown and certificateKeystorePassword shown as eight asterisks" width="800">
<figcaption>Secrets masked in the archive</figcaption>
</figure>
</div>

> **Warning:** Masking catches the patterns it knows. Logs can still hold user names, file paths, server names and, at debug level, data values. Read through the archive before you attach it, and follow your organization's rules for what may leave it.

### 4. Write the Ticket

1. Open the template:

```bash
nano ~/Downloads/support-ticket-template.md
```

2. Fill it in for a real or practice problem, for example "Analyzer reports show no data after the sample data was removed". Keep it to the facts: what you expected, what happened, the exact error, when it started, what changed, and what you have tried.

> **Success:** Checkpoint: a ticket whose first line states the impact, with the version from `summary.txt`, the error copied exactly from `pentaho.log`, and the diagnostics archive named as an attachment.

<div align="center">
<figure>
<img src="../_assets/images/adm-33-template.png" alt="nano showing the support ticket template: Impact, Severity, Environment and What happened sections" width="800">
<figcaption>The ticket template</figcaption>
</figure>
</div>

::::

## Lab Files

Click a file to download. It saves to your **Downloads** folder, where this lab's commands expect it.

The ticket template:

[support-ticket-template.md](./files/support-ticket-template.md)

### Solution <!-- no-step -->

The diagnostics collector. Run it with `sudo bash ~/Downloads/collect-diagnostics.sh` from the folder you want the archive in.

[collect-diagnostics.sh](./files/solution/collect-diagnostics.sh)
