# Overview of Sign-On for Embedded Content

<div class="pcm-intro">

Every embedded report, view and dashboard so far ran because the browser was already signed in to the User Console. A real host application's users never visit the User Console: they sign in to the host, and expect its analytics to work. This module makes that happen, and makes it safe. This page sets out the approaches and their trade-offs; the workshop tries the insecure one so you can see why, then the ones to use.

</div>

**What You'll Learn**

* **Why the host's login does not carry over** - two applications, two sessions, and the cookie that decides which user a Pentaho request runs as.
* **The approaches, from best to worst** - shared single sign-on, one site behind a reverse proxy, a trusted host, and URL parameter authentication.
* **Why URL parameter authentication stays off** - `requestParameterAuthenticationEnabled=false`, and what turning it on exposes.
* **The browser's rules** - cookies across sites, framing headers, cross-origin requests, and cross-site request forgery.

:::: tabs

### 1. Two Applications, Two Sessions

> **Note:**
>
> #### **Two Applications, Two Sessions**
>
> The host application and the Pentaho Server each keep their own session for the user, in their own cookie. An embedded request runs as whoever the Pentaho cookie says, and with no Pentaho cookie it runs as nobody.

| Step | What happens |
| ---- | ------------ |
| 1 | The user signs in to the host application. The host sets its own session cookie |
| 2 | The host page puts a Pentaho URL in an iframe, or loads a dashboard from the Pentaho Server |
| 3 | The browser requests the Pentaho URL, sending whatever cookies it holds for `localhost`; browsers do not keep cookies apart by port |
| 4a | With a valid Pentaho session cookie (`JSESSIONID`), the content runs as that user |
| 4b | With none, the Pentaho Server answers with its login page, or with `HTTP Status 401 – Unauthorized` for an API URL such as `generatedContent` |

<div align="center">
<figure>
<img src="../_assets/images/two-sessions.png" alt="A sequence across the browser, the host application on localhost:8000 and the Pentaho Server on localhost:8080. 1, the user signs in to the host, which answers with its own session cookie. 2, the host page arrives with an iframe holding a Pentaho URL. 3, the browser requests that URL with the cookies it holds for localhost. 4a, with a valid JSESSIONID the content runs as that user; 4b, with none, the login page or HTTP 401 comes back." width="800">
<figcaption>Two applications, two sessions: the host's cookie signs the user in to the host only, and the Pentaho request runs as whoever its JSESSIONID names</figcaption>
</figure>
</div>

The diagram follows the table's steps across the three parties. Steps 1 and 2 happen between the browser and the host only: the host's cookie proves who the user is to the host and to nobody else. Step 3 goes straight from the browser to the Pentaho Server, and the only thing that decides the answer is whether that request carries a valid `JSESSIONID`. The green band is the outcome you want; the red band is what a user with a host session but no Pentaho session gets.

Sign-on for embedded content is therefore the question: how does the browser get a Pentaho session for the same person, without the person signing in twice, and without a password passing through places it should not?

### 2. The Approaches

> **Note:**
>
> #### **The Approaches**
>
> Four approaches are used in practice. They are listed from the one to prefer to the one to avoid.

| Approach | How the Pentaho session is made | Good for | Watch out for |
| -------- | ------------------------------- | -------- | ------------- |
| **Shared single sign-on** | The host and the Pentaho Server sign users in with the same identity provider: OpenID Connect (Keycloak, Microsoft Entra ID, Okta), or Kerberos for domain-joined desktops. A user signed in to the host is signed in to Pentaho by a redirect, with no prompt | Almost every production host application | Both applications must use the same provider, and user names must match the names Pentaho's roles are keyed on |
| **One site behind a reverse proxy** | A proxy serves the host and Pentaho under one site, such as `portal.example.com` and `portal.example.com/pentaho`, so Pentaho's cookie is a first-party cookie | Host applications on another domain, where browsers block third-party cookies | It changes where cookies are sent; it does not sign anyone in by itself. Combine it with single sign-on |
| **A trusted host** | The host application's server calls Pentaho from an address on the Proxy Trusting Filter's list, `TrustedIpAddrs` in `tomcat/webapps/pentaho/WEB-INF/web.xml`, and names the user | Server-to-server calls, such as fetching a PDF for an email | The Pentaho Server believes whatever user name a trusted address sends. Only servers belong on the list, never addresses users' browsers come from |
| **URL parameter authentication** | The URL carries `userid` and `password`, and the Pentaho Server signs in with them | Nothing in production | It is off by default, for good reason: see the next tab |

<div align="center">
<figure>
<img src="../_assets/images/sign-on-approaches.png" alt="The four approaches, from prefer to avoid. 1, single sign-on: one identity provider for both apps, a redirect with no prompt. 2, a reverse proxy: one site, so Pentaho's cookie is first-party; it signs no one in by itself. 3, a trusted host: the host's server calls from an address on TrustedIpAddrs and names the user. 4, in red, URL parameters: the password ends up in the page, logs, history and Referer header. Underneath: requestParameterAuthenticationEnabled=false." width="800">
<figcaption>The sign-on approaches, from the one to prefer to the one to avoid</figcaption>
</figure>
</div>

