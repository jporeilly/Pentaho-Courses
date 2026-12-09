# Before You Start

<div class="pcm-intro">

This course serves three customers, or *tenants*, from one Pentaho Server 11.0.0.3 (SP3): one set of cubes, one set of metadata domains, and each tenant seeing only its own rows, its own folders and its own look. Every workshop runs on the Ubuntu lab machine: the User Console in Google Chrome, the Metadata Editor and a terminal. Read this page once before the first workshop, and come back to it whenever you need a path, a user or a password.

</div>

**What You'll Learn**

* **The lab machine** - where the Pentaho Server, the Metadata Editor and the workshop folder are, and how to restart the server.
* **The tenants** - Steel Wheels' territories EMEA, NA and APAC, and the column that tells their rows apart.
* **The users and roles** - the tenant roles and test users every workshop signs in as.
* **How the server moves through the course** - what each workshop leaves behind for the next.

<button data-launch="puc">Log into Pentaho User Console</button>

:::: tabs

### 1. The Lab Machine

> **Note:**
>
> #### **The Lab Machine**
>
> Everything runs on one Ubuntu 24.04 machine. The User Console is at `http://localhost:8080/pentaho`, and the data is the Steel Wheels sample in the HSQLDB database that starts with the Pentaho Server.

| What | Where |
| ---- | ----- |
| Pentaho Server 11.0.0.3 (SP3) | `/opt/pentaho/server/pentaho-server`, User Console at `http://localhost:8080/pentaho` |
| The server's libraries, where a Dynamic Schema Processor's jar goes | `/opt/pentaho/server/pentaho-server/tomcat/webapps/pentaho/WEB-INF/lib` |
| The server's configuration | `/opt/pentaho/server/pentaho-server/pentaho-solutions/system` |
| The server's log | `/opt/pentaho/server/pentaho-server/logs/pentaho.log` |
| Metadata Editor | `/opt/pentaho/design-tools/metadata-editor`, started with `metadata-editor.sh` |
| The workshop folder | `~/Workshop-MT-Specialty` |
| A Java Development Kit (JDK) 21, for `javac` and `jar` | `/opt/pentaho/java`, the JDK the server runs on, already on the `PATH` |

The Pentaho Server runs as the `pentaho-server` service, and on a lab machine it is already running. Open a terminal (`Ctrl+Alt+T`) to check it, and to read the end of its log:

```bash
systemctl status pentaho-server --no-pager | head -4
tail -n 3 /opt/pentaho/server/pentaho-server/logs/pentaho.log
```

<div align="center">
<figure>
<img src="../_assets/images/l01-server-status.png" alt="A terminal: systemctl status pentaho-server shows pentaho-server.service, loaded and enabled, active; then the last three lines of pentaho.log" width="800">
<figcaption>The Pentaho Server service, and its log</figcaption>
</figure>
</div>

Several workshops change files the server reads only when it starts. They stop and start it with:

```bash
sudo systemctl stop pentaho-server
sudo systemctl start pentaho-server
```

The server takes a minute or two to start: it is ready when `http://localhost:8080/pentaho` shows the sign-in page. When the User Console does not answer, or a cube shows no data, look at the end of `pentaho.log` first.

Google Chrome is the browser for every workshop. The first time it opens, Chrome asks you to accept its terms: accept them, once. Its developer tools, which the branding workshop uses, open with `F12`.

### 2. The Workshop Folder

> **Note:**
>
> #### **The Workshop Folder**
>
> Each workshop's files are on disk under `~/Workshop-MT-Specialty`, one folder per module, and under each workshop's **Lab Files** in this guide. A workshop's `solution` folder holds the finished files to compare with your own.

```text
~/Workshop-MT-Specialty/
├── 02-row-level-isolation/
│   ├── 04-a-dynamic-schema-processor-per-tenant/
│   │   ├── src/com/pentaho/training/tenant/TenantSchemaProcessor.java
│   │   ├── build-dsp.sh
│   │   ├── SteelWheelsTenant.mondrian.xml
│   │   └── solution/SteelWheelsTenant.mondrian.xml
│   └── 05-metadata-security-constraints-by-tenant/
│       ├── OrderStarCustomer-security.xmi
│       ├── tenant-constraints.txt
│       └── solution/TenantOrders.xmi
├── 03-content-and-access/
│   ├── 07-folders-roles-and-permissions-per-tenant/
│   └── 08-tenant-branding/                          new-tenant-theme.sh and the tenant style sheets
├── 04-testing-and-governance/
│   └── 09-prove-isolation-with-test-users/
└── capstone/
    └── solution/                                    your own work for the capstone
```

To see it on the machine:

```bash
cd ~/Workshop-MT-Specialty && find . -maxdepth 2 -type d | sort
```

<div align="center">
<figure>
<img src="../_assets/images/l01-workshop-tree.png" alt="A terminal listing the folders in ~/Workshop-MT-Specialty: 02-row-level-isolation with labs 04 and 05, 03-content-and-access with labs 07 and 08, 04-testing-and-governance with lab 09, and capstone/solution" width="800">
<figcaption>The workshop folder on the lab machine</figcaption>
</figure>
</div>

