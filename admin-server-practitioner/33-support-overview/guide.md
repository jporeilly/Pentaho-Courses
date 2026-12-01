# Support, Troubleshooting & Upgrades

<div class="pcm-intro">
A configured server still has to be kept healthy. This module is the running part of the job: getting help with the facts Support needs, finding out what actually went wrong from the logs, watching the server through its own Operations Mart, and preparing an upgrade you can reverse.
</div>

## What You'll Learn <!-- no-step -->

* How to collect diagnostics and write a support ticket that gets answered
* A method for defining, locating and reproducing a problem
* How to read and redirect the server's logs, and switch on query and security logging without a restart
* How to load and read the BA and PDI Operations Marts
* How to inventory your changes, back up, and prove the backup before an upgrade
* How to back up the repository databases every night

::: tabs

### 1. The Evidence on a Linux Server

<div align="center">
<figure>
<img src="../_assets/images/server-logs.png" alt="Diagram: each layer of the server and where it writes: the service to journalctl -u pentaho-server; Tomcat to catalina.out and catalina.&lt;date&gt;.log; the JVM to gc.log; requests to localhost_access.&lt;date&gt;.log; the platform to pentaho.log; server-side PDI to pdi.log and the pentaho_dilogs tables; usage and history to the pentaho_operations_mart schema" width="800">
<figcaption>Each layer writes its evidence to its own place</figcaption>
</figure>
</div>

| Source | Where |
| --- | --- |
| The service | `journalctl -u pentaho-server` |
| Tomcat | `tomcat/logs/catalina.out`, `catalina.<date>.log` |
| Requests | `tomcat/logs/localhost_access.<date>.log` |
| The JVM's memory | `tomcat/logs/gc.log` |
| The platform | `tomcat/logs/pentaho.log` |
| Server-side PDI | `tomcat/logs/pdi.log`, the `pentaho_dilogs` tables |
| Usage and history | the `pentaho_operations_mart` schema |

### 2. How the Workshops Fit Together

[Getting Help](../34-support-getting-help/guide.md) gathers what is on the server into one archive; [Identifying & Reproducing Issues](../35-support-identifying-issues/guide.md) is the method for using it; [Logging Framework](../36-support-logging-framework/guide.md) and [Advanced Logging](../37-support-advanced-logging/guide.md) add the detail you switch on when a problem needs it; [BA & PDI Operations Mart](../38-support-operations-mart/guide.md) turns the logs into reports; and [Upgrading the Pentaho Server](../39-support-upgrading/guide.md) protects all of it, every night and before the next release.

### 3. Logging Without a Restart

The server's `log4j2.xml` sets `monitorInterval="30"`: change a logger's level or add a file, and the server applies it within 30 seconds. Every log4j2 change in this module is made that way, and switched off the same way when it has done its job.

:::

<div class="pcm-embed-card" data-href="https://docs.pentaho.com/pdia-admin/optimize-the-pentaho-system/monitoring-system-performance/pentaho-operations-mart" data-title="Pentaho Operations Mart"></div>
