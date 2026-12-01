# Configure Log File Rotation (log4j2)

> **Warning:**
>
> #### Workshop - Configure Log File Rotation (log4j2)
>
> `pentaho.log` rolls over once a day and keeps every old file forever, uncompressed. On a busy server, or one where someone turned on debug logging and forgot, that fills a disk. Make the log roll by size as well as by day, compress what it rolls, and delete what is older than a month, without restarting the server.
>
> **What you'll do**
>
> * Read the `PENTAHOFILE` appender in the server's `log4j2.xml`
> * Add a size trigger, gzip compression, a file limit and a delete rule
> * Force rollovers with a tiny size and debug logging, and watch them happen
> * Put the size and the log level back
> * Rotate `catalina.out`, which nothing else rotates, with `logrotate`
>
> **Prerequisites:** [Remove the Geo Plugin](../15-server-remove-geo-plugin/guide.md)
>
> **Estimated time:** 25 minutes

<figure>

<figcaption class="pcm-video-caption">Walkthrough: coming soon</figcaption>

</figure>

---

> **Note:**
>
> #### log4j2.xml, not log4j.xml
>
> Pentaho 11 logs with Log4j 2. The server's configuration is `tomcat/webapps/pentaho/WEB-INF/classes/log4j2.xml`; guides for older releases edit a `log4j.xml` that no longer exists. Its first line sets `monitorInterval="30"`: log4j2 checks the file every 30 seconds and applies changes while the server runs.

:::: tabs

### 1. Read the Appender

1. Print the `PENTAHOFILE` appender:

```bash
grep -n -A14 'name="PENTAHOFILE"' /opt/pentaho/server/pentaho-server/tomcat/webapps/pentaho/WEB-INF/classes/log4j2.xml
ls /opt/pentaho/server/pentaho-server/tomcat/logs | grep '^pentaho'
```

> **Success:** Checkpoint: a `RollingFile` with `filePattern="../logs/pentaho.log.%d{yyyy-MM-dd}"`, a `TimeBasedTriggeringPolicy` and an empty `DefaultRolloverStrategy`; in `logs`, `pentaho.log` and one uncompressed `pentaho.log.<date>` for each day the server ran.

<div align="center">
<figure>
<img src="../_assets/images/adm-16-appender-before.png" alt="nano showing the shipped PENTAHOFILE RollingFile with filePattern pentaho.log.%d{yyyy-MM-dd}, a TimeBasedTriggeringPolicy and an empty DefaultRolloverStrategy" width="800">
<figcaption>The shipped PENTAHOFILE appender: daily, uncompressed, kept forever</figcaption>
</figure>
</div>

### 2. Change the Rollover

1. Keep a copy of the file, and open it:

```bash
cd /opt/pentaho/server/pentaho-server/tomcat/webapps/pentaho/WEB-INF/classes
sudo -u pentaho cp log4j2.xml log4j2.xml.before-rotation
sudo nano log4j2.xml
```

2. Replace the whole `<RollingFile name="PENTAHOFILE" ...> ... </RollingFile>` element with this one, and save the file:

```xml
<RollingFile name="PENTAHOFILE" fileName="../logs/pentaho.log" filePattern="../logs/pentaho.%d{yyyy-MM-dd}.%i.log.gz">
    <PatternLayout>
        <Pattern>%d %-5p [%c] %m%n</Pattern>
    </PatternLayout>
    <Policies>
        <!-- roll over at midnight, and whenever the file reaches 10 MB -->
        <TimeBasedTriggeringPolicy />
        <SizeBasedTriggeringPolicy size="10 MB" />
    </Policies>
    <!-- at most 10 files a day; delete rolled files older than 30 days -->
    <DefaultRolloverStrategy max="10">
        <Delete basePath="../logs" maxDepth="1">
            <IfFileName glob="pentaho.*.log.gz" />
            <IfLastModified age="30d" />
        </Delete>
    </DefaultRolloverStrategy>
</RollingFile>
```

