# Upgrading the Pentaho Server

> **Warning:**
>
> #### Workshop - Upgrading the Pentaho Server
>
> An upgrade succeeds or fails before it starts: in the inventory of what you changed, the backup you can actually restore, and the plan to put your changes back. Do all three on this server, and read what the last service pack left for you to merge.
>
> **What you'll do**
>
> * List what this course changed, and which of it an upgrade replaces
> * Take a full backup with the server stopped: files and the three repository databases
> * Prove the backup by restoring one database into a scratch database
> * Find the files the 11.0.0.3 service pack left unmerged, and read one
> * Back up the repository databases every night, and keep two weeks of dumps
>
> **Prerequisites:** Every earlier workshop, the last being [BA & PDI Operations Mart](../38-support-operations-mart/guide.md); `pre-upgrade-backup.sh` and `pentaho-db-backup.sh` from **Lab Files** below in your **Downloads** folder; about 3 GB of free disk space, and the PostgreSQL `pentaho` password (`SecurePassword123` in the Installation course)
>
> **Estimated time:** 35 minutes

<figure>

<figcaption class="pcm-video-caption">Walkthrough: coming soon</figcaption>

</figure>

---

> **Note:**
>
> #### Service packs and version upgrades
>
> A **service pack** stays inside a release (11.0.0.0 to 11.0.0.3) and is applied in place with the Pentaho Upgrade Installer, `pentaho-update-<version>.bin`: the Installation course's **Pentaho Upgrade & Patches** workshop walks through one. A **version upgrade** moves to another release (10.2 to 11.0), changes the repository and often Java, and needs a test environment and, for most customers, Pentaho Professional Services. Both start with the three tasks in this workshop.

:::: tabs

### 1. Inventory Your Changes

1. List the files changed in the last 14 days in the places this course touched (raise `-mtime -14` if you have taken longer), leaving out logs and the copies the solution scripts keep:

```bash
cd /opt/pentaho/server/pentaho-server
{ find tomcat/conf tomcat/bin pentaho-solutions/system -maxdepth 1 -type f -mtime -14
  find tomcat/lib/org tomcat/ssl tomcat/webapps/ROOT tomcat/webapps/pentaho/WEB-INF/web.xml \
       tomcat/webapps/pentaho/WEB-INF/classes/log4j2.xml \
       tomcat/webapps/pentaho/mantle/home/properties/config.properties -type f -mtime -14 2>/dev/null
} | grep -v -E '\.log$|\.before-|plugin-manifest.json' | sort
```

> **Success:** Checkpoint: about 15 files: `pentaho.xml`, `repository.spring.properties`, `security.properties` and `server.properties` in `pentaho-solutions/system`; `setenv.sh`; `context.xml`, `server.xml` and `web.xml` in `tomcat/conf`; `ServerInfo.properties`; the two files in `tomcat/ssl`; the Home `config.properties`; `log4j2.xml` and `web.xml` in the application; and `ROOT/index.jsp`.

<div align="center">
<figure>
<img src="../_assets/images/adm-38-inventory.png" alt="Terminal: the fifteen configuration files changed in the course, from pentaho-solutions/system to tomcat/webapps/ROOT/index.jsp" width="800">
<figcaption>Your changes, listed</figcaption>
</figure>
</div>

2. Sort them by who owns them after an upgrade:

| Where | Examples from this course | After an upgrade |
| --- | --- | --- |
| `tomcat/webapps/pentaho/...` | `WEB-INF/web.xml`, `log4j2.xml`, the Home `config.properties` | Replaced by the new build: re-apply |
| Pentaho scripts and `pentaho-solutions/system` | `start-pentaho.sh`, `pentaho.xml`, `security.properties` | Kept, with the new version left as `*.post_upgrade` to merge |
| Files no Pentaho package ships | `tomcat/bin/setenv.sh`, `tomcat/lib/org/.../ServerInfo.properties`, `tomcat/ssl` | Kept as they are |
| The repository | users, roles, data sources, mail settings, content | Kept, in the databases |

