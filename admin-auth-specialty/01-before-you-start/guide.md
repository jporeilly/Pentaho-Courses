# Before You Start

> **Note:**
>
> #### Get Ready — Before You Start
>
> This course takes a Pentaho Server 11 past its login page: first to an LDAP directory and Active Directory, then to OpenID Connect sign-on with Keycloak and Microsoft Entra ID, and finally to Kerberos silent sign-in. You work on the server itself, in a terminal and in Firefox on its desktop, so check now that the lab is ready.
>
> **What you'll do:**
>
> * Learn how the guide works: progress, copy buttons, the assistant.
> * Set up the lab's directories and Keycloak, if your lab was not prepared for you.
> * Check the server and the three services the workshops sign in against.
> * Note the users, the lab passwords, and how the server moves through the course.
> * Find out what the exam and the course accreditation need.
>
> **Prerequisites:**
>
> * An Ubuntu 24.04 LTS machine with Pentaho Server 11 installed at `/opt/pentaho/server/pentaho-server`, running as the systemd service `pentaho-server` with its repository on PostgreSQL: the state the **Pentaho Solution Architect - Installation** course leaves it in.
> * An account with `sudo`, and Podman, which runs the lab's domain controller, Keycloak and the Entra ID simulator.
>
> **Estimated time:** 15 minutes, or 25 if you set up the lab yourself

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

* **Commands first.** Each change is made by hand, in a text editor, a terminal or an admin console, so you see every line; then a **Success** checkpoint tells you exactly what to expect.
* **Under the hood.** After each change, a teal panel explains what the server actually did, and why it matters.
* **A solution for every workshop.** **Lab Files** at the end of each workshop holds the finished file, or the script that makes the change, to read, compare with your work, or use to catch up.
* **The same server throughout.** Each workshop starts from where the previous one ended, as the table under **How the server moves through the course** shows.

## Set up the lab

The workshops sign in against four services beside the Pentaho Server: an OpenLDAP directory, a Samba Active Directory domain controller, Keycloak and an Entra ID simulator. A prepared lab VM has them already; check below, and skip to **Check your server** if every row is green.

On your own Ubuntu machine, run the course's setup script once. Save [setup-auth-lab.sh](./files/setup-auth-lab.sh) from **Lab Files**, then, from the folder you saved it in:

```bash
# Install OpenLDAP and start the domain controller, Keycloak and Entra ID simulator containers. Takes 5 to 10 minutes the first time.
sudo bash setup-auth-lab.sh
```

> **Success:** Checkpoint: the script ends with `The lab is ready.` and a table of the four services.

Running it again is safe: it changes only what is missing.

> **Under the hood:**
>
> #### Two directories on one server
>
> OpenLDAP and Active Directory both answer LDAP on port `389`, and one machine has only one port `389`. So OpenLDAP runs on the server itself, and the domain controller, `dc1.pentaho.lab`, runs in a Podman container with an address of its own, `10.89.10.10`, on a small container network. Keycloak runs in a second container, on port `8180`. All three are systemd services, so they start with the machine: `slapd`, `dc1` and `keycloak`.
>
> **Why it matters:** the workshops reach the domain controller as `dc1.pentaho.lab`, exactly as Pentaho would reach a customer's. Running it this way changes nothing Pentaho sees.

## Check your server

This panel probes this machine live: the Ubuntu release, Java 21, PostgreSQL on port 5432, the Pentaho Server, and this course's own services: the LDAP tools, OpenLDAP, the domain controller and Keycloak. Each row reports one of four states:

* **<span class="pcm-c-ok">Green</span>** — the check passed.
* **<span class="pcm-c-warn">Amber</span>** — usable, but worth a look, or still starting.
* **<span class="pcm-c-danger">Red</span>** — it will block a workshop; the row tells you the fix.
* **<span class="pcm-c-muted">Gray</span>** — not installed yet. The Kerberos client tools stay gray until [Configure IWA Prerequisites](../14-configure-iwa-prerequisites/guide.md) installs them.

<div data-env-check="ubuntu-server"></div>

> **Success:** Checkpoint: no red rows.

### Check by hand <!-- no-step -->

The same checks in a terminal:

```bash
systemctl is-active pentaho-server slapd dc1 keycloak            # four lines: active
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:8080/pentaho/Login   # 200
ldapsearch -x -LLL -H ldap://localhost -b dc=pentaho,dc=local -s base dn       # dn: dc=pentaho,dc=local
getent hosts dc1.pentaho.lab                                     # 10.89.10.10  dc1.pentaho.lab dc1
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:8180/realms/master  # 200
```

