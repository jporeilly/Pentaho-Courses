# Tray.io Integration with Pentaho Carte

> **Warning:**
>
> #### Workshop - Tray.io Integration with Pentaho Carte
>
> Drive Pentaho Data Integration from an integration platform. Tray.io, a cloud integration platform with no Pentaho connector, does it through the Carte REST API: a workflow starts a job with an HTTP call, polls for the job's status, and sends a notification when it ends (installation guide section 7). In the lab, `carte-flow`, a small workflow runner on your lab machine, runs that same workflow, step by step, so no Tray.io account and no public address for Carte are needed. Each part ends with the same steps in Tray.io's builder.
>
> **What you'll do**
>
> * Put a job on the Carte master, and call the Carte endpoints with `curl`
> * Keep the Carte credentials in an authentication, not in the workflow
> * Run a scheduled workflow that starts the job, reads its ID and polls its status until it ends
> * Trigger the same workflow from a webhook, passing values from its payload as job parameters
>
> **Prerequisites:**
>
> * [Carte Cluster for Pentaho Data Integration Execution HA](../03-carte-cluster/guide.md): the Carte master on `10.0.1.40:9001`, with its license
> * Python 3 on your lab machine (the lab check in [Before You Start](../00-before-you-start/guide.md) has a row for it)
>
> **Estimated time:** 45 minutes

:::: tabs

### 1. Call Carte from the Command Line

> **Note:**
>
> #### Call Carte from the Command Line
>
> A workflow makes the same HTTP calls you make here. The endpoints the integration uses (guide section 7.2):
>
> | Endpoint                    | Does                                          |
> | --------------------------- | --------------------------------------------- |
> | `GET /kettle/executeJob/`   | Runs a job from a file on the Carte host, or from a repository, by path and log level |
> | `GET /kettle/runJob/`       | Runs a job from the repository Carte is configured with |
> | `GET /kettle/jobStatus/`    | Returns a job's status, by name and ID        |
> | `GET /kettle/transStatus/`  | Returns a transformation's status             |
> | `GET /kettle/stopJob/`      | Stops a running job                           |
> | `GET /kettle/status/`       | Returns the server's status, and the jobs and transformations it holds; the guide's `serverStatus` is not an endpoint in 11.0 (`404`) |

1. Download [LoadCustomer.kjb](./files/solution/LoadCustomer.kjb) from **Lab Files**: the lab's stand-in for the guide's `/ETL/LoadCustomer.kjb`. It has the guide's two parameters, `CUSTOMER_ID` and `LOAD_DATE`, writes them to its log, and works for 20 seconds, so you can watch it run.
2. Copy it to the Carte master, into a folder of the `pentaho` user's:

   ```bash
   scp ~/Downloads/LoadCustomer.kjb carte-master:
   ssh carte-master 'sudo install -d -o pentaho -g pentaho /opt/pentaho/etl && sudo install -o pentaho -g pentaho -m 644 ~/LoadCustomer.kjb /opt/pentaho/etl/ && sudo ls -l /opt/pentaho/etl'
   ```

> **Success:** Checkpoint: `LoadCustomer.kjb`, owned by `pentaho`.

<div align="center">
<figure>
<img src="../_assets/images/ha-04-put-job.png" alt="Terminal on the lab machine: scp copies LoadCustomer.kjb to carte-master, and ls -l shows /opt/pentaho/etl/LoadCustomer.kjb owned by pentaho" width="800">
<figcaption>The job on the Carte master</figcaption>
</figure>
</div>

3. Check that Carte answers:

   ```bash
   curl -s -u cluster:cluster "http://10.0.1.40:9001/kettle/status/?xml=Y" | grep statusdesc
   ```

> **Success:** Checkpoint: `<statusdesc>Online</statusdesc>`.

4. Start the job, at the log level `Basic`, with its two parameters:

   ```bash
   curl -s -u cluster:cluster "http://10.0.1.40:9001/kettle/executeJob/?job=/opt/pentaho/etl/LoadCustomer.kjb&level=Basic&CUSTOMER_ID=42&LOAD_DATE=2026-12-01"
   ```

> **Success:** Checkpoint: a `<webresult>` whose `<result>` is `OK`, with the message `Job started` and the job's `<id>`, as in the guide's example response (section 7.3, step 4).

The guide calls `runJob` instead. `runJob` loads the job from the repository Carte is configured with (guide section 6.6), and answers `Unable to connect to repository` without one; `executeJob` takes a file path, or a repository's name with `rep`, `user` and `pass`. Both answer the same way.

