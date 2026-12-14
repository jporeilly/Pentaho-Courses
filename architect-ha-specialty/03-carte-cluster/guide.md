# Carte Cluster for Pentaho Data Integration Execution HA

> **Warning:**
>
> #### Workshop - Carte Cluster for Pentaho Data Integration Execution HA
>
> Give Pentaho Data Integration execution its own high availability with the installation guide's section 6: a Carte master and two Carte slave servers, with the slaves registering themselves with the master. Then define the same servers and a clustering schema in Spoon, ready for clustered transformations.
>
> **What you'll do**
>
> * Install the Pentaho Data Integration client on `carte-master`, `carte-slave-01` and `carte-slave-02`
> * Obfuscate the cluster password with `encr.sh`
> * Configure the master and its two slaves, and run each as a service
> * Check that both slaves have registered with the master
> * Define the slave servers and a clustering schema in Spoon, and assign a step to it
> * Run a transformation on the cluster, and see where each part of it ran
>
> **Prerequisites:**
>
> * [Deploy Pentaho in HA](../02-ha-deploy/guide.md): the same network and conventions
> * The lab's three Carte hosts, `carte-master` (`10.0.1.40`), `carte-slave-01` (`10.0.1.41`) and `carte-slave-02` (`10.0.1.42`), each with `pdi-ee-client-11.0.0.3-312.zip` and the license file `elmLicInfo.plt` in its home folder ([Before You Start](../00-before-you-start/guide.md))
> * Spoon on your lab machine, in `~/Pentaho/design-tools/data-integration`
>
> **Estimated time:** 55 minutes

:::: tabs

### 1. Install Pentaho Data Integration on the Carte Hosts

> **Note:**
>
> #### Install Pentaho Data Integration on the Carte Hosts
>
> Carte is the small web server in the Pentaho Data Integration client that runs transformations and jobs for remote callers. Run every command in this part on all three Carte hosts: `ssh carte-master`, then `carte-slave-01`, then `carte-slave-02`.

1. Install Java 21, the Java of Pentaho 11, and `unzip`:

   ```bash
   sudo apt update
   sudo apt install -y openjdk-21-jdk unzip
   ```

2. Create the `pentaho` user and its tools folder, and copy the archive in (guide section 6.1):

   ```bash
   sudo useradd -m -d /opt/pentaho -s /bin/bash pentaho
   sudo mkdir -p /opt/pentaho/design-tools
   sudo cp ~/pdi-ee-client-11.0.0.3-312.zip /opt/pentaho/
   sudo chown -R pentaho:pentaho /opt/pentaho
   ```

3. Switch to the `pentaho` user and extract the Pentaho Data Integration client:

   ```bash
   sudo su - pentaho
   cd /opt/pentaho/design-tools
   unzip -q ~/pdi-ee-client-11.0.0.3-312.zip
   chmod +x data-integration/*.sh
   ls data-integration/carte.sh data-integration/encr.sh
   ls data-integration/lib | grep postgresql
   ```

> **Success:** Checkpoint: the two scripts, then `postgresql-42.7.11.jar`. The 11.0 client ships its own PostgreSQL driver, so the guide's section 6.2, which copies one from the Pentaho Server, isn't needed.

<div align="center">
<figure>
<img src="../_assets/images/ha-03-pdi.png" alt="Terminal on carte-master: Java 21 and unzip installed, the pentaho user and its tools folder created, the client unpacked as pentaho, and ls lists carte.sh, encr.sh and postgresql-42.7.11.jar" width="800">
<figcaption>The Pentaho Data Integration client on carte-master</figcaption>
</figure>
</div>

4. Type `exit` to return to your own user. Then install the license where Carte looks for it, in the `pentaho` user's `~/.pentaho` folder. The lab put it in your home folder; on your own servers, run `license-installer/install_license.sh` as `pentaho` with your license.

   ```bash
   sudo install -d -o pentaho -g pentaho -m 700 /opt/pentaho/.pentaho
   sudo install -o pentaho -g pentaho -m 600 ~/elmLicInfo.plt /opt/pentaho/.pentaho/.elmLicInfo.plt
   ```

