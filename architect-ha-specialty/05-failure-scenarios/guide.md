# Failure Scenarios

> **Warning:**
>
> #### Workshop - Failure Scenarios
>
> Part 6 of [Deploy Pentaho in HA](../02-ha-deploy/guide.md) proved the failovers the installation guide tests. This workshop breaks the cluster in six more ways, one at a time, and shows what a user sees, what the cluster does about it, and how it recovers. Each part ends with the cluster back to normal, so you can do them in any order.
>
> **What you'll do**
>
> * Stop a node, change the repository without it, and watch it catch up when it starts
> * Crash the node that runs a schedule, and see the other node take the schedule over
> * Stop both nodes, and read what the balancer answers
> * Stop the repository database, and see what still works without it
> * Cut the heartbeat between the balancers, so both hold the VIP
> * Stop a Carte slave, and run the cluster with a static and a dynamic schema
>
> **Prerequisites:**
>
> * [Deploy Pentaho in HA](../02-ha-deploy/guide.md) and [Pentaho Carte Cluster](../03-carte-cluster/guide.md), finished, with every test passing
>
> **Estimated time:** 60 minutes

Every step names the host it runs on, as in the earlier workshops. A code block that starts with `ssh` runs from the lab machine. A Pentaho node takes about 80 seconds to start: where a step starts one, its checkpoint says how to tell when it is ready.

<div align="center">
<figure>
<img src="../_assets/images/ha-failure-map.png" alt="The lab's topology: clients reach the VIP 10.0.1.100, held by lb-01 with lb-02 standing by; the balancers send requests to pentaho-node-01 and pentaho-node-02, which share db-01; Kitchen on the lab machine runs jobs on carte-master with carte-slave-01 and carte-slave-02. Six numbered markers show where each part breaks it: 1 node 2 stopped, 2 the node that runs a schedule crashes, 3 both nodes stopped, 4 db-01 stopped, 5 the heartbeat between lb-01 and lb-02 blocked, 6 carte-slave-02 stopped" width="800">
<figcaption>Where each part of this workshop breaks the cluster</figcaption>
</figure>
</div>

Read the diagram from the clients down. The numbers are the parts of this workshop. Parts 1 to 3 take away Pentaho nodes, part 4 the database both nodes share, part 5 the link between the balancers, and part 6 a server of the Carte cluster, which has nothing to do with the other five.

:::: tabs

### 1. A Node Rejoins

> **Note:**
>
> #### A Node Rejoins
>
> A node that is down misses every change the other node makes to the repository. This part shows how it catches up when it starts: from the cluster journal on `db-01`, not from the other node.

1. On `pentaho-node-02`, stop Pentaho:

   ```bash
   sudo systemctl stop pentaho
   ```

2. From your lab machine, create a folder in **Public** through node 1, with the repository's REST API:

   ```bash
   curl -s -o /dev/null -w "%{http_code}\n" -u admin:password -X PUT http://10.0.1.10:8080/pentaho/api/repo/dirs/:public:ha-while-node2-down
   ```

> **Success:** Checkpoint: `200`. Node 1 wrote the folder to the repository, and a record of the change to the journal.

3. On `db-01`, compare the journal's latest revision with how far each node has read it. Enter `password` each time `psql` asks.

   ```bash
   psql -h localhost -U jcr_user -d jackrabbit -c "SELECT * FROM cl_j_global_revision;" -c "SELECT * FROM cl_j_local_revisions;"
   ```

> **Success:** Checkpoint: `NODE_1` is at the global revision, and `NODE_2` is behind it: it has not read the record of your folder.

<div align="center">
<figure>
<img src="../_assets/images/ha-05-rejoin-behind.png" alt="Terminal with prompts on pentaho-node-02, the lab machine and db-01: systemctl stop pentaho, the PUT through node 1 answers 200, and cl_j_global_revision is 4667 while cl_j_local_revisions has NODE_1 at 4667 and NODE_2 at 4666" width="800">
<figcaption>Node 2 is down, and behind the journal</figcaption>
</figure>
</div>

4. On `pentaho-node-02`, start Pentaho again, and follow its log until it has started. Stop following with `Ctrl+C`.

   ```bash
   sudo systemctl start pentaho
   sudo tail -f /opt/pentaho/server/pentaho-server/tomcat/logs/catalina.out
   ```

> **Success:** Checkpoint: after about 80 seconds, a line containing `Server startup in`.

5. From your lab machine, list **Public** through node 2:

   ```bash
   curl -s -u admin:password http://10.0.1.11:8080/pentaho/api/repo/files/:public/children | grep -o "<name>[^<]*</name>"
   ```

