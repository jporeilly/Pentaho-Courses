# How OIDC Sign-On Works in Pentaho 11

<div class="pcm-intro">

Pentaho 11 ships OpenID Connect (OIDC) sign-on out of the box. The Pentaho Server becomes an OAuth client: instead of showing its own login form, it sends the browser to an identity provider, and trusts the identity provider's answer about who the user is. In this module you work the whole flow through against a Keycloak server running on the lab machine.

</div>

**What You'll Learn**

* **The authorization code flow** - the five steps between the browser, the Pentaho Server and the identity provider.
* **Authentication vs authorization** - OIDC tells Pentaho who the user is; Jackrabbit or LDAP still decide what the user may do.
* **The settings Pentaho needs** - the 16 keys of a registration, from the endpoints and the client secret to the redirect URI and the username claim, and global logout.

:::: tabs

### 1. The Authorization Code Flow

> **Note:**
>
> #### **The Authorization Code Flow**
>
> Pentaho uses the OIDC `authorization_code` flow. The user's password never reaches the Pentaho Server: the user types it into the identity provider's page, and Pentaho only ever sees a short-lived code and the tokens it exchanges that code for.

| Step | What happens |
| ---- | ------------ |
| 1 | The browser opens the User Console. Pentaho redirects it to the identity provider's **authorization** endpoint. |
| 2 | The user signs in on the identity provider's page. |
| 3 | The identity provider redirects the browser back to Pentaho's **redirect URI** with an authorization code. |
| 4 | The Pentaho Server sends the code to the identity provider's **token** endpoint, with its client ID and secret, and receives an ID token. |
| 5 | Pentaho checks the token's signature against the identity provider's **JWK set**, reads the user's name from it, and signs the user in. |

The picture shows the same flow in full, as the lab runs it with the `keycloak` registration, with every hop numbered:

<div align="center">
<figure>
<img src="../_assets/images/oidc-code-flow.png" alt="Browser, Pentaho Server and Keycloak: 1 GET /pentaho; 2 302 to the authorization-uri; 3 suzy signs in at Keycloak; 4 302 back to /pentaho/login/oauth2/code/keycloak with a code; on the back channel, 5 Pentaho POSTs the code and client-secret to the token-uri, 6 gets the ID token, 7 checks its signature with the jwk-set-uri keys; 8 takes the preferred_username claim; 9 asks the security provider for roles; 10 signs her in" width="800">
<figcaption>The authorization code flow, hop by hop</figcaption>
</figure>
</div>

In the picture, hops 1 to 4 are the front channel: redirects the browser carries, so the user, and anything in the browser, can see them. Hops 5 to 7 are the back channel, straight from the Pentaho Server to Keycloak. Hops 8 and 9 happen inside Pentaho: it names the user from the token, then asks its own security provider, never Keycloak, for the roles.

Two details of that flow are what make it safe.

> **Under the hood:**
>
> #### The secret stays on the back channel, and the redirect URI must match exactly
>
> The code in hop 4 passes through the browser, but on its own it is useless: only the token exchange in hop 5 turns it into tokens, and that request goes from the Pentaho Server straight to the `token-uri` with the `client-secret`. The secret is never in a redirect, so no browser, browser extension or proxy log ever sees it. Keycloak, for its part, sends a code only to a redirect URI on the client's own list, compared exactly: scheme, host, port and path. A code can therefore only ever reach the Pentaho Server that registered that address.
>
> **Why it matters:** keep the `client-secret` out of anything you share, as you would a password. And when the `redirect-uri` differs from the identity provider's list by so much as a port or a trailing slash, the sign-in stops at the identity provider: Keycloak shows `Invalid parameter: redirect_uri`, and Entra ID shows `AADSTS50011`.

### 2. Authentication vs Authorization

> **Note:**
>
> #### **Authentication vs Authorization**
>
> In Pentaho 11, OAuth is an **authentication mechanism** only. Jackrabbit and LDAP remain the **security providers**: once the identity provider has proved who the user is, Pentaho looks that user up in Jackrabbit or LDAP to find their roles.