> **Warning:** Carte starts without a license, and accepts jobs, but every job then ends at once with `Finished (with errors)`, and its log says `No valid license found.`: the Enterprise Edition checks the license when a job starts.

<div align="center">
<figure>
<img src="../_assets/images/ha-03-license.png" alt="Terminal on carte-master: exit returns to labuser, the .pentaho folder and the license installed, and ls lists .elmLicInfo.plt owned by pentaho with mode 600" width="800">
<figcaption>The license, in the pentaho user's .pentaho folder</figcaption>
</figure>
</div>

### 2. Configure and Start Carte

> **Note:**
>
> #### Configure and Start Carte
>
> Each server reads one XML file. The master's describes itself; a slave's names the master it reports to, and then itself. All three use the user `cluster` (guide section 6.3); change its password before production (section 8.2).

1. On `carte-master`, encode the password `cluster` in both of the forms the files below use:

   ```bash
   sudo -u pentaho /opt/pentaho/design-tools/data-integration/encr.sh -carte cluster
   sudo -u pentaho /opt/pentaho/design-tools/data-integration/encr.sh -kettle cluster
   ```

> **Success:** Checkpoint: `OBF:1v8w1uh21z7k1ym71z7i1ugo1v9q`, then `Encrypted 2be98afc86aa7f2e4cb1aa265cd86aac8`. Each comes after a line `cd: can't cd to /home/labuser`, which is harmless: the script tries to return to the folder you ran it from, and the `pentaho` user cannot open yours.

<div align="center">
<figure>
<img src="../_assets/images/ha-03-encr.png" alt="Terminal on carte-master: encr.sh -carte cluster prints OBF:1v8w1uh21z7k1ym71z7i1ugo1v9q, and encr.sh -kettle cluster prints Encrypted 2be98afc86aa7f2e4cb1aa265cd86aac8" width="800">
<figcaption>The password cluster, in both encodings</figcaption>
</figure>
</div>

Use these values, not the example in the guide's section 6.3: the master's file takes the first, and each slave's file the second, in both its places.

> **Under the hood:**
>
> #### Two encodings, for two readers
>
> `-carte` gives Jetty's `OBF:` form. A Carte server reads the `<password>` of its own `<slaveserver>` into its web server's user list, and decodes `OBF:` or `Encrypted ` there: either way, callers send the plain password. A slave's file is also read by Pentaho Data Integration, which decodes only its own `Encrypted ` form (`-kettle`), or plain text. The `<masters>` entry is the password the slave sends when it registers: given the `OBF:` string, it sends it as it is, the master answers `401 Unauthorized`, and the slave stops. The slave's own `<password>` goes to the master at registration too, and the master uses it for its 30-second checks of the slave: given `OBF:`, those checks fail, and the master marks the slave inactive. The guide's section 6.5 puts `OBF:` in both places; a slave needs `Encrypted ` in both.
>
> **Why it matters:** both forms are only encodings: anyone with `encr.sh` reverses them. They keep the password from being read over a shoulder, not from someone who can read the file, so the files stay readable by `pentaho` only.

2. On `carte-master`, create the master's configuration as the `pentaho` user, for example with `sudo -u pentaho nano /opt/pentaho/design-tools/data-integration/carte-master-config.xml`, and paste the guide's master configuration (section 6.4):

   ```xml
   <slave_config>
     <slaveserver>
       <name>CarteMaster</name>
       <hostname>10.0.1.40</hostname>
       <port>9001</port>
       <username>cluster</username>
       <password>OBF:1v8w1uh21z7k1ym71z7i1ugo1v9q</password>
       <master>Y</master>
     </slaveserver>
     <max_log_lines>0</max_log_lines>
     <max_log_timeout_minutes>0</max_log_timeout_minutes>
     <object_timeout_minutes>240</object_timeout_minutes>
   </slave_config>
   ```

