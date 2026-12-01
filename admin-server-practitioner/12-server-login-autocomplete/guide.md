# Login Autocomplete

> **Warning:**
>
> #### Workshop - Login Autocomplete
>
> A browser that remembers what was typed into a login form will offer it to the next person at the same computer. Find out which of the server's two login pages tells the browser not to, and keep users on that one.
>
> **What you'll do**
>
> * Read the `autocomplete` attribute on both login pages' fields
> * Set `show-new-login-page` to `false` in `pentaho.xml`
> * Check that the switch link is gone and the new page refuses logins
>
> **Prerequisites:** [Disable "Login as an Evaluator"](../11-server-evaluator-login/guide.md)
>
> **Estimated time:** 10 minutes

<figure>

<figcaption class="pcm-video-caption">Walkthrough: coming soon</figcaption>

</figure>

---

> **Note:**
>
> #### What autocomplete="off" does, and does not do
>
> On a form field, `autocomplete="off"` asks the browser not to offer values typed into that field before. Browsers honor it for form history. Most still offer their password manager on a login form, because users choose to save a password there; that is the user's decision, not the server's.

:::: tabs

### 1. Read the Fields

1. Print the input fields of the classic login page. `tr` joins the page's lines first, because the password field's attributes span three of them:

```bash
curl -s http://localhost:8080/pentaho/Login | tr -s ' \n' ' ' | grep -o '<input id="j_[a-z]*"[^>]*'
```

> **Success:** Checkpoint: two fields, `j_username` and `j_password`, each with `autocomplete="off"`.

2. In the browser, open `http://localhost:8080/pentaho/Login`, select **Switch to new login experience**, right-click the **Username** box and select **Inspect**.

> **Success:** Checkpoint: the developer tools show `<input id="username-input" placeholder="Your username..." required="" type="text" ...>`: no `autocomplete` attribute. The password field is the same.

<div align="center">
<figure>
<img src="../_assets/images/adm-12-fields.png" alt="Terminal: the classic page's j_username and j_password inputs, both with autocomplete=off" width="800">
<figcaption>The classic login page turns autocomplete off</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### The classic page is a JSP you can read; the new one is a compiled application
>
> `tomcat/webapps/pentaho/jsp/PUCLogin.jsp` writes its two inputs with `autocomplete="off"`. The new login page is a compiled browser application under `pentaho-solutions/system/login/webclient`, so its fields are not something to edit on the server. The page you can control is the one users reach, and `pentaho.xml` decides whether the classic page offers the switch.
>
> **Why it matters:** in 11.0 the two pages behave differently. Test the page your users actually see, not the one the documentation describes.

### 2. Keep Users on the Classic Page

1. Stop the Pentaho Server:

```bash
sudo systemctl stop pentaho-server
```

2. Open `pentaho.xml`:

```bash
sudo nano /opt/pentaho/server/pentaho-server/pentaho-solutions/system/pentaho.xml
```

3. Find `show-new-login-page` (`Ctrl+W`), set it to `false`, and save the file:

```xml
<show-new-login-page>false</show-new-login-page>
```

4. Start the server, and wait for the login page:

```bash
sudo systemctl start pentaho-server
until curl -sf -o /dev/null http://localhost:8080/pentaho/Login; do sleep 5; done; echo ready
```

<div align="center">
<figure>
<img src="../_assets/images/adm-12-pentaho-xml.png" alt="nano showing pentaho.xml with show-new-login-page set to false" width="800">
<figcaption>show-new-login-page set to false</figcaption>
</figure>
</div>

### 3. Check

1. Count the switch buttons on the classic page:

```bash
curl -s http://localhost:8080/pentaho/Login | grep -c 'onClick="redirectToNewLoginExperience()"'
```

> **Success:** Checkpoint: `0`. Reload `http://localhost:8080/pentaho/Login` in the browser: **Switch to new login experience** is gone.

2. Open the new page's address directly: `http://localhost:8080/pentaho/content/login/web/index.html`.

> **Success:** Checkpoint: **Log in to your Pentaho account** with the message **Login is currently disabled. Please contact your administrator.**, and no fields.

<div align="center">
<figure>
<img src="../_assets/images/adm-12-new-disabled.png" alt="The new login page saying Log in to your Pentaho account and Login is currently disabled. Please contact your administrator." width="800">
<figcaption>The new login page, switched off</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### One setting hides the link and switches the new page off
>
> `PUCLogin.jsp` shows the switch only when the login plugin is installed and `show-new-login-page` is `true`. The new page still loads from the login plugin, but with the setting `false` it shows the disabled message instead of its form. Users who bookmarked it see a clear message rather than a form without `autocomplete="off"`.
>
> **Why it matters:** you closed the second door with the same configuration file, without touching product code an upgrade would replace.

::::

## Lab Files

Click a file to download. It saves to your **Downloads** folder, where this lab's commands expect it.

### Solution <!-- no-step -->

The check and the change as a script: it counts the `autocomplete="off"` fields in `PUCLogin.jsp`, sets `show-new-login-page` to `false` and restarts the server. Run it with `sudo bash ~/Downloads/classic-login-only.sh`.

[classic-login-only.sh](./files/solution/classic-login-only.sh)
