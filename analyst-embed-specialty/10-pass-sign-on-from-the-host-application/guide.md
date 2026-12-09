# Pass Sign-On from the Host Application

> **Warning:**
>
> #### Workshop - Pass Sign-On from the Host Application
>
> See what an embedded report does for a browser with no Pentaho session, then try each way of giving it one: the browser's own session, URL parameter authentication (switched on for a few minutes, so you can see exactly what it exposes, and then off again), and a trusted host. You finish with a written sign-on decision for the lab's portal.
>
> **What you'll do**
>
> * Open the host page in an Incognito window and watch the embedded content refused.
> * Sign in once, and see every embedded item run as that user.
> * Turn on URL parameter authentication, find the password it leaves in the logs, and turn it off.
> * Inspect the Proxy Trusting Filter, and see which callers it trusts.
> * Write the sign-on decision for the Steel Wheels Portal.
>
> **Prerequisites:** [Overview of Sign-On for Embedded Content](../09-overview-of-sign-on-for-embedded-content/guide.md); `embed-inventory.prpt` in **Public > Embed**, from [Embed a Report with Parameters](../04-embed-a-report-with-parameters/guide.md); `sudo` on the lab machine, to stop and start the Pentaho Server.
>
> **Estimated time:** 45 minutes

---

> **Note:**
>
> #### Pass Sign-On from the Host Application
>
> The host page, `signon.html`, has three panels: one asks the Pentaho Server who it thinks the browser is, one embeds the inventory report, and one builds a URL with a user name and password in it. Every part of this workshop uses a Chrome **Incognito** window, so each one starts with no cookies.

:::: tabs

### 1. No Session, No Content

1. Open a terminal (**Ctrl+Alt+T**) and start the web server in this lab's folder:

```bash
cd ~/Workshop-EMB-Specialty/04-sign-on-and-styling/10-pass-sign-on-from-the-host-application
python3 serve.py
```

> **Success:** Checkpoint: `Serving /home/<you>/Workshop-EMB-Specialty/04-sign-on-and-styling/10-pass-sign-on-from-the-host-application at http://localhost:8000/  (Ctrl+C to stop)`. Leave the terminal open.

<div align="center">
<figure>
<img src="../_assets/images/l10-serve-started.png" alt="A terminal in the lab's folder after python3 serve.py, printing Serving, the lab folder's path, then at http://localhost:8000/ (Ctrl+C to stop)" width="800">
<figcaption>serve.py serving the lab's folder on port 8000</figcaption>
</figure>
</div>

2. In Google Chrome, open an Incognito window (**Ctrl+Shift+N**), and open `http://localhost:8000/signon.html` in it.

<div align="center">
<figure>
<img src="../_assets/images/l10-no-session.png" alt="An Incognito window at localhost:8000/signon.html: the green Steel Wheels Portal - Sign-On header, panel 1 and panel 2 each showing HTTP Status 401 - Unauthorized, and panel 3 with its warning and a Sign in by URL button" width="800">
<figcaption>No session: both Pentaho panels answer 401 Unauthorized</figcaption>
</figure>
</div>

> **Success:** Checkpoint: the host page loads, and both Pentaho panels show **HTTP Status 401 – Unauthorized**. No login box appears.

The Pentaho Server answered `401` and asked for a user name and password (`WWW-Authenticate: Basic`). Chrome does not show that request to sign in for a page framed from another origin, so the frames show the error page instead.

3. Press `F12`, open the **Network** tab, select **Doc**, and reload the page (`F5`). Select the `generatedContent` request, open **Headers**, and scroll to **Request Headers**.

<div align="center">
<figure>
<img src="../_assets/images/l10-no-session-headers.png" alt="The Network tab filtered to Doc: signon.html 200, userName 401 and generatedContent 401; the generatedContent request's headers show a Cookie with a JSESSIONID, Host localhost:8080, Referer http://localhost:8000/, Sec-Fetch-Dest iframe and Sec-Fetch-Site same-site" width="800">
<figcaption>The framed request: same-site, with a session no one has signed in to</figcaption>
</figure>
</div>