3. On `carte-slave-01`, create `/opt/pentaho/design-tools/data-integration/carte-slave-config.xml` the same way, with the guide's slave configuration (section 6.5) and one change: both passwords, the master's under `<masters>` and the slave's own, in the `Encrypted ` form:

   ```xml
   <slave_config>
     <masters>
       <slaveserver>
         <name>CarteMaster</name>
         <hostname>10.0.1.40</hostname>
         <port>9001</port>
         <username>cluster</username>
         <password>Encrypted 2be98afc86aa7f2e4cb1aa265cd86aac8</password>
         <master>Y</master>
       </slaveserver>
     </masters>
     <report_to_masters>Y</report_to_masters>
     <slaveserver>
       <name>CarteSlaveOne</name>
       <hostname>10.0.1.41</hostname>
       <port>9002</port>
       <username>cluster</username>
       <password>Encrypted 2be98afc86aa7f2e4cb1aa265cd86aac8</password>
       <master>N</master>
       <get_properties_from_master>CarteMaster</get_properties_from_master>
       <override_existing_properties>Y</override_existing_properties>
     </slaveserver>
   </slave_config>
   ```

<div align="center">
<figure>
<img src="../_assets/images/ha-03-slave-config.png" alt="nano showing carte-slave-config.xml on carte-slave-01: under masters, CarteMaster on 10.0.1.40 port 9001 with user cluster and the password in the Encrypted form; report_to_masters Y; then the slave itself, CarteSlaveOne on 10.0.1.41 port 9002, its password in the Encrypted form too" width="800">
<figcaption>carte-slave-01's file: both passwords in the Encrypted form</figcaption>
</figure>
</div>

4. On `carte-slave-02`, create the same file with two values changed: `<name>CarteSlaveTwo</name>` and `<hostname>10.0.1.42</hostname>`. The port stays `9002`, as section 6.5 has it; the guide's port table (section 1.3) lists `9003` for this slave, which works too, since it is a different host.

5. On each host, create the Carte service (guide section 6.8). On `carte-master` the unit starts `carte-master-config.xml`:

   ```bash
   sudo tee /etc/systemd/system/carte.service > /dev/null <<'EOF'
   [Unit]
   Description=Pentaho Carte Server
   After=network.target

   [Service]
   Type=simple
   User=pentaho
   WorkingDirectory=/opt/pentaho/design-tools/data-integration
   ExecStart=/opt/pentaho/design-tools/data-integration/carte.sh carte-master-config.xml
   Restart=on-failure
   RestartSec=10

   [Install]
   WantedBy=multi-user.target
   EOF
   ```

   On both slaves, create the same unit with two changes: `carte-slave-config.xml` at the end of `ExecStart`, and `Restart=always` in place of `Restart=on-failure`. The guide's unit names `carte-master-config.xml` on every host; a slave started with it would be a second master.

   A slave needs `Restart=always` because of how it fails. A slave that cannot register, for example because it started before the master answered, logs `Unable to register to master slave server` and exits with status 0. systemd counts that as success, so with `Restart=on-failure` the slave stays down, and `systemctl is-active carte` says `inactive`. That happens after any restart of the lab machine, to whichever slave starts first. With `Restart=always`, systemd starts the slave again 10 seconds later, until the master answers. `systemctl stop carte` still stops it for good.

6. Start the master, then, once it answers, the two slaves:

   ```bash
   sudo systemctl daemon-reload
   sudo systemctl enable carte
   sudo systemctl start carte
   ```

<div align="center">
<figure>
<img src="../_assets/images/ha-03-start.png" alt="Terminal on carte-master: the Carte service enabled and started, and systemctl status shows Pentaho Carte Server loaded and active (running)" width="800">
<figcaption>The Carte master running as a service</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### Each slave announces itself to the master
>
> With `<report_to_masters>Y</report_to_masters>`, a slave contacts every master in its `<masters>` list when it starts and registers its own `<slaveserver>` details. The master keeps that list and checks the slaves it holds; the guide's section 6 puts that at every 30 seconds. `get_properties_from_master` copies the master's Kettle variables to the slave, and `override_existing_properties` lets them replace the slave's own.
>
> **Why it matters:** a dynamic clustering schema needs to know only the master: in the words of Spoon's **Dynamic cluster** option, it "gets the list of slave servers from the first master slave server it can contact". Slaves can then join and leave without editing a schema.

