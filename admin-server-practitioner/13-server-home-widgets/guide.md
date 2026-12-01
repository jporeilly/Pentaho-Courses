# Disable Home Perspective Widgets

> **Warning:**
>
> #### Workshop - Disable Home Perspective Widgets
>
> The User Console's Home page opens on **Getting Started**: a product video, links to the Steel Wheels samples and tutorials. Useful for an evaluator, noise for a business user, and broken links once the samples are gone. Hide the widgets your users do not need.
>
> **What you'll do**
>
> * Look at the widgets on the Home page
> * Set `disabled_widgets` in the Home perspective's `config.properties`
> * Check the Home page after a restart
>
> **Prerequisites:** [Login Autocomplete](../12-server-login-autocomplete/guide.md)
>
> **Estimated time:** 15 minutes

<figure>

<figcaption class="pcm-video-caption">Walkthrough: coming soon</figcaption>

</figure>

---

> **Note:**
>
> #### Three widgets, three ids
>
> The classic Home page has three widgets you can switch off: **Getting Started** (`getting-started`), **Recents** (`recents`) and **Favorites** (`favorites`). The buttons on the left (**Browse Files**, **Create New**, **Manage Data Sources**, **Documentation**) stay.

:::: tabs

### 1. Look at the Home Page

1. In the browser, log in to `http://localhost:8080/pentaho` as `admin` / `password`.

> **Success:** Checkpoint: **Home** shows the four buttons, **Getting Started** with its **Welcome**, **Samples** and **Tutorials** tabs, **Recents** and **Favorites**.

<div align="center">
<figure>
<img src="../_assets/images/adm-13-home-before.png" alt="The classic Home page with Browse Files, Create New, Manage Data Sources and Documentation, Getting Started with Welcome, Samples and Tutorials tabs, Recents and Favorites" width="800">
<figcaption>Home with its three widgets</figcaption>
</figure>
</div>

2. Print the setting from the file that decides it:

```bash
grep -n '^disabled_widgets' /opt/pentaho/server/pentaho-server/tomcat/webapps/pentaho/mantle/home/properties/config.properties
```

> **Success:** Checkpoint: `8:disabled_widgets=`, empty.

### 2. Disable the Widgets

1. Stop the Pentaho Server:

```bash
sudo systemctl stop pentaho-server
```

2. Open `config.properties`:

```bash
sudo nano /opt/pentaho/server/pentaho-server/tomcat/webapps/pentaho/mantle/home/properties/config.properties
```

3. Set the existing `disabled_widgets` key, and save the file:

```properties
disabled_widgets=getting-started,recents,favorites
```

4. Start the server, and wait for the login page:

```bash
sudo systemctl start pentaho-server
until curl -sf -o /dev/null http://localhost:8080/pentaho/Login; do sleep 5; done; echo ready
```

<div align="center">
<figure>
<img src="../_assets/images/adm-13-config.png" alt="nano showing config.properties with disabled_widgets=getting-started,recents,favorites" width="800">
<figcaption>disabled_widgets in the Home perspective's config.properties</figcaption>
</figure>
</div>

### 3. Check

1. Log out of the User Console (**admin > Log Out**), log in again, and look at **Home**.

> **Success:** Checkpoint: only the four buttons on the left: no **Getting Started**, no **Recents**, no **Favorites**.

<div align="center">
<figure>
<img src="../_assets/images/adm-13-home-after.png" alt="The classic Home page with only the four buttons on the left" width="800">
<figcaption>Home without the widgets</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### The Home page reads its configuration from the browser
>
> The classic console's Home page runs in the browser. It fetches `mantle/home/properties/config.properties` from the server when it loads, and each widget checks its id against `disabled_widgets` before it draws. The same file holds the YouTube and Brightcove ids of the Getting Started videos and the repository paths of its sample links. That is why the browser can keep showing the old page until you log in again, and why the change lives in `webapps/pentaho`, which an upgrade replaces.
>
> **Why it matters:** keep a list of every file you change under `webapps/pentaho`, and re-apply it after each upgrade. The capstone asks you for that list.

::::

## Lab Files

Click a file to download. It saves to your **Downloads** folder, where this lab's commands expect it.

### Solution <!-- no-step -->

The finished change as a script: it sets `disabled_widgets` and restarts the server. Run it with `sudo bash ~/Downloads/disable-home-widgets.sh`.

[disable-home-widgets.sh](./files/solution/disable-home-widgets.sh)