5. Ask for the job's status. Replace `<id>` with the ID from the previous step; `name` is the job's name, without the path or `.kjb`. `xml=Y` makes Carte answer in XML instead of an HTML page.

   ```bash
   curl -s -u cluster:cluster "http://10.0.1.40:9001/kettle/jobStatus/?name=LoadCustomer&id=<id>&xml=Y" | grep status_desc
   ```

> **Under the hood:**
>
> #### Carte starts the job and answers at once
>
> `executeJob` loads the job, starts it on its own thread inside Carte, and returns the job's ID while the job is still running. Carte keeps the job, with its log and result, under its name and that ID, which is what `jobStatus` looks up. Nothing waits on the open HTTP connection. Every URL parameter other than `job` and `level` is set on the job: as a parameter when the job declares one of that name, otherwise as a variable.
>
> **Why it matters:** a load that runs for an hour never holds an HTTP call open for an hour, so no timeout in Tray.io, a proxy or an agent can cut it off. The price is that the caller must poll, which is why the workflow in the next part loops on `jobStatus`.

6. Run the status query again until the job ends, about 20 seconds after it started.

> **Success:** Checkpoint: `<status_desc>` reads `Running` while the job runs, then `Finished`. `Finished (with errors)` straight away means the job did not run: see **Troubleshooting**.

<div align="center">
<figure>
<img src="../_assets/images/ha-04-curl.png" alt="Terminal on the lab machine: status says Online; executeJob answers a webresult with OK, Job started and the job's id; jobStatus with that id reads Running, and about 20 seconds later Finished" width="800">
<figcaption>Start the job, then ask for its status until it ends</figcaption>
</figure>
</div>

### 2. Build the Scheduled Workflow

> **Note:**
>
> #### Build the Scheduled Workflow
>
> This part follows the guide's section 7.3. `carte-flow` reads a workflow from a JSON file and runs its steps in Tray.io's order, printing each step's input and output as Tray.io's debug panel does: a trigger, an **HTTP Client** step that starts the job, a **Script** step that reads its ID, a **Loop** that polls its status, and a notification.

1. Download [carte-flow.py](./files/carte-flow/carte-flow.py) and [daily-load.json](./files/carte-flow/daily-load.json) from **Lab Files**, and put them in a folder of their own:

   ```bash
   mkdir -p ~/carte-flow
   mv ~/Downloads/carte-flow.py ~/Downloads/daily-load.json ~/carte-flow/
   cd ~/carte-flow
   ```

2. Create the authentication: the Carte user and password, in a file of their own that only you can read. The workflow names it, `"authentication": "carte"`, and never holds the password itself.

   ```bash
   mkdir -p ~/.carte-flow/auth
   printf '{"username": "cluster", "password": "cluster"}\n' > ~/.carte-flow/auth/carte.json
   chmod 600 ~/.carte-flow/auth/carte.json
   ```

> **Under the hood:**
>
> #### Basic authentication only encodes the password
>
> Carte uses HTTP Basic authentication. The `Authorization` header is `Basic` followed by `user:password` in Base64, an encoding anyone can reverse. A value typed into a step's properties is stored with the workflow and can appear in its logs; an authentication keeps it in a credential store, which for `carte-flow` is the file you just made, and for Tray.io its own store.
>
> **Why it matters:** over `http://` the header crosses every network between the platform and Carte readable. The guide's section 7.6 adds TLS on Carte, or a reverse proxy in front of it, and a firewall rule that admits only the integration's address.

3. Read the workflow:

   ```bash
   cat daily-load.json
   ```

| Key | Tray.io step | Does |
| --- | --- | --- |
| `trigger` | **Scheduler** | Runs the workflow every 120 seconds (Tray.io: daily at 02:00 UTC, say) |
| `authentication`, `start_url` | **HTTP Client** | `GET executeJob`, with the `Authorization` header from the authentication; `{{payload.customer_id}}` takes a value from the trigger's payload, or from `defaults` |
| `job_name` | **Script** | The job's name, for `jobStatus`; the step itself reads the `<id>` from the answer |
| `poll` | **Loop**: **HTTP Client**, **Delay**, **Boolean condition** | `GET jobStatus` every 5 seconds until the status is `Finished`, `Finished (with errors)` or `Stopped` |
| `notify` | **Slack**, email or Jira | A success message, or an error message with the status |

<div align="center">
<figure>
<img src="../_assets/images/carte-flow-run.png" alt="carte-flow on the lab machine and the Carte master on 10.0.1.40:9001. The trigger runs once or every 120 s; the Authorization header comes from the authentication file. 1 GET executeJob with the job and its parameters; 2 OK, Job started and the id; 3 script-1 reads jobId; a loop of 4 GET jobStatus and 5 Waiting, Running, then Finished, every 5 s; 6 notify-1 to notifications.log" width="800">
<figcaption>What carte-flow does with daily-load.json, step by step</figcaption>
</figure>
</div>