<div align="center">
<figure>
<img src="../_assets/images/carte-master-slaves.png" alt="CarteMaster on carte-master, 10.0.1.40:9001, master Y, keeps the slave list. CarteSlaveOne on carte-slave-01, 10.0.1.41:9002, and CarteSlaveTwo on carte-slave-02, 10.0.1.42:9002, both master N with report_to_masters Y, register with it at start, and the master checks each one every 30 seconds. curl on :9001/kettle/getSlaves/ lists both slaves. Spoon's HA_Carte_Cluster names all three servers with Dynamic cluster cleared; a dynamic schema, not used here, would list only the master." width="800">
<figcaption>The slaves register with the master, which keeps the list that getSlaves returns</figcaption>
</figure>
</div>

Read the diagram from the slaves up. Each slave registers with `CarteMaster` when it starts (1), and the master then checks each slave it holds (2); that list is what the `getSlaves` call in the next step returns. On the left, Spoon's schema `HA_Carte_Cluster`, which you define in part 3, names all three servers itself, because this workshop leaves **Dynamic cluster** cleared. The gray box is the alternative: a dynamic schema would name only the master and take the slaves from it.

7. From your lab machine, check that the master is online, then ask it which slaves have registered:

   ```bash
   curl -s -u cluster:cluster "http://10.0.1.40:9001/kettle/status/?xml=Y" | grep statusdesc
   curl -s -u cluster:cluster http://10.0.1.40:9001/kettle/getSlaves/ | grep -E "<name>|<active>"
   ```

> **Success:** Checkpoint: `<statusdesc>Online</statusdesc>`, then a `<name>` line for each slave, `Dynamic slave [10.0.1.41:9002]` and `Dynamic slave [10.0.1.42:9002]`, each followed by `<active>Y</active>`. A slave still `<active>N</active>` after 30 seconds has its own password in the `OBF:` form: see the panel after step 1. The installation guide's `serverStatus` answers `404` in 11.0: the endpoint is `status`. The master names the slaves it learns by their address; `CarteSlaveOne` and `CarteSlaveTwo` are the names they give themselves, and the names you give them in Spoon.

<div align="center">
<figure>
<img src="../_assets/images/ha-03-get-slaves.png" alt="Terminal on the lab machine: the master's status says statusdesc Online, and getSlaves lists Dynamic slave [10.0.1.41:9002] and Dynamic slave [10.0.1.42:9002], both active Y" width="800">
<figcaption>The master is online, and both slaves have registered</figcaption>
</figure>
</div>

### 3. Define the Cluster in Spoon

> **Note:**
>
> #### Define the Cluster in Spoon
>
> Spoon needs the servers and a clustering schema before a step can run on the cluster. You define them on the **View** tab of a transformation (guide section 6.10).

1. On your lab machine, start Spoon from a terminal:

```bash
cd ~/Pentaho/design-tools/data-integration
./spoon.sh
```

On a Windows workstation the client is usually in `C:\Pentaho\design-tools\data-integration`, started with `.\spoon.bat`; the dialogs are the same.

2. Select **File > New > Transformation** (`Ctrl+N`).
3. On the **View** tab, right-click **Slave server** and select **New...**. The **Slave Server dialog** opens.
4. On the **Service** tab, set **Server name** to `CarteMaster`, **Hostname or IP address** to `10.0.1.40`, **Port (empty is port 80)** to `9001`, **Username** to `cluster` and **Password** to `cluster`. Leave **Web App Name (required for Pentaho Server)** empty, which is only for a Pentaho Server acting as the master, and **Use https protocol** cleared. Select **Is the master**, then select **OK**.
5. Add the two slaves the same way, with **Is the master** cleared:

| Server name     | Hostname or IP address | Port (empty is port 80) | Username  | Password  | Is the master |
| --------------- | ---------------------- | ----------------------- | --------- | --------- | ------------- |
| `CarteMaster`   | `10.0.1.40`            | `9001`                  | `cluster` | `cluster` | selected      |
| `CarteSlaveOne` | `10.0.1.41`            | `9002`                  | `cluster` | `cluster` | cleared       |
| `CarteSlaveTwo` | `10.0.1.42`            | `9002`                  | `cluster` | `cluster` | cleared       |

> **Success:** Checkpoint: **Slave server** on the **View** tab lists `CarteMaster`, `CarteSlaveOne` and `CarteSlaveTwo`.

