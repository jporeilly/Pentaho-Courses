# Before You Start

> **Note:**
>
> #### Get Ready — Before You Start
>
> Welcome! This page shows you how to work with this guide, and the lab the workshops run on. The cluster in this course spans eight Ubuntu hosts; your lab machine runs all eight, each with its own name and address, and you work on each one over `ssh`, as you would on real servers.
>
> **What you'll do:**
>
> * Learn how the guide works: steps, copy buttons, the assistant
> * Meet the eight lab hosts, and check that they are running
> * Sign in to a host, and note the lab's accounts and passwords
>
> **Prerequisites:** the Linux command line (`bash`, `sudo`, `ssh`, a text editor), and a Pentaho Server installed from the archive at least once, as in the Solution Architect - Installation - Certified course
>
> **Estimated Time:** 15 minutes

## Meet your lab guide

This panel stays beside your tools for the whole workshop:

- **Float or dock** — drag the title bar to move the window anywhere
  (any monitor), or use the dock button to pin it to the right edge of
  the screen so maximized apps make room for it.
- **The sidebar** lists every section and lab. The `~15 min` tag is a time estimate.
- Use the **font-size** and **reading-mode** controls in the toolbar if
  you're on a small screen.

## Track your progress

Each workshop's steps sit in a numbered row at the top of the lab, one
dot per step. Work through them in order: the button at the end of a
step names the next one, and moving on puts a check mark on the step
you leave. Your progress is saved on this machine and survives restarts,
so you can pick up exactly where you left off. (This page has no steps:
tracking starts in the first workshop.)

## Copy code with one click

Every code block has a **copy button** — hover over the block and select
it, then paste into your terminal (`Ctrl+Shift+V` in the Ubuntu terminal). Try it:

```bash
hostname
```

## The lab: eight hosts on one machine

The installation guide this course follows builds its cluster on separate machines, one role per machine, all on one subnet. Your lab machine plays all of them. Each host is a container with its own name, its own address on the lab network `10.0.1.0/24`, its own `systemd`, `sshd` and `sudo`, and nothing else installed yet: the workshops install Java, PostgreSQL, HAProxy, Keepalived and Pentaho on them, as on fresh servers.

| Host | Address | Role |
| --- | --- | --- |
| `pentaho-node-01` | `10.0.1.10` | Pentaho Server node 1 |
| `pentaho-node-02` | `10.0.1.11` | Pentaho Server node 2 |
| `lb-01` | `10.0.1.20` | HAProxy, Keepalived `MASTER` |
| `lb-02` | `10.0.1.21` | HAProxy, Keepalived `BACKUP` |
| VIP | `10.0.1.100` | The address clients use, held by one balancer |
| `db-01` | `10.0.1.30` | PostgreSQL 17: the shared repository |
| `carte-master` | `10.0.1.40` | Carte master |
| `carte-slave-01` | `10.0.1.41` | Carte slave |
| `carte-slave-02` | `10.0.1.42` | Carte slave |

Your lab machine is `10.0.1.1` on that network. It is your workstation: you `ssh` to the hosts from its terminal, open the User Console through the VIP in its browser, run Spoon on it, and run the Tray.io workshop's workflows from it.

<div align="center">
<figure>
<img src="../_assets/images/ha-lab-machine.png" alt="Your lab machine, 10.0.1.1, with a terminal for ssh as labuser, the browser for the VIP and the statistics page, Spoon, and carte-flow. It reaches the lab network ha-lab, 10.0.1.0/24, served by the package cache on 3142. On the network: lb-01, the VIP 10.0.1.100, lb-02, pentaho-node-01, pentaho-node-02 and db-01 in the Pentaho cluster; carte-master and two slaves in the Carte cluster" width="800">
<figcaption>Your lab machine, the lab network, and the eight hosts in their two clusters</figcaption>
</figure>
</div>

Read the diagram from the top. Everything you do starts on your lab machine, in one of its four tools, and crosses the lab network `ha-lab` to a host. The hosts form two separate clusters: the Pentaho cluster of [Deploy Pentaho in HA](../02-ha-deploy/guide.md) on the left, and the Carte cluster of the last two workshops on the right. The package cache beside the network is where every host's `apt` gets its packages.