6. On `db-01`, run the query of step 3 again.

> **Success:** Checkpoint: node 2 lists `ha-while-node2-down`, the folder created while it was down, and `NODE_2` is at the global revision again, with `NODE_1`.

<div align="center">
<figure>
<img src="../_assets/images/ha-05-rejoin-caught-up.png" alt="Terminal: on pentaho-node-02, systemctl start pentaho and the log line Server startup in [68722] milliseconds; on the lab machine, node 2 lists ha-test, ha-while-node2-down, pentaho-operations-mart and Steel Wheels in Public; on db-01, the global revision 4678 and both NODE_1 and NODE_2 at 4678" width="800">
<figcaption>Node 2 started, read the journal, and caught up</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### A node replays the journal from where it stopped
>
> Every change a node makes to the repository goes into the journal table `cl_j_journal` with a revision number, and `cl_j_global_revision` holds the latest. Each node keeps its own position in `cl_j_local_revisions`. When a node starts, and then every few seconds while it runs, it reads the records after its position, applies the ones another node wrote, and moves its position up. A stopped node keeps its row, at the revision it last read.
>
> **Why it matters:** a node can be down for maintenance as long as you need, and comes back with every change. The journal's janitor (`janitorEnabled` in `repository.xml`, once a day at 3 a.m.) deletes only the records every node has read, so a node that stays down keeps the journal growing. If you retire a node for good, delete its row from `cl_j_local_revisions`, or the janitor never cleans up again.

### 2. A Scheduled Job Fails Over

> **Note:**
>
> #### A Scheduled Job Fails Over
>
> A schedule fires on one node at a time (test 6 of [Deploy Pentaho in HA](../02-ha-deploy/guide.md)). This part runs a transformation every 30 seconds, crashes the node that runs it, and shows the other node take over. `tr_ha_tick.ktr`, from **Lab Files**, writes `HA-TICK`, the host it runs on and the time to the node's `catalina.out`.

1. Download [tr_ha_tick.ktr](./files/tr_ha_tick.ktr) from **Lab Files**. It saves to your **Downloads** folder. From your lab machine, upload it to **Public** through the VIP:

   ```bash
   curl -s -o /dev/null -w "%{http_code}\n" -u admin:password -X PUT -H "Content-Type: application/octet-stream" --data-binary @"$HOME/Downloads/tr_ha_tick.ktr" http://10.0.1.100/pentaho/api/repo/files/:public:tr_ha_tick.ktr
   ```

> **Success:** Checkpoint: `200`.

2. Schedule it every 30 seconds, through the scheduler's REST API:

   ```bash
   curl -s -u admin:password -X POST -H "Content-Type: application/json" \
     -d '{"inputFile":"/public/tr_ha_tick.ktr","jobName":"ha-tick","outputFile":"/public","simpleJobTrigger":{"repeatInterval":30,"repeatCount":-1,"startTime":null,"uiPassParam":"SECONDS"}}' \
     http://10.0.1.100/pentaho/plugin/scheduler-plugin/api/scheduler/job; echo
   ```

> **Success:** Checkpoint: one line, `admin`, `ha-tick` and the job's ID. In Pentaho 11 the scheduler's API is under `plugin/scheduler-plugin/api/scheduler`; the older `api/scheduler` path answers `404`.

<div align="center">
<figure>
<img src="../_assets/images/ha-05-tick-schedule.png" alt="Terminal on the lab machine: the upload of tr_ha_tick.ktr answers 200, and the schedule request answers admin, ha-tick and the job's ID" width="800">
<figcaption>tr_ha_tick.ktr uploaded, and scheduled every 30 seconds</figcaption>
</figure>
</div>

3. Wait a minute, then ask each node which ticks it ran. Run this again whenever you want to see where the schedule runs:

   ```bash
   for n in pentaho-node-01 pentaho-node-02; do
     echo "== $n"
     ssh $n "sudo grep -A3 HA-TICK /opt/pentaho/server/pentaho-server/tomcat/logs/catalina.out | grep -oE '(pentaho-node-0.|[0-9/]{10} [0-9:.]{12})$' | paste - - | uniq" | awk -v t="$(date -d '-2 min' '+%Y/%m/%d %T')" '$2" "$3 >= t'
   done
   ```

> **Success:** Checkpoint: one node lists its own name with the times of its ticks in the last two minutes, 30 seconds apart. The other node lists none. The transformation writes each value on a line of its own, which is why the command pairs the host and time lines up with `paste`; `awk` keeps the last two minutes. That is the node the rest of this part crashes.