<div align="center">
<figure>
<img src="../_assets/images/ha-03-spoon-slave.png" alt="Spoon's Slave Server dialog, Service tab, for CarteMaster: Server name CarteMaster, Hostname or IP address 10.0.1.40, Port 9001, Username cluster, the password masked, and Is the master selected" width="800">
<figcaption>The Slave Server dialog for CarteMaster</figcaption>
</figure>
</div>

6. Right-click **Kettle cluster schemas** and select **New...**. The **Clustering schema dialog** opens.
7. Set **Schema name** to `HA_Carte_Cluster`, the guide's example. Leave **Port**, the first of the ports the servers use to pass rows to one another, as it is, and leave **Dynamic cluster** cleared: this cluster's servers are fixed.
8. Next to **Slave servers**, select **Select slave servers**. In **Select the servers**, select `CarteMaster`, `CarteSlaveOne` and `CarteSlaveTwo`, and select **OK**.

> **Success:** Checkpoint: the **Slave servers** grid lists `CarteMaster`, `CarteSlaveOne` and `CarteSlaveTwo`, and **Master?** reads `Y` for `CarteMaster` only. **Port** is `40000`, the first of the ports the servers pass rows on.

<div align="center">
<figure>
<img src="../_assets/images/ha-03-spoon-schema.png" alt="Spoon's Clustering schema dialog: Schema name HA_Carte_Cluster, Port 40000, Dynamic cluster cleared, and the Slave servers grid listing CarteMaster, CarteSlaveOne and CarteSlaveTwo with their service URLs, CarteMaster marked as the master" width="800">
<figcaption>HA_Carte_Cluster and its three servers</figcaption>
</figure>
</div>

9. Select **OK** to close the **Clustering schema dialog**. **Kettle cluster schemas** on the **View** tab now lists `HA_Carte_Cluster`.
10. On the **Design** tab, open the **Input** folder and drag **Generate Rows** onto the canvas.
11. Right-click **Generate Rows** and select **Clusters...**. In **Cluster schema**, select `HA_Carte_Cluster` and select **OK**.

> **Under the hood:**
>
> #### A clustered transformation is split into one for the master and one per slave
>
> When you run a transformation that has clustered steps, Pentaho Data Integration splits it. The clustered steps go into a slave transformation that runs on each slave server, and the rest into a master transformation on the master. Rows cross between them over sockets, starting at the schema's **Port**, which is what **Sockets buffer size**, **Sockets flush interval (rows)** and **Sockets data compressed?** tune.
>
> **Why it matters:** the cluster spreads the rows of one transformation across machines, and a slave that stops can be left out of a dynamic schema. It is the Pentaho Data Integration counterpart of the server cluster in the previous workshop.

12. On the **View** tab, right-click `HA_Carte_Cluster` and select **Monitor all slave servers**.

> **Success:** Checkpoint: **Generate Rows** carries the mark `Cx2` on the canvas, clustered on two slaves, and Spoon opens a monitoring tab for each of the three servers.

<div align="center">
<figure>
<img src="../_assets/images/ha-03-spoon-canvas.png" alt="Spoon's canvas with tr_ha_cluster_rows: Generate Rows and Count rows marked as clustered on HA_Carte_Cluster, then Add up the counts and Write to log" width="800">
<figcaption>Steps marked as clustered on the canvas</figcaption>
</figure>
</div>

### 4. Run a Transformation on the Cluster

> **Note:**
>
> #### Run a Transformation on the Cluster
>
> A transformation built the way part 3 starts, finished: **Generate Rows** and **Count rows** run on `HA_Carte_Cluster`, so each slave generates 100,000 rows and counts its own; **Add up the counts** and **Write to log** run on the master. A job runs it with **Run clustered** set, the way a scheduler would.

