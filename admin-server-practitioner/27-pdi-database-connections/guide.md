# Database Connections

> **Warning:**
>
> #### Workshop - Database Connections
>
> A connection defined once and shared is a connection you change in one place when the password or the host moves. Create a PostgreSQL connection in the PDI client the way PDI 11 stores it for every file, find the file it lands in, and prove that a transformation with no connection of its own can use it.
>
> **What you'll do**
>
> * Create the System connection `pg_hibernate` under **Configurations** in Spoon, and test it
> * Find it in `~/.kettle/shared.xml`
> * Run a transformation that uses it, with and without `shared.xml`
>
> **Prerequisites:** [JDBC Drivers](../26-pdi-jdbc-drivers/guide.md), and `tr_check_connection.ktr` from **Lab Files** below in your **Downloads** folder
>
> **Estimated time:** 15 minutes

<figure>

<figcaption class="pcm-video-caption">Walkthrough: coming soon</figcaption>

</figure>

---

> **Note:**
>
> #### Do this before you connect Spoon to the repository
>
> While Spoon is connected to a Pentaho Repository, new connections are saved in the repository. This workshop is about the connections on your own machine, so keep Spoon disconnected: the top-right corner of Spoon says **Connect**. You connect it in [Repository Connection](../28-pdi-repository-connection/guide.md).

:::: tabs

### 1. Create the Connection

1. Start Spoon with the **Start Pentaho Data Integration** button below, or from a terminal:

```bash
cd ~/Pentaho/design-tools/data-integration
./spoon.sh
```

<button data-launch="spoon" data-path="">Start Pentaho Data Integration</button>

> **Note:** On Ubuntu 24.04 Spoon opens a **Missing libwebkitgtk package** message at start, because Ubuntu 24.04 no longer packages `libwebkitgtk-1.0`. Select **Close**: the dialogs in this module do not need it.

2. On the **View** tab, expand **Configurations**, right-click **Database connections** and select **New...**.
3. In **Database Connection**, on **General**, fill in:

| Field | Value |
| --- | --- |
| **Connection name** | `pg_hibernate` |
| **Connection type** | PostgreSQL |
| **Access** | Native (JDBC) |
| **Host Name** | `localhost` |
| **Database Name** | `hibernate` |
| **Port Number** | `5432` |
| **Username** | `hibuser` |
| **Password** | `password` |

4. Select **Test**.

> **Success:** Checkpoint: **Connection tested successfully**, **Connection to pg_hibernate was successful.** with **Hostname: localhost**, **Port: 5432** and **Database name: hibernate**.

<div align="center">
<figure>
<img src="../_assets/images/adm-26-test.png" alt="Spoon's Database Connection dialog for a PostgreSQL connection to localhost:5432, database hibernate, user hibuser, with the Connection tested successfully message" width="800">
<figcaption>The connection tested in Spoon</figcaption>
</figure>
</div>

5. Select **OK**, then **OK** in **Database Connection**.

> **Success:** Checkpoint: **Database connections** lists **pg_hibernate [System]**.

### 2. Find It on Disk

1. Look in your `.kettle` folder:

```bash
ls -l ~/.kettle
grep -o '<name>[a-z_]*</name>' ~/.kettle/shared.xml
grep -A2 '<name>pg_hibernate</name>' ~/.kettle/shared.xml; grep -m1 '<password>' ~/.kettle/shared.xml
```

> **Success:** Checkpoint: `shared.xml` and a `shared.xml.backup` Spoon wrote before it changed the file; `<name>pg_hibernate</name>`, `<server>localhost</server>`, and a password stored as `Encrypted 2be98afc...`, not in clear text.

<div align="center">
<figure>
<img src="../_assets/images/adm-26-shared.png" alt="Terminal: kettle.properties, shared.xml and shared.xml.backup in ~/.kettle, and pg_hibernate's entry in shared.xml with an Encrypted password" width="800">
<figcaption>The System connection in shared.xml</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### System connections live in shared.xml
>
> PDI 11 lists the connections every file can use under **Configurations**, marked **[System]**, and keeps them in `$KETTLE_HOME/.kettle/shared.xml` (your home folder when `KETTLE_HOME` is not set). Pan, Kitchen and Carte read the same file when they run as the same user. The password is obfuscated with PDI's default `Encr` encoding: `./encr.sh -kettle password` gives the same string. That stops someone reading it over your shoulder; it is not encryption, so protect the file with permissions.
>
> **Why it matters:** one `shared.xml` per environment is how the same transformation runs against test and production: copy the files, keep each server's `shared.xml`.

