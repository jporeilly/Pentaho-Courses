# Deploy Pentaho in HA

> **Warning:**
>
> #### Workshop - Deploy Pentaho in HA
>
> Build the installation guide's cluster on the lab's hosts: a shared PostgreSQL repository on `db-01`, two Pentaho Server 11 nodes with the Jackrabbit cluster journal and clustered Quartz, and two HAProxy balancers that share a Keepalived virtual IP (VIP). Then prove that it fails over. The bundled guide was written for Pentaho 10.x; where 11.0 differs, this workshop gives the 11.0 value and says why.
>
> **What you'll do**
>
> * Set up the PostgreSQL repository on `db-01` with the archive's own scripts
> * Install Pentaho Server 11 on `pentaho-node-01` and `pentaho-node-02` and configure it for the cluster
> * Configure HAProxy with sticky sessions, and the Keepalived VIP, on `lb-01` and `lb-02`
> * Run the guide's cluster tests: the VIP, sticky sessions, node and balancer failover, journal replication and Quartz registration
>
> **Prerequisites:**
>
> * [Before You Start](../00-before-you-start/guide.md): the lab check green, and `ssh` to a host tried once
> * The [Overview of Pentaho HA](../01-ha-overview/guide.md)
>
> **Estimated time:** 120 minutes

Every step names the host it runs on. Keep one terminal tab per host you are working on (`Ctrl+Shift+T` opens a tab), and one on your lab machine: the prompt tells them apart, `labuser@db-01` on a host and `pentaho@…` or your own name on the lab machine. A code block that starts with `ssh` runs from the lab machine.

:::: tabs

### 1. Plan the Cluster

> **Note:**
>
> #### Plan the Cluster
>
> Every address in this workshop is the guide's reference value (section 1.1), and the lab's hosts already have them.
>
> | Host              | Address      | Role                                                 |
> | ----------------- | ------------ | ---------------------------------------------------- |
> | `pentaho-node-01` | `10.0.1.10`  | Pentaho Server node 1                                |
> | `pentaho-node-02` | `10.0.1.11`  | Pentaho Server node 2                                |
> | `lb-01`           | `10.0.1.20`  | HAProxy, Keepalived `MASTER`                         |
> | `lb-02`           | `10.0.1.21`  | HAProxy, Keepalived `BACKUP`                         |
> | VIP               | `10.0.1.100` | The address clients use, held by one balancer        |
> | `db-01`           | `10.0.1.30`  | PostgreSQL: `jackrabbit`, `quartz`, `hibernate`      |

1. From your lab machine, ask each host for its name:

   ```bash
   for h in pentaho-node-01 pentaho-node-02 lb-01 lb-02 db-01; do ssh $h hostname; done
   ```

> **Success:** Checkpoint: the five names, in that order.

On a real server you set the name yourself, first thing: `sudo hostnamectl set-hostname pentaho-node-01`. It matters here because Quartz builds each node's instance name from its host name, so the cluster test in part 6 shows which node is which.

2. Know the ports of the guide's section 1.3. The lab's hosts share one network with no firewall between them; between real servers, open these:

| Port            | Between                              | For                               |
| --------------- | ------------------------------------ | --------------------------------- |
| 8080/tcp        | balancers → Pentaho nodes            | Tomcat                            |
| 80/tcp, 443/tcp | clients → VIP                        | The HAProxy front end             |
| 5432/tcp        | Pentaho nodes → `db-01`              | PostgreSQL                        |
| IP protocol 112 | `lb-01` ↔ `lb-02`                    | VRRP, the Keepalived heartbeat    |
| 8888/tcp        | your admin address → balancers       | The HAProxy statistics page       |

3. Compare the clocks of two hosts. The cluster rules (guide section 1.2) require them in step: Quartz compares check-in times across nodes.

   ```bash
   ssh pentaho-node-01 date +%T.%N; ssh pentaho-node-02 date +%T.%N
   ```

> **Success:** Checkpoint: the two times differ only by the time `ssh` took. The lab's hosts share your lab machine's clock. On real servers, run `timedatectl` on each: `System clock synchronized: yes` and `NTP service: active`.

<div align="center">
<figure>
<img src="../_assets/images/ha-02-names.png" alt="Terminal on the lab machine: the loop prints pentaho-node-01, pentaho-node-02, lb-01, lb-02 and db-01, then the times on the two nodes, a fraction of a second apart" width="800">
<figcaption>The five hosts of this workshop, and their clocks in step</figcaption>
</figure>
</div>

### 2. Repository on db-01

> **Note:**
>
> #### Repository on db-01
>
> Sign in to `db-01` (`ssh db-01`) and run every command in this part there. The repository must be running before any Pentaho node starts (guide section 1.2).

1. Install PostgreSQL 17 from the PostgreSQL project's repository, which the host already has:

   ```bash
   sudo apt update
   sudo apt install -y postgresql-17
   psql --version
   ```

> **Success:** Checkpoint: `psql (PostgreSQL) 17.` followed by the patch version. The guide's PostgreSQL 14 and its `postgresql-contrib` package are Ubuntu 22.04's; from version 10 the contributed modules ship in the server package itself.

<div align="center">
<figure>
<img src="../_assets/images/ha-02-pg-install.png" alt="Terminal on db-01: apt update, the end of apt install -y postgresql-17, and psql --version printing psql (PostgreSQL) 17" width="800">
<figcaption>PostgreSQL 17 on db-01</figcaption>
</figure>
</div>

2. Open `/etc/postgresql/17/main/pg_hba.conf` with `sudo nano`. Change `peer` to `md5` on the line `local all all peer`, and add the two Pentaho nodes at the end. Leave `local all postgres peer` as it is: the scripts in step 6 run through it.

   ```text
   local   all             all                                     md5
   host    all             all             10.0.1.10/32            md5
   host    all             all             10.0.1.11/32            md5
   ```

<div align="center">
<figure>
<img src="../_assets/images/ha-02-pg-hba.png" alt="nano showing pg_hba.conf on db-01: local all postgres peer, local all all md5, the default host lines for 127.0.0.1 and ::1, and at the end the two host lines for 10.0.1.10/32 and 10.0.1.11/32 with md5" width="800">
<figcaption>pg_hba.conf: md5 for local users, and the two Pentaho nodes</figcaption>
</figure>
</div>

3. Open `/etc/postgresql/17/main/postgresql.conf` the same way and set these values (guide section 2.3). Each one is in the file, most commented out with `#`: remove the `#` and change the value. Then restart PostgreSQL:

| Setting                | Value                     |
| ---------------------- | ------------------------- |
| `listen_addresses`     | `'10.0.1.30,localhost'`   |
| `max_connections`      | `200`                     |
| `shared_buffers`       | `1GB`                     |
| `effective_cache_size` | `3GB`                     |
| `work_mem`             | `16MB`                    |
| `maintenance_work_mem` | `256MB`                   |

   ```bash
   sudo systemctl restart postgresql
   sudo grep -E "^(listen_addresses|max_connections|shared_buffers|effective_cache_size|work_mem|maintenance_work_mem)" /etc/postgresql/17/main/postgresql.conf
   ```

> **Success:** Checkpoint: the six lines, with your values.