<div align="center">
<figure>
<img src="../_assets/images/ha-05-tick-one-node.png" alt="Terminal on the lab machine: pentaho-node-01 lists three tick times 30 seconds apart; pentaho-node-02 lists none" width="800">
<figcaption>The schedule runs on one node only</figcaption>
</figure>
</div>

4. Crash that node: on it, kill Tomcat's Java process, the way a power cut or an out-of-memory kill would end it. Note the time.

   ```bash
   date +%T; sudo pkill -9 -f org.apache.catalina.startup.Bootstrap
   ```

5. Wait a minute, then run the command of step 3 again.

> **Success:** Checkpoint: the next ticks are on the other node. The first of them is late, by 12 seconds in our test, and the ones after it are back on the 30-second beat. No tick is missing: in our test the last tick on the crashed node was at 11:15:46, the crash at 11:15:57, and the tick due at 11:16:16 ran on the other node at 11:16:28. systemd starts the crashed node again by itself (`Restart=on-failure`); the schedule stays where it is now.

<div align="center">
<figure>
<img src="../_assets/images/ha-05-tick-failover.png" alt="Terminals: on pentaho-node-01, date answers 11:15:57 before pkill -9; on the lab machine, pentaho-node-01's last tick at 11:15:46, then pentaho-node-02's ticks at 11:16:28, 11:16:46 and 11:17:16" width="800">
<figcaption>After the crash, the other node runs the schedule</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### A node that stops checking in loses its triggers
>
> Every 20 seconds (`clusterCheckinInterval`), each node writes its check-in time to `qrtz6_scheduler_state`, and looks at the other nodes' times. A node stopped with `systemctl stop` removes its row as it shuts down, so the other node takes the next trigger. A crashed node leaves its row behind: once its check-in is overdue, the other node declares it failed, releases the triggers it had taken, and fires them itself. A trigger that is late by less than `misfireThreshold`, 60 seconds, still runs; that is the late first tick of step 5.
>
> **Why it matters:** a schedule survives the loss of the node running it, with a delay of up to about half a minute. A run that was in progress on the crashed node is different: nothing finishes it, and the schedule only fires again at its next time. Make long jobs safe to run again from the start, and check for an unfinished run after a node fails.

6. Remove the schedule. In your lab machine's browser, open `http://10.0.1.100/pentaho` and sign in as `admin` with `password`. Open the menu at the top left, which reads **Home**, and select **Schedules**. Select the `ha-tick` row's check box, then **Remove**, the cross at the right of the toolbar above the list, and confirm.

> **Success:** Checkpoint: `ha-tick` is gone from **Schedules**, and the command of step 3 shows no new ticks after a minute.

<div align="center">
<figure>
<img src="../_assets/images/ha-05-schedules.png" alt="The User Console's Schedules page through the VIP: the ha-tick row, Every 30 seconds, transformation, /public/tr_ha_tick, its check box selected, with the toolbar's Remove cross at the right above the list" width="800">
<figcaption>The schedule, in the User Console's Schedules page</figcaption>
</figure>
</div>

### 3. Both Nodes Down

> **Note:**
>
> #### Both Nodes Down
>
> HA keeps the service up while one node is down. This part takes both away, to show what users get then, and how the balancer tells you.

1. From your lab machine, stop both nodes:

   ```bash
   for n in pentaho-node-01 pentaho-node-02; do ssh $n sudo systemctl stop pentaho; done
   ```

2. Ask for the sign-in page through the VIP:

   ```bash
   curl -is http://10.0.1.100/pentaho/Login | grep -E "^HTTP|<h1>"
   ```

> **Success:** Checkpoint: `HTTP/1.1 503 Service Unavailable` and `<h1>503 Service Unavailable</h1>`. The page comes from HAProxy, not from Pentaho.

<div align="center">
<figure>
<img src="../_assets/images/ha-05-vip-503.png" alt="Terminal on the lab machine: both nodes stopped over ssh, then curl through the VIP prints HTTP/1.1 503 Service Unavailable and the page &lt;h1&gt;503 Service Unavailable&lt;/h1&gt;" width="800">
<figcaption>Both nodes stopped: the VIP answers 503</figcaption>
</figure>
</div>

3. In your browser, open the statistics page, `http://10.0.1.100:8888/stats`, and sign in as `admin` with `ha-stats`.

> **Success:** Checkpoint: in `pentaho_back`, both nodes are `DOWN`, in red, with `L4CON` in their **LastChk** column. The backend's own row is `DOWN` too.