Read the diagram from the top. The numbers are the steps `carte-flow` prints, in the order it prints them: the start call and its answer, the script step, then the loop, which goes on calling `jobStatus` every 5 seconds until the status is final, and last the notification. The password never appears in the workflow: the authentication file supplies it to every call.

4. Run the workflow once, as Tray.io's **Run workflow** does from the builder:

   ```bash
   python3 carte-flow.py run daily-load.json
   ```

> **Success:** Checkpoint: in about 25 seconds, `[http-client-1]` shows Carte's `<webresult>` with `OK` and an `<id>`, `[script-1]` the same ID as `jobId`, `[loop-1]` polls that read `Waiting`, `Running`, then `Finished`, and `[notify-1]` ends with `OK: Pentaho ETL job completed successfully`.

<div align="center">
<figure>
<img src="../_assets/images/ha-04-flow-run.png" alt="Terminal on the lab machine: the files moved into ~/carte-flow, the authentication file created, then carte-flow runs the workflow: the trigger's payload, http-client-1 GET executeJob answering 200 with OK and an id, script-1 jobId, loop-1 polls Waiting, Running and Finished, and notify-1 OK: Pentaho ETL job completed successfully" width="800">
<figcaption>The workflow, step by step, as Tray.io's debug panel shows it</figcaption>
</figure>
</div>

5. Ask Carte for the same job, with the `jobId` the script step printed:

   ```bash
   curl -s -u cluster:cluster "http://10.0.1.40:9001/kettle/jobStatus/?name=LoadCustomer&id=<jobId>&xml=Y" | grep status_desc
   ```

> **Success:** Checkpoint: `<status_desc>Finished</status_desc>`: the workflow saw what Carte holds.

6. Run it on its schedule. `serve` waits for the trigger: here, every 120 seconds. Let it run twice, then press `Ctrl+C`.

   ```bash
   python3 carte-flow.py serve daily-load.json
   ```

> **Success:** Checkpoint: two runs, each with its own `jobId`, each ending in `OK`, and `next run in 120 s` between them. `~/.carte-flow/notifications.log` has a line for each run: `cat ~/.carte-flow/notifications.log`.

<div align="center">
<figure>
<img src="../_assets/images/ha-04-flow-serve.png" alt="Terminal on the lab machine: carte-flow serve, scheduled every 120 s; two runs, each with its own jobId and OK: Pentaho ETL job completed successfully, with next run in 120 s between them, stopped with Ctrl+C; notifications.log has a line for each run" width="800">
<figcaption>The scheduled workflow, two runs</figcaption>
</figure>
</div>

<div align="center">
<figure>
<img src="../_assets/images/trayio-carte-poll.png" alt="Tray.io workflow, On-Premises Agent and Carte master at 10.0.1.40:9001. A Scheduler or Webhook trigger starts the workflow. An HTTP Client step sends GET runJob with job=/ETL/LoadCustomer.kjb and level=Basic through the agent; Carte starts the job and answers at once with OK and the job's id. A Script step reads jobId. A loop calls jobStatus with name=LoadCustomer and the id, then waits 10 seconds, until Finished or Stopped. A Slack, email or Jira step sends the notification." width="800">
<figcaption>Start the job, read its ID, and poll its status until it ends</figcaption>
</figure>
</div>

Read the diagram from the top. In Tray.io every call passes through the On-Premises Agent, which reaches the private address `10.0.1.40:9001`, and every answer comes back the same way; `carte-flow` runs on your lab machine, which reaches it directly. The start call answers in step 2 while the job is still running, so the workflow keeps only the ID, and steps 4 to 6 repeat until `jobStatus` reports that the job has ended. The webhook workflow of part 3 starts the same way, with its payload's values added to the start URL as job parameters.

