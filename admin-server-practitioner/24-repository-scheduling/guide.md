# Schedules & Blockout Times

> **Warning:**
>
> #### Workshop - Schedules & Blockout Times
>
> Every report and transformation a user schedules runs on the server, as that user, on a timer an administrator rarely looks at. Find every schedule on the server, see who owns each one, clean up after a user who leaves, and keep scheduled runs out of a nightly maintenance window.
>
> **What you'll do**
>
> * List every user's schedules in the **Schedules** perspective and through the REST API
> * Schedule a transformation as a non-administrator
> * Delete that user, and find and remove the schedule they left behind
> * Add a daily blockout time for maintenance
>
> **Prerequisites:** [Users & Roles](../18-repository-users-and-roles/guide.md) for the **Sales Analyst** role, and [Upload & Download Content](../19-repository-upload-download/guide.md) for `/public/Sales/tr_regional_sales.ktr`
>
> **Estimated time:** 20 minutes

<figure>

<figcaption class="pcm-video-caption">Walkthrough: coming soon</figcaption>

</figure>

---

> **Note:**
>
> #### A schedule belongs to a user
>
> Any user whose role has **Schedule Content** can schedule a report or a transformation from **Browse Files**. The schedule runs on the server at its time, as its owner, with the owner's permissions. An administrator sees all of them in one place, the **Schedules** perspective, and is the one who has to tidy up when an owner leaves.

:::: tabs

### 1. Find Every Schedule

1. Log in to the User Console at `http://localhost:8080/pentaho` as `admin` with the password `password`. Open the perspective menu (**Home**) and select **Schedules**.

> **Success:** Checkpoint: **Manage Schedules**, a table with **Schedule Name**, **Repeats**, **Type**, **Source File**, **Output Location**, **Last Run**, **Next Run**, **Owner** and **Status**. The Operations Mart's own schedules, **UpdateAuditData** and **FillAuditMartTime**, set to repeat every day, owned by `admin`, with **Status** **Paused**: the server installs them paused, and [BA & PDI Operations Mart](../38-support-operations-mart/guide.md) loads the mart by hand instead. (On the lab VM each appears twice, once for each of the server's first two starts.) Under it, **Blockout Times** says **No blockout times for scheduling have been created.**

<div align="center">
<figure>
<img src="../_assets/images/adm-24-schedules.png" alt="The Schedules perspective as admin: Manage Schedules lists the Operations Mart's UpdateAuditData and FillAuditMartTime schedules, every day, owned by admin, paused; Blockout Times has none and offers Create Blockout Time" width="800">
<figcaption>Every user's schedules in one table, with their owner and status</figcaption>
</figure>
</div>

2. List the same from a terminal, one line per schedule:

```bash
curl -s -u admin:password -H 'Accept: application/json' \
  http://localhost:8080/pentaho/plugin/scheduler-plugin/api/scheduler/getJobs \
  | python3 -c 'import json,sys
for j in json.load(sys.stdin)["job"]: print(j["userName"], "|", j["jobName"], "|", j["state"], "|", j["nextRun"])'
```

> **Success:** Checkpoint: lines such as `admin | UpdateAuditData | PAUSED | <tomorrow>T09:59:19.673Z`: the owner, the name, the state (`PAUSED` for these, `NORMAL` for a schedule that runs) and the next run in UTC.

<div align="center">
<figure>
<img src="../_assets/images/adm-24-list.png" alt="Terminal: the getJobs call listing admin | UpdateAuditData and admin | FillAuditMartTime with their state and next run" width="800">
<figcaption>Every schedule from the API: owner, name, state, next run</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### Schedules are Quartz jobs in the quartz database
>
> The scheduler is Quartz, inside the `scheduler-plugin`. Each schedule is a job in the `quartz` PostgreSQL database (the `qrtz6_` tables), and its id is the owner, the name and a unique id, separated by tab characters. When a job fires, the server runs the content as that owner, so it can read only what the owner can read.
>
> **Why it matters:** a schedule outlives the session that created it, and nothing in the console warns you about it. This table and this API call are where an administrator audits them.

