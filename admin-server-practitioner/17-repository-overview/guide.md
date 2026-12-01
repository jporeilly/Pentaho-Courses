# Pentaho Repository Management

<div class="pcm-intro">
The Pentaho Repository holds everything users create and everything the server needs to know about them: users and roles, reports and transformations, data sources, mail settings. You manage most of it from the User Console's Administration perspective, and all of it through the server's REST API, which this module uses to check and script each change.
</div>

## What You'll Learn <!-- no-step -->

* How users get rights through roles and operation permissions
* How to move content in and out of the repository, in the browser and from the command line
* How to choose and tighten the authentication method
* How to configure outgoing mail, read the licenses, refresh caches and manage data sources
* How to find every user's schedules, clean up after a user who leaves, and keep runs out of a maintenance window

::: tabs

### 1. What the Repository Is

<div align="center">
<figure>
<img src="../_assets/images/repository-access.png" alt="Diagram: the User Console, import-export.sh and the PDI client (Spoon, Pan, Kitchen) all go through the Pentaho Server's REST API and web services, which read and write Jackrabbit, the content repository, stored in the jackrabbit PostgreSQL database; it holds home, public and etc folders, the trash, users and roles, permissions and file versions" width="800">
<figcaption>One repository, three ways in, all through the server</figcaption>
</figure>
</div>

The repository is Apache Jackrabbit, a content store, kept in the `jackrabbit` PostgreSQL database the Installation course created. It is not a folder on disk: you change it through the User Console, the PDI client, `import-export.sh` or the REST API under `http://localhost:8080/pentaho/api`, never by copying files.

| What | Where it is managed | Workshop |
| --- | --- | --- |
| Users, roles, operation permissions | **Administration > Users & Roles** | 18 |
| Folders and files | **Browse Files**, `import-export.sh` | 19 |
| Authentication method, password rules | **Administration > Authentication**, `security.properties` | 20 |
| Outgoing mail | **Administration > Mail Server** | 21 |
| Licenses | **Administration > Licenses** | 22 |
| Generated files, caches, data sources | **Administration > Settings**, **Tools > Refresh**, **Manage Data Sources** | 23 |
| Schedules, blockout times | **Schedules**, the scheduler's REST API | 24 |

### 2. The Console and the API

Every page of the Administration perspective calls the server's REST API, and each workshop's solution script calls the same API with `curl`. Use the console to learn and to do one-off changes; use the API to check a change, to repeat it on another server, and to put it in a script your team can review.

### 3. Users You Work As

The workshops log in as `admin` (password `password`) for administration, and create `analyst1` (`Analyst#2026`) to see what a non-administrator gets. Production servers change `admin`'s password and remove the sample users; the capstone does both.

:::

<div class="pcm-embed-card" data-href="https://docs.pentaho.com/pdia-admin/manage-the-pentaho-system/manage-the-pentaho-repository" data-title="Manage the Pentaho Repository"></div>