<div align="center">
<figure>
<img src="../_assets/images/ha-02-pg-conf.png" alt="Terminal on db-01: PostgreSQL restarted, then grep shows listen_addresses = '10.0.1.30,localhost', max_connections = 200, shared_buffers = 1GB, work_mem = 16MB, maintenance_work_mem = 256MB and effective_cache_size = 3GB" width="800">
<figcaption>The six settings for a shared repository</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### Two gates in front of the repository
>
> A Pentaho node reaches `db-01` only through two gates. `listen_addresses` decides which of `db-01`'s own addresses PostgreSQL accepts connections on: out of the box only `localhost`, so nothing from another host gets through at all. `pg_hba.conf` then decides, line by line from the top, who may connect from where, and how they prove it: the two `host` lines admit the two nodes' addresses, with a password checked by `md5`. The first line that matches a connection wins, which is why `local all postgres peer` stays above the line you changed: `sudo -u postgres psql` keeps working without a password. The memory settings size PostgreSQL for two nodes' connection pools: `max_connections` 200 leaves room for both.
>
> **Why it matters:** a node that cannot pass both gates does not start; its log fills with connection errors. Opening `listen_addresses` to every address and `pg_hba.conf` to every host would also work, and would let any machine on the network try the repository's passwords.

4. Extract the five repository scripts from the archive:

   ```bash
   sudo apt install -y unzip
   unzip -j ~/pentaho-server-ee-11.0.0.3-312.zip 'pentaho-server/data/postgresql/create_*' 'pentaho-server/data/postgresql/pentaho_logging_postgresql.sql' 'pentaho-server/data/postgresql/pentaho_mart_postgresql.sql' -d /tmp/pentaho-ddl
   ls /tmp/pentaho-ddl
   ```

> **Success:** Checkpoint: 5 files: `create_jcr_postgresql.sql`, `create_quartz_postgresql.sql`, `create_repository_postgresql.sql`, `pentaho_logging_postgresql.sql` and `pentaho_mart_postgresql.sql`.

<div align="center">
<figure>
<img src="../_assets/images/ha-02-ddl-extract.png" alt="Terminal on db-01: unzip -j inflates the five repository scripts into /tmp/pentaho-ddl, and ls lists create_jcr_postgresql.sql, create_quartz_postgresql.sql, create_repository_postgresql.sql, pentaho_logging_postgresql.sql and pentaho_mart_postgresql.sql" width="800">
<figcaption>The archive's five repository scripts</figcaption>
</figure>
</div>

5. Read how the first script starts:

   ```bash
   head -12 /tmp/pentaho-ddl/create_jcr_postgresql.sql
   ```

<div align="center">
<figure>
<img src="../_assets/images/ha-02-ddl-head.png" alt="Terminal on db-01: the first lines of create_jcr_postgresql.sql: drop database if exists jackrabbit, drop user if exists jcr_user, CREATE USER jcr_user PASSWORD 'password', and CREATE DATABASE jackrabbit WITH OWNER = jcr_user" width="800">
<figcaption>The JCR script drops, then creates, its own user and database</figcaption>
</figure>
</div>

> **Warning:** these scripts don't expect the users and databases of the guide's section 2.4: they create their own, with the password `password`. The JCR and repository scripts first drop their database and user if they exist; the Quartz script creates its user and database when they are missing. The Quartz, logging and mart scripts then reconnect as `pentaho_user` or `hibuser` to create their tables. Run them as `postgres`, as below, instead of the guide's sections 2.4 and 2.5. For other passwords, change `PASSWORD 'password'` in the three `create_` scripts first, and use the same values in `context.xml` in part 3.

6. Run the scripts in this order. When `psql` asks for the password of `pentaho_user` or `hibuser`, enter `password`. The `NOTICE` lines say that what a script drops did not exist yet.

   ```bash
   cd /tmp/pentaho-ddl
   sudo -u postgres psql -f create_jcr_postgresql.sql
   sudo -u postgres psql -f create_quartz_postgresql.sql
   sudo -u postgres psql -f create_repository_postgresql.sql
   sudo -u postgres psql -f pentaho_logging_postgresql.sql
   sudo -u postgres psql -f pentaho_mart_postgresql.sql
   sudo -u postgres psql -c "SELECT datname, pg_get_userbyid(datdba) AS owner FROM pg_database WHERE datname IN ('hibernate', 'jackrabbit', 'quartz');"
   ```

> **Success:** Checkpoint: the last query lists `hibernate` owned by `hibuser`, `jackrabbit` owned by `jcr_user`, and `quartz` owned by `pentaho_user`. Run the scripts only this once: both nodes share these databases (guide section 2.5).

<div align="center">
<figure>
<img src="../_assets/images/ha-02-ddl-run.png" alt="Terminal on db-01: the five scripts run as postgres, with NOTICE lines for what did not exist yet and password prompts for pentaho_user and hibuser; the last query lists hibernate owned by hibuser, jackrabbit owned by jcr_user and quartz owned by pentaho_user" width="800">
<figcaption>The three repository databases, each with its own owner</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### Three databases, one for each kind of state
>
> | Database | Holds | Shared because |
> | --- | --- | --- |
> | `jackrabbit` | the content repository: every folder, report, dashboard and data source in **Browse Files**; the users and roles, because the default security provider is `jackrabbit`; and the cluster journal | a file saved, or a user added, through one node must be there on the other |
> | `quartz` | the scheduler: every schedule, its triggers, and which node is running what | a schedule must fire once for the cluster, not once per node |
> | `hibernate` | the audit log (`pro_audit`), each user's settings, dashboards' saved state, and two schemas the last two scripts added: `pentaho_dilogs` for Pentaho Data Integration logging and `pentaho_operations_mart` | the audit and the Operations Mart must report on the whole cluster |
>
> Everything a user creates lives in these three. What stays on a node is only its configuration files, its caches and its sessions.
>
> **Why it matters:** this is what makes the two nodes interchangeable: either can serve any request, because neither holds anything the other lacks, except a session.

7. Type `exit` to return to your lab machine.

### 3. Pentaho Server on Node 1

> **Note:**
>
> #### Pentaho Server on Node 1
>
> Sign in to `pentaho-node-01` and run every command in this part there. The 11.0 archive ships already set up for a PostgreSQL repository through Tomcat's JNDI data sources, so several of the guide's edits for 10.x shrink to one line.

1. Install Java 21. Pentaho 11 runs on Java 21; the guide's JDK 11 is the 10.x requirement.

   ```bash
   sudo apt update
   sudo apt install -y openjdk-21-jdk
   java -version
   echo 'JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64' | sudo tee -a /etc/environment
   ```

> **Success:** Checkpoint: `java -version` prints `openjdk version "21.` followed by the update number.

<div align="center">
<figure>
<img src="../_assets/images/ha-02-n1-java.png" alt="Terminal on pentaho-node-01: the end of apt install -y openjdk-21-jdk, java -version printing openjdk version 21.0, and JAVA_HOME added to /etc/environment" width="800">
<figcaption>Java 21 on pentaho-node-01</figcaption>
</figure>
</div>

Don't add the guide's second line, `PATH=$PATH:$JAVA_HOME/bin`, to `/etc/environment`: that file doesn't expand variables, so the next sign-in would set `PATH` to that literal text. `java` is already on the path.

