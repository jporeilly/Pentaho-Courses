# Capstone: Production Handover

> **Capstone Project — bring it all together.**
>
> You have been handed this Pentaho Server for a new client engagement. Before it goes to the analytics team you must make it production-ready: hardened, configured, monitored and backed up, with a handover note the client's own administrators can follow at the next upgrade. The client's security review signs it off only when every item below is true on the server itself.

> **Objectives:**
>
> Leave the server in the state a security reviewer and an upgrade engineer would accept: HTTPS only, nothing that gives the server away or lets the public in, sample content and users gone, logs that cannot fill the disk, every developer tool working over HTTPS, monitoring loaded, and a tested backup with a written re-apply list.
>
> **Estimated time:** 60 minutes

<figure>

<figcaption class="pcm-video-caption">Walkthrough: coming soon</figcaption>

</figure>

> **Warning:**
>
> #### Required for your course accreditation: 15 checks on this machine
>
> The course accreditation is issued only when all 15 checks pass. They read the server's configuration and your handover note on this machine, so finish the work here **before you take the exam**, and select **Run checks** at the end of this page to see where you stand. This page gives the requirements and hints, not the configuration.

## Inputs

* The server you have worked on through the course, at `/opt/pentaho/server/pentaho-server`, run by the `pentaho-server` service.
* The PDI client in `~/Pentaho/design-tools/data-integration`, with the `pentaho-server` repository connection and the System connections from the PDI module.
* The solution scripts you downloaded in each workshop; you may use them, read them, or do the work by hand.
* Your handover folder, `~/Workshop-Admin-Practitioner/capstone`, which you create.

## Required Behavior

| # | Requirement | Taught in |
| --- | --- | --- |
| 1 | The console answers only over HTTPS on `8443`, TLS 1.2 and 1.3 only; any HTTP request is redirected there; the server's own URL is the HTTPS one | [Enable SSL/TLS](../04-tomcat-ssl-tls/guide.md), [Enforce HTTPS](../05-tomcat-enforce-https/guide.md) |
| 2 | The session cookie is `Secure`, `HttpOnly` and `SameSite=Lax` | [Secure & HttpOnly Cookies](../06-tomcat-secure-cookies/guide.md) |
| 3 | The shutdown port is not `8005`, listens on `127.0.0.1` only, and does not answer to `SHUTDOWN` | [Change the SHUTDOWN Port & Command](../07-tomcat-shutdown-port/guide.md) |
| 4 | No error page names the web server or its version, or shows Tomcat's error report | [Remove the Server Banner](../03-tomcat-server-banner/guide.md) |
| 5 | The heap and garbage-collection logging are set in a file upgrades leave alone, and a thread dump reaches `catalina.out` | [Increase Memory Limits](../08-tomcat-memory-limits/guide.md), [Advanced Logging](../37-support-advanced-logging/guide.md) |
| 6 | Neither login page offers evaluator logins; only the classic login page is in use | [Disable "Login as an Evaluator"](../11-server-evaluator-login/guide.md), [Login Autocomplete](../12-server-login-autocomplete/guide.md) |
| 7 | No sample database, sample content, sample data source or sample user is left, and `admin` no longer has the password `password` | [Remove Sample Data](../14-server-remove-sample-data/guide.md), [Users & Roles](../18-repository-users-and-roles/guide.md), [Settings & Data Sources](../23-repository-settings-data-sources/guide.md) |
| 8 | New passwords must be at least 10 characters with a special character | [Authentication Method](../20-repository-authentication/guide.md) |
| 9 | `pentaho.log` rolls over by size and by day, compressed, and old files are deleted; `catalina.out` is rotated every week | [Configure Log File Rotation (log4j2)](../16-server-log-rotation/guide.md) |
| 10 | Version history and comments are on, and old versions are purged by a schedule you document | [Version Control & Comments](../31-pdi-version-control/guide.md), [Purging the Repository](../32-pdi-purging/guide.md) |
| 11 | The PDI client connects to the repository over HTTPS without switching certificate checks off | [Enable SSL/TLS](../04-tomcat-ssl-tls/guide.md), [Repository Connection](../28-pdi-repository-connection/guide.md) |
| 12 | Both Operations Marts are loaded, and their refresh is documented | [BA & PDI Operations Mart](../38-support-operations-mart/guide.md) |
| 13 | Every schedule belongs to a user who still exists, and a nightly blockout time keeps scheduled runs out of the backup window | [Schedules & Blockout Times](../24-repository-scheduling/guide.md) |
| 14 | A backup taken after all of the above exists, and one database from it has been restored as a test; the repository databases are also dumped every night, two weeks kept | [Upgrading the Pentaho Server](../39-support-upgrading/guide.md) |
| 15 | A handover note lists what to re-apply and what to merge after an upgrade | [Upgrading the Pentaho Server](../39-support-upgrading/guide.md) |