> **Success:** Checkpoint: the request went to `localhost:8080` with status `401`. **Sec-Fetch-Dest** is `iframe` and **Sec-Fetch-Site** is `same-site`. A **Cookie** with a `JSESSIONID` may be there: the server started a session for the first request, but nobody has signed in to it.

The host page is the same as in every earlier workshop. What changed is the browser: it has no signed-in Pentaho session to send.

### 2. Sign In Once

1. In the same Incognito window, open a new tab (**Ctrl+T**) and sign in to the User Console as `suzy`.

<button data-launch="puc">Log into Pentaho User Console</button>

2. Return to the host page's tab, and reload the page (`F5`).

<div align="center">
<figure>
<img src="../_assets/images/l10-signed-in.png" alt="The host page after signing in: panel 1 shows suzy, and panel 2 shows the Steel Wheels inventory report for Product Line: Classic Cars, with product codes, names, quantity in stock and buy price; the Network tab lists signon.html, userName and generatedContent, all 200" width="800">
<figcaption>Signed in once: both panels run as suzy</figcaption>
</figure>
</div>

> **Success:** Checkpoint: the first panel shows `suzy`, and the second shows the inventory report for Classic Cars. In the **Network** tab, `userName` and `generatedContent` now answer `200`.

3. Close the Incognito window (**Ctrl+Shift+W**), open a new one (**Ctrl+Shift+N**), and open `http://localhost:8000/signon.html` again.

> **Success:** Checkpoint: both panels show **HTTP Status 401 – Unauthorized** again, as in part 1: the session lived only in the window you closed.

Nothing on the host page changed between the two visits; only the cookies the browser held.

> **Under the hood:**
>
> #### The browser sent Pentaho's cookie to Pentaho, whoever asked
>
> Signing in to the User Console made the Pentaho Server attach the signed-in user to a session and set a `JSESSIONID` cookie for `localhost`. Every request the browser then made to the Pentaho Server carried it, including the requests from the host page's iframes, because `localhost:8000` and `localhost:8080` are two origins but one site (`Sec-Fetch-Site: same-site`), and browsers send same-site cookies with framed requests. Put the host on `portal.example.com` and Pentaho on `analytics.example.net`, and the same cookie becomes a third-party cookie, which current browsers block or restrict.
>
> **Why it matters:** single sign-on works by giving the browser that same session cookie without a second login, and it keeps working only while the host and Pentaho share a site, directly or through a reverse proxy.

### 3. URL Parameter Authentication, Briefly

> **Danger:** This part switches on a setting that puts passwords in URLs. Do it on the lab server only, and finish the part: its last steps switch the setting off again.

1. Open a second terminal (**Ctrl+Alt+T**). Stop the Pentaho Server, keep a copy of `security.properties`, switch the setting on, and check it:

```bash
sudo systemctl stop pentaho-server
cd /opt/pentaho/server/pentaho-server/pentaho-solutions/system
cp -p security.properties security.properties.bak
sed -i "s/^requestParameterAuthenticationEnabled=false/requestParameterAuthenticationEnabled=true/" security.properties
grep requestParameter security.properties
```

<div align="center">
<figure>
<img src="../_assets/images/l10-param-on.png" alt="A terminal after stopping the server, cd to the system folder, copying security.properties to security.properties.bak and the sed command; grep prints requestParameterAuthenticationEnabled=true" width="800">
<figcaption>requestParameterAuthenticationEnabled switched to true</figcaption>
</figure>
</div>

> **Success:** Checkpoint: `grep` prints `requestParameterAuthenticationEnabled=true`.

2. Start the server:

```bash
sudo systemctl start pentaho-server
```

