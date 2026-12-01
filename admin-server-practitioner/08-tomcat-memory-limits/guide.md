# Increase Memory Limits

> **Warning:**
>
> #### Workshop - Increase Memory Limits
>
> The Pentaho Server is one Java process, and its heap is what reports, analyses and server-side transformations work in. Raise the heap from the archive's 2 GB start and 6 GB ceiling to 4 GB and 8 GB, in a file an upgrade does not touch, and check what the running process really got.
>
> **What you'll do**
>
> * Find the heap settings `start-pentaho.sh` passes to Tomcat
> * Write a `setenv.sh` that Tomcat reads after them
> * Prove the last `-Xmx` wins, on the running server and with `java` itself
> * Ask the JVM for a heap dump if it ever runs out of memory
> * Turn on garbage-collection logging, and read a pause from it
>
> **Prerequisites:** [Change the SHUTDOWN Port & Command](../07-tomcat-shutdown-port/guide.md)
>
> **Estimated time:** 15 minutes

<figure>

<figcaption class="pcm-video-caption">Walkthrough: coming soon</figcaption>

</figure>

---

> **Note:**
>
> #### Size the heap from the machine
>
> Leave memory for the operating system, PostgreSQL and anything else on the server: a common rule is a heap of no more than half the machine's memory. The lab VM has 32 GB (`free -g` reports 31), so 8 GB is safe. `-Xms` is the heap the JVM starts with, `-Xmx` the most it may grow to.

:::: tabs

### 1. Find Today's Settings

1. Look at the line in `start-pentaho.sh` that sets them:

```bash
grep -n -o 'CATALINA_OPTS="-Xms[^ ]* -Xmx[^ ]*' /opt/pentaho/server/pentaho-server/start-pentaho.sh
```

> **Success:** Checkpoint: `CATALINA_OPTS="-Xms2048m -Xmx6144m`, a 2 GB starting heap and a 6 GB ceiling.

2. Check how much memory the machine has:

```bash
free -g | awk '/^Mem:/ {print $2 " GB"}'
```

> **Success:** Checkpoint: `31 GB` on the lab VM: at least twice the 8 GB heap this workshop sets.

<div align="center">
<figure>
<img src="../_assets/images/adm-08-start-opts.png" alt="Terminal: start-pentaho.sh sets -Xms2048m -Xmx6144m, on a machine with 31 GB" width="800">
<figcaption>The archive's heap settings, and the machine's memory</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### An upgrade leaves you to merge start-pentaho.sh
>
> The archive's scripts belong to the product. When the lab VM took service pack 11.0.0.3, the updater kept the existing `start-pentaho.sh` and put its own new version beside it as `start-pentaho.sh.merge.post_upgrade` (`ls /opt/pentaho/server/pentaho-server/*.post_upgrade`). Until someone merges the two by hand, the server runs the old script. After the merge, a setting typed into the old one is gone unless it was carried across.
>
> **Why it matters:** Tomcat has a file made for local settings, `tomcat/bin/setenv.sh`, which no Pentaho package ships, so nothing overwrites it.

### 2. Write setenv.sh

1. Stop the Pentaho Server:

```bash
sudo systemctl stop pentaho-server
```

2. Create `setenv.sh` as the `pentaho` user:

```bash
sudo -u pentaho nano /opt/pentaho/server/pentaho-server/tomcat/bin/setenv.sh
```

3. Add these lines, and save the file:

```bash
#!/usr/bin/env bash
# Local settings: Tomcat's catalina.sh reads this file at every start.
CATALINA_OPTS="$CATALINA_OPTS -Xms4g -Xmx8g -XX:+HeapDumpOnOutOfMemoryError -XX:HeapDumpPath=$CATALINA_BASE/logs -Xlog:gc:file=$CATALINA_BASE/logs/gc.log:time,uptime:filecount=5,filesize=10m"
export CATALINA_OPTS
```

   The `-Xlog:gc` option writes every garbage collection to `tomcat/logs/gc.log`, keeping five files of 10 MB at most.

4. Start the server:

```bash
sudo systemctl start pentaho-server
until curl -sf -o /dev/null http://localhost:8080/pentaho/Login; do sleep 5; done; echo ready
```

<div align="center">
<figure>
<img src="../_assets/images/adm-08-setenv.png" alt="nano showing tomcat/bin/setenv.sh: CATALINA_OPTS with -Xms4g -Xmx8g, the heap dump options and -Xlog:gc writing logs/gc.log, then export CATALINA_OPTS" width="800">
<figcaption>setenv.sh, where the heap settings live from now on</figcaption>
</figure>
</div>