2. Create the `pentaho` user and the directory layout (guide section 3.2). `passwd` asks you to choose the user's password, twice.

   ```bash
   sudo useradd -m -d /opt/pentaho -s /bin/bash pentaho
   sudo passwd pentaho
   sudo usermod -aG sudo pentaho
   sudo mkdir -p /opt/pentaho/server /opt/pentaho/.pentaho /opt/pentaho/software/server /opt/pentaho/software/db_drivers
   sudo cp ~/pentaho-server-ee-11.0.0.3-312.zip /opt/pentaho/software/server/
   sudo chown -R pentaho:pentaho /opt/pentaho
   ```

<div align="center">
<figure>
<img src="../_assets/images/ha-02-n1-user.png" alt="Terminal on pentaho-node-01: useradd, passwd asking for the new password twice, usermod, mkdir and cp, then ls -la /opt/pentaho owned by pentaho with .pentaho, server and software" width="800">
<figcaption>The pentaho user, with /opt/pentaho as its home</figcaption>
</figure>
</div>

3. Switch to the `pentaho` user and extract the archive with `jar`, as the guide does (section 3.3); the guide's `-xvf` also lists every file, which takes far longer. `jar` doesn't keep file permissions, so make the scripts executable afterward.

   ```bash
   sudo su - pentaho
   cd /opt/pentaho/server
   jar -xf /opt/pentaho/software/server/pentaho-server-ee-11.0.0.3-312.zip
   find /opt/pentaho/server -iname "*.sh" -exec bash -c 'chmod +x "$0"' {} \;
   ls /opt/pentaho/server
   ```

> **Success:** Checkpoint: after a few seconds, `/opt/pentaho/server` holds `jdbc-distribution`, `license-installer` and `pentaho-server`, and your prompt reads `pentaho@pentaho-node-01`. Stay signed in as `pentaho` for steps 4 to 8: the server's files belong to that user.

<div align="center">
<figure>
<img src="../_assets/images/ha-02-n1-jar.png" alt="Terminal: sudo su - pentaho changes the prompt to pentaho@pentaho-node-01; jar -xf extracts the archive, chmod makes the scripts executable, and ls lists jdbc-distribution, license-installer and pentaho-server" width="800">
<figcaption>The server unpacked, as the pentaho user</figcaption>
</figure>
</div>

The guide's section 3.4 downloads a newer PostgreSQL driver. It is optional on 11.0: the archive already ships `tomcat/lib/postgresql-42.5.6.jar`.

4. Point the server's data sources at `db-01` (guide section 3.5). The archive's `context.xml` defines every repository resource against `localhost:5432`, with the users and the password the scripts created, so changing the address is enough. Keep the file instead of replacing it as the guide does: it also defines `jdbc/PDI_Operations_Mart`, `jdbc/pentaho_operations_mart` and `jdbc/live_logging_info`.

   ```bash
   cd /opt/pentaho/server/pentaho-server
   sed -i 's#localhost:5432#10.0.1.30:5432#g' tomcat/webapps/pentaho/META-INF/context.xml
   grep -c "10.0.1.30:5432" tomcat/webapps/pentaho/META-INF/context.xml
   ```

> **Success:** Checkpoint: `7`, one line for each resource that uses the repository:
>
> | Resource                       | Database                                   | User           |
> | ------------------------------ | ------------------------------------------ | -------------- |
> | `jdbc/Hibernate`               | `hibernate`                                | `hibuser`      |
> | `jdbc/Audit`                   | `hibernate`                                | `hibuser`      |
> | `jdbc/Quartz`                  | `quartz`                                   | `pentaho_user` |
> | `jdbc/PDI_Operations_Mart`     | `hibernate`                                | `hibuser`      |
> | `jdbc/pentaho_operations_mart` | `hibernate`                                | `hibuser`      |
> | `jdbc/live_logging_info`       | `hibernate`, schema `pentaho_dilogs`       | `hibuser`      |
> | `jdbc/jackrabbit`              | `jackrabbit`                               | `jcr_user`     |

<div align="center">
<figure>
<img src="../_assets/images/ha-02-n1-context.png" alt="Terminal as pentaho on pentaho-node-01: sed points context.xml at 10.0.1.30:5432, and grep -c counts 7 lines" width="800">
<figcaption>context.xml now points at db-01</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### The connections live in Tomcat, under names
>
> `context.xml` declares each database connection once, as a JNDI resource: a name such as `jdbc/Hibernate`, with the driver, the address, the user and a connection pool. The Pentaho Server never holds an address itself. Hibernate, Quartz and Jackrabbit each look their connection up by name, `java:comp/env/jdbc/...`, which you will see again in `repository.xml` and the Hibernate settings.
>
> **Why it matters:** moving the repository is one edit in one file, and each node keeps a pool of open connections instead of connecting for every request. It is also why `context.xml` must be the same on both nodes: a node pointed at another database would run a cluster of its own.

5. Give this node its Jackrabbit cluster ID (guide sections 3.6 and 3.7). In 11.0, `repository.xml` already uses the PostgreSQL blocks and already has an active cluster journal, `<Cluster id="node1">`, which reaches the database through `jdbc/jackrabbit`. Only the ID changes.

   ```bash
   sed -i 's#<Cluster id="node1">#<Cluster id="NODE_1">#' pentaho-solutions/system/jackrabbit/repository.xml
   grep -A8 "<Cluster" pentaho-solutions/system/jackrabbit/repository.xml
   ```

> **Success:** Checkpoint: `<Cluster id="NODE_1">`, then a `DatabaseJournal` with `url` `java:comp/env/jdbc/jackrabbit`, `schema` `postgresql` and `schemaObjectPrefix` `cl_j_`.

<div align="center">
<figure>
<img src="../_assets/images/ha-02-n1-cluster-id.png" alt="Terminal as pentaho: sed sets the cluster ID, and grep shows Cluster id=NODE_1 with a DatabaseJournal whose url is java:comp/env/jdbc/jackrabbit, schema postgresql and schemaObjectPrefix cl_j_" width="800">
<figcaption>The journal's cluster ID: NODE_1</figcaption>
</figure>
</div>

6. Switch Spring Security's Hibernate settings to PostgreSQL (guide section 3.8). The archive keeps a PostgreSQL copy of the file under `dialects`:

   ```bash
   cp pentaho-solutions/system/dialects/postgresql/applicationContext-spring-security-hibernate.properties pentaho-solutions/system/
   cat pentaho-solutions/system/applicationContext-spring-security-hibernate.properties
   ```

> **Success:** Checkpoint: `jdbc.driver=org.postgresql.Driver`, `jdbc.url=java:comp/env/jdbc/Hibernate` and `hibernate.dialect=org.hibernate.dialect.PostgreSQLDialect`.

<div align="center">
<figure>
<img src="../_assets/images/ha-02-n1-hibernate.png" alt="Terminal as pentaho: the PostgreSQL copy of applicationContext-spring-security-hibernate.properties, with jdbc.driver=org.postgresql.Driver, jdbc.url=java:comp/env/jdbc/Hibernate and hibernate.dialect=org.hibernate.dialect.PostgreSQLDialect" width="800">
<figcaption>Spring Security's Hibernate settings for PostgreSQL</figcaption>
</figure>
</div>

`hibernate-settings.xml` already names `system/hibernate/postgresql.hibernate.cfg.xml`, and that file takes its connection from `jdbc/Hibernate`, so the guide's edit of `connection.url` has no counterpart in 11.0.

