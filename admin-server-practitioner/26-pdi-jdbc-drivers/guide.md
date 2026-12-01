# JDBC Drivers

> **Warning:**
>
> #### Workshop - JDBC Drivers
>
> The PDI client ships drivers for a few databases only; for the others, the administrator installs the vendor's JDBC driver. Find out which drivers this PDI can load, add the MySQL driver, and prove the difference with a transformation that asks Java for each driver class.
>
> **What you'll do**
>
> * List the drivers in the PDI client's `lib` folder
> * Run `tr_check_jdbc_drivers.ktr` with Pan, before and after
> * Copy the MySQL Connector/J jar into `lib`
> * Know where the same jar goes for the Pentaho Server
>
> **Prerequisites:** The PDI client in `~/Pentaho/design-tools/data-integration`, the MySQL driver in `~/Downloads/Database Drivers` (from the Installation course), and `tr_check_jdbc_drivers.ktr` from **Lab Files** below in your **Downloads** folder
>
> **Estimated time:** 10 minutes

<figure>

<figcaption class="pcm-video-caption">Walkthrough: coming soon</figcaption>

</figure>

---

> **Note:**
>
> #### Two places for drivers
>
> The PDI client reads drivers from `data-integration/lib`; the Pentaho Server reads them from `tomcat/lib`. A database that works in Spoon but not in a report on the server, or the other way round, is nearly always a driver in one folder and not the other.

:::: tabs

### 1. See Which Drivers PDI Has

1. Close Spoon if it is open. List the database drivers in the client's `lib` folder:

```bash
ls ~/Pentaho/design-tools/data-integration/lib | grep -i -E 'postgres|mysql|hsql|mssql|ojdbc'
```

> **Success:** Checkpoint: `hsqldb-2.3.2.jar` and `postgresql-42.7.11.jar`, and no MySQL jar.

2. Run the check transformation with Pan:

```bash
cd ~/Pentaho/design-tools/data-integration
./pan.sh -file="$HOME/Downloads/tr_check_jdbc_drivers.ktr" 2>/dev/null | grep -E ' - (database|status) = '
```

> **Success:** Checkpoint: PostgreSQL `found`, MySQL `MISSING`, HSQLDB `found` and SQL Server `MISSING`.

<div align="center">
<figure>
<img src="../_assets/images/adm-25-before.png" alt="Terminal: hsqldb-2.3.2.jar and postgresql-42.7.11.jar in the PDI client's lib folder, and no MySQL driver" width="800">
<figcaption>The PDI client ships no MySQL driver</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### A driver is a class on the class path
>
> A JDBC connection names a driver class, `com.mysql.cj.jdbc.Driver` for MySQL. When PDI opens the connection, Java looks for that class in the jars it was started with; `spoon.sh`, `pan.sh` and `kitchen.sh` all put every jar in `lib` on the class path. The transformation's JavaScript step asks Java to load each class and reports whether it could.
>
> **Why it matters:** "Driver class could not be found" in a log means a missing jar, never a wrong password. You can check for it in seconds, without the database.

### 2. Install the MySQL Driver

1. Copy the driver into the client's `lib` folder:

```bash
cp "$HOME/Downloads/Database Drivers/mysql-connector-j-9.0.0.jar" ~/Pentaho/design-tools/data-integration/lib/
```

2. Run the check again:

```bash
cd ~/Pentaho/design-tools/data-integration
./pan.sh -file="$HOME/Downloads/tr_check_jdbc_drivers.ktr" 2>/dev/null | grep -E ' - (database|status) = '
```

> **Success:** Checkpoint: MySQL is now `found`; SQL Server is still `MISSING`.

3. Look at the server's own driver folder:

```bash
ls /opt/pentaho/server/pentaho-server/tomcat/lib | grep -i -E 'postgres|mysql|hsql'
```

> **Success:** Checkpoint: `hsqldb-2.3.2.jar`, `mysql-connector-j-9.0.0.jar` and `postgresql-42.7.11.jar`: the Installation course already put the MySQL driver in the server.

<div align="center">
<figure>
<img src="../_assets/images/adm-25-check.png" alt="Terminal: PostgreSQL found, MySQL found, HSQLDB found, SQL Server MISSING" width="800">
<figcaption>MySQL found after the jar is in lib</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### lib is read once, at start
>
> The class path is fixed when the Java process starts, so a jar copied into `lib` reaches Spoon at its next start, and reaches the server only after `sudo systemctl restart pentaho-server`. Keep one version of a driver per folder: two MySQL jars of different versions on one class path load whichever Java finds first.
>
> **Why it matters:** the rule for every driver change is copy, then restart, then test, on each machine that runs the connection: every PDI client, every Carte server and the Pentaho Server.

::::

## On a Windows 11 Laptop <!-- no-step -->

The same steps, in PowerShell in your PDI client folder:

* List the drivers with `Get-ChildItem lib | Where-Object Name -match 'postgres|mysql|hsql|mssql|ojdbc'`. A client installed with the Pentaho installer may already have a MySQL driver (`mysql-connector-j-8.4.0.jar`), so MySQL is `found` before you copy anything.
* Run the check with `.\Pan.bat -file="$HOME\Downloads\tr_check_jdbc_drivers.ktr"`, and look for the `database =` and `status =` lines.
* Copy the driver with `Copy-Item "$HOME\Downloads\Database Drivers\mysql-connector-j-9.0.0.jar" lib\`, with Spoon closed: the client reads `lib` once, at start.
* Tab 2, step 3 looks at the server's own `tomcat/lib`, which is on the server, not the laptop.

## Lab Files

Click a file to download. It saves to your **Downloads** folder, where this lab's commands expect it. For `.ktr` and `.kjb` files, **Open in Pentaho Data Integration** launches PDI with the file loaded. If PDI is already running, the path is copied to your clipboard — switch to PDI and press `Ctrl+O`, `Ctrl+V`, `Enter`.

### Solution <!-- no-step -->

The check transformation, and a script that copies the MySQL driver into `lib` and runs the check. Download both into the same folder, then run `bash ~/Downloads/install-mysql-driver.sh`.

[tr_check_jdbc_drivers.ktr](./files/solution/tr_check_jdbc_drivers.ktr) <button data-launch="spoon" data-path="files/solution/tr_check_jdbc_drivers.ktr">Open in Pentaho Data Integration</button> <button data-graph="files/solution/tr_check_jdbc_drivers.ktr">View graph</button>

[install-mysql-driver.sh](./files/solution/install-mysql-driver.sh)
