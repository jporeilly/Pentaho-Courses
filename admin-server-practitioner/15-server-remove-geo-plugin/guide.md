# Remove the Geo Plugin

> **Warning:**
>
> #### Workshop - Remove the Geo Plugin
>
> The Geo Service plugin draws Analyzer's geo map visualizations and holds its location data in memory, about 200 MB of heap by Pentaho's own estimate. If your users do not map data, remove it, and get the memory back for the work they do.
>
> **What you'll do**
>
> * List the plugins the server has registered
> * Move the `pentaho-geo` plugin folder out of the server
> * Check that the server no longer registers it
>
> **Prerequisites:** [Remove Sample Data](../14-server-remove-sample-data/guide.md)
>
> **Estimated time:** 10 minutes

<figure>

<figcaption class="pcm-video-caption">Walkthrough: coming soon</figcaption>

</figure>

---

> **Note:**
>
> #### Ask before you remove
>
> Analyzer still works without the plugin, but any report that uses the **Geo Map** visualization stops drawing its map. On a server in use, ask the report owners first, or search the repository for `.xanalyzer` files that use it.

:::: tabs

### 1. List the Registered Plugins

1. Ask the server for its plugin ids:

```bash
curl -s -u admin:password http://localhost:8080/pentaho/api/plugin-manager/ids | tr ',' '\n' | grep -c '"'
curl -s -u admin:password http://localhost:8080/pentaho/api/plugin-manager/ids | grep -o '"pentaho-geo"'
du -sh /opt/pentaho/server/pentaho-server/pentaho-solutions/system/pentaho-geo
```

> **Success:** Checkpoint: about 30 plugins, `"pentaho-geo"` among them, and a `pentaho-geo` folder of about 53 MB.

<div align="center">
<figure>
<img src="../_assets/images/adm-15-plugins.png" alt="Terminal: the first registered plugin ids from /pentaho/api/plugin-manager/ids" width="800">
<figcaption>The plugin manager's list of registered plugins</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### A plugin is a folder in pentaho-solutions/system
>
> At start the server's plugin manager reads every folder in `pentaho-solutions/system` that holds a `plugin.xml`, and registers it under the name in that file. The Geo Service registers as `pentaho-geo`, loads its lifecycle listener and serves its resources under `/pentaho/plugin/pentaho-geo`. Take the folder away and the plugin manager never sees it.
>
> **Why it matters:** removing a platform plugin is a folder move and a restart, and putting it back is the same in reverse.

### 2. Move the Plugin Out

1. Stop the Pentaho Server:

```bash
sudo systemctl stop pentaho-server
```

2. Move the plugin to a folder you could restore it from:

```bash
sudo install -d -o pentaho -g pentaho /opt/pentaho/removed-plugins
sudo mv /opt/pentaho/server/pentaho-server/pentaho-solutions/system/pentaho-geo /opt/pentaho/removed-plugins/
ls /opt/pentaho/removed-plugins
ls /opt/pentaho/server/pentaho-server/pentaho-solutions/system | grep -c pentaho-geo
```

> **Success:** Checkpoint: `pentaho-geo` in `removed-plugins`, and `0`: the plugin folder is gone from `system`.

<div align="center">
<figure>
<img src="../_assets/images/adm-15-moved.png" alt="Terminal: pentaho-geo in /opt/pentaho/removed-plugins and 0 in pentaho-solutions/system" width="800">
<figcaption>The Geo plugin moved out</figcaption>
</figure>
</div>

3. Start the server, and wait for the login page:

```bash
sudo systemctl start pentaho-server
until curl -sf -o /dev/null http://localhost:8080/pentaho/Login; do sleep 5; done; echo ready
```

### 3. Check

1. Ask for the plugin ids again:

```bash
curl -s -u admin:password http://localhost:8080/pentaho/api/plugin-manager/ids | grep -c '"pentaho-geo"'
```

> **Success:** Checkpoint: `0`: the server no longer registers the Geo Service.

<div align="center">
<figure>
<img src="../_assets/images/adm-15-check.png" alt="Terminal: 0, the server no longer registers pentaho-geo" width="800">
<figcaption>pentaho-geo is no longer registered</figcaption>
</figure>
</div>

2. Log in to the User Console as `admin`.

> **Success:** Checkpoint: the console opens as before.

::::

## Lab Files

Click a file to download. It saves to your **Downloads** folder, where this lab's commands expect it.

### Solution <!-- no-step -->

The finished change as a script: it moves `pentaho-geo` to `/opt/pentaho/removed-plugins`, restarts the server and checks the plugin list. Run it with `sudo bash ~/Downloads/remove-geo-plugin.sh`.

[remove-geo-plugin.sh](./files/solution/remove-geo-plugin.sh)