7. Open `pentaho-solutions/system/scheduler-plugin/quartz/quartz.properties` in `nano` and make Quartz clustered (guide section 3.9). Change the first two values, add the third line under `isClustered`, and keep the rest. `Ctrl+W` searches for a property:

| Property                                     | 11.0 archive                                     | Set to      |
| -------------------------------------------- | ------------------------------------------------ | ----------- |
| `org.quartz.scheduler.instanceId`            | `1`                                              | **`AUTO`**  |
| `org.quartz.jobStore.isClustered`            | `false`                                          | **`true`**  |
| `org.quartz.jobStore.clusterCheckinInterval` | not in the file                                  | **`20000`** |
| `org.quartz.jobStore.driverDelegateClass`    | `org.quartz.impl.jdbcjobstore.PostgreSQLDelegate` | keep        |
| `org.quartz.dataSource.myDS.jndiURL`         | `Quartz`                                         | keep        |
| `org.quartz.jobStore.tablePrefix`            | `QRTZ6_`                                         | keep        |
| `org.quartz.jobStore.misfireThreshold`       | `60000`                                          | keep        |

Keep `QRTZ6_`: the guide's `QRTZ5_` is the 10.x prefix, which the 11.0 file still shows in a comment. `create_quartz_postgresql.sql` created `QRTZ6_` tables.

<div align="center">
<figure>
<img src="../_assets/images/ha-02-n1-quartz.png" alt="nano showing quartz.properties: org.quartz.jobStore.tablePrefix = QRTZ6_, org.quartz.jobStore.isClustered = true and the added org.quartz.jobStore.clusterCheckinInterval = 20000" width="800">
<figcaption>quartz.properties: clustered, checking in every 20 seconds</figcaption>
</figure>
</div>

8. Set the server's own address to the VIP (guide section 3.10), turn the Data Source Wizard's domain cache off (section 3.11), and raise the initial heap to the guide's 4 GB (section 3.13). In 11.0 the heap is set in `start-pentaho.sh`, as `-Xms2048m -Xmx6144m`; there is no `tomcat/scripts/ctl.sh`.

   ```bash
   sed -i 's#^fully-qualified-server-url=.*#fully-qualified-server-url=http://10.0.1.100:80/pentaho#' pentaho-solutions/system/server.properties
   sed -i 's/^# enableDomainIdCache = false/enableDomainIdCache = false/' pentaho-solutions/system/system.properties
   sed -i 's/-Xms2048m -Xmx6144m/-Xms4096m -Xmx6144m/' start-pentaho.sh
   grep -h -E "^fully-qualified-server-url|^enableDomainIdCache|-Xms" pentaho-solutions/system/server.properties pentaho-solutions/system/system.properties start-pentaho.sh
   grep -E "^org.quartz.(scheduler.instanceId|jobStore.isClustered|jobStore.clusterCheckinInterval)" pentaho-solutions/system/scheduler-plugin/quartz/quartz.properties
   ```

> **Success:** Checkpoint: `fully-qualified-server-url=http://10.0.1.100:80/pentaho`, `enableDomainIdCache = false`, and a `CATALINA_OPTS` line that starts `-Xms4096m -Xmx6144m`. The last command shows your Quartz edits: `instanceId = AUTO`, `isClustered = true` and `clusterCheckinInterval = 20000`.

<div align="center">
<figure>
<img src="../_assets/images/ha-02-n1-settings.png" alt="Terminal as pentaho: fully-qualified-server-url=http://10.0.1.100:80/pentaho, enableDomainIdCache = false, a CATALINA_OPTS line starting -Xms4096m -Xmx6144m, then instanceId = AUTO, isClustered = true and clusterCheckinInterval = 20000" width="800">
<figcaption>The VIP as the server's address, and the Quartz edits</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### The server names itself with the VIP
>
> The server writes `fully-qualified-server-url` into every link it hands out: redirects after sign-in, links in scheduled emails, the addresses the client tools are given. With the VIP there, every one of them leads back through the balancers. With a node's own address, a user who followed such a link would be talking to that node directly, outside HAProxy, and lose the node's failover. The Data Source Wizard's domain cache is turned off for the same reason: each node would keep its own copy, and a data source changed through one node would stay stale on the other.
>
> **Why it matters:** both nodes carry the same URL, the VIP, because to a user the cluster is one server.

9. Type `exit` to leave the `pentaho` user. Then install the license (guide section 3.12). The lab put this machine's license file in your home folder; on a real node you run `license-installer/install_license.sh` with your license. The server looks for it in its user's `~/.pentaho` folder:

   ```bash
   exit
   sudo install -o pentaho -g pentaho -m 600 ~/elmLicInfo.plt /opt/pentaho/.pentaho/.elmLicInfo.plt
   echo 'PENTAHO_LICENSE_INFORMATION_PATH=/opt/pentaho/.pentaho/.elmLicInfo.plt' | sudo tee -a /etc/environment
   ```

<div align="center">
<figure>
<img src="../_assets/images/ha-02-n1-license.png" alt="Terminal: exit returns to labuser@pentaho-node-01; the license file installed as /opt/pentaho/.pentaho/.elmLicInfo.plt, owned by pentaho with mode 600, and its path added to /etc/environment" width="800">
<figcaption>The license, where the server looks for it</figcaption>
</figure>
</div>

> **Warning:** without a license the node starts and serves the User Console, but its log repeats `Unable to record the state of the scheduler due to missing or expired license`, and the scheduler never joins the cluster: test 6 then shows one row, or none.

10. Create the service (guide section 3.14). The unit is the guide's.

    ```bash
    sudo tee /etc/systemd/system/pentaho.service > /dev/null <<'EOF'
    [Unit]
    Description=Pentaho Server (BI Platform)
    Documentation=https://docs.pentaho.com
    After=network.target postgresql.service
    Requires=network.target

    [Service]
    Type=forking
    User=pentaho
    Group=pentaho
    WorkingDirectory=/opt/pentaho/server/pentaho-server
    ExecStart=/opt/pentaho/server/pentaho-server/start-pentaho.sh
    ExecStop=/opt/pentaho/server/pentaho-server/stop-pentaho.sh
    Restart=on-failure
    RestartSec=15
    TimeoutStartSec=180
    TimeoutStopSec=120

    [Install]
    WantedBy=multi-user.target
    EOF
    sudo systemctl daemon-reload
    sudo systemctl enable pentaho
    ```

11. Start the server and follow Tomcat's log until it reports that it has started, then press `Ctrl+C` to stop following. The log belongs to the `pentaho` user, so read it with `sudo`:

    ```bash
    sudo systemctl start pentaho
    sudo tail -f /opt/pentaho/server/pentaho-server/tomcat/logs/catalina.out
    ```

<div align="center">
<figure>
<img src="../_assets/images/ha-02-n1-started.png" alt="Terminal on pentaho-node-01: systemctl start pentaho, then tail -f of catalina.out ending with Starting ProtocolHandler http-nio-8080 and Server startup in [...] milliseconds, stopped with Ctrl+C" width="800">
<figcaption>Node 1 has started</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### Every write goes through the cluster journal
>
> With a `<Cluster>` element, Jackrabbit writes each change to the content repository as a record in a journal: tables with the prefix `cl_j_` in the `jackrabbit` database, shared by both nodes. Each record carries the ID of the node that wrote it. A node regularly reads the records it hasn't seen yet and applies the ones another node wrote, which keeps its caches and search index in step; `cl_j_global_revision` holds the number of the newest record.
>
> **Why it matters:** this is why the ID must differ per node (guide section 3.7). Two nodes with one ID would each take the other's changes for their own and skip them, and serve different content from the same database.