## The lab machine

Everything runs on one Ubuntu server, Microsoft Entra ID included, as a simulator, so `localhost` always means the lab server.

<div align="center">
<figure>
<img src="../_assets/images/lab-setup.png" alt="The learner's Firefox reaches the Pentaho Server 11 on one Ubuntu lab server; the server talks LDAP to OpenLDAP, OIDC to Keycloak and to the Entra ID simulator, and LDAP and Kerberos to the Samba domain controller dc1, all on the same server" width="800">
<figcaption>The lab machine: one Ubuntu server, and every service on it</figcaption>
</figure>
</div>

| Service | Address | Used in |
| ------- | ------- | ------- |
| Pentaho Server 11 | `http://localhost:8080/pentaho`, and `http://pentaho.pentaho.lab:8080/pentaho` from the Kerberos module on | Every module |
| OpenLDAP | `ldap://localhost:389`, base `dc=pentaho,dc=local` | Directory Sign-On, Keycloak, Entra ID |
| Samba AD domain controller | `dc1.pentaho.lab` (`10.89.10.10`), domain `PENTAHO.LAB`, LDAP on port `389` | Directory Sign-On, Kerberos and IWA, the capstone |
| Keycloak | `http://localhost:8180` | OpenID Connect with Keycloak, the capstone |
| Entra ID simulator | `http://localhost:8280`, tenant `pentahoacademylab.onmicrosoft.com` | OpenID Connect with Microsoft Entra ID |

The domain controller's own tools, such as `samba-tool`, run inside its container. Run one with `sudo podman exec dc1`, or open a shell there:

```bash
# Run one command on the domain controller, as its root user.
sudo podman exec dc1 samba-tool user list
# Or open a shell on it; exit returns you to the Ubuntu server.
sudo podman exec -it dc1 bash
```

The Pentaho Server is installed in `/opt/pentaho/server/pentaho-server` and runs as the systemd service `pentaho-server`, as the account `pentaho`. Stop and start it with:

```bash
# Stop the Pentaho Server.
sudo systemctl stop pentaho-server
# Start it again. It reads its configuration files only at startup.
sudo systemctl start pentaho-server
```

The server takes a minute or two to start. Its log is `tomcat/logs/pentaho.log`: when the User Console's login page does not appear, look there first.

The command-line tools the workshops use come from two Ubuntu packages: `ldap-utils` for `ldapsearch`, `ldapadd` and `ldapmodify`, installed with the lab, and `krb5-user` for `kinit`, `klist` and `kdestroy`, which the Kerberos module installs.

## The users

The same four names, `admin`, `suzy`, `pat` and `tiffany`, appear in Pentaho's built-in users, in OpenLDAP and in Keycloak. Pentaho matches users across systems by name, so a user who signs in through one system gets their roles from another only when the names agree.

| Where | Users | Password | Roles they stand for |
| ----- | ----- | -------- | -------------------- |
| Pentaho's built-in Jackrabbit users | `admin`, `suzy`, `pat`, `tiffany` | `password` | Administrator, Power User, Business Analyst, Report Author |
| OpenLDAP, loaded in LDAP with OpenLDAP | `admin`, `suzy`, `pat`, `tiffany` | `password` | The same, through groups named after the roles |
| Active Directory, seeded in Active Directory with a Simulated Domain | `pentahoadmin`, `suzy`, `pat`, `tiffany`, `maria` | `Passw0rd!` | The same, plus `maria` through a nested group |
| Keycloak, realm `pentaho` | `admin`, `suzy`, `pat`, `tiffany` | `password` | None: Keycloak only proves who the user is |
| Entra ID simulator | `suzy@pentahoacademylab.onmicrosoft.com` | Any: the simulator checks none | None, until the directory knows the name |

Active Directory's users have a stronger password because AD enforces password rules. Its administrator is `pentahoadmin`, because the domain already has a built-in `Administrator`.

## Lab accounts and passwords

The administrators of the services themselves are separate. They are lab values, published in the course: never use them on a real server.

| Service | Administrator | Password |
| ------- | ------------- | -------- |
| OpenLDAP | `cn=admin,dc=pentaho,dc=local` | `password` |
| Keycloak Admin Console | `admin` | `password` |
| Samba domain controller | `Administrator`, or root in the container with `sudo podman exec dc1` | `Passw0rd!` |

## How the server moves through the course

The workshops share one Pentaho Server and change its security setup as they go. Each module starts from the state the last one left, and says so in its prerequisites.