> **Under the hood:**
>
> #### Containers that behave like servers
>
> Each host is a Podman container started from one Ubuntu 24.04 image, with `systemd` as its first process, so `sudo systemctl start pentaho` and `apt install` work on it exactly as on a virtual machine. They are long-lived, not throwaway: what you install on a host stays on it across restarts of the lab machine, until you reset that host. Each has the network privileges a real server has, so Keepalived can add the VIP to a balancer's interface and VRRP heartbeats cross between `lb-01` and `lb-02`.
>
> **Why it matters:** the commands you run are the ones you run on production servers. Three things differ, and the workshops point them out: the hosts already have their names, they share the lab machine's clock (so there is no NTP to set up), and each host's network interface is `eth0`.

## Set up the lab

A prepared lab VM has the hosts already; check below, and skip to **Check your lab** if every row is green.

On your own Ubuntu 24.04 machine, with 32 GB of memory and 8 cores, run the course's setup script once. It needs the two archives from the Pentaho Support Portal in your **Downloads** folder: `pentaho-server-ee-11.0.0.3-312.zip` and `pdi-ee-client-11.0.0.3-312.zip`. Save [setup-ha-lab.sh](./files/setup-ha-lab.sh) from **Lab Files**, then, from the folder you saved it in:

```bash
# Build the eight hosts and fill the package cache. Takes 10 to 15 minutes the first time.
sudo bash setup-ha-lab.sh
```

> **Success:** Checkpoint: the script ends with `The lab is ready.` and a summary of the hosts, the network and the archives.

<div align="center">
<figure>
<img src="../_assets/images/ha-00-setup.png" alt="Terminal: the end of setup-ha-lab.sh: the package cache size, then The lab is ready. with the hosts you can ssh to, the network ha-lab 10.0.1.0/24 with this machine at 10.0.1.1 and the VIP 10.0.1.100, the archives on each host, and the reset command" width="800">
<figcaption>The setup script's summary: the hosts, the network and the archives</figcaption>
</figure>
</div>

Running it again is safe: it changes only what is missing.

> **Under the hood:**
>
> #### What the setup script prepares
>
> Besides the eight hosts, it gives each host what the installation guide expects you to have brought to it:
>
> * **The archive**, read-only in its home folder: `~/pentaho-server-ee-11.0.0.3-312.zip` on `db-01` and the two Pentaho nodes, `~/pdi-ee-client-11.0.0.3-312.zip` on the three Carte hosts.
> * **The license**, read-only as `~/elmLicInfo.plt` on the Pentaho nodes and the Carte hosts: the Pentaho license file of your lab machine, which the Installation course's **License Manager** step created. The clustered scheduler and Carte refuse to run jobs without one.
> * **The PostgreSQL project's package repository**, so `apt install postgresql-17` works, as it did in the Installation course.
> * **A package cache**: every host's `apt` goes through `apt-cacher-ng` on your lab machine (`10.0.1.1:3142`), which the script fills with every package the workshops install. Installs take seconds, and work without internet access.
>
> On your lab machine it adds the host names to `/etc/hosts` and an `ha-lab` entry to `~/.ssh/config`, so `ssh pentaho-node-01` signs you in as `labuser` with your own key.

## Check your lab

This panel probes the lab live: the network, whether each host answers `ssh`, the package cache, the license, and the tools you use on the lab machine itself.

* **<span class="pcm-c-ok">Green</span>** — the check passed.
* **<span class="pcm-c-warn">Amber</span>** — usable, but worth a look; a host that is still starting is amber too, and rechecked.
* **<span class="pcm-c-danger">Red</span>** — it will block a workshop; the row tells you the fix.

<div data-env-check="ubuntu-server"></div>

> **Success:** Checkpoint: no red rows, and **Lab hosts (8)** reads `all eight answer ssh`.

When your lab machine restarts, the hosts start again by themselves, with everything you installed on them and its services: the balancers take the VIP back at once, and the Pentaho nodes answer again after about 3 minutes.

### Check by hand <!-- no-step -->