12. Ask the node for its sign-in page:

    ```bash
    curl -Is http://10.0.1.10:8080/pentaho/Login | head -1
    ```

> **Success:** Checkpoint: after 1 to 2 minutes the log shows a line containing `Server startup in`, and `curl` prints a status line with `200`.

<div align="center">
<figure>
<img src="../_assets/images/ha-02-n1-login.png" alt="Terminal on pentaho-node-01: curl -Is of http://10.0.1.10:8080/pentaho/Login prints HTTP/1.1 200" width="800">
<figcaption>Node 1's sign-in page answers</figcaption>
</figure>
</div>

### 4. Pentaho Server on Node 2

> **Note:**
>
> #### Pentaho Server on Node 2
>
> `pentaho-node-02` gets the same configuration, with one difference: its cluster ID. Start it only after node 1 has fully started (guide section 3.14).

1. Sign in to `pentaho-node-02` and repeat steps 1 to 10 of part 3, except step 5, the cluster ID. Don't run the repository scripts again: both nodes share the databases, and the JCR, Quartz and repository scripts start by dropping the databases or tables they create (guide section 3.15).
2. In step 5's place, as the `pentaho` user, give this node the ID `NODE_2`:

    ```bash
    cd /opt/pentaho/server/pentaho-server
    sed -i 's#<Cluster id="node1">#<Cluster id="NODE_2">#' pentaho-solutions/system/jackrabbit/repository.xml
    grep "<Cluster" pentaho-solutions/system/jackrabbit/repository.xml
    ```

> **Success:** Checkpoint: `<Cluster id="NODE_2">`.

<div align="center">
<figure>
<img src="../_assets/images/ha-02-n2-cluster-id.png" alt="Terminal as pentaho on pentaho-node-02: sed sets the cluster ID, and grep shows Cluster id=NODE_2" width="800">
<figcaption>Node 2's own cluster ID: NODE_2</figcaption>
</figure>
</div>

3. Type `exit` to leave the `pentaho` user if you are still signed in as it. Start the server and follow the log until `Server startup in`, then press `Ctrl+C`:

    ```bash
    sudo systemctl start pentaho
    sudo tail -f /opt/pentaho/server/pentaho-server/tomcat/logs/catalina.out
    ```

4. Ask for the sign-in page:

    ```bash
    curl -Is http://10.0.1.11:8080/pentaho/Login | head -1
    ```

> **Success:** Checkpoint: a status line with `200`. On `db-01`, the journal now has a second node reading it: `psql -h localhost -U jcr_user -d jackrabbit -c "SELECT * FROM cl_j_local_revisions;"` (password `password`) lists `NODE_1` and `NODE_2`.

<div align="center">
<figure>
<img src="../_assets/images/ha-02-n2-started.png" alt="Terminal on pentaho-node-02: exit, systemctl start pentaho, the log ending with Server startup in, and curl of http://10.0.1.11:8080/pentaho/Login printing HTTP/1.1 200" width="800">
<figcaption>Node 2 has started</figcaption>
</figure>
</div>

<div align="center">
<figure>
<img src="../_assets/images/ha-02-journal-two.png" alt="Terminal on db-01: cl_j_local_revisions lists NODE_1 and NODE_2, each with the revision it has read up to" width="800">
<figcaption>Two nodes reading one journal</figcaption>
</figure>
</div>

### 5. Load Balancers

> **Note:**
>
> #### Load Balancers
>
> Both balancers run the same HAProxy configuration. Keepalived gives the VIP to `lb-01`, and moves it to `lb-02` when `lb-01` stops sending its VRRP heartbeat. Do each step on `lb-01`, then on `lb-02`: two terminal tabs, one per balancer, make that easy.

1. On `lb-01` and `lb-02`, install HAProxy and Keepalived, and let HAProxy bind to the VIP before it arrives (guide sections 4.1 and 4.2):

   ```bash
   sudo apt update
   sudo apt install -y haproxy keepalived
   echo "net.ipv4.ip_nonlocal_bind = 1" | sudo tee -a /etc/sysctl.conf
   echo "net.ipv4.ip_forward = 1" | sudo tee -a /etc/sysctl.conf
   sudo sysctl -p
   ```

> **Success:** Checkpoint: `sysctl -p` prints `net.ipv4.ip_nonlocal_bind = 1` and `net.ipv4.ip_forward = 1`.

<div align="center">
<figure>
<img src="../_assets/images/ha-02-lb-install.png" alt="Terminal on lb-01: the end of apt install haproxy keepalived, the two settings appended to /etc/sysctl.conf, and sysctl -p printing net.ipv4.ip_nonlocal_bind = 1 and net.ipv4.ip_forward = 1" width="800">
<figcaption>HAProxy and Keepalived on lb-01, ready for the VIP</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### Ready for an address that is not here yet
>
> Only one balancer holds the VIP at a time, yet HAProxy runs on both, so that the standby is already serving when the VIP arrives. `ip_nonlocal_bind` lets a program listen on an address the machine does not have: without it, a configuration that binds `10.0.1.100:80` fails to start on the balancer without the VIP. This guide's HAProxy binds `*:80`, every address, which starts either way; the setting keeps a configuration that names the VIP working too. `ip_forward` lets the machine pass packets on that are not for itself.
>
> **Why it matters:** a failover only has to move one address. Nothing has to start on `lb-02` when it takes over, which is why the VIP answers again within seconds.

2. On both balancers, open `/etc/haproxy/haproxy.cfg` with `sudo nano` and replace its content with this configuration: the guide's (section 4.3), with one change to the health check, explained below. In `nano`, `Alt+T` at the top of the file cuts everything to its end; then paste. The statistics page's password is the lab's `ha-stats`.

   ```text
   global
       log         /dev/log local0
       log         /dev/log local1 notice
       chroot      /var/lib/haproxy
       pidfile     /var/run/haproxy.pid
       maxconn     50000
       user        haproxy
       group       haproxy
       daemon
       stats socket /run/haproxy/admin.sock mode 660 level admin expose-fd listeners
       stats timeout 30s

   defaults
       log         global
       mode        http
       option      httplog
       option      dontlognull
       option      redispatch
       option      forwardfor
       retries     3
       timeout     connect     5s
       timeout     client      300s
       timeout     server      300s
       timeout     check       5s

   listen stats
       bind *:8888
       stats enable
       stats uri     /stats
       stats realm   "Pentaho HA Statistics"
       stats auth    admin:ha-stats
       stats refresh 5s
       stats show-legends
       stats show-node

   frontend pentaho_front
       bind *:80
       default_backend pentaho_back
       capture request header Host len 64

   backend pentaho_back
       balance roundrobin
       cookie JSESSIONID prefix nocache
       option  httpchk
       http-check send meth GET uri /pentaho/Login ver HTTP/1.1 hdr Host pentaho hdr User-Agent HAProxy-health-check
       http-check expect status 200
       server pentaho-node-01 10.0.1.10:8080 check inter 5000 rise 2 fall 3 cookie S1
       server pentaho-node-02 10.0.1.11:8080 check inter 5000 rise 2 fall 3 cookie S2
   ```