### 2. Schedule as a User

1. Create the user `leaver1` with the **Sales Analyst** role from [Users & Roles](../18-repository-users-and-roles/guide.md), from a terminal:

```bash
curl -s -o /dev/null -w '%{http_code}\n' -u admin:password -X PUT -H 'Content-Type: application/json' \
  --data '{"userName":"leaver1","password":"Leaver#2026x"}' http://localhost:8080/pentaho/api/userroledao/createUser
curl -s -o /dev/null -w '%{http_code}\n' -u admin:password -X PUT \
  'http://localhost:8080/pentaho/api/userroledao/assignRoleToUser?userName=leaver1&roleNames=Sales%20Analyst'
```

> **Success:** Checkpoint: `204` twice.

2. As `leaver1`, schedule `tr_regional_sales.ktr` to run every day at 02:00. This is the call the **Schedule** dialog in **Browse Files** makes:

```bash
curl -s -u 'leaver1:Leaver#2026x' -X POST -H 'Content-Type: application/json' -H 'Accept: text/plain' \
  --data '{"inputFile":"/public/Sales/tr_regional_sales.ktr","jobName":"Regional sales nightly","outputFile":"/home/leaver1","cronJobTrigger":{"cronString":"0 0 2 * * ?"}}' \
  http://localhost:8080/pentaho/plugin/scheduler-plugin/api/scheduler/job; echo
```

> **Success:** Checkpoint: the new job id, `leaver1`, `Regional sales nightly` and a unique id, separated by tabs.

3. Back in **Schedules**, select the refresh button, the first button in the toolbar.

> **Success:** Checkpoint: a row **Regional sales nightly**, **Repeats** `at 02:00`, **Type** `transformation`, **Source File** `/public/Sales/tr_regional_sales`, **Output Location** `/home/leaver1`, **Owner** `leaver1`, **Status** **Normal**.

<div align="center">
<figure>
<img src="../_assets/images/adm-24-user-schedule.png" alt="Manage Schedules with the Regional sales nightly row selected: at 02:00, transformation, /public/Sales/tr_regional_sales, output /home/leaver1, owner leaver1" width="800">
<figcaption>The new schedule, owned by leaver1, not by the administrator</figcaption>
</figure>
</div>

### 3. When a User Leaves

1. Delete `leaver1`. In the console it is **Administration > Users & Roles**, as in [Users & Roles](../18-repository-users-and-roles/guide.md); from a terminal:

```bash
curl -s -o /dev/null -w '%{http_code}\n' -u admin:password -X PUT \
  'http://localhost:8080/pentaho/api/userroledao/deleteUsers?userNames=leaver1'
```

> **Success:** Checkpoint: `204`.

2. In **Schedules**, select the refresh button.

> **Success:** Checkpoint: **Regional sales nightly** is still there, **Owner** `leaver1`, **Status** **Normal**, **Next Run** tomorrow at 02:00.

3. Select the row's check box, then select **Execute Now**, the third button in the toolbar. Select **OK** in the message.

> **Success:** Checkpoint: **Execute Now**, **Your file is being processed and will be in the selected location once it has completed.**

<div align="center">
<figure>
<img src="../_assets/images/adm-24-execute-now.png" alt="The Execute Now message: Your file is being processed and will be in the selected location once it has completed, with an OK button" width="760">
<figcaption>The console reports success for a run that is about to fail</figcaption>
</figure>
</div>

4. Read what the run did:

```bash
grep -m1 'User not found' /opt/pentaho/server/pentaho-server/tomcat/logs/pentaho.log
```

> **Success:** Checkpoint: `org.springframework.security.core.userdetails.UsernameNotFoundException: User not found`. The run failed, and it will fail the same way every night at 02:00.