The capstone's checks read `capstone/solution`, so keep its name exactly.

### 3. The Tenants

> **Note:**
>
> #### **The Tenants**
>
> A tenant is a customer or business unit that shares the platform but must never see another's data. In this course the tenants are three of Steel Wheels' sales territories, and the tenant key is the `TERRITORY` column of the `CUSTOMER_W_TER` table.

| Tenant | Customers | Sales in the SteelWheelsSales cube |
| ------ | --------- | ---------------------------------: |
| EMEA | Europe, the Middle East and Africa | 5,008,224.32 |
| NA | USA and Canada | 3,852,061.39 |
| APAC | Australia, New Zealand and Singapore | 1,281,705.89 |

Steel Wheels has a fourth territory, Japan (503,957.58), and 22 customers with no territory at all. Neither is a tenant here, so no tenant user may see them: that is one of the things [Prove Isolation with Test Users](../09-prove-isolation-with-test-users/guide.md) checks.

### 4. Users and Roles

> **Note:**
>
> #### **Users and Roles**
>
> A user belongs to a tenant through a role named `Tenant <code>`. The Dynamic Schema Processor reads that role name, the metadata constraints are keyed on it, and the folders are shared with it. You create the roles and users in [A Dynamic Schema Processor per Tenant](../04-a-dynamic-schema-processor-per-tenant/guide.md), in **Administration > Users & Roles**.

| User | Password | Roles | Stands for |
| ---- | -------- | ----- | ---------- |
| `admin` | `password` | Administrator | The platform operator: builds the shared models, belongs to no tenant |
| `emea_analyst` | `password` | `Tenant EMEA` | An analyst at the EMEA tenant |
| `na_analyst` | `password` | `Tenant NA` | An analyst at the NA tenant |
| `apac_analyst` | `password` | `Tenant APAC` | An analyst at the APAC tenant |
| `no_tenant` | `password` | `Portal Users` | A user someone forgot to put in a tenant |
| `two_tenants` | `password` | `Tenant EMEA`, `Tenant NA` | A user put in two tenants by mistake |

These passwords are for the lab machine only. Every user also holds Pentaho's built-in `Authenticated` role, which matters when you share folders.

> **Warning:** Only tenant roles may start with `Tenant ` (the word and a space). The Dynamic Schema Processor treats any role named that way as a tenant, so a role called `Tenant Viewers` would put every member in a tenant called VIEWERS.

### 5. How the Server Moves Through the Course

> **Note:**
>
> #### **How the Server Moves Through the Course**
>
> The workshops share one Pentaho Server and build on each other. Each one starts from the state the last one left, and says so in its prerequisites.

| After | The server has |
| ----- | -------------- |
| A Dynamic Schema Processor per Tenant | The tenant roles and users, `tenant-dsp.jar` in `WEB-INF/lib`, and the `SteelWheelsTenant` analysis data source, filtered per tenant |
| Metadata Security Constraints by Tenant | The `TenantOrders` metadata domain, with one row constraint per tenant role |
| Folders, Roles and Permissions per Tenant | `Public > Tenants > EMEA`, `NA` and `APAC`, each open to its own tenant only (**Read** and **Write**) |
| Tenant Branding | Three User Console themes, `tenantemea`, `tenantna` and `tenantapac` |
| Prove Isolation with Test Users | Two more test users, a filled-in isolation test plan, and the Steel Wheels sample cube closed to tenants |
| The capstone | Your own build of all of it, handed in under `~/Workshop-MT-Specialty/capstone/solution` |

Several workshops edit files on the server. Before you change one, copy it beside itself with a `.bak` extension, so a change that stops the server from starting is one `cp` away from undone.

::::

## Check your environment <!-- no-step -->

This panel probes the machine live: the Pentaho Server and its repository database, the Java it runs on, the JDK's `javac` and `jar`, the Metadata Editor, Google Chrome, the workshop folder, and whether the tenant processor is installed yet. Each row reports one of four states:

* **<span class="pcm-c-ok">Green</span>**: the check passed; that piece is present and answering.
* **<span class="pcm-c-warn">Amber</span>**: usable, but worth tidying before the session.
* **<span class="pcm-c-danger">Red</span>**: it will block a lab, and the row tells you the exact fix.
* **<span class="pcm-c-muted">Grey</span>**: skipped. **Tenant processor (tenant-dsp.jar)** stays grey until you install it in [A Dynamic Schema Processor per Tenant](../04-a-dynamic-schema-processor-per-tenant/guide.md).

A row with a turning circle and **Starting up** is not broken: the Pentaho Server is still loading, and the list checks again by itself every few seconds. Wait for it. Only when a row is **red** is something wrong, and the row names the command that fixes it.

<div data-env-check="ubuntu-server"></div>

---

> **Tip:** Next, the three kinds of multi-tenancy Pentaho supports, and where each one lives: [Multi-tenancy Patterns in Pentaho](../02-multi-tenancy-patterns-in-pentaho/guide.md).