> **Warning:** the guide's health check is the single line `option httpchk GET /pentaho/Login`. HAProxy then sends a bare `HTTP/1.0` request with no `User-Agent` header, and Pentaho 11's sign-in page answers such a request with `500`, so HAProxy marks both nodes `DOWN` and the VIP answers `503`. The two lines above send the same `GET` with a `User-Agent`, which Pentaho answers with `200`. Try it from a balancer: `curl -s -o /dev/null -w "%{http_code}\n" -A "" http://10.0.1.10:8080/pentaho/Login` prints `500`; without `-A ""`, curl sends its own `User-Agent` and gets `200`.

<div align="center">
<figure>
<img src="../_assets/images/ha-02-haproxy-cfg.png" alt="nano showing the end of haproxy.cfg on lb-01: frontend pentaho_front binding *:80, and backend pentaho_back with balance roundrobin, cookie JSESSIONID prefix nocache, option httpchk, the http-check send line with a User-Agent, http-check expect status 200, and the two servers with cookies S1 and S2" width="800">
<figcaption>The front end and the back end, with the corrected health check</figcaption>
</figure>
</div>

3. On both balancers, check the configuration and restart HAProxy:

   ```bash
   sudo haproxy -f /etc/haproxy/haproxy.cfg -c
   sudo systemctl restart haproxy
   ```

> **Success:** Checkpoint: `Configuration file is valid`.

<div align="center">
<figure>
<img src="../_assets/images/ha-02-haproxy-check.png" alt="Terminal on lb-01: haproxy -c prints Configuration file is valid, HAProxy restarts, and systemctl is-active says active" width="800">
<figcaption>A valid configuration, and HAProxy running</figcaption>
</figure>
</div>

4. On each balancer, create `/etc/keepalived/keepalived.conf` with `sudo nano` (guide sections 4.4 and 4.5). The interface is `eth0`, the lab host's only network interface; on your own servers, `ip addr show` lists theirs (the guide's example is `ens3`). The two files differ in three values:

| Setting     | `lb-01`      | `lb-02`     |
| ----------- | ------------ | ----------- |
| `router_id` | `LB_PRIMARY` | `LB_BACKUP` |
| `state`     | `MASTER`     | `BACKUP`    |
| `priority`  | `110`        | `100`       |

The file for `lb-01`; on `lb-02`, change the three values above. `havrrp01` is the lab's VRRP key, the same on both; VRRP uses only its first 8 characters.

   ```text
   global_defs {
       router_id         LB_PRIMARY
       enable_script_security
       script_user       root
   }

   vrrp_script chk_haproxy {
       script   "/usr/bin/killall -0 haproxy"
       interval 2
       weight   2
       fall     3
       rise     2
   }

   vrrp_instance VI_1 {
       state             MASTER
       interface         eth0
       virtual_router_id 51
       priority          110
       advert_int        1
       authentication {
           auth_type PASS
           auth_pass havrrp01
       }
       virtual_ipaddress {
           10.0.1.100/24
       }
       track_script {
           chk_haproxy
       }
   }
   ```

<div align="center">
<figure>
<img src="../_assets/images/ha-02-keepalived.png" alt="nano showing keepalived.conf on lb-01: vrrp_instance VI_1 with state MASTER, interface eth0, virtual_router_id 51, priority 110, advert_int 1, auth_pass havrrp01, virtual_ipaddress 10.0.1.100/24 and track_script chk_haproxy" width="800">
<figcaption>lb-01's VRRP instance: MASTER, priority 110, the VIP on eth0</figcaption>
</figure>
</div>

5. On both balancers, start Keepalived. Then, on each, look for the VIP:

   ```bash
   sudo systemctl enable keepalived
   sudo systemctl start keepalived
   ip addr show eth0
   ```

> **Success:** Checkpoint: on `lb-01`, the interface has a second address, `inet 10.0.1.100/24`. On `lb-02`, `ip addr show eth0` shows no such address.

<div align="center">
<figure>
<img src="../_assets/images/ha-02-vip.png" alt="Terminals on lb-01 and lb-02: on lb-01 eth0 has 10.0.1.20/24 and a second address, inet 10.0.1.100/24 scope global secondary; on lb-02 eth0 has only 10.0.1.21/24" width="800">
<figcaption>The VIP on lb-01, not on lb-02</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### VRRP: one advertisement a second
>
> The two Keepalived processes form one virtual router, number `51` (`virtual_router_id`), sharing the key `havrrp01`. The one with the higher priority is the master: it holds the VIP and sends a VRRP advertisement, IP protocol 112, to the multicast address `224.0.0.18` every `advert_int`, one second. The backup only listens. When three advertisements in a row fail to arrive, the backup declares the master dead, adds the VIP to its own interface, and sends a gratuitous ARP: a broadcast telling every machine on the network that `10.0.1.100` is now at its MAC address, so they send to it at once. When `lb-01` comes back with a higher priority, it takes the VIP back the same way.
>
> **Why it matters:** clients never change the address they use. A failover is a few seconds without answers, after which the same address answers from the other balancer. Watch it happen in test 4: `sudo journalctl -u keepalived -f` on `lb-02` shows `Entering MASTER STATE`.

### 6. Verify the Cluster

> **Note:**
>
> #### Verify the Cluster
>
> These are the guide's tests (section 5.2). Run the `curl` commands on your lab machine, which is on the same network, and each `systemctl` command on the host it names.

1. Test 1: ask for the sign-in page through the VIP, and from each node directly. Then open `http://10.0.1.100:8888/stats` in your lab machine's browser and sign in as `admin` with `ha-stats`.

   ```bash
   curl -Is http://10.0.1.100/pentaho/Login | head -1
   curl -Is http://10.0.1.10:8080/pentaho/Login | head -1
   curl -Is http://10.0.1.11:8080/pentaho/Login | head -1
   ```

<div align="center">
<figure>
<img src="../_assets/images/ha-02-test1.png" alt="Terminal on the lab machine: three status lines, HTTP/1.1 200 OK through the VIP and HTTP/1.1 200 from each node" width="800">
<figcaption>The VIP and both nodes answer</figcaption>
</figure>
</div>

> **Success:** Checkpoint: three status lines with `200`, and the statistics page shows `pentaho-node-01` and `pentaho-node-02` up (green) in `pentaho_back`, with `L7OK/200` in their **LastChk** column.

<div align="center">
<figure>
<img src="../_assets/images/ha-02-stats.png" alt="HAProxy's statistics page at http://10.0.1.100:8888/stats: the pentaho_back backend with pentaho-node-01 and pentaho-node-02 both UP in green, LastChk L7OK/200" width="800">
<figcaption>Both nodes UP in pentaho_back</figcaption>
</figure>
</div>

2. Test 2: send five requests with one cookie jar, then read the session cookie HAProxy returned:

   ```bash
   rm -f /tmp/cookies.txt
   for i in 1 2 3 4 5; do
     curl -s -c /tmp/cookies.txt -b /tmp/cookies.txt http://10.0.1.100/pentaho/Login -o /dev/null -w "Request $i: %{http_code}\n"
   done
   grep JSESSIONID /tmp/cookies.txt
   ```