<div align="center">
<figure>
<img src="../_assets/images/ha-05-both-down.png" alt="HAProxy's statistics page: in pentaho_back, pentaho-node-01 and pentaho-node-02 are DOWN in red with LastChk L4CON in 0ms, and the Backend row is DOWN" width="800">
<figcaption>No node left: both DOWN, L4CON</figcaption>
</figure>
</div>

4. Start node 1 only, and time how long the VIP takes to answer again:

   ```bash
   ssh pentaho-node-01 sudo systemctl start pentaho
   T0=$(date +%s); until [ "$(curl -s -o /dev/null -w '%{http_code}' http://10.0.1.100/pentaho/Login)" = 200 ]; do sleep 5; done; echo "VIP up after $(( $(date +%s) - T0 )) s"
   ```

> **Success:** Checkpoint: `VIP up after` about 80 seconds: the node's start-up time, plus two health checks 5 seconds apart. The statistics page shows `pentaho-node-01` `UP` with `L7OK/200`.

5. Start node 2 as well: `ssh pentaho-node-02 sudo systemctl start pentaho`. After about 80 seconds, both nodes are `UP` on the statistics page.

<div align="center">
<figure>
<img src="../_assets/images/ha-05-one-back.png" alt="Terminal on the lab machine: node 1 started over ssh, and the loop prints VIP up after 76 s" width="800">
<figcaption>One node is enough for the VIP to answer again</figcaption>
</figure>
</div>

<div align="center">
<figure>
<img src="../_assets/images/ha-05-one-back-stats.png" alt="HAProxy's statistics page: pentaho-node-01 UP in green with LastChk L7OK/200, pentaho-node-02 still DOWN with L4CON, and the Backend row UP" width="800">
<figcaption>Node 1 UP, node 2 still DOWN: the back end is up again</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### L4CON, L7OK and the 503
>
> HAProxy checks each node every 5 seconds (`inter 5000`), and marks it `UP` after 2 checks in a row pass (`rise 2`). `L4CON` means the check failed at layer 4: the TCP connection to port 8080 was refused, because nothing listens there. `L7OK/200` means the HTTP check of `/pentaho/Login` got a `200`. While a node starts, Tomcat accepts connections before Pentaho is ready, so its **LastChk** passes through `L7STS` or `L7TOUT` first. With no node `UP`, HAProxy has nowhere to send a request and answers `503` itself.
>
> **Why it matters:** `503` from the VIP, with HAProxy's page, says the whole back end is down; a `500` from Pentaho's own page says a node answered and failed. Monitor the VIP and each node: the VIP alone tells you nothing until the second node goes too.

### 4. The Repository Fails

> **Note:**
>
> #### The Repository Fails
>
> Both nodes keep their repository, their schedules and their users in `db-01`. In this topology it is the one server that has no partner. This part stops it, and shows what still works.

1. On `db-01`, stop PostgreSQL:

   ```bash
   sudo systemctl stop postgresql
   ```

2. From your lab machine, read **Public** through the VIP, then try to create a folder:

   ```bash
   curl -s -o /dev/null -w "read: %{http_code}\n" -u admin:password http://10.0.1.100/pentaho/api/repo/files/:public/children
   curl -s -o /dev/null -w "write: %{http_code}\n" -u admin:password -X PUT http://10.0.1.100/pentaho/api/repo/dirs/:public:ha-db-down
   ```

> **Success:** Checkpoint: `read: 200` and `write: 500`. Signing in works too: open `http://10.0.1.100/pentaho` in a private browser window and sign in as `suzy` with `password`.

<div align="center">
<figure>
<img src="../_assets/images/ha-05-db-down.png" alt="Terminal with prompts on db-01 and the lab machine: systemctl stop postgresql on db-01, then through the VIP read: 200 and write: 500" width="800">
<figcaption>No database: reads work, writes fail</figcaption>
</figure>
</div>

3. Open the statistics page, `http://10.0.1.100:8888/stats`.

> **Success:** Checkpoint: both nodes are `UP`, `L7OK/200`. The balancer's check asks for the sign-in page, which doesn't need the database.

<div align="center">
<figure>
<img src="../_assets/images/ha-05-db-stats.png" alt="HAProxy's statistics page with db-01 stopped: pentaho-node-01 and pentaho-node-02 both UP in green with LastChk L7OK/200" width="800">
<figcaption>The balancer sees nothing wrong</figcaption>
</figure>
</div>

4. On `pentaho-node-01`, read the errors in its log:

   ```bash
   sudo tail -n 3000 /opt/pentaho/server/pentaho-server/tomcat/logs/catalina.out | grep -oE "Connection refused|Failed to obtain DB connection" | sort | uniq -c
   ```