## Suggested Architecture

The finished server is the course map with every connection secured:

<div align="center">
<figure>
<img src="../_assets/images/course-map.png" alt="The server after the handover: browsers reach Tomcat over HTTPS only, Tomcat hosts the Pentaho Server, which stores its users, content and data sources in the repository; the PDI client reaches the repository over HTTPS; logs and the Operations Mart feed monitoring and support" width="800">
<figcaption>The server you hand over: every arrow over HTTPS or on the machine itself</figcaption>
</figure>
</div>

## Outline <!-- no-step -->

Work through it in this order: each part assumes the ones before it.

1. **Check what is already done.** Most requirements were met in the workshops; some were left open on purpose, such as the HTTPS redirect and the sample passwords. List each requirement's state before you change anything. *Hint:* the workshops' **Success** checkpoints are the tests; `curl -sI`, `grep` and the REST calls you used there answer most of them.
2. **Close HTTP for good.** Requirements 1 and 2. *Hint:* the constraint goes where an upgrade will not replace it; remember the server's own URL.
3. **Keep the developers working.** Requirement 11. *Hint:* the PDI client is a Java program; it trusts what the operating system's certificate store trusts, and Ubuntu's `update-ca-certificates` feeds Java's store. Then point the repository definition at the HTTPS address.
4. **Finish the clean-up.** Requirements 3, 4, 6, 7 and 8. *Hint:* change `admin`'s password last, and keep the new one where your team keeps secrets; every script that logs in as `admin` needs it from then on.
5. **Make it observable.** Requirements 5, 9, 10 and 12. *Hint:* the purge and the Operations Mart refresh are commands; `crontab -e` as the `pentaho` user schedules them. Prove the thread dump after the server's last restart: a `log4j2.xml` reload since then sends its standard output to `/dev/null`.
6. **Back it up and prove it.** Requirements 13 and 14. *Hint:* the database password the backup uses is not `admin`'s.
7. **Write the handover.** Requirement 15. *Hint:* sort your changes the way the inventory in [Upgrading the Pentaho Server](../39-support-upgrading/guide.md) does: replaced by an upgrade, merged after it, or kept.

## Lab Files

_No bundled files for this lab._ Your work is the server itself and your handover note in `~/Workshop-Admin-Practitioner/capstone/README.md`.

## Verification Checks

Run these yourself before the accreditation checks do:

| Check | Expected |
| --- | --- |
| `curl -sI http://localhost:8080/pentaho/Login \| grep -i location` | `Location: https://localhost:8443/pentaho/Login` |
| `curl -s -o /dev/null -w '%{http_code}' https://localhost:8443/pentaho/Login` (no `-k`) | `200` |
| `echo \| openssl s_client -connect localhost:8443 -tls1_1 -cipher 'DEFAULT@SECLEVEL=0' 2>&1 \| grep alert` | `tlsv1 alert protocol version` |
| `curl -sI https://localhost:8443/pentaho/Login \| grep -i set-cookie` | `Secure; HttpOnly; SameSite=Lax` |
| `ss -ltn \| grep -E ':80(05\|15)\b'` | one line, on `127.0.0.1`, not `8005` |
| `curl -s https://localhost:8443/pentaho/plugin/login/api/v0/system-settings` | `"showUsers":false` |
| `curl -s -o /dev/null -w '%{http_code}' -u admin:password https://localhost:8443/pentaho/api/userroledao/users` | `401` |
| `~/Pentaho/design-tools/data-integration/pan.sh -rep=pentaho-server -user=admin -pass='<new password>' -listdir` | `home`, `public`, `etc` |
| `ls -t /opt/pentaho/backups \| head -1` | a backup from today |
| `ls -t /var/backups/pentaho \| head -3` | last night's `hibernate`, `jackrabbit` and `quartz` dumps |
| `curl -s -u admin:'<new password>' -H 'Accept: text/plain' https://localhost:8443/pentaho/plugin/scheduler-plugin/api/scheduler/blockout/hasblockouts` | `true` |

The guide's accreditation checks read the configuration files and your handover note on this machine; select **Run checks** below to see them.

## Deliverables

* The server, meeting all 15 requirements.
* `~/Workshop-Admin-Practitioner/capstone/README.md`: the server's version and address, the re-apply and merge lists, the schedules you set (purge, Operations Mart refresh, backup) and where the latest backup is.
