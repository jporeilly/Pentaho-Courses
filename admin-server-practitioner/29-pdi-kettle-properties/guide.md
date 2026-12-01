# kettle.properties

> **Warning:**
>
> #### Workshop - kettle.properties
>
> `kettle.properties` holds the variables every job and transformation on a machine can read: database hosts, folders, email addresses, logging targets. Add two variables, read them from a transformation, and see what happens when `KETTLE_HOME` points somewhere else.
>
> **What you'll do**
>
> * Add `LAB_ENVIRONMENT` and `SUPPORT_EMAIL` to `kettle.properties`, and find them in Spoon
> * Read them with `tr_show_variables.ktr`
> * Run the same transformation with another `KETTLE_HOME`
>
> **Prerequisites:** [Repository Connection](../28-pdi-repository-connection/guide.md), and `tr_show_variables.ktr` from **Lab Files** below in your **Downloads** folder
>
> **Estimated time:** 10 minutes

<figure>

<figcaption class="pcm-video-caption">Walkthrough: coming soon</figcaption>

</figure>

---

> **Note:**
>
> #### One file per user, per machine
>
> PDI reads `$KETTLE_HOME/.kettle/kettle.properties`, and with `KETTLE_HOME` unset that is the home folder of the user who runs it. On the lab VM the Pentaho Server runs as `pentaho` too, so the server's scheduled transformations read the same file as your Spoon. On a production server they are usually different users, with different files.

:::: tabs

### 1. Add the Variables

1. Close Spoon. Open the file:

```bash
nano ~/.kettle/kettle.properties
```

2. Add these two lines at the end, and save the file:

```properties
LAB_ENVIRONMENT=training
SUPPORT_EMAIL=pentaho-support@lab.local
```

3. Check the file:

```bash
grep -E '^(LAB_ENVIRONMENT|SUPPORT_EMAIL)=' ~/.kettle/kettle.properties
```

> **Success:** Checkpoint: `LAB_ENVIRONMENT=training` and `SUPPORT_EMAIL=pentaho-support@lab.local`.

4. Start Spoon and select **Edit > Edit the kettle.properties file...** (`Ctrl+Alt+P`). Scroll down the grid.

> **Success:** Checkpoint: **Kettle properties** lists every variable PDI knows, alphabetically, with a **Variable name**, a **Value** and a **Description**; **LAB_ENVIRONMENT** = `training` and **SUPPORT_EMAIL** = `pentaho-support@lab.local` are among them. You can edit values here too: Spoon writes them back to the same file. Select **Cancel**.

<div align="center">
<figure>
<img src="../_assets/images/adm-28-dialog.png" alt="Spoon's Kettle properties dialog listing variables with Variable name, Value and Description, including LAB_ENVIRONMENT training and SUPPORT_EMAIL" width="800">
<figcaption>The variables in Spoon's Kettle properties editor</figcaption>
</figure>
</div>

### 2. Read Them in a Transformation

1. Run the transformation:

```bash
cd ~/Pentaho/design-tools/data-integration
./pan.sh -file="$HOME/Downloads/tr_show_variables.ktr" 2>/dev/null | grep -E ' - (lab_environment|support_email|kettle_home|user_home) = '
```

> **Success:** Checkpoint: `lab_environment = training`, `support_email = pentaho-support@lab.local`, an empty `kettle_home =` and `user_home = /home/<you>`.

<div align="center">
<figure>
<img src="../_assets/images/adm-28-run.png" alt="Terminal: lab_environment = training, support_email = pentaho-support@lab.local, kettle_home empty, user_home = /home/pentaho" width="800">
<figcaption>The variables read by a transformation</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### Variables are set before the first step runs
>
> When Pan, Kitchen, Spoon or the server starts a job or transformation, PDI loads `kettle.properties` into the variable space, and `${LAB_ENVIRONMENT}` in any field that accepts variables is replaced with `training`. The **Get Variables** step makes the same substitution visible as fields. An empty `kettle_home` means `KETTLE_HOME` is not set, and PDI used `${user.home}`.
>
> **Why it matters:** with hosts, folders and addresses in variables, the same `.ktr` runs in test and production unchanged; only the `kettle.properties` differs.

### 3. Point KETTLE_HOME Somewhere Else

1. Run it again with a different, empty `KETTLE_HOME`:

```bash
mkdir -p /tmp/kettle-home-test
KETTLE_HOME=/tmp/kettle-home-test ./pan.sh -file="$HOME/Downloads/tr_show_variables.ktr" 2>/dev/null \
  | grep -E ' - (lab_environment|support_email|kettle_home) = '
ls /tmp/kettle-home-test/.kettle
```

> **Success:** Checkpoint: `lab_environment = ${LAB_ENVIRONMENT}` and `support_email = ${SUPPORT_EMAIL}`, not substituted, and `kettle_home = /tmp/kettle-home-test`; PDI created an empty `kettle.properties` there.

<div align="center">
<figure>
<img src="../_assets/images/adm-28-other-home.png" alt="Terminal: lab_environment = ${LAB_ENVIRONMENT}, support_email = ${SUPPORT_EMAIL}, kettle_home = /tmp/kettle-home-test" width="800">
<figcaption>With another KETTLE_HOME the variables are not substituted</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### An unknown variable stays as text
>
> PDI does not fail on an undefined variable; it leaves `${NAME}` in place. A file path then becomes a folder literally called `${OUTPUT_DIR}`, and a host name becomes a host that does not resolve.
>
> **Why it matters:** when a job works in Spoon and fails under a scheduler, compare the two users' `KETTLE_HOME` first. Look for `${` in the failing step's log line.

::::

## On a Windows 11 Laptop <!-- no-step -->

The same file and the same editor in Spoon, with these differences:

* Open the file with `notepad $HOME\.kettle\kettle.properties`.
* Run the transformation with `.\Pan.bat -file="$HOME\Downloads\tr_show_variables.ktr"`.
* For tab 3, set the variable for one command in PowerShell: `$env:KETTLE_HOME = "C:\Temp\kettle-home-test"; .\Pan.bat -file="$HOME\Downloads\tr_show_variables.ktr"`, then `Remove-Item Env:KETTLE_HOME`. A `KETTLE_HOME` set in **System Properties > Environment Variables** applies to every new Spoon, Pan and Kitchen instead.

## Lab Files

Click a file to download. It saves to your **Downloads** folder, where this lab's commands expect it. For `.ktr` and `.kjb` files, **Open in Pentaho Data Integration** launches PDI with the file loaded. If PDI is already running, the path is copied to your clipboard — switch to PDI and press `Ctrl+O`, `Ctrl+V`, `Enter`.

### Solution <!-- no-step -->

The transformation, and a script that adds the two variables to `~/.kettle/kettle.properties` (once) and runs it with both `KETTLE_HOME` settings. Download both into the same folder, then run `bash ~/Downloads/add-kettle-properties.sh`.

[tr_show_variables.ktr](./files/solution/tr_show_variables.ktr) <button data-launch="spoon" data-path="files/solution/tr_show_variables.ktr">Open in Pentaho Data Integration</button> <button data-graph="files/solution/tr_show_variables.ktr">View graph</button>

[add-kettle-properties.sh](./files/solution/add-kettle-properties.sh)