> **Success:** Checkpoint: a count of `Connection refused`, the repository's and the scheduler's attempts to reach PostgreSQL, and of `Failed to obtain DB connection`, Quartz's cluster manager failing to check in. Run it again after 20 seconds: both counts grow.

<div align="center">
<figure>
<img src="../_assets/images/ha-05-db-log.png" alt="Terminal on pentaho-node-01: the end of catalina.out counted: Connection refused and Failed to obtain DB connection, each a number of times" width="800">
<figcaption>The node's log: the repository and the scheduler lost the database</figcaption>
</figure>
</div>

5. On `db-01`, start PostgreSQL. Then, from your lab machine, create a folder again:

   ```bash
   sudo systemctl start postgresql
   ```

   ```bash
   curl -s -o /dev/null -w "write: %{http_code}\n" -u admin:password -X PUT http://10.0.1.100/pentaho/api/repo/dirs/:public:ha-db-back
   ```

> **Success:** Checkpoint: `write: 200`, without restarting either node: their connection pools open new connections when the database answers again.

<div align="center">
<figure>
<img src="../_assets/images/ha-05-db-back.png" alt="Terminal with prompts on db-01 and the lab machine: systemctl start postgresql on db-01, then the write through the VIP answers write: 200" width="800">
<figcaption>The database is back, and so are writes, with no restart</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### Reads come from the cache, writes need the database
>
> Each node keeps the repository content it has read in Jackrabbit's caches, and users and roles in its own memory, so browsing, opening what was opened before and signing in keep working. A write must lock the journal and store the change in PostgreSQL, so it fails, and so does anything not yet in the cache. Quartz cannot check in or take triggers, so no schedule fires until the database is back.
>
> **Why it matters:** two nodes and two balancers do not make the service highly available while `db-01` stands alone, and the balancer's health check does not even notice it is gone. The installation guide covers the nodes and the balancers; for the database, use PostgreSQL with a standby and automatic failover, and point `context.xml` at an address that follows the primary.

### 5. Split Brain

> **Note:**
>
> #### Split Brain
>
> `lb-02` takes the VIP when it stops hearing `lb-01`'s VRRP heartbeat. That is the failover of test 4 when `lb-01` is down, and a split brain when `lb-01` is up but the heartbeat is lost on the way: both balancers then hold the VIP. This part blocks the heartbeat with a firewall rule on `lb-02`.

1. On `lb-02`, install `iptables`, which the lab's hosts don't have:

   ```bash
   sudo apt install -y iptables
   iptables --version
   ```

> **Success:** Checkpoint: `iptables v1.8.10 (nf_tables)`.

2. In a second terminal tab, follow Keepalived's log on `lb-02`: `sudo journalctl -u keepalived -f`. In the first, drop the VRRP packets, IP protocol 112, that reach `lb-02`:

   ```bash
   sudo iptables -I INPUT -p vrrp -j DROP
   ```

> **Success:** Checkpoint: within about 4 seconds, the log shows `(VI_1) Entering MASTER STATE`.

3. From your lab machine, ask both balancers whether they hold the VIP:

   ```bash
   for h in lb-01 lb-02; do echo "$h: $(ssh $h "ip -4 addr show eth0" | grep -o 'inet 10.0.1.100/24')"; done
   ```

> **Success:** Checkpoint: both lines say `inet 10.0.1.100/24`: two balancers hold one address.

<div align="center">
<figure>
<img src="../_assets/images/ha-05-split.png" alt="Terminal with prompts on lb-02 and the lab machine: apt install iptables, iptables v1.8.10 (nf_tables), iptables -I INPUT -p vrrp -j DROP, and Keepalived's log says (VI_1) Entering MASTER STATE; then lb-01 and lb-02 both have inet 10.0.1.100/24" width="800">
<figcaption>Split brain: both balancers hold the VIP</figcaption>
</figure>
</div>

4. See which balancer your lab machine sends the VIP's traffic to. Ask for the sign-in page, then read the VIP's MAC address from the lab machine's neighbour table, and each balancer's own:

   ```bash
   curl -s -o /dev/null -w "%{http_code}\n" http://10.0.1.100/pentaho/Login
   ip neigh show 10.0.1.100
   for h in lb-01 lb-02; do echo "$h: $(ssh $h cat /sys/class/net/eth0/address)"; done
   ```

> **Success:** Checkpoint: `200`, and the VIP's `lladdr` is one of the two balancers' addresses. Which one depends on which balancer answered or announced itself last: in our runs it was sometimes `lb-01`'s and sometimes `lb-02`'s. Every client on the network keeps its own entry, so two clients can reach different balancers.