This has a practical consequence: a user who signs in through Keycloak must also exist in the security provider. In this module the Keycloak users are named `admin`, `suzy`, `pat` and `tiffany`, matching Pentaho's default Jackrabbit users, so their roles line up without extra work.

### 3. The Settings Pentaho Needs

> **Note:**
>
> #### **The Settings Pentaho Needs**
>
> OAuth is switched off by default. You switch it on with `enable-oauth-authentication=true` in `pentaho-solutions/system/security.properties`, then give Pentaho one registration per identity provider in `pentaho-solutions/system/applicationContext-spring-security-oauth.properties`.

A registration is a block of 16 keys that share a prefix, such as `keycloak.`. The prefix is yours to choose, but it must equal the registration's own `registration-id` value. The table lists the keys in the order the shipped file's samples use.

| Setting | What it does | Keycloak value in this lab |
| ------- | ------------ | -------------------------- |
| `position` | The order of this provider's button on the login page, counting from `0` | `0` |
| `registration-id` | Names the registration. It must equal the key prefix, and it ends the redirect URI | `keycloak` |
| `client-name` | The label on this provider's button on the login page | `Keycloak` |
| `client-id` | The client ID the identity provider knows the Pentaho Server by | `pentaho-server` |
| `client-secret` | The secret Pentaho proves itself with when it exchanges the code | `<client secret from Keycloak>`, encrypted with `encr.sh -kettle` |
| `scope` | The OIDC scopes Pentaho asks for | `openid,profile,email` |
| `redirect-uri` | Where the identity provider sends the browser back: `/login/oauth2/code/<registration-id>` under the Pentaho address | `http://localhost:8080/pentaho/login/oauth2/code/keycloak` |
| `token-uri` | Where Pentaho exchanges the code for tokens | `http://localhost:8180/realms/pentaho/protocol/openid-connect/token` |
| `authorization-uri` | Where the browser is sent to sign in | `http://localhost:8180/realms/pentaho/protocol/openid-connect/auth` |
| `jwk-set-uri` | The public keys Pentaho checks token signatures with | `http://localhost:8180/realms/pentaho/protocol/openid-connect/certs` |
| `user-info-uri` | Where Pentaho reads the user's details | `http://localhost:8180/realms/pentaho/protocol/openid-connect/userinfo` |
| `image-uri` | The logo on the button: a web address, or a path on the Pentaho Server | `/pentaho-style/images/keycloak.svg` |
| `authorization-grant-type` | The OAuth flow. Always `authorization_code` | `authorization_code` |
| `user-name-attribute-name` | The token claim that becomes the Pentaho username | `preferred_username` |
| `end-session-endpoint` | Where Pentaho signs the user out of the identity provider, when global logout is on | `http://localhost:8180/realms/pentaho/protocol/openid-connect/logout` |
| `post-logout-redirect-uri` | Where the browser lands after signing out of the identity provider | `http://localhost:8080/pentaho` |

The same file holds one setting outside any registration, at its top: `enable-global-logout`. It ships as `false`, and then signing out of the User Console ends only the Pentaho session: the user is still signed in at the identity provider, which can sign them straight back in without a password. Set to `true`, signing out also ends the session at the identity provider, through its `end-session-endpoint`.

Every Keycloak realm also publishes its endpoints in one discovery document, at `http://localhost:8180/realms/pentaho/.well-known/openid-configuration`.

<div class="pcm-embed-card" data-href="https://docs.pentaho.com/pdia-admin/secure-the-pentaho-system/user-security/advanced-security-providers/oidc-oauth-2.0" data-title="OIDC / OAuth 2.0"></div>

::::

---

> **Tip:** Next, you set up Keycloak as the identity provider: [Keycloak as the Identity Provider](../07-keycloak-as-the-identity-provider/guide.md).