> **Under the hood:**
>
> #### Put changes where upgrades leave them alone
>
> That is why [Increase Memory Limits](../08-tomcat-memory-limits/guide.md) used `setenv.sh` rather than `start-pentaho.sh`, and why [Enforce HTTPS](../05-tomcat-enforce-https/guide.md) put its constraint in `tomcat/conf/web.xml` rather than the application's. Whatever has to live in `webapps/pentaho` goes on your re-apply list, with the exact change.
>
> **Why it matters:** the capstone asks for this list. A server that loses its hardening at the next service pack was never hardened.

### 2. Take the Backup

1. Run the backup script. It stops the server, archives the server folder and the `pentaho` user's `.kettle`, metastore and license information, dumps `jackrabbit`, `quartz` and `hibernate`, and starts the server again:

```bash
sudo bash ~/Downloads/pre-upgrade-backup.sh
```

> **Success:** Checkpoint: after about three minutes, a folder `/opt/pentaho/backups/<date>-<time>` holding `versions.txt` (`Server: 11.0.0.3-312`, the Java and PostgreSQL versions), `pentaho-server.tar.gz` (about 1.1 GB), `pentaho-home.tar.gz`, and `jackrabbit.dump`, `quartz.dump` and `hibernate.dump` with 19, 11 and 49 tables of data; the login page answers again.

<div align="center">
<figure>
<img src="../_assets/images/adm-38-backup.png" alt="Terminal: a backup folder with hibernate.dump, jackrabbit.dump, quartz.dump, pentaho-home.tar.gz, pentaho-server.tar.gz and versions.txt" width="800">
<figcaption>The backup, files and databases</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### Files and databases must be from the same moment
>
> The repository's content lives in `jackrabbit`, but Jackrabbit also keeps index and journal files under `pentaho-solutions/system/jackrabbit`. A file backup taken while the server writes to the databases can disagree with them, which is why the script stops the server first. `pg_dump -Fc` writes PostgreSQL's custom format, which `pg_restore` can list and restore table by table.
>
> **Why it matters:** a backup is the only thing that makes an upgrade reversible.

### 3. Prove You Can Restore It

1. Restore the Quartz scheduler database into a scratch database, count what arrived, and drop it again:

```bash
export PGPASSWORD=SecurePassword123
D=$(ls -d /opt/pentaho/backups/* | tail -1)
createdb -h localhost -U pentaho quartz_restore_test
pg_restore -h localhost -U pentaho -d quartz_restore_test --no-owner "$D/quartz.dump"
psql -h localhost -U pentaho -d quartz_restore_test -Atc "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public'"
psql -h localhost -U pentaho -d quartz_restore_test -Atc "SELECT count(*) FROM qrtz6_locks"
dropdb -h localhost -U pentaho quartz_restore_test
```

> **Success:** Checkpoint: `11` tables and `5` lock rows: the same as the live `quartz` database the Installation course created.

<div align="center">
<figure>
<img src="../_assets/images/adm-38-restore.png" alt="Terminal: the Quartz dump restored into a scratch database: 11 tables and 5 lock rows" width="800">
<figcaption>The backup restored as a test</figcaption>
</figure>
</div>

2. List the server archive without extracting it:

```bash
tar tzf "$D/pentaho-server.tar.gz" | grep -E 'tomcat/bin/setenv.sh|tomcat/conf/server.xml|repository.spring.properties'
```

> **Success:** Checkpoint: the three paths, under `pentaho-server/`.

### 4. Read What the Last Service Pack Left

1. List the files the 11.0.0.3 service pack could not merge on its own:

```bash
ls /opt/pentaho/server/pentaho-server/*.post_upgrade
```

> **Success:** Checkpoint: six files, among them `start-pentaho.sh.merge.post_upgrade` and `set-pentaho-env.sh.merge.post_upgrade`.

2. Compare the running script with the service pack's version:

```bash
cd /opt/pentaho/server/pentaho-server
diff start-pentaho.sh start-pentaho.sh.merge.post_upgrade | head -12
```

> **Success:** Checkpoint: changes such as ``DIR_REL=`dirname $0` `` becoming `DIR_REL="$(dirname "$0")"`: the new version quotes its paths. The server still runs the old script until someone merges them.