<div align="center">
<figure>
<img src="../_assets/images/ha-05-arp.png" alt="Terminal on the lab machine: the VIP answers 200, ip neigh shows 10.0.1.100 at lladdr b6:30:48:69:0d:32, and the balancers' own addresses are lb-01 b6:30:48:69:0d:32 and lb-02 66:43:22:bd:29:38" width="800">
<figcaption>This time the lab machine's entry points at lb-01</figcaption>
</figure>
</div>

5. Heal the split: on `lb-02`, delete the rule.

   ```bash
   sudo iptables -D INPUT -p vrrp -j DROP
   ```

> **Success:** Checkpoint: within a few seconds `lb-02`'s log shows `Master received advert from 10.0.1.20 with higher priority 112, ours 102`, then `(VI_1) Entering BACKUP STATE`, and `lb-02` no longer holds the VIP. Stop following the log with `Ctrl+C`.

<div align="center">
<figure>
<img src="../_assets/images/ha-05-heal.png" alt="Terminal with prompts on lb-02 and the lab machine: iptables -D removes the rule, and Keepalived's log says Entering MASTER STATE, then Master received advert from 10.0.1.20 with higher priority 112, ours 102, and (VI_1) Entering BACKUP STATE; only lb-01 now holds inet 10.0.1.100/24" width="800">
<figcaption>The heartbeat is back: lb-02 sees the higher priority and steps down</figcaption>
</figure>
</div>

6. On `lb-02`, remove `iptables` again, to leave the host as it was: `sudo apt purge -y iptables`.

> **Under the hood:**
>
> #### Two masters, each sure the other is gone
>
> The master sends a VRRP advertisement every second (`advert_int 1`) to the multicast address `224.0.0.18`. A backup that hears none for three intervals, plus a short skew, takes the VIP and announces it with gratuitous ARP. `lb-01` never stopped advertising, but `lb-02` dropped what it heard, so each believed it was the only one. When the adverts get through again, the higher priority wins, 112 against 102, and `lb-02` steps back.
>
> **Why it matters:** here the split is harmless: both balancers send to the same two nodes, and the session cookie works through either. It is still a fault to monitor, because the real cause, a firewall or switch change that blocks protocol 112, also means there is no working failover. Alert when the VIP is on two hosts, and let VRRP through every firewall between the balancers; where multicast is blocked, give Keepalived its peer's address with `unicast_peer`.

<div align="center">
<figure>
<img src="../_assets/images/ha-split-brain.png" alt="Two states of the balancer pair. Normal: lb-01, priority 112, holds VIP 10.0.1.100 and sends a VRRP advert every second to lb-02, priority 102, which stands by. Split brain: an iptables rule on lb-02 drops protocol 112; lb-01 still advertises and holds the VIP, and lb-02, hearing nothing for about 3 seconds, also takes it; the lab machine's ARP entry for 10.0.1.100 points at whichever announced last." width="800">
<figcaption>Split brain: the heartbeat is lost, not the balancer</figcaption>
</figure>
</div>

Read the diagram from left to right. On the left, the adverts reach `lb-02`, which stays backup. On the right, the rule drops them on arrival: `lb-01` still sends them and keeps the VIP, `lb-02` takes it as well, and the lab machine's ARP entry decides which balancer gets its traffic.

### 6. A Carte Slave Fails

> **Note:**
>
> #### A Carte Slave Fails
>
> The Carte cluster of [Pentaho Carte Cluster](../03-carte-cluster/guide.md) runs `tr_ha_cluster_rows` on both slaves. This part stops one, runs the job as it is, and then runs a copy that uses a dynamic cluster schema, which asks the master for the slaves that are up.

1. On `carte-slave-02`, stop Carte:

   ```bash
   sudo systemctl stop carte
   ```

2. From your lab machine, run the job of part 4 of [Pentaho Carte Cluster](../03-carte-cluster/guide.md) again:

   ```bash
   cd ~/Pentaho/design-tools/data-integration
   ./kitchen.sh -file="$HOME/Downloads/jb_run_clustered.kjb" -level=Basic 2>&1 | grep -oE "Error during clustered execution|Connect to [^ ]+ .*refused|result=\[(true|false)\]"; echo "exit: ${PIPESTATUS[0]}"
   ```

> **Success:** Checkpoint: within about 15 seconds, `Error during clustered execution`, `Connect to 10.0.1.42:9002` ending `Connection refused`, the job entry's `result=[false]`, and `exit: 1`. The schema `HA_Carte_Cluster` names both slaves, so the run needs both.