The same in a terminal: each host prints its name and what the lab put in its home folder, the archive and, on the Pentaho nodes and Carte hosts, the license file.

```bash
for h in pentaho-node-01 pentaho-node-02 lb-01 lb-02 db-01 carte-master carte-slave-01 carte-slave-02; do
  ssh $h 'echo "$(hostname): $(ls ~ | tr "\n" " ")"'
done
```

<div align="center">
<figure>
<img src="../_assets/images/ha-00-by-hand.png" alt="Terminal: the loop prints each host's name and its home folder: the two Pentaho nodes have elmLicInfo.plt and pentaho-server-ee-11.0.0.3-312.zip, lb-01 and lb-02 nothing, db-01 the server archive, and the three Carte hosts elmLicInfo.plt and pdi-ee-client-11.0.0.3-312.zip" width="800">
<figcaption>Each host, and what the lab put in its home folder</figcaption>
</figure>
</div>

## Sign in to a host

Every workshop step names the host it runs on. Open a terminal on your lab machine and sign in to that host:

```bash
ssh db-01
```

Your prompt changes to `labuser@db-01`. Run the step's commands there, then type `exit` to come back to your lab machine. You can keep one terminal tab open per host: `Ctrl+Shift+T` opens a new tab.

`labuser` has `sudo` without a password. Check it, and look at what the host has in its home folder:

```bash
sudo whoami
ls -l ~
```

> **Success:** Checkpoint: `root`, then the archive `pentaho-server-ee-11.0.0.3-312.zip`, owned by `root` because it is read-only.

<div align="center">
<figure>
<img src="../_assets/images/ha-00-sign-in.png" alt="Terminal: ssh db-01 from the lab machine, then on db-01 sudo whoami prints root and ls -l ~ lists pentaho-server-ee-11.0.0.3-312.zip owned by root" width="800">
<figcaption>Signed in to db-01: sudo works, and the archive is in the home folder</figcaption>
</figure>
</div>

## Lab accounts and passwords

They are lab values, published in the course: never use them on a real server.

| What | Where | User | Password |
| --- | --- | --- | --- |
| You, on every host | `ssh <host>` | `labuser` | your ssh key; `sudo` asks for none |
| The service account the workshops create | the Pentaho nodes and Carte hosts | `pentaho` | the one you choose with `passwd` |
| The repository databases | `db-01` | `hibuser`, `jcr_user`, `pentaho_user` | `password` (set by the archive's scripts) |
| The User Console | `http://10.0.1.100/pentaho` | `admin` | `password` |
| HAProxy's statistics page | `http://10.0.1.100:8888/stats` | `admin` | `ha-stats` |
| VRRP between the balancers | `keepalived.conf` | | `havrrp01` |
| Carte | `10.0.1.40:9001` and the slaves | `cluster` | `cluster` |

## Start a host again

A host you get into a mess can go back to empty: everything installed on it is lost, and the other hosts are not touched. From the folder you saved the setup script in:

```bash
sudo bash setup-ha-lab.sh --reset db-01
```

`--reset all` empties every host. Then repeat the workshop parts that run on the host you reset.

## Ask the AI assistant

The **Chat** tab in the bottom panel answers questions about Pentaho,
grounded in the official docs — ask it anything from "why sticky
sessions?" to "why won't my slave register?". It runs on a local model, so it
works even when the machine is offline.

## How this course is organized

The course opens with an **overview page** (<span data-icon="page"></span> — background reading,
no checkboxes) followed by **hands-on workshops** (<span data-icon="workshop"></span> — tracked steps).
The Pentaho cluster you build in the first workshop stands on its own;
the Carte cluster is a second, separate one, and the Tray.io workshop
drives it. The Failure Scenarios workshop then breaks both clusters,
six ways, and puts them back. The last page is reading: the same rules
on Kubernetes.

## Lab Files

Click a file to download. It saves to your **Downloads** folder.

The lab setup: run it once, with `sudo`, on your own Ubuntu machine (a prepared lab VM has had it run).

[setup-ha-lab.sh](./files/setup-ha-lab.sh)

---

> **Tip:** Next, the rules every Pentaho cluster follows: [Overview of Pentaho HA](../01-ha-overview/guide.md).