5. Select the row's check box again, select **Delete**, the last button in the toolbar, and select **Yes**.

> **Success:** Checkpoint: **Are you sure you want to delete 1 schedule(s)?**, then **Regional sales nightly** is gone from the table.

<div align="center">
<figure>
<img src="../_assets/images/adm-24-delete.png" alt="The Warning dialog: Are you sure you want to delete 1 schedule(s)? with Yes and No" width="760">
<figcaption>Delete the schedule the leaver left behind</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### Deleting a user leaves their schedules running as nobody
>
> Deleting a user removes the account and its role assignments. The scheduler keeps the user's jobs, and at each fire time tries to run them as that user; the security layer cannot find the user, writes `User not found` to `pentaho.log` and the run produces nothing. In the console the run looks normal: **Last Run** shows the time it fired.
>
> **Why it matters:** before you delete a leaver, list their schedules (step 1's API call shows the owner) and delete them, or re-create the ones the business still needs under a service account.

### 4. Keep Runs Out of a Maintenance Window

> **Warning:** In Pentaho 11.0.0.3, while any blockout time exists, **Execute Now** fails with a `NullPointerException` in `BlockoutManagerUtil.willBlockDate` in `pentaho.log`, and nothing runs. To run a schedule by hand, delete the blockout first and add it back afterwards. Scheduled runs outside the window are not affected.

1. In **Schedules**, select **Create Blockout Time**. Set:

| Setting | Value |
| --- | --- |
| **Recurrence** | `Daily` |
| **Start Time** | `01` `00` `AM`, and leave the time zone as it is, the server's |
| **Ends** | **Duration**, `2` hour(s) `0` minute(s) |
| **Recurrence pattern** | **Every** `1` day(s) |
| **Range of recurrence** | **Start** today, **No end date** |

<div align="center">
<figure>
<img src="../_assets/images/adm-24-blockout-dialog.png" alt="New Schedule Blockout Time: Recurrence Daily, Start Time 01:00 AM in the server's time zone, Ends Duration 2 hours 0 minutes" width="672">
<figcaption>A daily two-hour blockout from 01:00</figcaption>
</figure>
</div>

2. Select **Finish**.

> **Success:** Checkpoint: under **Blockout Times**, a row that **Starts** tomorrow at **1:00 AM**, **Ends** at **3:00 AM**, **Repeats** **Every day at 01:00:00** and **Repeats End By** **Never**.

<div align="center">
<figure>
<img src="../_assets/images/adm-24-blockout.png" alt="Blockout Times: All schedules will be blocked out during the following times, one row starting 1:00 AM, ending 3:00 AM, repeating every day at 01:00:00, never ending" width="800">
<figcaption>Every schedule of every user is held between 01:00 and 03:00</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### A blockout is a scheduler job that every other job checks
>
> The blockout is stored as a job of its own, owned by `admin` and named `BlockoutAction`, with a cron trigger and a duration. Before each scheduled run, the scheduler asks whether the fire time falls inside a blockout, and skips the run if it does. It applies to every schedule of every user, so a backup, an upgrade or a database restart at 01:30 never meets a report hammering the repository. The button after **Execute Now** stops the whole scheduler instead, for a one-off piece of work.
>
> **Why it matters:** a maintenance window that users are told about but the scheduler is not is how a 02:00 job corrupts a half-restored database.

::::

## Lab Files

Click a file to download. It saves to your **Downloads** folder, where this lab's commands expect it.

### Solution <!-- no-step -->

Steps 1 to 4 through the REST API the Schedules perspective calls: it lists every schedule, creates `leaver1` and schedules the transformation as that user, deletes the user and the schedule left behind, and adds the 01:00 blockout unless one exists. Run it as yourself with `bash ~/Downloads/schedules-and-blockouts.sh`.

[schedules-and-blockouts.sh](./files/solution/schedules-and-blockouts.sh)