<div align="center">
<figure>
<img src="../_assets/images/ha-05-slave-static.png" alt="Terminals: on carte-slave-02, systemctl stop carte; on the lab machine, Kitchen runs jb_run_clustered.kjb and prints Error during clustered execution, Connect to 10.0.1.42:9002 failed: Connection refused three times, result=[false] and exit: 1" width="800">
<figcaption>A static schema: one slave down, and the run fails</figcaption>
</figure>
</div>

3. Ask the master which slaves it holds, and whether each is active:

   ```bash
   curl -s -u cluster:cluster http://10.0.1.40:9001/kettle/getSlaves/ | grep -E "<name>|<active>"
   ```

> **Success:** Checkpoint: `Dynamic slave [10.0.1.41:9002]` with `<active>Y</active>`, and `Dynamic slave [10.0.1.42:9002]` with `<active>N</active>`. The master checks its slaves every 30 seconds: if both still say `Y`, wait and ask again.

<div align="center">
<figure>
<img src="../_assets/images/ha-05-slave-inactive.png" alt="Terminal on the lab machine: getSlaves lists Dynamic slave [10.0.1.41:9002] active Y and Dynamic slave [10.0.1.42:9002] active N" width="800">
<figcaption>The master marks the stopped slave inactive</figcaption>
</figure>
</div>

4. Download [tr_ha_cluster_rows_dynamic.ktr](./files/tr_ha_cluster_rows_dynamic.ktr) and [jb_run_clustered_dynamic.kjb](./files/jb_run_clustered_dynamic.kjb) from **Lab Files**. They are copies of part 4's files with one change: the schema, `HA_Carte_Dynamic`, has **Dynamic cluster** selected and names only `CarteMaster`. Run the job, and read the master transformation's log the way part 4 of [Pentaho Carte Cluster](../03-carte-cluster/guide.md) did:

   ```bash
   ./kitchen.sh -file="$HOME/Downloads/jb_run_clustered_dynamic.kjb" -level=Basic 2>/dev/null | grep -E "Error during|Finished"; echo "exit: ${PIPESTATUS[0]}"
   M=http://10.0.1.40:9001/kettle; T="tr_ha_cluster_rows_dynamic (master)"
   ID=$(curl -s -u cluster:cluster "$M/status/?xml=Y" | grep -A1 "<transname>$T</transname>" | grep -o '<id>[^<]*' | tail -1 | cut -c5-)
   curl -s -u cluster:cluster "$M/transStatus/?name=${T// /%20}&id=$ID&xml=Y" | python3 -c "import sys,re,base64,gzip,html; s=html.unescape(sys.stdin.read()); print(gzip.decompress(base64.b64decode(re.search(r'CDATA\[(.*?)\]\]', s, re.S).group(1))).decode())" | grep -E "total_rows|slaves"
   ```

> **Success:** Checkpoint: `Kitchen - Finished!`, `exit: 0`, `total_rows = 100000` and `slaves = 1`: the run used the one slave that is up. Each slave generates its own 100,000 rows, so the total halves; a transformation that reads a shared source would give the same total, with more rows for each slave.

<div align="center">
<figure>
<img src="../_assets/images/ha-05-slave-dynamic.png" alt="Terminal on the lab machine: Kitchen runs jb_run_clustered_dynamic.kjb and finishes, exit 0; the master transformation's log shows total_rows = 100000 and slaves = 1" width="800">
<figcaption>A dynamic schema: the run uses the slave that is up</figcaption>
</figure>
</div>

5. On `carte-slave-02`, start Carte: `sudo systemctl start carte`. When `getSlaves` (step 3) shows both slaves `Y`, run both jobs again: steps 2 and 4.

> **Success:** Checkpoint: both jobs finish with `exit: 0`, and the dynamic run's log shows `total_rows = 200000` and `slaves = 2`, as part 4 of [Pentaho Carte Cluster](../03-carte-cluster/guide.md) did.

<div align="center">
<figure>
<img src="../_assets/images/ha-05-slave-back.png" alt="Terminals: on carte-slave-02, systemctl start carte; on the lab machine, getSlaves shows both slaves active Y, and the dynamic job's log shows total_rows = 200000 and slaves = 2" width="800">
<figcaption>The slave is back, and the dynamic schema uses it again</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### A static schema names its slaves, a dynamic one asks
>
> When a job runs a transformation clustered, Pentaho Data Integration first splits it and sends a slave transformation to each slave of the schema. A static schema's list is fixed, so a slave that doesn't answer stops the run before any row moves. A dynamic schema names only the master: at the start of each run it asks the master for its slaves, and uses those marked active. The master learns of a slave when it registers, and marks it inactive when its 30-second check fails.
>
> **Why it matters:** a dynamic schema lets a run go ahead with the slaves that are up, and slaves can join without editing the schema. It doesn't save a run that is in progress when a slave fails: that run fails, and the job has to run it again. Give the job a retry, for example a second attempt on its failure hop, and a slave lost during a run costs one rerun.

