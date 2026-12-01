# Advanced Logging — Mondrian, Reporting SQL, HTTP & Tomcat Manager

> **Warning:**
>
> #### Workshop - Advanced Logging
>
> "The report is slow" becomes useful when you can see the query it sends to the database and how long each request takes. Capture the MDX and SQL behind an Analyzer report, the SQL behind a report, the time of every HTTP request, and a thread dump of the running server, without the Tomcat Manager.
>
> **What you'll do**
>
> * Switch on Mondrian MDX, Mondrian SQL and reporting SQL logs, and switch them off again
> * Run an Operations Mart report and open an Analyzer report, then read the queries they cause
> * Add the request time to the access log
> * Take a thread dump of the running server
>
> **Prerequisites:** [Logging Framework](../36-support-logging-framework/guide.md), and `advanced-logging.sh` from **Lab Files** below in your **Downloads** folder
>
> **Estimated time:** 20 minutes

<figure>

<figcaption class="pcm-video-caption">Walkthrough: coming soon</figcaption>

</figure>

---

> **Note:**
>
> #### No Tomcat Manager, on purpose
>
> Older guides use Tomcat's Manager application to see sessions and threads. Pentaho's Tomcat does not ship it ([Remove Unwanted Applications](../09-tomcat-remove-unwanted-apps/guide.md)), and adding a web application that can stop and deploy other applications is the opposite of hardening. The lab server also runs the Java runtime (JRE) only, without `jcmd` or `jstack`. A thread dump from the JVM itself gives you what you need.

:::: tabs

### 1. Switch On the Query Logs

1. Run the solution script, which adds three appenders and four loggers to `log4j2.xml` between `ADVANCED LOGGING` marker comments:

```bash
sudo bash ~/Downloads/advanced-logging.sh on
sleep 40
ls /opt/pentaho/server/pentaho-server/tomcat/logs | grep -E 'mondrian|report_sql'
```

> **Success:** Checkpoint: `advanced logging on`, then three new files: `mondrian_mdx.log`, `mondrian_sql.log` and `report_sql.log`.

<div align="center">
<figure>
<img src="../_assets/images/adm-36-on.png" alt="Terminal: mondrian_mdx.log, mondrian_sql.log and report_sql.log in tomcat/logs" width="800">
<figcaption>The three query logs</figcaption>
</figure>
</div>

2. Read what it added:

```bash
grep -A2 '<Logger name="mondrian\|<Logger name="org.pentaho.reporting\|<Logger name="org.pentaho.metadata' \
  /opt/pentaho/server/pentaho-server/tomcat/webapps/pentaho/WEB-INF/classes/log4j2.xml | grep -E 'Logger name|appender-ref'
```

The first four loggers are the script's: `mondrian.mdx` to `MDXLOG`, `mondrian.sql` to `SQLLOG`, and the reporting and metadata SQL loggers both to `REPORTSQL`. The lines after them belong to the commented-out examples `log4j2.xml` ships with.

> **Under the hood:**
>
> #### Four loggers, three files
>
> `mondrian.mdx` logs every MDX query Mondrian receives, `mondrian.sql` every SQL statement it sends to the database with its timings; `org.pentaho.reporting.engine.classic.core.modules.misc.datafactory.sql` logs the SQL of reports with SQL queries, and `org.pentaho.metadata.query.impl.sql.SqlGenerator` the SQL that metadata (Interactive Report and model-based) queries turn into. `log4j2.xml` ships the Mondrian appenders commented out; the script adds its own copies, so `off` can take them out cleanly.
>
> **Why it matters:** a slow report is either a slow query or slow processing; these logs tell you which in a minute.

### 2. Make the Server Query

1. Run the Operations Mart's **Last Run** report, which reads through a metadata model:

```bash
curl -s -o /dev/null -w '%{http_code}\n' -u admin:password \
  'http://localhost:8080/pentaho/api/repos/:public:pentaho-operations-mart:di_server:Last_Run.prpt/generatedContent?output-target=table/html;page-mode=stream'
```

> **Success:** Checkpoint: `200`.

2. In the User Console, open **Browse Files > Public > Pentaho Operations Mart > di_server**, and double-click **Failure Rate**, an Analyzer report.

> **Success:** Checkpoint: **Failure Rate** opens with **This report has no data.**: the DI Operations Mart stays empty until you load it in the next workshop. Mondrian still runs the report's queries, and that is what you are logging.

<div align="center">
<figure>
<img src="../_assets/images/adm-36-analyzer.png" alt="The Failure Rate Analyzer report saying This report has no data." width="800">
<figcaption>The Analyzer report that made Mondrian query</figcaption>
</figure>
</div>

3. Read the three logs:

```bash
cd /opt/pentaho/server/pentaho-server/tomcat/logs
head -c 600 mondrian_mdx.log; echo
grep -m3 'executing sql\|exec+fetch' mondrian_sql.log | cut -c1-200
grep -m1 -A3 'SELECT' report_sql.log
```

> **Success:** Checkpoint: in `mondrian_mdx.log`, a `DEBUG [mondrian.mdx]` query that starts `with set [*NATIVE_CJ_SET] as 'Filter([Dim executor.Executor].[Executor name].Members ...`; in `mondrian_sql.log`, `executing sql [select "dim_executor"."executor_type" ...` with an `exec+fetch ... ms` timing; in `report_sql.log`, a `TRACE [org.pentaho.metadata.query.impl.sql.SqlGenerator]` `SELECT DISTINCT` from the executor dimension.

### 3. Time Every Request

1. Stop the server, and open `server.xml`:

```bash
sudo systemctl stop pentaho-server
sudo nano /opt/pentaho/server/pentaho-server/tomcat/conf/server.xml
```

2. In the access log valve near the end, add ` %D` at the end of `pattern`, and save the file:

```xml
<Valve className="org.pentaho.tomcat.logvalve.FilteredAccessLogValve" directory="logs"
       prefix="localhost_access" suffix=".log"
       pattern="%h %l %u %t &quot;%r&quot; %s %b %D" />
```

<div align="center">
<figure>
<img src="../_assets/images/adm-36-valve.png" alt="nano showing the access log valve with pattern %h %l %u %t &quot;%r&quot; %s %b %D" width="800">
<figcaption>The access log pattern with %D</figcaption>
</figure>
</div>

### 4. Check Where Thread Dumps Go

1. Start the server, and wait for the login page:

```bash
sudo systemctl start pentaho-server
until curl -sf -o /dev/null http://localhost:8080/pentaho/Login; do sleep 5; done; echo ready
```

2. Look at where the server's Java process writes its standard output (descriptor `1`) and its standard error (descriptor `2`):

```bash
P=$(systemctl show -p MainPID --value pentaho-server)
ls -l /proc/$P/fd/1 /proc/$P/fd/2
```

> **Success:** Checkpoint: both end in `-> /opt/pentaho/server/pentaho-server/tomcat/logs/catalina.out`.

<div align="center">
<figure>
<img src="../_assets/images/adm-37-streams.png" alt="Terminal: /proc/PID/fd/1 and /proc/PID/fd/2 of the server's Java process both pointing at tomcat/logs/catalina.out" width="800">
<figcaption>Standard output and standard error both go to catalina.out</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### A thread dump goes to standard output
>
> A `SIGQUIT` (`kill -3`) makes the JVM print a dump of every thread to its standard output, and keep running. `start-pentaho.sh` starts Tomcat through `catalina.sh`, which appends both the standard output and the standard error of the Java process to `catalina.out`, so the dump lands there with no extra option, until log4j2 reloads a changed `log4j2.xml`: from then until the next restart, standard output points at `/dev/null` (measured on 11.0.0.3; see [Configure Log File Rotation](../16-server-log-rotation/guide.md)). That is why this step comes after a restart, and why you check the descriptors before taking a dump. A server started some other way, a service unit that runs `java` itself for example, sends its standard output to the systemd journal instead, which is why you check the descriptors before the day you need a dump.
>
> **Why it matters:** the time a thread dump is needed, the server is hung; that is not the moment to find out where it goes.

### 5. Read the Timings and Take a Thread Dump

1. Make four requests, three good and one with a wrong password, and read the access log after 15 seconds:

```bash
for i in 1 2 3; do curl -s -o /dev/null -u admin:password http://localhost:8080/pentaho/api/repo/files/:public/children; done
curl -s -o /dev/null -u admin:wrong http://localhost:8080/pentaho/api/repo/files/:public/children
sleep 15; tail -4 /opt/pentaho/server/pentaho-server/tomcat/logs/localhost_access.$(date +%F).log
```

> **Success:** Checkpoint: four lines ending in `200 2692 <n>` three times and `401 437 <n>` once, where `<n>` is the time in **microseconds**: around 1,500,000 (1.5 s) for the first request after the start, around 40,000 (40 ms) for the next two.

2. Take a thread dump, and look at it:

```bash
PID=$(systemctl show -p MainPID --value pentaho-server)
L=/opt/pentaho/server/pentaho-server/tomcat/logs/catalina.out
before=$(wc -l < "$L"); kill -3 "$PID"; sleep 3
tail -n +"$((before + 1))" "$L" | grep -m1 'Full thread dump'
tail -n +"$((before + 1))" "$L" | grep -c '^"'
```

> **Success:** Checkpoint: `Full thread dump OpenJDK 64-Bit Server VM (21.0...)` and a thread count of about 140. The server keeps running: `kill -3` does not stop it.

<div align="center">
<figure>
<img src="../_assets/images/adm-36-dump.png" alt="Terminal: three access log lines ending with the time taken in microseconds, then Full thread dump OpenJDK 64-Bit Server VM and the thread count" width="800">
<figcaption>Request times, and a thread dump in catalina.out</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### %D is microseconds in Tomcat 10
>
> Tomcat 10 changed `%D` from milliseconds to microseconds; `%T` is seconds. A thread dump lists every thread with its state and stack: `http-nio-8080-exec-*` threads serve requests. When many of them are `RUNNABLE` in the same database call, or `BLOCKED` on the same lock, the server is hung. Take three dumps ten seconds apart and compare them.
>
> **Why it matters:** the slow requests in the access log tell you *when*; the thread dumps tell you *where*.

### 6. Switch the Query Logs Off

1. Take the query loggers out again:

```bash
sudo bash ~/Downloads/advanced-logging.sh off
```

> **Success:** Checkpoint: `advanced logging off` and `marker blocks in log4j2.xml: 0`. Keep `%D`: it costs almost nothing.

<div align="center">
<figure>
<img src="../_assets/images/adm-36-off.png" alt="Terminal: 0, the query loggers are out of log4j2.xml" width="800">
<figcaption>The query logs switched off</figcaption>
</figure>
</div>

::::

## Lab Files

Click a file to download. It saves to your **Downloads** folder, where this lab's commands expect it.

### Solution <!-- no-step -->

Two scripts. `advanced-logging.sh on|off` adds or removes the Mondrian and reporting query logs (no restart). `http-and-thread-dumps.sh` makes tab 3's change to `server.xml`, restarts the server, checks where its output goes and takes one thread dump. Run them with `sudo bash ~/Downloads/advanced-logging.sh on` (or `off`) and `sudo bash ~/Downloads/http-and-thread-dumps.sh`.

[advanced-logging.sh](./files/solution/advanced-logging.sh)

[http-and-thread-dumps.sh](./files/solution/http-and-thread-dumps.sh)