1. Download [tr_ha_cluster_rows.ktr](./files/solution/tr_ha_cluster_rows.ktr) and [jb_run_clustered.kjb](./files/solution/jb_run_clustered.kjb) from **Lab Files**. Both save to your **Downloads** folder: the job finds the transformation beside it. To look at them in Spoon first, open the transformation from **Lab Files** with **Open in Pentaho Data Integration**: its **View** tab has the three servers and `HA_Carte_Cluster` as you defined them in part 3, and the two clustered steps carry the mark `Cx2`.
2. Run the job from a terminal on your lab machine, with Kitchen:

   ```bash
   cd ~/Pentaho/design-tools/data-integration
   ./kitchen.sh -file="$HOME/Downloads/jb_run_clustered.kjb" -level=Basic 2>/dev/null | grep -E "cluster|Finished"
   ```

> **Success:** Checkpoint: within about 10 seconds, `All transformations in the cluster have finished.` and `Kitchen - Finished!`.

<div align="center">
<figure>
<img src="../_assets/images/ha-03-kitchen.png" alt="Terminal on the lab machine: Kitchen runs jb_run_clustered.kjb: Starting entry Run on HA_Carte_Cluster, All transformations in the cluster have finished, the entry finished with result true, and Kitchen - Finished!" width="800">
<figcaption>The job runs the transformation on the cluster</figcaption>
</figure>
</div>

3. Ask each server which transformations it ran:

   ```bash
   for s in 10.0.1.40:9001 10.0.1.41:9002 10.0.1.42:9002; do
     echo "$s: $(curl -s -u cluster:cluster "http://$s/kettle/status/?xml=Y" | grep -o '<transname>tr_ha[^<]*</transname>' | tail -1)"
   done
   ```

> **Success:** Checkpoint: `tr_ha_cluster_rows (master)` on `10.0.1.40:9001`, `tr_ha_cluster_rows (HA_Carte_Cluster:CarteSlaveOne)` on `10.0.1.41:9002`, and `tr_ha_cluster_rows (HA_Carte_Cluster:CarteSlaveTwo)` on `10.0.1.42:9002`.

<div align="center">
<figure>
<img src="../_assets/images/ha-03-where.png" alt="Terminal on the lab machine: 10.0.1.40:9001 ran tr_ha_cluster_rows (master), 10.0.1.41:9002 tr_ha_cluster_rows (HA_Carte_Cluster:CarteSlaveOne), and 10.0.1.42:9002 tr_ha_cluster_rows (HA_Carte_Cluster:CarteSlaveTwo)" width="800">
<figcaption>One transformation, three transformations, on three servers</figcaption>
</figure>
</div>

4. Read the master transformation's log: what **Write to log** printed on `CarteMaster`. Carte sends the log compressed, so `python3` unpacks it. Spoon's `CarteMaster` monitoring tab, from part 3, shows the same log for `tr_ha_cluster_rows (master)`.

   ```bash
   M=http://10.0.1.40:9001/kettle
   ID=$(curl -s -u cluster:cluster "$M/status/?xml=Y" | grep -A1 '<transname>tr_ha_cluster_rows (master)</transname>' | grep -o '<id>[^<]*' | tail -1 | cut -c5-)
   curl -s -u cluster:cluster "$M/transStatus/?name=tr_ha_cluster_rows%20(master)&id=$ID&xml=Y" | python3 -c "import sys,re,base64,gzip,html; s=html.unescape(sys.stdin.read()); print(gzip.decompress(base64.b64decode(re.search(r'CDATA\[(.*?)\]\]', s, re.S).group(1))).decode())" | grep -E "Rows generated|total_rows|slaves"
   ```

> **Success:** Checkpoint: `Rows generated across the cluster`, `total_rows = 200000` and `slaves = 2`: each slave generated its 100,000 rows, and the master added the two counts.

<div align="center">
<figure>
<img src="../_assets/images/ha-03-total.png" alt="Terminal on the lab machine: the master transformation's log: Write to log.0 - Rows generated across the cluster, total_rows = 200000, slaves = 2" width="800">
<figcaption>The master adds up the slaves' counts: 200,000 rows</figcaption>
</figure>
</div>

Three transformations ran for the one you wrote. Here is how it was split.

