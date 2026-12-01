# Remove Unwanted Applications

> **Warning:**
>
> #### Workshop - Remove Unwanted Applications
>
> Every application Tomcat deploys is code that answers requests. Audit what this Tomcat runs, check that the classic attack surface of a stock Tomcat is absent, and take out the one application a production Pentaho Server does not need.
>
> **What you'll do**
>
> * List the deployed applications and what each one is for
> * Check that Tomcat's Manager, Host Manager, examples and docs are absent
> * Check for active Tomcat users, an open AJP connector and directory listings
> * Move the Steel Wheels sample style application out of `webapps`
>
> **Prerequisites:** [Increase Memory Limits](../08-tomcat-memory-limits/guide.md)
>
> **Estimated time:** 10 minutes

<figure>

<figcaption class="pcm-video-caption">Walkthrough: coming soon</figcaption>

</figure>

---

> **Note:**
>
> #### Pentaho ships a trimmed Tomcat
>
> A Tomcat downloaded from Apache deploys `docs`, `examples`, `manager` and `host-manager`, and hardening guides start by deleting them. The Tomcat inside the Pentaho Server archive ships without them. Your job is to confirm that on your server, not to assume it, and to look at what is there instead.

:::: tabs

### 1. Audit the Applications

1. List the applications:

```bash
ls /opt/pentaho/server/pentaho-server/tomcat/webapps
du -sh /opt/pentaho/server/pentaho-server/tomcat/webapps/*
```

> **Success:** Checkpoint: four folders: `pentaho` (428 MB, the platform), `pentaho-style` (2 MB, the console's styles), `ROOT` (16 KB, the redirect from `/` to `/pentaho`) and `sw-style` (244 KB).

<div align="center">
<figure>
<img src="../_assets/images/adm-09-webapps.png" alt="Terminal: webapps holds pentaho, pentaho-style, ROOT and sw-style, and du shows 429M, 2.0M, 16K and 244K" width="800">
<figcaption>The four applications Tomcat deploys, and their sizes</figcaption>
</figure>
</div>

2. Check for Tomcat's own applications:

```bash
for app in docs examples manager host-manager; do
  ls -d /opt/pentaho/server/pentaho-server/tomcat/webapps/$app 2>/dev/null || echo "$app: not deployed"
done
```

> **Success:** Checkpoint: `docs: not deployed`, `examples: not deployed`, `manager: not deployed`, `host-manager: not deployed`.

| Application | What it is | Keep it? |
| --- | --- | --- |
| `pentaho` | The Pentaho Server and User Console | Yes |
| `pentaho-style` | Shared styles, icons and the login page images | Yes |
| `ROOT` | Sends `http://server:8080/` to `/pentaho` | Yes: users type the bare address |
| `sw-style` | Styles for the Steel Wheels sample content | No, on a production server |

### 2. Check the Rest of the Attack Surface

1. Print what is active in Tomcat's users file, connectors and listings, with the comments stripped:

```bash
python3 - <<'PY'
import re
conf = "/opt/pentaho/server/pentaho-server/tomcat/conf/"
strip = lambda f: re.sub(r"<!--.*?-->", "", open(conf + f).read(), flags=re.S)
print("tomcat-users entries:", re.findall(r"<(?:user|role)\b[^>]*>", strip("tomcat-users.xml")))
print("connector ports:", re.findall(r'<Connector[^>]*?port="(\d+)"', strip("server.xml")))
print("directory listings:", re.findall(r"<param-name>listings</param-name>\s*<param-value>(\w+)", strip("web.xml")))
PY
```

> **Success:** Checkpoint: `tomcat-users entries: []`, `connector ports: ['8080', '8443']` and `directory listings: ['false']`.

<div align="center">
<figure>
<img src="../_assets/images/adm-09-surface.png" alt="Terminal: tomcat-users entries [], connector ports 8080 and 8443, directory listings false" width="800">
<figcaption>No Tomcat users, two connectors, no listings</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### Pentaho does not use Tomcat's users or AJP
>
> Users log in through Spring Security against the Pentaho Repository (or LDAP), so `tomcat-users.xml` matters only to Tomcat's own Manager application, which is absent. Every user in it is commented out. The AJP connector on `8009`, which a web server in front of Tomcat would use, is also commented out, and the default servlet's `listings` is `false`, so a folder without an index page is never listed.
>
> **Why it matters:** an empty users file, two connectors and no listings is the state to keep. Check it again after every upgrade, and after anyone follows an internet guide to "add the Manager".

### 3. Remove sw-style

1. Stop the Pentaho Server:

```bash
sudo systemctl stop pentaho-server
```

2. Move `sw-style` out of `webapps`, to a folder you could put it back from:

```bash
sudo install -d -o pentaho -g pentaho /opt/pentaho/removed-webapps
sudo mv /opt/pentaho/server/pentaho-server/tomcat/webapps/sw-style /opt/pentaho/removed-webapps/
```

3. Start the server and check:

```bash
sudo systemctl start pentaho-server
until curl -sf -o /dev/null http://localhost:8080/pentaho/Login; do sleep 5; done
ls /opt/pentaho/server/pentaho-server/tomcat/webapps
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:8080/sw-style/
```

> **Success:** Checkpoint: `pentaho`, `pentaho-style` and `ROOT`, and `404` for `/sw-style/`.

<div align="center">
<figure>
<img src="../_assets/images/adm-09-removed.png" alt="Terminal: webapps without sw-style, and 404 for /sw-style/" width="800">
<figcaption>sw-style is gone from Tomcat</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### Moving beats deleting
>
> Tomcat deploys whatever folder is in `webapps` when it starts (`autoDeploy` is off in Pentaho's `server.xml`, so it does not watch for changes while running). A folder outside `webapps` is invisible to it, so the move removes the application exactly as a delete would, and `mv` puts it back. The Steel Wheels content that used these styles goes in [Remove Sample Data](../14-server-remove-sample-data/guide.md).
>
> **Why it matters:** on a production change you want a rollback that takes seconds.

::::

## Lab Files

Click a file to download. It saves to your **Downloads** folder, where this lab's commands expect it.

### Solution <!-- no-step -->

The audit and the removal as a script: it lists the applications, reports Tomcat's own four, moves `sw-style` to `/opt/pentaho/removed-webapps` and restarts the server. Run it with `sudo bash ~/Downloads/remove-unwanted-apps.sh`.

[remove-unwanted-apps.sh](./files/solution/remove-unwanted-apps.sh)
