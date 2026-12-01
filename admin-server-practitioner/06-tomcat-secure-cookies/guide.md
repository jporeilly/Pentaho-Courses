# Secure & HttpOnly Cookies

> **Warning:**
>
> #### Workshop - Secure & HttpOnly Cookies
>
> The `JSESSIONID` cookie *is* a logged-in session: whoever holds it is the user. Mark it so scripts in the page cannot read it, so it is never sent over plain HTTP, and so other sites cannot make a browser send it along.
>
> **What you'll do**
>
> * Read the flags on the session cookie the server sets today
> * Add `<cookie-config>` with `http-only` and `secure` to the application's `web.xml`
> * Give every cookie `SameSite=Lax` with Tomcat's `CookieProcessor`
> * See where a Secure cookie stops a login, and why
>
> **Prerequisites:** [Enforce HTTPS](../05-tomcat-enforce-https/guide.md), with HTTP relaxed again
>
> **Estimated time:** 10 minutes

<figure>

<figcaption class="pcm-video-caption">Walkthrough: coming soon</figcaption>

</figure>

---

> **Note:**
>
> #### Three flags, two files
>
> `HttpOnly` and `Secure` are properties of the session cookie, so they belong to the Pentaho application's `WEB-INF/web.xml`. `SameSite` is written by Tomcat's cookie processor, so it belongs to `conf/context.xml`, where it covers every application.

:::: tabs

### 1. Read Today's Cookie

1. Ask the login page for its headers:

```bash
curl -sI http://localhost:8080/pentaho/Login | grep -i '^set-cookie'
```

> **Success:** Checkpoint: `Set-Cookie: JSESSIONID=...; Path=/pentaho; HttpOnly`: no `Secure`, no `SameSite`.

<div align="center">
<figure>
<img src="../_assets/images/adm-06-cookie-before.png" alt="nano showing the shipped session-config: tracking-mode COOKIE and session-timeout 120, with no cookie-config" width="800">
<figcaption>The shipped session-config: no cookie settings</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### Tomcat sets HttpOnly by default, and nothing else
>
> Since Tomcat 7 a context's `useHttpOnly` defaults to `true`, so the session cookie is already hidden from JavaScript (`document.cookie`). It still travels on any HTTP request to the server, and a page on another site can make the browser send it with a form post.
>
> **Why it matters:** a default you rely on is a default an upgrade or a colleague can change. Writing it down in `web.xml` makes it a setting you own.

### 2. Configure the Session Cookie

1. Stop the Pentaho Server:

```bash
sudo systemctl stop pentaho-server
```

2. Open the Pentaho application's `web.xml`:

```bash
sudo nano /opt/pentaho/server/pentaho-server/tomcat/webapps/pentaho/WEB-INF/web.xml
```

3. Press `Ctrl+W`, search for `session-timeout`, and add the `<cookie-config>` block under it, inside the existing `<session-config>`. Save the file.

```xml
<session-config>
  <tracking-mode>COOKIE</tracking-mode>
  <session-timeout>120</session-timeout>
  <cookie-config>
    <http-only>true</http-only>
    <secure>true</secure>
  </cookie-config>
</session-config>
```

> **Warning:** Add to the existing `<session-config>`; never add a second one. Tomcat refuses to deploy an application with two (`<session-config> element is limited to 1 occurrence`), and `/pentaho` answers `404`.

<div align="center">
<figure>
<img src="../_assets/images/adm-06-cookie-config.png" alt="nano showing session-config with session-timeout 120 and a cookie-config holding http-only true and secure true" width="800">
<figcaption>cookie-config inside the existing session-config</figcaption>
</figure>
</div>

### 3. Add SameSite

1. Open Tomcat's `context.xml`:

```bash
sudo nano /opt/pentaho/server/pentaho-server/tomcat/conf/context.xml
```

2. Add a cookie processor just before the closing `</Context>`, and save the file:

```xml
    <CookieProcessor sameSiteCookies="lax" />
</Context>
```

3. Start the server, wait for the login page, and read the cookie over HTTPS and over HTTP:

```bash
sudo systemctl start pentaho-server
until curl -sf -o /dev/null http://localhost:8080/pentaho/Login; do sleep 5; done
curl -sI --cacert /opt/pentaho/server/pentaho-server/tomcat/ssl/pentaho-server.crt https://localhost:8443/pentaho/Login | grep -i '^set-cookie'
curl -sI http://localhost:8080/pentaho/Login | grep -i '^set-cookie'
```

> **Success:** Checkpoint: both say `Set-Cookie: JSESSIONID=...; Path=/pentaho; Secure; HttpOnly; SameSite=Lax`.

<div align="center">
<figure>
<img src="../_assets/images/adm-06-set-cookie.png" alt="Terminal: both Set-Cookie headers end Path=/pentaho; Secure; HttpOnly; SameSite=Lax, and context.xml holds CookieProcessor sameSiteCookies=lax" width="800">
<figcaption>Secure, HttpOnly and SameSite=Lax on the session cookie</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### Lax keeps links working; Strict breaks them
>
> With `SameSite=Lax` a browser sends the cookie when the user follows a link to the server. It holds the cookie back on a form post, an image or a script request that another site triggers, which is how cross-site request forgery (CSRF) works. `Strict` holds the cookie back even when someone selects a link in an email, so every link to a report would land on the login page.
>
> **Why it matters:** `Lax` blocks the attack and keeps the links that scheduled emails and other applications send to the console.

### 4. See Where Secure Stops a Login

1. In a browser on the server, open `http://localhost:8080/pentaho` and log in as `admin` / `password`.

> **Success:** Checkpoint: you log in. Browsers treat `http://localhost` as a secure context, so they keep a `Secure` cookie for it.

2. If you can reach the server from another machine, open `http://<the server's IP address>:8080/pentaho` there and log in.

> **Success:** Checkpoint: the login page comes back after you log in. The browser dropped the `Secure` cookie over plain HTTP, so the server never sees your session. Over `https://<the server's IP address>:8443/pentaho` the same login works.

<div align="center">
<figure>
<img src="../_assets/images/adm-06-login-localhost.png" alt="The classic User Console Home page after logging in over http://localhost:8080 with the Secure cookie set" width="800">
<figcaption>Logged in over http://localhost: a secure context for the browser</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### A Secure cookie is the browser's half of enforcing HTTPS
>
> Tomcat sets the `Secure` flag on every response, HTTP or HTTPS. A browser stores a `Secure` cookie only from a secure origin and sends it only back to one: HTTPS, or `localhost`. So `secure=true` without the redirect from [Enforce HTTPS](../05-tomcat-enforce-https/guide.md) leaves remote users stuck on the login page.
>
> **Why it matters:** turn on `Secure` cookies and the HTTPS redirect together. In this course you work on `localhost`, so you can keep the flag on while HTTP stays open for the tools.

::::

## Lab Files

Click a file to download. It saves to your **Downloads** folder, where this lab's commands expect it.

### Solution <!-- no-step -->

The finished change as a script: it adds the `<cookie-config>` and the `CookieProcessor` (once each) and restarts the server. Run it with `sudo bash ~/Downloads/secure-cookies.sh`.

[secure-cookies.sh](./files/solution/secure-cookies.sh)
