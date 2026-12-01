# Identifying & Reproducing Issues

<div class="pcm-intro">
Most of an administrator's support work happens before anyone opens a ticket: deciding what is actually broken, for whom, since when, and whether you can make it happen again. This page is the method you use in the workshops that follow, and on every incident after them.
</div>

## What You'll Learn <!-- no-step -->

* How to turn "Pentaho is slow" into a precise statement of the problem
* Where each part of the stack writes its evidence on a Linux server
* How to reproduce a problem with the smallest possible case
* When to change logging, and how to put it back

<div align="center">
<figure>
<img src="../_assets/images/triage-method.png" alt="Diagram: five boxes in order: 1, define it (what, who, since when, what changed); 2, find evidence (each layer's log, in time order); 3, reproduce it (small, repeatable, one layer at a time); 4, log carefully (one logger, no restart, note the times); then a fix, or a ticket with the evidence and diagnostics" width="800">
<figcaption>The method, step by step, and where it leads</figcaption>
</figure>
</div>

::: tabs

### 1. Define the Problem

Write down four facts before you touch anything:

| Question | Weak answer | Useful answer |
| --- | --- | --- |
| **What** fails? | "Reports are broken" | "Every Analyzer report on the Sales cube times out after 60 seconds" |
| **Who** sees it? | "Users" | "All users of the Sales cube; the Finance cube works" |
| **Since when?** | "Recently" | "Since 02:15 today, after the nightly load" |
| **What changed?** | "Nothing" | "The DBA rebuilt the sales fact table's indexes at 02:00" |

"Nothing changed" is rarely true: look at the service pack history (`*.post_upgrade` files), recent configuration file dates (`ls -lt pentaho-solutions/system | head`), the database and the network.

### 2. Find the Evidence

Each layer writes to its own place:

| Layer | Where to look on the lab server |
| --- | --- |
| The service | `sudo journalctl -u pentaho-server` and `systemctl status pentaho-server` |
| Tomcat start and stop | `tomcat/logs/catalina.out`, `catalina.<date>.log` |
| HTTP requests, status codes, timings | `tomcat/logs/localhost_access.<date>.log` |
| The platform, reports, Analyzer | `tomcat/logs/pentaho.log` |
| Transformations and jobs run by the server | `tomcat/logs/pdi.log`, and the `pentaho_dilogs` tables |
| Licensing | `tomcat/logs/license.log` |
| The repository database | PostgreSQL's log, `/var/log/postgresql/postgresql-17-main.log` |
| The PDI client | the terminal Spoon was started from, or `data-integration/logs` |

Read them in time order around the moment of the failure. The first error is usually the cause; the rest are consequences.

### 3. Reproduce It

* **Make it small.** One report, one user, one browser. If the problem disappears when you remove something, that something is involved.
* **Make it repeatable.** A problem you can trigger on demand can be logged, measured and shown to Support. One that happened once can only be guessed at.
* **Separate the layers.** Run the report's SQL in `psql`; run the transformation with Pan instead of the scheduler; call the REST API with `curl` instead of the browser. Each split halves the search.
* **Compare with a working case.** The same report as `admin` and as `analyst1`; the same transformation in Spoon and under the server.

### 4. Change Logging Carefully

* Raise one logger, not the root: `mondrian.sql` to `DEBUG`, not everything to `DEBUG`.
* `log4j2.xml` reloads within 30 seconds (`monitorInterval`), so you never need a restart to raise or lower a level. A restart can destroy the state you are trying to see.
* Debug logs can contain data values and user names. Turn them off when you have your answer, and keep the copy you sent to Support under your organization's data rules.
* Note the time you turned logging on and off, so you know which part of the log covers the test.

:::

> **Tip:** Keep an incident note while you work: the time, what you ran, what you saw. It becomes the ticket, the post-incident review and, often, the fix for the next person.