::::

## Troubleshooting <!-- no-step -->

<details>
<summary>A node doesn't come back after a stop or a crash</summary>

Read its log on the node: `sudo tail -50 /opt/pentaho/server/pentaho-server/tomcat/logs/catalina.out`, and `sudo systemctl status pentaho`. After part 4, start the nodes only once `db-01` answers: a node that starts without its repository does not finish starting. systemd still reports it `active`, but its sign-in page never answers, and its log shows `failed to start Repository`, often followed by `unable to create native thread`. Stopping such a node can hang, so end it and start it again: `sudo systemctl kill -s KILL pentaho`, then `sudo systemctl start pentaho`.

</details>

<details>
<summary>After the crash in part 2, no node runs the ticks</summary>

The other node is not in the scheduler's cluster, usually because it is one of the half-started nodes above. On `db-01`, `psql -h localhost -U pentaho_user -d quartz -c "SELECT instance_name FROM qrtz6_scheduler_state;"` must list both nodes before you crash one. If a node is missing, restart it as above and wait until both are listed.

</details>

<details>
<summary>The ticks of part 2 run on both nodes</summary>

The scheduler is not clustered on one of them. Check `quartz.properties` on both nodes for `isClustered = true` and `instanceId = AUTO` (part 3 of [Deploy Pentaho in HA](../02-ha-deploy/guide.md)), and that `qrtz6_scheduler_state` on `db-01` has one row per node.

</details>

<details>
<summary>Step 3 of part 2 shows no ticks at all</summary>

Check that the schedule exists: **Schedules** in the User Console lists `ha-tick` with its next run. If it is there, look for errors near `tr_ha_tick` in both nodes' `catalina.out`; the transformation must be in `/public`, as `tr_ha_tick.ktr`.

</details>

<details>
<summary>The VIP still answers 503 after a node has started</summary>

Look at **LastChk** on the statistics page. `L7STS/500` or `L7TOUT` while the node starts is normal: wait for `Server startup in` in its log. If it stays, check the node directly: `curl -Is http://10.0.1.10:8080/pentaho/Login | head -1`.

</details>

<details>
<summary>lb-02 keeps the VIP after the rule is deleted</summary>

List the rules on `lb-02`: `sudo iptables -L INPUT -n`. If a `DROP` for `vrrp` is still there, you added it twice: delete it again. Then restart Keepalived on `lb-02`: `sudo systemctl restart keepalived`.

</details>

<details>
<summary>The dynamic job finds no slave</summary>

`getSlaves` must list both slaves with `<active>Y</active>`. A slave that registered but stays `N` sent the master a password the master cannot use: in each slave's `carte-slave-config.xml`, its own `<password>` must be in the `Encrypted ` form, as in part 2 of [Pentaho Carte Cluster](../03-carte-cluster/guide.md). Restart the slave after a fix: `sudo systemctl restart carte`.

</details>

## Lab Files

Click a file to download. It saves to your **Downloads** folder. For `.ktr` and `.kjb` files, **Open in Pentaho Data Integration** launches Pentaho Data Integration with the file loaded.

Part 2 schedules this transformation: it writes `HA-TICK`, the host it runs on and the time to the log.

[tr_ha_tick.ktr](./files/tr_ha_tick.ktr) <button data-launch="spoon" data-path="files/tr_ha_tick.ktr">Open in Pentaho Data Integration</button> <button data-graph="files/tr_ha_tick.ktr">View graph</button>

Part 6 runs this copy of part 4's transformation, on the dynamic schema `HA_Carte_Dynamic`, through this job:

[tr_ha_cluster_rows_dynamic.ktr](./files/tr_ha_cluster_rows_dynamic.ktr) <button data-launch="spoon" data-path="files/tr_ha_cluster_rows_dynamic.ktr">Open in Pentaho Data Integration</button> <button data-graph="files/tr_ha_cluster_rows_dynamic.ktr">View graph</button>

[jb_run_clustered_dynamic.kjb](./files/jb_run_clustered_dynamic.kjb) <button data-launch="spoon" data-path="files/jb_run_clustered_dynamic.kjb">Open in Pentaho Data Integration</button> <button data-graph="files/jb_run_clustered_dynamic.kjb">View graph</button>

### Solution <!-- no-step -->

This workshop builds nothing new: each part ends with the cluster as it was. The files above are all it uses.
