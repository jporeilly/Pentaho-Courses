# Change the SHUTDOWN Port & Command

> **Warning:**
>
> #### Workshop - Change the SHUTDOWN Port & Command
>
> Tomcat listens on a port for one word, and stops when it hears it. Out of the box that is port `8005` and the word `SHUTDOWN`, which every Tomcat guide on the internet prints. Prove that anyone on the machine can stop your server with it, then move the port and replace the word with a secret.
>
> **What you'll do**
>
> * Stop the server with nothing but the shutdown port and the word `SHUTDOWN`
> * Move the port to `8015`, bind it to `127.0.0.1`, and set a random command
> * Check that the service still stops cleanly through `stop-pentaho.sh`
>
> **Prerequisites:** [Secure & HttpOnly Cookies](../06-tomcat-secure-cookies/guide.md)
>
> **Estimated time:** 10 minutes

<figure>

<figcaption class="pcm-video-caption">Walkthrough: coming soon</figcaption>

</figure>

---

> **Note:**
>
> #### The port is local, the risk is not zero
>
> The shutdown port listens on the loopback address only, so it cannot be reached across the network. But every user and every process on the server can reach it: a compromised plugin, a script run by the wrong account, or a colleague's test. Treat the command like a password.

:::: tabs

### 1. Stop the Server with One Word

1. Look at the `<Server>` element and the port it opens:

```bash
grep '<Server ' /opt/pentaho/server/pentaho-server/tomcat/conf/server.xml
ss -ltn | grep 8005
```

> **Success:** Checkpoint: `<Server port="8005" shutdown="SHUTDOWN">`, and a `LISTEN` line on `[::ffff:127.0.0.1]:8005` (the loopback address, as Java's dual-stack socket shows it).

<div align="center">
<figure>
<img src="../_assets/images/adm-07-server-shipped.png" alt="Terminal: the shipped Server element, port 8005 and shutdown SHUTDOWN" width="800">
<figcaption>The shipped shutdown port and command</figcaption>
</figure>
</div>

2. As your own user, without `sudo`, send the word to the port with Bash's built-in network redirect, and wait for the service to stop (about 45 seconds on the lab VM; the loop gives up after two minutes):

```bash
echo SHUTDOWN > /dev/tcp/127.0.0.1/8005
for i in $(seq 24); do systemctl is-active -q pentaho-server || break; sleep 5; done; systemctl is-active pentaho-server
```

> **Success:** Checkpoint: `inactive`. An unprivileged user stopped the Pentaho Server, and `systemd` did not restart it, because Tomcat exited cleanly.

3. Start the server again:

```bash
sudo systemctl start pentaho-server
until curl -sf -o /dev/null http://localhost:8080/pentaho/Login; do sleep 5; done; echo ready
```

### 2. Change the Port and the Command

1. Generate a random command, and copy it:

```bash
openssl rand -hex 16
```

2. Stop the Pentaho Server **before** you edit `server.xml`:

```bash
sudo systemctl stop pentaho-server
```

> **Warning:** The stop script reads the port and the command from `server.xml`. Change them while the server runs, and the stop sends the new command to the new port while Tomcat still listens on the old one: the service waits out its stop timeout and is killed.

3. Open `server.xml`:

```bash
sudo nano /opt/pentaho/server/pentaho-server/tomcat/conf/server.xml
```

4. Change the `<Server>` element near the top of the file, with your random command in `shutdown`, and save the file:

```xml
<Server port="8015" address="127.0.0.1" shutdown="5f1c0e9a3b7d4e2a8c6b9d0e1f2a3b4c">
```

5. Make `server.xml` unreadable to other users, since it now holds a secret:

```bash
sudo chmod 640 /opt/pentaho/server/pentaho-server/tomcat/conf/server.xml
```

<div align="center">
<figure>
<img src="../_assets/images/adm-07-server-new.png" alt="nano showing the Server element with port 8015, address 127.0.0.1 and a random 32-character shutdown command" width="800">
<figcaption>Port 8015 on 127.0.0.1, with a random command</figcaption>
</figure>
</div>

### 3. Test

1. Start the server and look at the ports:

```bash
sudo systemctl start pentaho-server
until curl -sf -o /dev/null http://localhost:8080/pentaho/Login; do sleep 5; done
ss -ltn | grep -E ':80(05|15)\b'
```

> **Success:** Checkpoint: one `LISTEN` line, on `[::ffff:127.0.0.1]:8015`; nothing on `8005`.

2. Send the old word to the new port:

```bash
echo SHUTDOWN > /dev/tcp/127.0.0.1/8015
sleep 5; curl -s -o /dev/null -w '%{http_code}\n' http://localhost:8080/pentaho/Login
```

> **Success:** Checkpoint: `200`. The server ignored the wrong command and kept running.

3. Stop and start the service the proper way, and time the stop:

```bash
time sudo systemctl stop pentaho-server
sudo systemctl start pentaho-server
```

> **Success:** Checkpoint: the stop finishes in well under the unit's 120-second timeout (about 35 seconds on the lab VM), with no `SIGKILL` in `sudo journalctl -u pentaho-server`.

<div align="center">
<figure>
<img src="../_assets/images/adm-07-ports.png" alt="Terminal: one listener on 127.0.0.1:8015, and 200 from the login page after sending SHUTDOWN to it" width="800">
<figcaption>The wrong command on the new port changes nothing</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### stop-pentaho.sh is a client of the shutdown port
>
> `stop-pentaho.sh` runs `catalina.sh stop`, which reads the `port`, `address` and `shutdown` values from `server.xml`, opens the port and writes the command. Tomcat compares what it reads with its own `shutdown` value and stops only on a match. You could disable the port with `port="-1"`, but then the stop script has nothing to talk to and `systemd` must kill the process.
>
> **Why it matters:** a changed port and a secret command keep the clean stop and close the one-word attack.

::::

## Lab Files

Click a file to download. It saves to your **Downloads** folder, where this lab's commands expect it.

### Solution <!-- no-step -->

The finished change as a script: it stops the server, sets port `8015`, `127.0.0.1` and a new random command, restricts `server.xml` and starts the server. Run it with `sudo bash ~/Downloads/change-shutdown-port.sh`.

[change-shutdown-port.sh](./files/solution/change-shutdown-port.sh)