> **Under the hood:**
>
> #### One transformation, three transformations
>
> With **Run clustered**, Pentaho Data Integration splits the transformation before it runs anything. The clustered steps become a slave transformation, sent to each slave; the rest becomes the master transformation, sent to the master. Where a hop crosses from a clustered step to an unclustered one, it puts a remote output step on each slave and a remote input step on the master, connected by a socket from the schema's **Port**, `40000` up. The job then monitors all three until they finish.
>
> **Why it matters:** the work of the clustered steps grows with the slaves: add a slave to the schema, and each one generates and counts its share. The step after the cluster, here **Add up the counts**, has to combine the slaves' partial results, which is why the slaves count and the master sums.

<div align="center">
<figure>
<img src="../_assets/images/carte-cluster-split.png" alt="Kitchen on the lab machine runs jb_run_clustered.kjb, Run clustered, and monitors all three parts. On each slave, CarteSlaveOne 10.0.1.41:9002 and CarteSlaveTwo 10.0.1.42:9002: Generate Rows, 100,000 rows, Count rows, Remote output. Sockets from port 40000 carry each count to the master, tr_ha_cluster_rows (master) on 10.0.1.40:9001: Remote input, Add up the counts, Write to log: total_rows = 200000, slaves = 2" width="800">
<figcaption>One transformation, split into a master transformation and one slave transformation per slave</figcaption>
</figure>
</div>

Read the diagram from the bottom up. Each slave runs the clustered steps on its own rows, and its **Remote output** sends the one row of its count over a socket to the master's **Remote input**. The master's steps, at the top right, see two rows arriving, which is where `slaves = 2` comes from. Kitchen, on the left, only sends the three transformations and watches them: no row passes through the lab machine.

::::

## Troubleshooting <!-- no-step -->

<details>
<summary>getSlaves lists no slave</summary>

Check each slave's log: `sudo journalctl -u carte -n 50`. `Unable to register to master slave server`, followed by a `NullPointerException`, means the master refused the slave: its `<masters>` entry must carry the master's user and its password in the `Encrypted ` form, or plain, not `OBF:` (part 2, step 1). A slave must also reach `10.0.1.40:9001`. Restart the slave after a fix: `sudo systemctl restart carte`.

</details>

<details>
<summary>getSlaves shows a slave with active N</summary>

The slave registered, but the master's checks of it fail. If the slave is running, its own `<password>` in `carte-slave-config.xml` is in the `OBF:` form: the master received it as it is, and sends it back unchanged. Put it in the `Encrypted ` form (part 2, step 1), restart the slave, and ask again after 30 seconds. A dynamic cluster schema uses only active slaves.

</details>

<details>
<summary>curl returns 401</summary>

The user or password doesn't match the server's configuration file. The file holds the obfuscated value; `curl` and Spoon send the plain password, `cluster`.

</details>

<details>
<summary>Your jobs live in the Pentaho Repository</summary>

Each Carte server then needs your `repositories.xml`: copy it from the `.kettle` folder of your workstation to `/opt/pentaho/.kettle/` on each Carte host (guide section 6.6). For the Pentaho Server itself to act as the master, see the proxy trusting filter in section 6.9.

</details>

## Lab Files

Click a file to download. For `.ktr` and `.kjb` files, **Open in Pentaho Data Integration** launches Pentaho Data Integration with the file loaded. If Pentaho Data Integration is already running, the path is copied to your clipboard — switch to Pentaho Data Integration and press `Ctrl+O`, `Ctrl+V`, `Enter`.

The workshop follows section 6 of the installation guide, `Pentaho-HA-Installation-Guide.md`, in the **Lab Files** of [Deploy Pentaho in HA](../02-ha-deploy/guide.md).

### Solution <!-- no-step -->

The configuration files in part 2 and the Spoon definitions in part 3 are the finished cluster. Part 4 runs this transformation on it, through this job:

[tr_ha_cluster_rows.ktr](./files/solution/tr_ha_cluster_rows.ktr) <button data-launch="spoon" data-path="files/solution/tr_ha_cluster_rows.ktr">Open in Pentaho Data Integration</button> <button data-graph="files/solution/tr_ha_cluster_rows.ktr">View graph</button>

[jb_run_clustered.kjb](./files/solution/jb_run_clustered.kjb) <button data-launch="spoon" data-path="files/solution/jb_run_clustered.kjb">Open in Pentaho Data Integration</button> <button data-graph="files/solution/jb_run_clustered.kjb">View graph</button>