<div align="center">
<figure>
<img src="../_assets/images/ha-02-test2.png" alt="Terminal on the lab machine: Request 1 to Request 5 all 200, then the cookie jar's JSESSIONID line, its value starting with S1~ or S2~" width="800">
<figcaption>Five requests, one session, pinned to one node</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### HAProxy pins each session by prefixing Pentaho's own cookie
>
> `cookie JSESSIONID prefix nocache` adds no cookie of HAProxy's own. When Tomcat sets `JSESSIONID`, HAProxy puts the server's `cookie` value, `S1` or `S2`, and a `~` in front of it on the way out. On the way in, it reads the prefix, sends the request to that server, and strips the prefix, so Tomcat sees the session ID it issued. `nocache` asks caches between the client and HAProxy not to store a response that sets the cookie.
>
> **Why it matters:** Pentaho doesn't copy sessions between nodes (guide section 1.2), so every request of a session must reach the node that holds it. When that node fails, `option redispatch` sends the request to the other one, where the user signs in again.

<div align="center">
<figure>
<img src="../_assets/images/ha-sticky-session.png" alt="A sequence across Browser, HAProxy, pentaho-node-01 and pentaho-node-02. The first request has no cookie; roundrobin picks node 1, Tomcat sets JSESSIONID, and HAProxy adds S1~ on the way out. The next request carries S1~ and the session ID; HAProxy strips S1~ and sends it to node 1. After systemctl stop pentaho on node 1, a request with S1~ goes to node 2 through option redispatch; node 2 has no such session, the user signs in again, and the cookie becomes S2~ with a new ID." width="800">
<figcaption>Sticky sessions through the JSESSIONID prefix, and what happens when node 1 stops</figcaption>
</figure>
</div>

Read the diagram from the top. Steps 1 to 4 are the first request: HAProxy picks a node, here node 1, and adds `S1~` to the session ID Tomcat issued. Steps 5 to 7 are every later request of that session, which HAProxy sends to node 1 with the prefix stripped. In steps 8 to 12, node 1 has stopped as in test 3: the cookie still says `S1`, so `option redispatch` sends the request to node 2, which holds no copy of the session, and the user signs in again under a new `S2~` cookie.

3. Test 3: stop the node your cookie names: on `pentaho-node-01` for `S1~`, on `pentaho-node-02` for `S2~`. Wait 20 seconds, for HAProxy's three failed checks, then, on your lab machine, ask through the VIP again with the same cookie jar:

   ```bash
   sudo systemctl stop pentaho
   ```

   ```bash
   curl -s -c /tmp/cookies.txt -b /tmp/cookies.txt http://10.0.1.100/pentaho/Login -o /dev/null -w "%{http_code}\n"
   grep JSESSIONID /tmp/cookies.txt
   ```

> **Success:** Checkpoint: test 2 printed `Request 1: 200` to `Request 5: 200`, and the cookie's value began with `S1~` or `S2~`. With that node stopped, the VIP still answers `200`, and the cookie now begins with the other node's prefix: `option redispatch` moved the session.

<div align="center">
<figure>
<img src="../_assets/images/ha-02-test3.png" alt="Terminals: on the node the cookie named, systemctl stop pentaho; on the lab machine, the same cookie jar gets 200 through the VIP, and the JSESSIONID value now starts with the other node's prefix" width="800">
<figcaption>One node stopped: the session moves to the other</figcaption>
</figure>
</div>

4. On the node you stopped, start the server again: `sudo systemctl start pentaho`.

> **Warning:** with the guide's Keepalived values, stopping only HAProxy on `lb-01` does not move the VIP (the guide's test 4 expects that it does). The check adds its `weight` of 2 while HAProxy runs: `lb-01` has 112 and `lb-02` 102. When HAProxy stops on `lb-01`, it drops to 110, still above 102, so it keeps the VIP. The next test stops all of `lb-01`'s VRRP instead.

<div align="center">
<figure>
<img src="../_assets/images/keepalived-failover.png" alt="Three states of the balancer pair. Both running: lb-01 has 110 + 2 = 112 and holds VIP 10.0.1.100, lb-02 has 100 + 2 = 102 and stands by. HAProxy stopped on lb-01: it drops to 110, still above 102, and keeps the VIP. Keepalived stopped on lb-01: it sends no VRRP heartbeat, so lb-02, at 102, takes the VIP. Underneath, vrrp_script chk_haproxy runs killall -0 haproxy every 2 seconds and adds its weight of 2 while it succeeds." width="800">
<figcaption>Why stopping HAProxy keeps the VIP on lb-01, and stopping Keepalived moves it</figcaption>
</figure>
</div>

Read the diagram from left to right. The teal box is the balancer that holds the VIP, and the pill between the two boxes compares their priorities. Stopping HAProxy on `lb-01`, in the middle column, only removes the 2 that `chk_haproxy` adds, so `lb-01` keeps the VIP. Stopping Keepalived, in the right column, takes `lb-01` out of VRRP altogether, which is what test 4 does; when you start it again in step 6, `lb-01` is back at 112 and takes the VIP back.

5. Test 4: on `lb-01`, stop Keepalived. Then, on `lb-02`, look for the VIP, and ask for the sign-in page through it from your lab machine:

   ```bash
   sudo systemctl stop keepalived
   ```

   ```bash
   ip addr show eth0
   ```

   ```bash
   curl -Is http://10.0.1.100/pentaho/Login | head -1
   ```

> **Success:** Checkpoint: within a few seconds, `lb-02` holds `inet 10.0.1.100/24`, and the VIP answers with `200`.

<div align="center">
<figure>
<img src="../_assets/images/ha-02-test4.png" alt="Terminals: on lb-01, systemctl stop keepalived; on lb-02, eth0 now has inet 10.0.1.100/24, and Keepalived's log says (VI_1) Entering MASTER STATE; on the lab machine the VIP still answers HTTP/1.1 200 OK" width="800">
<figcaption>lb-01 out of VRRP: lb-02 takes the VIP</figcaption>
</figure>
</div>

6. On `lb-01`, start Keepalived again: `sudo systemctl start keepalived`. With the higher priority, `lb-01` takes the VIP back.
7. Test 5: in your lab machine's browser, open `http://10.0.1.10:8080/pentaho` (node 1, not the VIP) and sign in as `admin` with `password`. Select **Browse Files**, select the **Public** folder, and under **Folder Actions** select **New Folder...**. Set **Name** to `ha-test` and select **OK**.

<div align="center">
<figure>
<img src="../_assets/images/ha-02-new-folder.png" alt="The User Console on node 1, http://10.0.1.10:8080/pentaho, in Browse Files with Public selected: the New Folder dialog, Name ha-test" width="800">
<figcaption>Node 1: a new folder, ha-test, in Public</figcaption>
</figure>
</div>

8. Open `http://10.0.1.11:8080/pentaho` (node 2), sign in, and select **Browse Files**. In the **Folders** tree, select the arrow beside **Public** to expand it: the **Files** pane lists only files, and a folder appears in the tree.

> **Success:** Checkpoint: under **Public**, node 2's tree lists `ha-test`, which node 1 created: the journal carried it across. Each node is its own browser session, signed in separately: sessions are not shared.

<div align="center">
<figure>
<img src="../_assets/images/ha-02-node2-folder.png" alt="The User Console on node 2, http://10.0.1.11:8080/pentaho, Browse Files with Public selected: the folder ha-test is listed" width="800">
<figcaption>Node 2 lists the folder node 1 created</figcaption>
</figure>
</div>