### 3. Check What the Server Got

1. List the memory options of the running Tomcat process, in order:

```bash
ps -o args= -p "$(systemctl show -p MainPID --value pentaho-server)" | tr ' ' '\n' | grep -E '^-Xm|HeapDump|^-Xlog'
```

> **Success:** Checkpoint: seven lines in this order: `-Xms2048m`, `-Xmx6144m`, `-Xms4g`, `-Xmx8g`, `-XX:+HeapDumpOnOutOfMemoryError`, `-XX:HeapDumpPath=/opt/pentaho/server/pentaho-server/tomcat/logs` and `-Xlog:gc:file=/opt/pentaho/server/pentaho-server/tomcat/logs/gc.log:time,uptime:filecount=5,filesize=10m`.

2. Ask the JVM which values it takes when it is given both pairs:

```bash
java -Xms2048m -Xmx6144m -Xms4g -Xmx8g -XX:+PrintFlagsFinal -version 2>/dev/null | grep -E ' (InitialHeapSize|MaxHeapSize) '
```

> **Success:** Checkpoint: `InitialHeapSize = 4294967296` and `MaxHeapSize = 8589934592`: 4 GB and 8 GB, the last values on the command line.

<div align="center">
<figure>
<img src="../_assets/images/adm-08-heap.png" alt="Terminal: both pairs of -Xms/-Xmx on the server's command line, and InitialHeapSize 4294967296 and MaxHeapSize 8589934592 from java" width="800">
<figcaption>The last -Xms and -Xmx win</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### catalina.sh reads setenv.sh after start-pentaho.sh has set CATALINA_OPTS
>
> `start-pentaho.sh` exports `CATALINA_OPTS` and calls Tomcat's `startup.sh`, which runs `catalina.sh`. `catalina.sh` sources `bin/setenv.sh` if it exists, so your line appends to the options already set, and the JVM uses the last occurrence of a repeated `-Xms` or `-Xmx`. The lab VM runs the Java runtime (JRE) only, without `jcmd`, which is why you ask `java` itself to print the resolved flags.
>
> **Why it matters:** the change lives in a file you own, and an `OutOfMemoryError` now leaves a heap dump in `tomcat/logs` for Pentaho Support instead of only a line in the log.

### 4. Read the GC Log

1. Look at the log the JVM started at boot, and its first collections:

```bash
ls -l /opt/pentaho/server/pentaho-server/tomcat/logs/gc.log*
grep -m3 'Pause' /opt/pentaho/server/pentaho-server/tomcat/logs/gc.log
```

> **Success:** Checkpoint: `gc.log`, plus a `gc.log.<n>` for each earlier start if the server has been restarted since (each start begins a new file, five at most), and lines such as `[<date and time>][1.690s] GC(0) Pause Young (Normal) (G1 Evacuation Pause) 213M->33M(4100M) 10.833ms`: the time, the seconds since the JVM started, the collection number, the kind of pause, the heap used before and after it, the heap's size, and how long the server stood still.

<div align="center">
<figure>
<img src="../_assets/images/adm-08-gclog.png" alt="Terminal: gc.log and three gc.log.n files from earlier starts in tomcat/logs, and three G1 Pause Young (Normal) lines with the heap going from about 213M to 33M of 4100M in about 14 milliseconds" width="800">
<figcaption>Every collection, its pause and the heap before and after</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### The GC log shows whether the heap is too small
>
> Java 21 uses the G1 collector by default. Short `Pause Young` collections that bring the heap back down to a low figure are normal. `Pause Full` lines, or collections that free almost nothing so the figure after the arrow stays close to the heap's size, mean the heap is too small for the work, and they come before an `OutOfMemoryError`. The `filecount=5,filesize=10m` part rotates the log itself, so it never needs a `logrotate` rule.
>
> **Why it matters:** when users say the server freezes for seconds at a time, the GC log tells you in a minute whether memory is the cause, and it is the first file Pentaho Support asks for with a heap dump.

::::

## Lab Files

Click a file to download. It saves to your **Downloads** folder, where this lab's commands expect it.

### Solution <!-- no-step -->

The finished `setenv.sh`. Install it with the right owner and restart the server:

```bash
sudo install -o pentaho -g pentaho -m 644 ~/Downloads/setenv.sh /opt/pentaho/server/pentaho-server/tomcat/bin/setenv.sh
sudo systemctl restart pentaho-server
```

[setenv.sh](./files/solution/setenv.sh)