> **Info:**
>
> #### In Tray.io
>
> 1. Sign in at `https://app.tray.io`, open your project and select **New Workflow**. Name it `Pentaho ETL Trigger — Daily Load`, the guide's example. Tray.io's labels may differ a little from the guide's.
> 2. Select the **Scheduler** trigger and set its schedule.
> 3. Below the trigger, add an **HTTP Client** step: **GET**, with the start URL. Behind the On-Premises Agent the private address works as it is (guide section 7.5).
> 4. In the step's **Authentication** section, create a **Generic Service Authentication** with the Carte user and password. Under **Headers**, add `Authorization` and take its value from the authentication with `$.auth`.
> 5. Add a **Script** step that reads the job ID from the response:
>
>    ```javascript
>    const body = $.steps['http-client-1'].body;
>    const idMatch = body.match(/<id>(.*?)<\/id>/);
>    const jobId = idMatch ? idMatch[1] : null;
>    return { jobId };
>    ```
>
> 6. Add the poll: a second **HTTP Client** step that calls `jobStatus` with the job's name, the `jobId` and `&xml=Y`; a **Delay** step of 10 seconds; and a **Boolean condition** on the status, looping until `Finished` or `Stopped`.
> 7. After the loop, add a **Slack** step, or email or Jira, with a success message, and an error branch for a status that reports errors.

### 3. Trigger from a Webhook

> **Note:**
>
> #### Trigger from a Webhook
>
> A webhook trigger starts the workflow when another system posts to it, and its payload can feed the job's parameters (guide section 7.4).

1. Download [load-customer-webhook.json](./files/carte-flow/load-customer-webhook.json) from **Lab Files** into `~/carte-flow`, and read how it differs from the daily workflow:

   ```bash
   mv ~/Downloads/load-customer-webhook.json ~/carte-flow/
   cd ~/carte-flow
   diff daily-load.json load-customer-webhook.json
   ```

> **Success:** Checkpoint: the trigger is a `webhook` on port `8765`, path `/hooks/load-customer`; there are no `defaults`, so the job's parameters come only from the payload; and the notifications name the customer.

<div align="center">
<figure>
<img src="../_assets/images/ha-04-diff.png" alt="Terminal on the lab machine: diff of the two workflows: the name, a webhook trigger on port 8765 with path /hooks/load-customer instead of the 120-second schedule, no defaults, and notifications that name the customer" width="800">
<figcaption>What the webhook workflow changes</figcaption>
</figure>
</div>

2. Start it. It waits for a post:

   ```bash
   python3 carte-flow.py serve load-customer-webhook.json
   ```

3. In a second terminal (`Ctrl+Shift+T`), be the source system: post a JSON payload to the webhook's URL.

   ```bash
   curl -s -X POST -H "Content-Type: application/json" -d '{"customer_id": "C-1001", "load_date": "2026-12-01"}' http://localhost:8765/hooks/load-customer
   ```

> **Success:** Checkpoint: `curl` gets `{"accepted": true}` at once. In the first terminal, the payload, a start URL with `CUSTOMER_ID=C-1001&LOAD_DATE=2026-12-01`, a new job `<id>`, the polls, and `OK: Customer C-1001 loaded for 2026-12-01`.

<div align="center">
<figure>
<img src="../_assets/images/ha-04-webhook.png" alt="Two terminals: in the first, carte-flow serve load-customer-webhook.json listens on port 8765, takes the payload customer_id C-1001 and load_date 2026-12-01, starts the job with CUSTOMER_ID=C-1001&LOAD_DATE=2026-12-01, polls it to Finished and notifies OK: Customer C-1001 loaded for 2026-12-01; in the second, curl posts the payload and gets accepted true" width="800">
<figcaption>The source system posts; the workflow runs</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### Accept first, work afterwards
>
> The webhook answers the post before it does anything else: `202 Accepted`, with `{"accepted": true}`, then it runs the workflow. Tray.io's webhook trigger does the same. The source system only learns that its event was received, not how the load went, and its call never waits the 20 seconds, or the hour, the job takes. How the load went is the notification's business. The payload's values are URL-encoded into the start call, so a value with a space or an `&` arrives in the job as it was sent.
>
> **Why it matters:** a source system such as Salesforce or an S3 bucket gives a webhook a few seconds to answer, and retries, or gives up, when it doesn't. A webhook that waited for the job would look broken to it, and might start the job twice.

4. See the parameters arrive in the job: ask Carte for the run's log, with its `jobId`. Carte sends the log compressed, so `python3` unpacks it:

   ```bash
   curl -s -u cluster:cluster "http://10.0.1.40:9001/kettle/jobStatus/?name=LoadCustomer&id=<jobId>&xml=Y" | python3 -c "import sys,re,base64,gzip,html; s=html.unescape(sys.stdin.read()); print(gzip.decompress(base64.b64decode(re.search(r'CDATA\[(.*?)\]\]', s, re.S).group(1))).decode())" | grep loading
   ```

> **Success:** Checkpoint: `LoadCustomer: loading customer C-1001 for 2026-12-01`.

<div align="center">
<figure>
<img src="../_assets/images/ha-04-log.png" alt="Terminal on the lab machine: the job's log, unpacked, has the line LoadCustomer: loading customer C-1001 for 2026-12-01" width="800">
<figcaption>The payload's values arrived as the job's parameters</figcaption>
</figure>
</div>