| Point in the course | Roles come from | Users sign in with |
| ------------------- | --------------- | ------------------ |
| Start | Jackrabbit | The login form |
| After LDAP with OpenLDAP | OpenLDAP | The login form |
| After Active Directory with a Simulated Domain | Active Directory | The login form |
| During OpenID Connect with Keycloak | Jackrabbit, then OpenLDAP | Keycloak, or the login form |
| After OpenID Connect with Microsoft Entra ID | OpenLDAP | Keycloak or Entra ID, or the login form |
| After Kerberos and IWA | Active Directory | A Kerberos ticket; otherwise Keycloak, Entra ID or the login form |
| The capstone | Active Directory | A Kerberos ticket, Meridian's Keycloak realm, or the login form for one administrator |

Twice the course puts the server back on an earlier provider: the Keycloak module returns it to Jackrabbit, and the Kerberos module returns it to Active Directory. Both say exactly which files to restore. If a workshop's first checkpoint does not match what you see, compare your server with this table before you go on.

## Editing server files safely

Almost every workshop edits files in `/opt/pentaho/server/pentaho-server/pentaho-solutions/system`. The Pentaho Server reads them only when it starts, so the rhythm is always the same: stop, back up, edit, start, check.

| File | What it controls | Changed in |
| ---- | ---------------- | ---------- |
| `security.properties` | The security provider, and whether OAuth sign-in is on | Directory Sign-On, Keycloak |
| `applicationContext-security-ldap.properties` | The LDAP and Active Directory connection, user search and group search | Directory Sign-On, Keycloak, Kerberos |
| `repository.spring.properties` | The repository's administrator, `singleTenantAdminUserName` | Directory Sign-On, Kerberos |
| `applicationContext-spring-security-oauth.properties` | The OpenID Connect registrations, one per identity provider, and `enable-global-logout` | Keycloak, Entra ID, the capstone |
| `applicationContext-spring-security.xml` | Pentaho's Spring Security chain, where Kerberos is wired in | Kerberos |

Before you change a file, copy it to a `.bak` beside it:

```bash
# Keep a copy of the file beside it, so a bad change is one cp away from undone.
cd /opt/pentaho/server/pentaho-server/pentaho-solutions/system
cp security.properties security.properties.bak
```

A change that stops the server from starting is then one `cp` away from undone.

> **Warning:** One step is destructive, and the course uses it more than once: deleting the `jackrabbit/repository` folder, so the Pentaho Server builds a fresh repository for a new administrator. It removes everything stored in the repository. On the lab server that is only the sample content; on a real server, export what you need first, and never delete `jackrabbit/repository.xml`.

## Take a safety copy

On a lab VM, take a snapshot now if you can. On your own machine, archive the configuration before you begin:

```bash
cd /opt/pentaho/server/pentaho-server
sudo tar -czf ~/pentaho-config-before-auth-course.tar.gz pentaho-solutions/system/*.xml pentaho-solutions/system/*.properties \
  tomcat/webapps/pentaho/WEB-INF/classes/log4j2.xml
ls -lh ~/pentaho-config-before-auth-course.tar.gz
```

## Ask the AI assistant

The **Chat** tab in the bottom panel answers questions about Pentaho authentication, grounded in a live search of the official documentation when you are online.

## How this course is organized

Four modules, each opening with an **overview page** (<span data-icon="page"></span> — background reading) followed by **hands-on workshops** (<span data-icon="workshop"></span> — tracked steps): Directory Sign-On: LDAP and Active Directory, OpenID Connect with Keycloak, OpenID Connect with Microsoft Entra ID, and Kerberos and IWA. The **Capstone Project** brings them together, for a client with three kinds of user.

## The exam and your course accreditation

When you have worked through the modules, the **Specialty Exam** in the sidebar draws 30 questions from a pool of 48. It is open-book: browse any workshop or ask the assistant. The pass mark is **80%**. You are asked for your name, email and organization before you begin; those are what your accreditation is made out to.

Pass the exam and complete the capstone, whose checks read your server's configuration and your hand-over folder on this machine, and your **Pentaho Administrator - Integrating Authentication Mechanisms - Specialty Level** course accreditation appears on the results screen to download. It is valid for two years.

## Lab Files

The one-time lab setup: OpenLDAP, the Samba AD domain controller, Keycloak and the Entra ID simulator.

[setup-auth-lab.sh](./files/setup-auth-lab.sh)

---

> **Tip:** Next, the ideas the whole course rests on: what a security provider is, what an authentication mechanism is, and which of each Pentaho 11 offers: [Authentication in Pentaho 11](../02-authentication-in-pentaho-11/guide.md).