3. When `http://localhost:8080/pentaho` shows the login page again, after a few minutes, close any Incognito window, open a new one, and open `http://localhost:8000/signon.html`. Press `F12` and open the **Network** tab with **Doc** selected, so the next requests are recorded.
4. In the third panel, select **Sign in by URL...**. Chrome asks for the **Pentaho user name**, with `suzy` filled in: select **OK**.

<div align="center">
<figure>
<img src="../_assets/images/l10-prompt-user.png" alt="A Chrome dialog, localhost:8000 says, Pentaho user name, with suzy in the box, and Cancel and OK, over the host page with its two 401 panels" width="800">
<figcaption>The host page asks for a user name</figcaption>
</figure>
</div>

5. When it asks for the password, type `suzy`'s password from [Before You Start](../01-before-you-start/guide.md) and select **OK**. Wait for the report to appear, then select **Ask again** in the first panel.

<div align="center">
<figure>
<img src="../_assets/images/l10-by-url.png" alt="The host page with panel 1 showing suzy, panel 2 showing the Classic Cars inventory report, and under panel 3 the URL it built, ending userid=suzy&amp;password=********" width="800">
<figcaption>Signed in by URL; the page shows the password masked</figcaption>
</figure>
</div>

> **Success:** Checkpoint: the report panel shows the report, and the first panel shows `suzy`. The page shows the URL it built with the password masked as `********`.

6. In the **Network** tab, select the `generatedContent` request and look at its **Request URL** under **Headers**.

<div align="center">
<figure>
<img src="../_assets/images/l10-url-password.png" alt="The generatedContent request's Headers: the Request URL ends with userid=suzy&amp;password= followed by the password in clear text, Request Method GET, Status Code 200 OK" width="800">
<figcaption>The request URL carries the password in clear text</figcaption>
</figure>
</div>

> **Success:** Checkpoint: the request URL ends with `&userid=suzy&password=` and the password you typed, in clear text. The mask was only on the host page's display.

7. In the second terminal, search the Pentaho Server's access log for it:

```bash
grep -h "userid=" /opt/pentaho/server/pentaho-server/tomcat/logs/localhost_access.*.log
```

<div align="center">
<figure>
<img src="../_assets/images/l10-access-log.png" alt="grep printing two access log lines, each a GET of generatedContent from 0:0:0:0:0:0:0:1 whose query string ends userid=suzy&amp;password= and the password, with status 200" width="800">
<figcaption>Every sign-in by URL is in the access log, password included</figcaption>
</figure>
</div>

> **Success:** Checkpoint: one line per sign-in by URL, each with `suzy`'s password in it, in clear text. Tomcat writes this log, `localhost_access.<date>.log`, by default.

8. Switch it off. Stop the server, put the copy back, check it, and start the server:

```bash
sudo systemctl stop pentaho-server
cp -p security.properties.bak security.properties
grep requestParameter security.properties
sudo systemctl start pentaho-server
```

<div align="center">
<figure>
<img src="../_assets/images/l10-param-off.png" alt="A terminal after stopping the server and copying security.properties.bak back; grep prints requestParameterAuthenticationEnabled=false, then sudo systemctl start pentaho-server" width="800">
<figcaption>The setting back to false, and the server starting</figcaption>
</figure>
</div>

> **Success:** Checkpoint: `grep` prints `requestParameterAuthenticationEnabled=false`.

9. When the login page answers again, close the Incognito window, open a new one, open `http://localhost:8000/signon.html`, and select **Sign in by URL...** with the same values. Wait a few seconds and select **Ask again**.

<div align="center">
<figure>
<img src="../_assets/images/l10-param-off-result.png" alt="The host page with both Pentaho panels showing the Pentaho User Console login page, Welcome, Username and Password, although the URL under panel 3 still carries userid=suzy and a masked password" width="800">
<figcaption>With the setting off, the server ignores userid and password</figcaption>
</figure>
</div>

> **Success:** Checkpoint: both panels show the Pentaho login page: the server ignores `userid` and `password` again.

10. Close the Incognito window. The password is still in the access log and in the browser's history; on a real server, both would mean changing it.

