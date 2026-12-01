# Disable "Login as an Evaluator"

> **Warning:**
>
> #### Workshop - Disable "Login as an Evaluator"
>
> Out of the box, both login pages offer to log you in as a sample user and show the sample names and passwords to anyone who opens them. On a production server that is an invitation. Turn it off with one setting, and check both pages.
>
> **What you'll do**
>
> * See the evaluator panel on the classic and the new login page
> * Set `login-show-sample-users-hint` to `false` in `pentaho.xml`
> * Check the setting through the login plugin's own API and in the browser
>
> **Prerequisites:** [Remove Unwanted Applications](../09-tomcat-remove-unwanted-apps/guide.md), with the server on `http://localhost:8080/pentaho`
>
> **Estimated time:** 10 minutes

<figure>

<figcaption class="pcm-video-caption">Walkthrough: coming soon</figcaption>

</figure>

---

> **Note:**
>
> #### Hiding the hint is not removing the users
>
> The setting hides the panel; the sample users `admin`, `suzy`, `pat` and `tiffany` still exist, with the password `password`. You change or remove them in [Users & Roles](../18-repository-users-and-roles/guide.md). Both changes together are what a production server needs.

:::: tabs

### 1. See the Evaluator Panel

1. In a browser, open `http://localhost:8080/pentaho/Login`.

> **Success:** Checkpoint: under **Log In**, a **Log in as an evaluator** link opens a panel with the sample administrator and business user, and buttons that log in as them.

<div align="center">
<figure>
<img src="../_assets/images/adm-11-evaluator-before.png" alt="The classic login page with Username, Password, Log In, the Switch to new login experience link and the Log in as an evaluator link" width="800">
<figcaption>The classic login page offering evaluator logins</figcaption>
</figure>
</div>

2. Select **Switch to new login experience** above the **Username** box.

> **Success:** Checkpoint: the new login page has a **Login as Evaluator** button with the same two users.

3. Ask the new login page's settings API what it was told:

```bash
curl -s http://localhost:8080/pentaho/plugin/login/api/v0/system-settings; echo
```

> **Success:** Checkpoint: the JSON ends with `"showUsers":true`.

### 2. Turn the Hint Off

1. Stop the Pentaho Server:

```bash
sudo systemctl stop pentaho-server
```

2. Open `pentaho.xml`:

```bash
sudo nano /opt/pentaho/server/pentaho-server/pentaho-solutions/system/pentaho.xml
```

3. Find `login-show-sample-users-hint` (`Ctrl+W`), set it to `false`, and save the file:

```xml
<login-show-sample-users-hint>false</login-show-sample-users-hint>
```

4. Start the server, and wait for the login page:

```bash
sudo systemctl start pentaho-server
until curl -sf -o /dev/null http://localhost:8080/pentaho/Login; do sleep 5; done; echo ready
```

<div align="center">
<figure>
<img src="../_assets/images/adm-11-pentaho-xml.png" alt="nano showing pentaho.xml with login-show-users-list false and login-show-sample-users-hint false" width="800">
<figcaption>The evaluator hint switched off in pentaho.xml</figcaption>
</figure>
</div>

### 3. Check Both Pages

1. Ask the API again:

```bash
curl -s http://localhost:8080/pentaho/plugin/login/api/v0/system-settings; echo
```

> **Success:** Checkpoint: `"showUsers":false`.

2. Reload `http://localhost:8080/pentaho/Login` in the browser, and select **Switch to new login experience** again.

> **Success:** Checkpoint: neither page shows the evaluator link or button. The classic page shows **Username**, **Password**, the login button and **Switch to new login experience**, which the next workshop removes.

<div align="center">
<figure>
<img src="../_assets/images/adm-11-login-after.png" alt="The classic login page with Username, Password and Log In, and no evaluator link" width="800">
<figcaption>No evaluator logins on the login page</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### Two login pages, one system setting
>
> The classic page, `PUCLogin.jsp`, reads `login-show-sample-users-hint` with `PentahoSystem.getSystemSetting` while it renders. The new login page is a browser application that asks the login plugin's `/api/v0/system-settings` and gets the same setting back as `showUsers`. The older `login-show-users-list`, just above it in `pentaho.xml`, controls a drop-down of user names and is already `false`.
>
> **Why it matters:** one line in `pentaho.xml` covers both pages, and the API gives you a check you can script after every upgrade.

::::

## Lab Files

Click a file to download. It saves to your **Downloads** folder, where this lab's commands expect it.

### Solution <!-- no-step -->

The finished change as a script: it sets the hint to `false`, restarts the server and prints the login plugin's settings. Run it with `sudo bash ~/Downloads/disable-evaluator-login.sh`.

[disable-evaluator-login.sh](./files/solution/disable-evaluator-login.sh)
