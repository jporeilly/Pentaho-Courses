# HA Health Check

> **Warning:**
>
> #### Workshop - HA Health Check
>
> The earlier workshops built the stack and [Failure Scenarios](../05-failure-scenarios/guide.md) broke it and repaired it. This one breaks nothing: a script asks every part of the stack, in one pass, the questions the course's checkpoints asked one at a time, and keeps the answers for your course accreditation.
>
> **What you'll do**
>
> * Bring every host of the lab back up
> * Run the health check, `check-ha-lab.sh`, and read its ten answers
> * Run the course's checks on its report
>
> **Prerequisites:**
>
> * [Deploy Pentaho in HA](../02-ha-deploy/guide.md), [Carte Cluster for Pentaho Data Integration Execution HA](../03-carte-cluster/guide.md) and [Failure Scenarios](../05-failure-scenarios/guide.md), finished, with every checkpoint passing
>
> **Estimated time:** 15 minutes

Run every command on the lab machine, as yourself, not with `sudo`. The script signs in to the hosts with your ssh key, as the earlier workshops' `ssh` commands did.

## 1. Bring Every Host Up

1. Check that every host is running: both Pentaho nodes, both balancers, `db-01`, the Carte master and both slaves.

   ```bash
   for h in pentaho-node-01 pentaho-node-02 lb-01 lb-02 db-01 carte-master carte-slave-01 carte-slave-02; do echo "$h: $(ssh -o ConnectTimeout=5 $h hostname 2>/dev/null || echo DOWN)"; done
   ```

> **Success:** Checkpoint: eight lines, each host followed by its own name. A host that says `DOWN` is stopped: start it with `podman start <host>` on the lab machine.

2. If a part of [Failure Scenarios](../05-failure-scenarios/guide.md) left a service stopped, start it now: `pentaho` on a node, `keepalived` and `haproxy` on a balancer, `postgresql` on `db-01`, `carte` on a Carte host. A Pentaho node takes about 80 seconds to start.

## 2. Run the Health Check

1. Download [check-ha-lab.sh](./files/check-ha-lab.sh) from **Lab Files** below. It saves to your **Downloads** folder.

2. Run it:

   ```bash
   bash ~/Downloads/check-ha-lab.sh
   ```

> **Success:** Checkpoint: ten lines that each say `PASS`, then `RESULT: PASSED, all 10 probes` and `Report: /home/labuser/ha-lab-check.txt`. A line that says `FAIL` names what it found: see **check-ha-lab.sh reports a FAIL** under **Troubleshooting**, fix it, and run the script again.

The same lines are in the report, with the time the script ran and the machine it ran on: `cat ~/ha-lab-check.txt`.

> **Under the hood:**
>
> #### Ten questions, one per piece of the stack
>
> The script only reads: it asks pages, the balancers, the database and Carte, the same way the checkpoints did, and changes nothing on any host.
>
> | Probe | What it asks | What a pass proves | Built in |
> | ----- | ------------ | ------------------ | -------- |
> | `vip-login` | The VIP answers the sign-in page | the balancers send requests to a node that is up | Deploy Pentaho in HA |
> | `node-01-login` | pentaho-node-01 answers directly | node 1 is running and serving | Deploy Pentaho in HA |
> | `node-02-login` | pentaho-node-02 answers directly | node 2 is running and serving | Deploy Pentaho in HA |
> | `balancer-backends` | HAProxy's statistics show both nodes `UP` | the balancers' health check passes on both nodes, so either can take every request | Deploy Pentaho in HA |
> | `vip-one-holder` | Exactly one balancer holds `10.0.1.100` | Keepalived has settled: no split brain, and no lost address | Failure Scenarios, part 5 |
> | `repository-shared` | pentaho-node-02 lists `ha-while-node2-down` and `ha-db-back` | node 2 reads what node 1 and the VIP wrote: one repository, shared | Failure Scenarios, parts 1 and 4 |
> | `journal-in-step` | Both nodes are in the cluster journal on `db-01` and list the same folders in `/public` | each node has read every change the other made, so neither serves a stale repository | Deploy Pentaho in HA |
> | `scheduler-cluster` | Both nodes checked in to the clustered scheduler in the last minute | a schedule has somewhere to fail over to | Failure Scenarios, part 2 |
> | `carte-master` | The Carte master is `Online` | clustered transformations have a master to split them | Carte Cluster |
> | `carte-slaves` | Both dynamic slaves are registered and active | every slave that failed came back and registered again | Carte Cluster |
>
> **Why it matters:** a cluster can look healthy and still be one failure from an outage. A node can serve pages while it sits outside the scheduler, or two balancers can both hold the VIP. The probes look for exactly the faults [Failure Scenarios](../05-failure-scenarios/guide.md) caused, after you repaired them.

## Verification checks

Select **Run checks** below. Each row reads one line of the report, `~/ha-lab-check.txt`. The course's exam opens once every row passes, and the rows run again when your course accreditation is issued.

> **Note:** The checks read the report the script wrote, not the cluster itself. They show that the stack was healthy when you last ran the script: run it again after any change.

## Troubleshooting <!-- no-step -->

<details>
<summary>check-ha-lab.sh reports a FAIL</summary>

Each `FAIL` line names the probe and what it found. Fix the cause, then run the script again: it rewrites the whole report.

* `vip-login`, `node-01-login`, `node-02-login`: a node is down or still starting. On the node, `sudo systemctl status pentaho`, and wait for `Server startup in` in its `catalina.out`. A node started while `db-01` was down stays half up: `sudo systemctl kill -s KILL pentaho`, then `sudo systemctl start pentaho`.
* `balancer-backends`: open `http://10.0.1.100:8888/stats` (`admin`, `ha-stats`). A node `DOWN` with `L7STS` answers the health check with an error: check its sign-in page directly.
* `vip-one-holder`: `none` means Keepalived is stopped on both balancers: `sudo systemctl start keepalived`. Both means the rule of part 5 of Failure Scenarios is still in place: on `lb-02`, `sudo iptables -D INPUT -p vrrp -j DROP`.
* `repository-shared`: a folder is missing when part 1 or part 4 of Failure Scenarios was not finished. Do that part, or check that node 2 reads the same `jackrabbit` database as node 1.
* `journal-in-step`: if the nodes list different folders in `/public`, one has stopped reading the journal. Restart that node. If only one node is in the cluster journal, the other has not started against `db-01`: check its `repository.xml` (Deploy Pentaho in HA).
* `scheduler-cluster`: a node is missing from the clustered scheduler. Restart that node while `db-01` is up.
* `carte-master`, `carte-slaves`: on the host, `sudo systemctl status carte`. A slave that cannot register logs `Unable to register to master slave server` and stops: start it again with `sudo systemctl start carte` once the master answers. If it is down after every restart of the lab machine, its unit still has `Restart=on-failure`: change it to `Restart=always` ([Carte Cluster](../03-carte-cluster/guide.md), step 5). A slave whose Carte is running but which `getSlaves` doesn't list registered before the master last restarted: a restarted master forgets the slaves, and a running slave doesn't register again. Restart Carte on that slave: `sudo systemctl restart carte`.

</details>

<details>
<summary>The script stops with "Run this as yourself, not with sudo"</summary>

Run it without `sudo`: `bash ~/Downloads/check-ha-lab.sh`. It signs in to the hosts with your own ssh key, which `root` does not have.

</details>

## Lab Files

Click a file to download. It saves to your **Downloads** folder.

[check-ha-lab.sh](./files/check-ha-lab.sh)