> **Under the hood:**
>
> #### The setting adds a filter that reads credentials from the query string
>
> With `requestParameterAuthenticationEnabled=true`, the Pentaho Server's security chain checks every request for `userid` and `password` parameters and, when it finds them, signs in with them before the request goes on, creating a session as it does for the login form. That session is why **Ask again**, which sends no password, then answered `suzy`. The parameters stay part of the URL, so everything that records URLs records the password: the browser, Tomcat's access log, any proxy, and the `Referer` header of links followed from the page.
>
> **Why it matters:** an embedding that works only with this setting on has a known password in every page view. It is never the fix; single sign-on is.

### 4. A Trusted Host

1. Open the Pentaho web application's `web.xml` in Text Editor. Read it only; do not change it.

```bash
gnome-text-editor /opt/pentaho/server/pentaho-server/tomcat/webapps/pentaho/WEB-INF/web.xml &
```

2. Press **Ctrl+F** and search for `TrustedIpAddrs`.

<div align="center">
<figure>
<img src="../_assets/images/l10-webxml-filter.png" alt="web.xml in Text Editor at the Proxy Trusting Filter: filter-class org.pentaho.platform.web.http.filters.ProxyTrustingFilter, and an init-param TrustedIpAddrs whose value is 127.0.0.1 and the IPv6 loopback address 0:0:0:0:0:0:0:1" width="800">
<figcaption>The Proxy Trusting Filter trusts the machine itself</figcaption>
</figure>
</div>

> **Success:** Checkpoint: the **Proxy Trusting Filter**, `org.pentaho.platform.web.http.filters.ProxyTrustingFilter`, with `TrustedIpAddrs` set to `127.0.0.1` and the IPv6 loopback address `0:0:0:0:0:0:0:1`.

3. Search the same file for `Proxy Trusting Filter` again, past the filter itself, to the `<filter-mapping>` entries, and note the URL patterns they apply to.

<div align="center">
<figure>
<img src="../_assets/images/l10-webxml-mappings.png" alt="Four filter-mapping entries for Proxy Trusting Filter, with the url-patterns /admin/*, /ServiceActionService, /content/geoprint and /i18n" width="800">
<figcaption>The filter applies to four URL patterns only</figcaption>
</figure>
</div>

> **Success:** Checkpoint: four patterns: `/admin/*`, `/ServiceActionService`, `/content/geoprint` and `/i18n`. `/api/*`, where reports and the user name live, is not one of them.

4. Close Text Editor. In the second terminal, act as a trusted caller: these commands run on the lab machine, so they come from `127.0.0.1`. They send no password and no cookie of yours:

```bash
cd ~
curl -s -o /dev/null -w "%{http_code}\n" "http://localhost:8080/pentaho/api/session/userName?_TRUST_USER_=suzy"
curl -s -c trusted.txt -o /dev/null -w "%{http_code}\n" "http://localhost:8080/pentaho/ServiceActionService?_TRUST_USER_=suzy"
curl -s -b trusted.txt http://localhost:8080/pentaho/api/session/userName; echo
rm trusted.txt
```

<div align="center">
<figure>
<img src="../_assets/images/l10-trusted-curl.png" alt="The terminal: the first curl, to api/session/userName with _TRUST_USER_=suzy, prints 401; the second, to ServiceActionService with _TRUST_USER_=suzy, prints 200; the third, with the cookie the second saved, prints suzy" width="800">
<figcaption>Named as suzy, with no password, through a trusted URL</figcaption>
</figure>
</div>

> **Success:** Checkpoint: `401` for the first command, `200` for the second, and `suzy` for the third.

The first command named `suzy` on a URL the filter does not cover, and was refused. The second named her on `/ServiceActionService`, which it covers: the filter signed the request in as `suzy` and the server set a session cookie, which `curl` kept in `trusted.txt`. With that cookie, the third request is `suzy` everywhere, `/api` included. Nothing proved who was calling except the address it called from.