> **Under the hood:**
>
> #### The file pattern decides both the name and the compression
>
> On a rollover log4j2 renames `pentaho.log` to the `filePattern`: `%d{yyyy-MM-dd}` is the date, `%i` a counter for several rollovers on one day, and the `.gz` ending tells it to compress the file as it renames it. `max="10"` caps the counter; an eleventh rollover on the same day replaces the oldest file. The `Delete` action runs at each rollover and removes files in `../logs` that match the glob and are more than 30 days old. `../logs` is relative to Tomcat's working folder, `tomcat/bin`.
>
> **Why it matters:** the log can now never grow past about 10 MB, plus ten compressed files a day, plus 30 days of history.

<div align="center">
<figure>
<img src="../_assets/images/adm-16-appender-after.png" alt="nano showing PENTAHOFILE with filePattern pentaho.%d{yyyy-MM-dd}.%i.log.gz, time and 10 MB size policies, DefaultRolloverStrategy max 10 and a Delete action for files older than 30d" width="800">
<figcaption>PENTAHOFILE rolling by size and by day, compressed</figcaption>
</figure>
</div>

### 3. Prove It Rolls

A real 10 MB takes a busy day. Shrink the trigger for a minute and make the server talk:

1. In `log4j2.xml`, change `size="10 MB"` to `size="20 KB"`. Further down, in the `Loggers` section, set the Spring Security logger to `DEBUG`, and save the file:

```xml
<Logger name="org.springframework.security" level="DEBUG"/>
```

2. Wait 40 seconds for log4j2 to read the file again, then make 60 requests:

```bash
sleep 40
for i in $(seq 1 60); do curl -s -o /dev/null -u admin:password http://localhost:8080/pentaho/api/system/version; done
ls -l /opt/pentaho/server/pentaho-server/tomcat/logs | grep 'pentaho\.'
```

> **Success:** Checkpoint: ten files `pentaho.<today>.1.log.gz` to `pentaho.<today>.10.log.gz`, each about 1.4 KB, and the live `pentaho.log`. The server was never restarted.

<div align="center">
<figure>
<img src="../_assets/images/adm-16-rolled.png" alt="Terminal: compressed pentaho.&lt;date&gt;.N.log.gz files in tomcat/logs" width="800">
<figcaption>Compressed rollovers, made while the server ran</figcaption>
</figure>
</div>

3. Read the start of one compressed file:

```bash
zcat /opt/pentaho/server/pentaho-server/tomcat/logs/pentaho.$(date +%F).1.log.gz | head -3
```

> **Success:** Checkpoint: `DEBUG [org.springframework.security...]` lines, such as `Securing GET /api/system/version`.

### 4. Put the Size and the Level Back

1. In `log4j2.xml`, set `size` back to `10 MB` and the Spring Security logger back to `ERROR`, and save the file.
2. Wait 40 seconds, and make 20 more requests:

```bash
sleep 40
s1=$(stat -c %s /opt/pentaho/server/pentaho-server/tomcat/logs/pentaho.log)
for i in $(seq 1 20); do curl -s -o /dev/null -u admin:password http://localhost:8080/pentaho/api/system/version; done
echo "$s1 -> $(stat -c %s /opt/pentaho/server/pentaho-server/tomcat/logs/pentaho.log)"
```

> **Success:** Checkpoint: the two sizes are equal: the requests no longer write debug lines, and `pentaho.log` stops growing.

<div align="center">
<figure>
<img src="../_assets/images/adm-16-quiet.png" alt="Terminal: the size of pentaho.log is the same before and after 20 requests" width="800">
<figcaption>Debug off again: pentaho.log stops growing</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### A level change takes effect while users work
>
> Because `monitorInterval` reloads the whole configuration, you can raise one logger to `DEBUG` on a live server, capture the problem, and lower it again, without a restart that would clear the very state you are investigating. That is how the Support module turns on security, Mondrian and SQL logging.
>
> **Why it matters:** with rotation in place, a forgotten `DEBUG` costs you ten compressed files a day, not a full disk.