Read the diagram from the top: the number on the left is the order of preference, and each row gives the approach, how it makes the Pentaho session, and its catch. The first two work together: single sign-on makes the session, and a reverse proxy keeps its cookie first-party. The trusted host suits server-to-server calls only. The last row is red because it puts a real password where anyone can read it, which is why the bar underneath shows the setting that keeps it off.

The Integrating Authentication Mechanisms Specialty course sets up OpenID Connect and Kerberos on a Pentaho Server 11. This course takes the server's sign-in as given and works on the host's side of it.

### 3. URL Parameter Authentication

> **Note:**
>
> #### **URL Parameter Authentication**
>
> The Pentaho Server can accept a user name and password as URL parameters. It does not by default: `requestParameterAuthenticationEnabled=false` in `pentaho-solutions/system/security.properties`. The Pentaho documentation itself recommends a single sign-on solution instead.

Turned on, a URL with a `userid` parameter of `suzy` and a `password` parameter signs the browser in as `suzy`. To embed with it, the host page has to put a real password into every URL it writes. That password then ends up:

* **In the page.** Anyone who views the host page's source, or its network traffic, reads it.
* **In logs.** Tomcat's access log, every proxy and load balancer on the way, and the host's own logs record full URLs.
* **In history.** The browser's history and autocomplete keep the URL; so does anything the user bookmarks or shares.
* **In other sites' logs.** A link from the Pentaho page to another site can send the full URL as the `Referer` header.

And it is usually one shared password for every host user, because the host has no other way to know a Pentaho password. One leak then opens Pentaho to anyone, as that account. HTTPS protects none of this: it encrypts the URL on the wire, not in the page, the logs or the history.

> **Danger:** Leave `requestParameterAuthenticationEnabled=false`. If a server has it set to `true`, treat every password that has been in a URL as known, change it, and move the host to single sign-on.

### 4. The Browser's Rules

> **Note:**
>
> #### **The Browser's Rules**
>
> Even with a Pentaho session, the browser decides whether a host page on another origin can use it. Four rules matter, and each one is a protection for the user, not an obstacle to remove.

| Rule | What it protects | What the host needs |
| ---- | ---------------- | ------------------- |
| **Cookies across sites** (`SameSite`, third-party cookie blocking) | Users from being tracked, or acted for, by sites they did not open | The host and Pentaho on the same site (`localhost` with two ports counts as one site), or a reverse proxy that makes them one |
| **Framing** (`X-Frame-Options`, `Content-Security-Policy: frame-ancestors`) | Users from clickjacking: a hostile page that frames a real one and tricks clicks | The Pentaho responses allow the host's origin as a framer, and no other |
| **Cross-origin requests** (CORS) | Data from being read by scripts on pages the server does not trust | The host's exact origin in the server's CORS settings, for content rendered into the page |
| **Cross-site request forgery** (CSRF) | Users from having state-changing requests (save, delete, schedule) sent in their name by another page | Host pages that read and display content, and leave changes to Pentaho's own interface |

**Framing.** As installed, Pentaho Server 11 sends no framing header, neither `X-Frame-Options` nor `Content-Security-Policy: frame-ancestors`, so any page can frame it; you can see this in the response headers in [Embed a Report with Parameters](../04-embed-a-report-with-parameters/guide.md). Allowing the host and no other is therefore work for whoever runs the server: add `Content-Security-Policy: frame-ancestors` with the host's origin in the reverse proxy or web server in front of Pentaho.

**Cross-site request forgery.** The server's CSRF protection is switched by `csrf-protection-enabled` in `pentaho-solutions/system/system.properties`, and it is `false` as installed; the file's own comment calls that unsafe and asks you to turn it on. The requests it protects are listed in `applicationContext-spring-security-csrf.xml`: state-changing calls such as `POST /api/repo/files/import` and the user-settings and cache-refresh endpoints, never `generatedContent`. A client that makes one of those calls first asks `GET /api/csrf/token?url=<the endpoint>` and sends the `X-CSRF-TOKEN` header it returns. A host page that only displays content needs no token at all.

<div class="pcm-embed-card" data-href="https://docs.pentaho.com/pdia-admin/secure-the-pentaho-system/user-security/pentaho-server-security/pass-authentication-credentials-in-url-parameters" data-title="Pass authentication credentials in URL parameters"></div>

<div class="pcm-embed-card" data-href="https://docs.pentaho.com/pdia-admin/embed-and-extend-pentaho-functionality-cp/embed-pentaho-server-functionality-into-web-applications" data-title="Configure the proxy trusting filter"></div>

::::

---

> **Tip:** Next, you try each approach on the lab's host page, the insecure one included, and write down the one you would ship: [Pass Sign-On from the Host Application](../10-pass-sign-on-from-the-host-application/guide.md).