> **Under the hood:**
>
> #### The filter trusts addresses, not people
>
> The Proxy Trusting Filter checks the address a request comes from against `TrustedIpAddrs`. From a listed address, it takes the user name in the `_TRUST_USER_` parameter and runs the request as that user, with no password: it assumes the caller, a portal server or reverse proxy, has already signed the user in. The session it creates then works on every URL. The lab lists only the machine itself, which on a lab machine includes your own browser: Chrome on this machine could open `http://localhost:8080/pentaho/ServiceActionService?_TRUST_USER_=admin` and be `admin`.
>
> **Why it matters:** a trusted host is safe only when nothing but the host application's servers can reach Pentaho from a listed address. List servers, never networks that users' browsers are on, and never put the user name in a URL a browser builds.

### 5. Write the Decision

1. In the first terminal, stop the web server with **Ctrl+C**.

<div align="center">
<figure>
<img src="../_assets/images/l10-serve-stopped.png" alt="The serve.py terminal listing its requests, 200 for signon.html and 404 for a devtools file, then ^C and the shell prompt in the lab's folder" width="800">
<figcaption>serve.py stopped</figcaption>
</figure>
</div>

2. Copy the decision template, and open your copy in Text Editor:

```bash
cp signon-decision-template.md signon-decision.md
gnome-text-editor signon-decision.md &
```

<div align="center">
<figure>
<img src="../_assets/images/l10-decision-template.png" alt="signon-decision.md in Text Editor: Sign-on decision: &lt;host application&gt; and Pentaho, an instruction to write no password, client secret or token, and the headings The host application, The approach, What the Pentaho Server needs, Users and roles, and Risks left, and who accepts them, each with bullet prompts" width="800">
<figcaption>The decision record to fill in</figcaption>
</figure>
</div>

3. Fill in every heading for the Steel Wheels Portal: it signs its users in with an OpenID Connect identity provider today, and in production it runs at `https://portal.steelwheels.example`, with the Pentaho Server at `https://bi.steelwheels.example/pentaho`.

> **Success:** Checkpoint: every heading answered in a sentence or two; URL parameter authentication listed under approaches ruled out, with the reason; `requestParameterAuthenticationEnabled` given as `false`; no password anywhere in the file.

4. Compare yours with [the solution's signon-decision.md](./files/solution/signon-decision.md). Differences are fine where you argued them.

::::

## Troubleshooting <!-- no-step -->

<details>

<summary>The server does not start after editing security.properties</summary>

Put the copy back and start again:

```bash
cd /opt/pentaho/server/pentaho-server/pentaho-solutions/system
cp -p security.properties.bak security.properties
sudo systemctl start pentaho-server
```

</details>

<details>

<summary>Sign in by URL shows the login page while the setting is on</summary>

The server had not finished starting, or the setting did not take. Check that `grep requestParameter security.properties` prints `true`, and that you restarted the server after the change. Check, too, that you typed `suzy`'s password exactly as Before You Start gives it.

</details>

<details>

<summary>The first panel still says 401 after signing in by URL</summary>

The page asks again 1.5 seconds after it builds the URL, and the report can take longer than that to sign in. Select **Ask again** once the report shows.

</details>

## Lab Files

Click a file to download. Every file is also on disk in this workshop's folder, `~/Workshop-EMB-Specialty/04-sign-on-and-styling/10-pass-sign-on-from-the-host-application`.

The host page every part uses:

[signon.html](./files/signon.html)

The static web server:

[serve.py](./files/serve.py)

The decision record you fill in for part 5:

[signon-decision-template.md](./files/signon-decision-template.md)

### Solution <!-- no-step -->

One possible decision for the Steel Wheels Portal. Yours may differ, as long as every heading is argued.

[signon-decision.md](./files/solution/signon-decision.md)

---

> **Tip:** The portal's users can now be signed in once, safely. Next, make what they see look like the portal, not like Pentaho: [Style Embedded Content to Match](../11-style-embedded-content-to-match/guide.md).