### 5. Rotate catalina.out

log4j2 looks after `pentaho.log`, and Tomcat deletes its own dated `catalina.<date>.log` files after 90 days (`maxDays` in `tomcat/conf/logging.properties`). `catalina.out`, where the server's console output goes, is rotated by nothing: it only grows.

1. See how big it is:

```bash
ls -lh /opt/pentaho/server/pentaho-server/tomcat/logs/catalina.out
```

> **Success:** Checkpoint: one file, already a few megabytes on a server that has been running for a while.

2. Create a `logrotate` rule for it:

```bash
sudo nano /etc/logrotate.d/pentaho-server
```

```text
/opt/pentaho/server/pentaho-server/tomcat/logs/catalina.out {
    su pentaho pentaho
    weekly
    rotate 8
    compress
    missingok
    notifempty
    copytruncate
}
```

3. Save the file, then run the rule once now instead of waiting for the week, and check the result:

```bash
sudo logrotate -f /etc/logrotate.d/pentaho-server
ls -l /opt/pentaho/server/pentaho-server/tomcat/logs/catalina.out*
sudo ls -l /proc/$(systemctl show -p MainPID --value pentaho-server)/fd | grep catalina.out
systemctl list-timers logrotate.timer --no-pager | head -2
```

> **Success:** Checkpoint: `catalina.out` at `0` bytes beside `catalina.out.1.gz`; the server's descriptor `2` (its standard error) still points at `catalina.out`; and `logrotate.timer` with its next run at midnight. Descriptor `1` (standard output) is not listed: it points at `/dev/null` since log4j2 reloaded its configuration in steps 3 and 4. After the next restart both point at `catalina.out` again.

<div align="center">
<figure>
<img src="../_assets/images/adm-16-logrotate.png" alt="Terminal: logrotate -f, then catalina.out at 0 bytes beside catalina.out.1.gz, the server's descriptor 2 still pointing at catalina.out, and logrotate.timer next running at midnight" width="800">
<figcaption>catalina.out emptied in place, its old content compressed beside it</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### copytruncate keeps Tomcat writing to the same file
>
> Tomcat's start script opens `catalina.out` once, for appending, and never reopens it, so renaming the file would leave the server writing to the renamed copy. `copytruncate` copies the file and then empties it in place; because Tomcat appends, its next line lands at the start of the empty file. `su pentaho pentaho` is needed because `pentaho` owns the `logs` folder, and `logrotate` refuses to rotate in a folder that a user other than root can write to without it. Ubuntu runs every rule in `/etc/logrotate.d` once a day from `logrotate.timer`; `weekly` and `rotate 8` keep two months of history. The access log, `localhost_access.<date>.log`, is a new file every day and is never deleted either: Pentaho's valve extends Tomcat's `AccessLogValve`, whose `maxDays` attribute in `server.xml` limits it the same way after a restart. One more thing the descriptors show: on Pentaho Server 11.0.0.3, once log4j2 reloads a changed `log4j2.xml`, the JVM's standard output points at `/dev/null` until the next restart (measured on the lab VM: about 25 seconds after the reload). Standard error stays on `catalina.out`. The thread dump in [Advanced Logging](../37-support-advanced-logging/guide.md) goes to standard output, which is why that workshop restarts the server before it takes one.
>
> **Why it matters:** a server that has run for a year with debug output on its console fills the disk through the one log nobody configured.

::::

## Lab Files

Click a file to download. It saves to your **Downloads** folder, where this lab's commands expect it.

### Solution <!-- no-step -->

The finished change as a script: it keeps a copy of `log4j2.xml`, replaces the `PENTAHOFILE` appender with the one above, and writes step 5's `logrotate` rule. No restart is needed. Run it with `sudo bash ~/Downloads/configure-log-rotation.sh`.

[configure-log-rotation.sh](./files/solution/configure-log-rotation.sh)