<div align="center">
<figure>
<img src="../_assets/images/adm-38-post-upgrade.png" alt="Terminal: six post_upgrade files, and diff showing DIR_REL=`dirname $0` against DIR_REL=&quot;$(dirname &quot;$0&quot;)&quot;" width="800">
<figcaption>What the last service pack left to merge</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### The installer keeps your file and hands you its own
>
> When the Upgrade Installer finds a file you may have customized, it keeps yours and writes its new version beside it (`*.merge.post_upgrade` for files to merge, `*.post_upgrade` for new copies), and lists them in `Pentaho__Installation/postInstallConfigReport.txt`. Merging is your job: take the new file, then re-apply your changes to it, one by one, from the inventory in step 1.
>
> **Why it matters:** unmerged files carry the old version's bugs, and sometimes its security problems, into the new release.

### 5. Back Up Every Night

The full backup in step 2 stops the server, so it belongs before an upgrade. Every other night, dump the three repository databases while the server runs, and keep two weeks of dumps.

1. Give the `pentaho` user the database password in a file only it can read, so a scheduled job never has to ask for it. Use your own if it is not the Installation course's `SecurePassword123`:

```bash
printf 'localhost:5432:*:pentaho:%s\n' 'SecurePassword123' > ~/.pgpass
chmod 600 ~/.pgpass
```

2. Install `pentaho-db-backup.sh` from **Lab Files**, and create the folder it writes to:

```bash
sudo install -m 755 ~/Downloads/pentaho-db-backup.sh /usr/local/bin/
sudo install -d -o pentaho -g pentaho -m 750 /var/backups/pentaho
```

3. Run it once, by hand, and check what it wrote:

```bash
/usr/local/bin/pentaho-db-backup.sh
ls -l /var/backups/pentaho
```

> **Success:** Checkpoint: `dumps kept: 3`, then `hibernate-<date>-<time>.dump`, `jackrabbit-<date>-<time>.dump` and `quartz-<date>-<time>.dump`, each `-rw-r-----` and owned by `pentaho`.

4. Schedule it for 01:30 every night, as the `pentaho` user:

```bash
echo '30 1 * * * pentaho /usr/local/bin/pentaho-db-backup.sh' | sudo tee /etc/cron.d/pentaho-db-backup
systemctl is-active cron
```

> **Success:** Checkpoint: the line `30 1 * * * pentaho /usr/local/bin/pentaho-db-backup.sh` echoed back, and `active`: `cron` reads every file in `/etc/cron.d` and runs the job at 01:30.

<div align="center">
<figure>
<img src="../_assets/images/adm-39-nightly.png" alt="Terminal: pentaho-db-backup.sh printing dumps kept: 3, the hibernate, jackrabbit and quartz dumps in /var/backups/pentaho readable by pentaho only, the cron.d line for 01:30 and cron active" width="800">
<figcaption>Three dumps a night, two weeks kept, from cron</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### pg_dump reads a consistent snapshot while the server runs
>
> `pg_dump` works inside one transaction, so each dump is consistent even while users save content; the three databases are dumped a few seconds apart, which is fine for restoring the repository after a mistake, but not for an upgrade, where step 2's stopped backup is the one to use. The script writes each dump to a `.part` file and renames it only when `pg_dump` succeeds, so a failed night never leaves an empty file that looks like a backup, and `-w` makes `pg_dump` fail at once instead of waiting for a password no one will type. `find -mtime +14 -delete` keeps two weeks. 01:30 falls inside the blockout time from [Schedules & Blockout Times](../24-repository-scheduling/guide.md), so no schedule writes to the repository while it is dumped.
>
> **Why it matters:** a backup on the server's own disk protects against mistakes, not against losing the machine; copy `/var/backups/pentaho` off the server with the same nightly rhythm.

::::

## Lab Files

Click a file to download. It saves to your **Downloads** folder, where this lab's commands expect it.

### Solution <!-- no-step -->

The backup as a script. Run it with `sudo bash ~/Downloads/pre-upgrade-backup.sh`. To back up somewhere other than `/opt/pentaho/backups`, or with a different `pentaho` database password, pass them on the same line, because `sudo` drops variables you exported: `sudo BACKUP_DIR=/path/to/backups PGPASSWORD=your-password bash ~/Downloads/pre-upgrade-backup.sh`.

[pre-upgrade-backup.sh](./files/solution/pre-upgrade-backup.sh)

The nightly database backup from step 5. Its header repeats how to install and schedule it:

[pentaho-db-backup.sh](./files/solution/pentaho-db-backup.sh)