9. Test 6: on `db-01`, read the scheduler's cluster state. Enter `password` when `psql` asks.

   ```bash
   psql -h localhost -U pentaho_user -d quartz -c "SELECT instance_name, last_checkin_time, checkin_interval FROM qrtz6_scheduler_state;"
   ```

> **Under the hood:**
>
> #### Quartz shares out triggers through row locks in the database
>
> A clustered Quartz node writes a check-in row to `qrtz6_scheduler_state` every `clusterCheckinInterval`, 20 seconds. To fire a trigger, a node first takes the row `TRIGGER_ACCESS` in `qrtz6_locks` with `SELECT ... FOR UPDATE`, so only one node at a time acquires triggers, and each trigger fires on one node. When a node misses its check-ins, another node recovers the jobs it was running.
>
> **Why it matters:** a schedule fires once for the whole cluster, not once per node. And the check-in times are compared across nodes, which is why every clock must be synchronized.

<div align="center">
<figure>
<img src="../_assets/images/ha-shared-state.png" alt="pentaho-node-01 with Cluster id NODE_1 and pentaho-node-02 with NODE_2, both with Quartz instanceId AUTO, reach db-01 10.0.1.30 on 5432; a red box between them says sessions are not shared. In db-01: the jackrabbit cluster journal in the cl_j_ tables, each record written by NODE_1 or NODE_2, and cl_j_global_revision; quartz with a qrtz6_scheduler_state check-in row per node every 20000 ms, and the TRIGGER_ACCESS lock in qrtz6_locks; and hibernate, one copy for both nodes." width="800">
<figcaption>What the two nodes share through db-01, and what they don't</figcaption>
</figure>
</div>

Read the diagram from the top down. Both nodes use every database on `db-01`, so the arrows end on its panel rather than on one table. On the left, the Jackrabbit journal records which node wrote each change, which is why the IDs `NODE_1` and `NODE_2` of parts 3 and 4 must differ; on the right, the check-in rows are what this test's query reads, and the `TRIGGER_ACCESS` lock is what makes a trigger fire on one node. Sessions, in the red box, are not shared at all: each stays on the node that created it, which is why HAProxy pins it there.

10. Run the query again after 20 seconds. Then see the journal from the database side: how many records each node wrote, and how far each has read.

    ```bash
    psql -h localhost -U jcr_user -d jackrabbit -c "SELECT journal_id, count(*) FROM cl_j_journal GROUP BY 1;" -c "SELECT * FROM cl_j_local_revisions;"
    ```

> **Success:** Checkpoint: 2 rows in `qrtz6_scheduler_state`, one per node. Each `instance_name` starts with the node's host name, `pentaho-node-01` or `pentaho-node-02`, followed by digits, because `instanceId` is `AUTO`; `checkin_interval` is `20000`, and the second query shows a larger `last_checkin_time` for both. The journal shows records from both `NODE_1` and `NODE_2`, and both nodes at the same revision.

<div align="center">
<figure>
<img src="../_assets/images/ha-02-test6.png" alt="Terminal on db-01: qrtz6_scheduler_state has two rows, instance names starting pentaho-node-01 and pentaho-node-02, checkin_interval 20000; the journal counts records from NODE_1 and NODE_2, and both nodes have read up to the same revision" width="800">
<figcaption>Both schedulers check in; both nodes are at the same journal revision</figcaption>
</figure>
</div>

::::

## Troubleshooting <!-- no-step -->

<details>
<summary>The VIP answers 503, and the statistics page shows both nodes DOWN</summary>

Look at **LastChk** on the statistics page. `L7STS/500` means the health check is the guide's one-line `option httpchk GET /pentaho/Login`: Pentaho 11 answers a request without a `User-Agent` with `500`. Use the two `http-check` lines of part 5, step 2, on both balancers, and restart HAProxy. `L7TOUT` means the node is still starting: wait for `Server startup in` in its `catalina.out`.

</details>

<details>
<summary>A node fails to start with repository or connection errors</summary>

From the node, test the database: `psql -h 10.0.1.30 -U hibuser -d hibernate -c "SELECT 1;"` (install `postgresql-client-17` first). If it fails, check the `host` lines in `db-01`'s `pg_hba.conf` and `listen_addresses` in `postgresql.conf`, and that `context.xml` has `10.0.1.30:5432` (guide section 8.4).

</details>

<details>
<summary>The node's log repeats "missing or expired license"</summary>

The server found no license. Check that `/opt/pentaho/.pentaho/.elmLicInfo.plt` exists and belongs to `pentaho` (part 3, step 9), then `sudo systemctl restart pentaho`. No `~/elmLicInfo.plt` on the node? Your lab machine has no license file; see **Set up the lab** in [Before You Start](../00-before-you-start/guide.md).

</details>

<details>
<summary>Users lose their session between requests</summary>

Check that `cookie JSESSIONID prefix nocache` is in the `backend` section of `haproxy.cfg` on both balancers, that the statistics page shows both nodes up, and that `fully-qualified-server-url` is the VIP, not a node address.

</details>

<details>
<summary>Content created on one node doesn't appear on the other</summary>

Check the cluster IDs: `grep "<Cluster" pentaho-solutions/system/jackrabbit/repository.xml` must show `NODE_1` on node 1 and `NODE_2` on node 2. Then restart node 2: at start, a node replays the journal records it hasn't seen.

</details>

<details>
<summary>Scheduled jobs run on both nodes</summary>

`quartz.properties` must have `isClustered = true` and `instanceId = AUTO` on both nodes, and `qrtz6_scheduler_state` must show two rows. Restart node 1, then node 2.

</details>

<details>
<summary>No balancer holds the VIP</summary>

`virtual_router_id` and `auth_pass` must match on both balancers, the `interface` must be `eth0`, and IP protocol 112 must pass between them. Read Keepalived's log: `sudo journalctl -u keepalived -n 50`.

</details>

<details>
<summary>A host is in a mess</summary>

Put it back to empty from your lab machine with `sudo bash setup-ha-lab.sh --reset <host>` (see [Before You Start](../00-before-you-start/guide.md)), and repeat the parts that run on it. Resetting `db-01` empties the repository: run part 2 again, then restart both nodes.

</details>

## Lab Files

Click a file to download. It saves to your **Downloads** folder.

The installation guide this workshop follows, with the full reference topology, configurations and operations commands. It was written for Pentaho 10.x: the steps above give the 11.0 values where they differ, and its health check and `ens3` interface are corrected in part 5.

[Pentaho-HA-Installation-Guide.md](./files/ha-install/Pentaho-HA-Installation-Guide.md)

A map of the guide by role: `make help` lists which section each target covers. Each script installs its role's packages, where it has any, and prints the guide's steps for that role. `node-setup.sh` installs `openjdk-11-jdk`, the 10.x Java; this workshop installs Java 21 instead.

[Makefile](./files/ha-install/Makefile)

[db-setup.sh](./files/ha-install/scripts/db-setup.sh)

[node-setup.sh](./files/ha-install/scripts/node-setup.sh)

[lb-setup.sh](./files/ha-install/scripts/lb-setup.sh)

[verify.sh](./files/ha-install/scripts/verify.sh)

### Solution <!-- no-step -->

The installation guide is the reference solution: its sections 2 to 5 build the cluster this workshop describes, with the 11.0 differences given in the steps above.