5. Try the error branch. In the second terminal, break the authentication's password, post again, then put it back:

   ```bash
   printf '{"username": "cluster", "password": "wrong"}\n' > ~/.carte-flow/auth/carte.json
   curl -s -X POST -H "Content-Type: application/json" -d '{"customer_id": "C-1002", "load_date": "2026-12-01"}' http://localhost:8765/hooks/load-customer
   sleep 2
   printf '{"username": "cluster", "password": "cluster"}\n' > ~/.carte-flow/auth/carte.json
   ```

> **Success:** Checkpoint: in the first terminal, the start call gets `401`, and the workflow takes its error branch: `ERROR: Customer C-1002 load ended: start failed (HTTP 401, no message)`. No job started.

<div align="center">
<figure>
<img src="../_assets/images/ha-04-error.png" alt="Two terminals: in the second, the authentication's password broken, a payload for C-1002 posted, and the password put back; in the first, the start call gets 401 Unauthorized and notify-1 reports ERROR: Customer C-1002 load ended: start failed (HTTP 401, no message)" width="800">
<figcaption>A wrong password: the error branch</figcaption>
</figure>
</div>

6. Press `Ctrl+C` in the first terminal to stop the webhook.

> **Info:**
>
> #### In Tray.io
>
> 1. Create a workflow with the **Webhook** trigger, and copy the **Public URL** from the trigger's settings.
> 2. Add the HTTP Client step and the authentication as in part 2. In the URL, add the job's parameters, with values taken from the webhook payload:
>
>    ```text
>    http://10.0.1.40:9001/kettle/runJob/?job=/ETL/LoadCustomer.kjb&level=Basic&CUSTOMER_ID=<from the payload>&LOAD_DATE=<from the payload>
>    ```
>
> 3. In the source system (for example Salesforce, Amazon S3 or your own application), configure an outbound webhook that posts to the Public URL. To test without it, post to the URL yourself with `curl`, as in step 3.

::::

## Troubleshooting <!-- no-step -->

<details>
<summary>The job ends at once with "Finished (with errors)"</summary>

Read its log (part 3, step 4, without the final `grep`). `No valid license found.` means Carte has no license: install it on the Carte host as in [Carte Cluster](../03-carte-cluster/guide.md), part 1, step 4, then `sudo systemctl restart carte`. A message about the file means the path in `job=` is not on the Carte master, or `pentaho` cannot read it.

</details>

<details>
<summary>The start call answers with a result other than OK</summary>

Read the `<message>`. `Unable to connect to repository` means the URL calls `runJob`, which needs a repository; call `executeJob` with the file's path. Test with `curl` until it answers `OK` before you change the workflow.

</details>

<details>
<summary>The start call gets 401</summary>

The authentication's user or password doesn't match Carte's configuration. `~/.carte-flow/auth/carte.json` holds the plain password, `cluster`; Carte's file holds its `OBF:` form.

</details>

<details>
<summary>jobStatus says the job doesn't exist</summary>

`name` must be the job's own name, without the path or `.kjb`, and `id` the exact `<id>` that the start call returned.

</details>

<details>
<summary>The webhook says "Address already in use"</summary>

Another `serve` is still running. Find and stop it: `pkill -f "carte-flow.py serve"`.

</details>

## Lab Files

Click a file to download. It saves to your **Downloads** folder. For `.ktr` and `.kjb` files, **Open in Pentaho Data Integration** launches Pentaho Data Integration with the file loaded. If Pentaho Data Integration is already running, the path is copied to your clipboard — switch to Pentaho Data Integration and press `Ctrl+O`, `Ctrl+V`, `Enter`.

The job Carte runs, the lab's stand-in for the guide's `/ETL/LoadCustomer.kjb`:

[LoadCustomer.kjb](./files/solution/LoadCustomer.kjb) <button data-launch="spoon" data-path="files/solution/LoadCustomer.kjb">Open in Pentaho Data Integration</button> <button data-graph="files/solution/LoadCustomer.kjb">View graph</button>

The workflow runner, and the two workflows it runs:

[carte-flow.py](./files/carte-flow/carte-flow.py)

[daily-load.json](./files/carte-flow/daily-load.json)

[load-customer-webhook.json](./files/carte-flow/load-customer-webhook.json)

### Solution <!-- no-step -->

The two workflow files are the finished integration: `daily-load.json` on a schedule, and `load-customer-webhook.json` from a webhook, both starting `LoadCustomer.kjb` on the Carte master.