2. Make the file private to you:

```bash
chmod 600 ~/.kettle/shared.xml ~/.kettle/kettle.properties
```

### 3. Run a Transformation That Uses It

1. Run the check transformation, which carries its own copy of `pg_hibernate`:

```bash
cd ~/Pentaho/design-tools/data-integration
./pan.sh -file="$HOME/Downloads/tr_check_connection.ktr" 2>/dev/null | grep -E ' = '
```

> **Success:** Checkpoint: `db = hibernate`, `db_user = hibuser` and `server_version = PostgreSQL 17...`.

<div align="center">
<figure>
<img src="../_assets/images/adm-26-run.png" alt="Terminal: db = hibernate, db_user = hibuser, server_version = PostgreSQL 17.12" width="800">
<figcaption>The transformation reads through pg_hibernate</figcaption>
</figure>
</div>

2. Make a copy of it without its own connection, and run that:

```bash
python3 - <<'PY'
import re, pathlib
src = pathlib.Path.home() / "Downloads/tr_check_connection.ktr"
x = re.sub(r"\s*<connection>\s*<name>pg_hibernate</name>.*?</connection>", "", src.read_text(), count=1, flags=re.S)
pathlib.Path("/tmp/tr_check_connection_noconn.ktr").write_text(x)
PY
./pan.sh -file=/tmp/tr_check_connection_noconn.ktr 2>/dev/null | grep -E 'db_user = |ERROR' | head -2
```

> **Success:** Checkpoint: `db_user = hibuser`: the transformation found `pg_hibernate` in `shared.xml`.

3. Move `shared.xml` away for a moment, run the copy again, and put it back:

```bash
mv ~/.kettle/shared.xml /tmp/shared.xml.away
./pan.sh -file=/tmp/tr_check_connection_noconn.ktr 2>&1 | grep -E 'db_user = |ConnectionMissing' | head -1
mv /tmp/shared.xml.away ~/.kettle/shared.xml
```

> **Success:** Checkpoint: an `ERROR` line ending in `!BaseDatabaseStep.Init.ConnectionMissing!` (Pan writes errors to standard error, hence the `2>&1`): without `shared.xml` the step has no connection to open.

::::

## On a Windows 11 Laptop <!-- no-step -->

The same dialogs, with these differences:

* Start Spoon with `Spoon.bat`. There is no **Missing libwebkitgtk package** message on Windows.
* **Host Name** is the server's host name or address, not `localhost`, and the server's PostgreSQL must accept the laptop (see [PDI Client](../25-pdi-overview/guide.md), **On a Windows 11 Laptop**).
* `shared.xml` is in `%USERPROFILE%\.kettle`. Your user profile is already private to you, so there is no `chmod` step.
* In tab 3, run the check with `.\Pan.bat -file="$HOME\Downloads\tr_check_connection.ktr"`. For the copy without its own connection, edit a copy of the file in a text editor and delete its `<connection>` element.

## Lab Files

Click a file to download. It saves to your **Downloads** folder, where this lab's commands expect it. For `.ktr` and `.kjb` files, **Open in Pentaho Data Integration** launches PDI with the file loaded. If PDI is already running, the path is copied to your clipboard — switch to PDI and press `Ctrl+O`, `Ctrl+V`, `Enter`.

### Solution <!-- no-step -->

The check transformation, and the `shared.xml` the steps above produce, with `pg_hibernate` in it. On a machine with no `shared.xml` yet, copy it into place with `cp ~/Downloads/shared.xml ~/.kettle/`; on one that has one, add the `<connection>` element to it instead.

[tr_check_connection.ktr](./files/solution/tr_check_connection.ktr) <button data-launch="spoon" data-path="files/solution/tr_check_connection.ktr">Open in Pentaho Data Integration</button> <button data-graph="files/solution/tr_check_connection.ktr">View graph</button>

[shared.xml](./files/solution/shared.xml)
