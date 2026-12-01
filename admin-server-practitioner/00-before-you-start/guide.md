# Before You Start

> **Note:**
>
> #### Get Ready — Before You Start
>
> This course takes a Pentaho Server that has just been installed and makes it ready for production: hardened, configured, monitored and backed up. You work on the server itself, in a terminal and in the Pentaho User Console (PUC), so check now that it is installed the way the workshops expect.
>
> **What you'll do:**
>
> * Learn how the guide works: progress, copy buttons, the assistant.
> * Check the Ubuntu server, its PostgreSQL repository and the running Pentaho Server.
> * Note the lab accounts and passwords the workshops use.
> * Find out what the exam and the course accreditation need.
>
> **Prerequisites:**
>
> * An Ubuntu 24.04 LTS machine with Pentaho Server 11 installed at `/opt/pentaho/server/pentaho-server`. It runs as the systemd service `pentaho-server`, with its repository on PostgreSQL: the state the **Pentaho Solution Architect - Installation** course leaves it in.
> * The PDI client at `~/Pentaho/design-tools/data-integration`.
> * An account with `sudo`.
>
> **Estimated time:** 15 minutes

## Meet your lab guide

This panel stays beside your terminal and browser for the whole course:

- **Float or dock** — drag the title bar to move the window anywhere, or use the dock button to pin it to the right edge of the screen.
- **The sidebar** lists every module and workshop. The `~15 min` tag is a time estimate.
- Use the **font-size** and **reading-mode** controls in the toolbar on a small screen.

## Track your progress

Each workshop's steps sit in a numbered row at the top of the page. Work through them in order: the button at the end of a step names the next one, and moving on marks the step you leave. Your progress is saved on this machine and survives restarts.

## Copy code from the guide

Every code block has a **copy button**: hover over the block and select it, then paste into your terminal (`Ctrl+Shift+V` in the Ubuntu terminal). Try it:

```bash
echo "hello from the lab guide"
```

## How the workshops are built

* **Commands first.** Each change is made by hand, in `nano` or the User Console, so you see every line; then a **Success** checkpoint tells you exactly what to expect.
* **Under the hood.** After each change, a teal panel explains what the server actually did, and why it matters.
* **A solution for every workshop.** **Lab Files** at the end of each workshop holds the finished change as a script (or a file) that saves to your **Downloads** folder. Read it, compare it with your work, or run it to catch up: each one states at the top how to run it.
* **The same server throughout.** Each workshop starts from where the previous one ended. Two Tomcat changes are undone at the end of their workshops so the later tools keep working; the capstone puts the HTTPS redirect back for good.

## Check your server

This panel probes this machine live: the Ubuntu release, Java 21, PostgreSQL on port 5432, and the Pentaho Server and its service. Each row reports one of four states:

* **<span class="pcm-c-ok">Green</span>** — the check passed.
* **<span class="pcm-c-warn">Amber</span>** — usable, but worth a look. After [Remove Sample Data](../14-server-remove-sample-data/guide.md), the Steel Wheels sample database row turns amber on purpose.
* **<span class="pcm-c-danger">Red</span>** — it will block a workshop; the row tells you the fix.
* **<span class="pcm-c-muted">Grey</span>** — not running yet.

<div data-env-check="ubuntu-server"></div>

> **Success:** Checkpoint: no red rows.

### Check by hand <!-- no-step -->

The same checks in a terminal:

```bash
lsb_release -ds                                   # Ubuntu 24.04.x LTS
sudo -v && echo "sudo OK"                          # asks for your password, then: sudo OK
systemctl is-active pentaho-server                 # active
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:8080/pentaho/Login   # 200
ss -ltn | grep -E ':(5432|8080) '                  # PostgreSQL and the server listening
ls ~/Pentaho/design-tools/data-integration/spoon.sh  # the PDI client
```

## Lab accounts and passwords

The workshops use the passwords the Installation course set. They are lab values, published in the course: never use them on a real server.

| What | User | Password |
| --- | --- | --- |
| User Console administrator | `admin` | `password` (changed in the capstone) |
| PostgreSQL superuser for backups | `pentaho` | `SecurePassword123` |
| The server's repository database user | `hibuser` | `password` |
| A non-administrator you create in [Users & Roles](../18-repository-users-and-roles/guide.md) | `analyst1` | `Analyst#2026` |

## Take a safety copy

The course changes the server's configuration. On a lab VM, take a snapshot now if you can. On your own machine, archive the configuration before you begin:

```bash
cd /opt/pentaho/server/pentaho-server
sudo tar -czf ~/pentaho-config-before-admin-course.tar.gz tomcat/conf tomcat/webapps/pentaho/WEB-INF/web.xml \
  tomcat/webapps/pentaho/WEB-INF/classes/log4j2.xml pentaho-solutions/system/*.xml pentaho-solutions/system/*.properties
ls -lh ~/pentaho-config-before-admin-course.tar.gz
```

## Ask the AI assistant

The **Chat** tab in the bottom panel answers questions about Pentaho administration, grounded in a live search of the official documentation when you are online.

## How this course is organized

Five modules, each opening with an **overview page** (<span data-icon="page"></span> — background reading) followed by **hands-on workshops** (<span data-icon="workshop"></span> — tracked steps): Tomcat Hardening & Configuration, Pentaho Server Configuration, Pentaho Repository Management, PDI Client, and Support, Troubleshooting & Upgrades. The **Capstone Project** brings them together.

<div align="center">
<figure>
<img src="../_assets/images/course-map.png" alt="The server you configure in this course: the browser reaches Tomcat over HTTP or HTTPS (module 1), Tomcat hosts the Pentaho Server (module 2), which stores users, content and data sources in the Pentaho Repository (module 3); the PDI client connects to the repository (module 4); logs and audit feed the support work of module 5" width="800">
<figcaption>The server you configure, and the module that covers each part</figcaption>
</figure>
</div>

## The exam and your course accreditation

When you have worked through the modules, the **Practitioner Exam** in the sidebar draws 40 questions from a pool of 55. It is open-book: browse any workshop or ask the assistant. The pass mark is **80%**. You are asked for your name, email and organization before you begin; those are what your accreditation is made out to.

Pass the exam and complete the capstone, whose checks read your server's configuration and your handover note on this machine, and your **Pentaho Administrator - Practitioner Level** course accreditation appears on the results screen to download. It is valid for two years.

---

> **Tip:** You can revisit this page any time from the sidebar.
