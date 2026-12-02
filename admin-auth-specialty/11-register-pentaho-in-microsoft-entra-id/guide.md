# Register Pentaho in Microsoft Entra ID

> **Warning:**
>
> #### Workshop - Register Pentaho in Microsoft Entra ID
>
> Get to know the Pentaho Server's app registration in the lab's Entra ID tenant: the values it gives you, and the endpoints the tenant publishes. Then learn how a registration is made in a real tenant, for the day you make one for a customer.
>
> **What you'll do**
>
> * Read the lab registration's values, and where each lives in the Microsoft Entra admin center.
> * Read the tenant's OpenID Connect endpoints from its metadata document.
> * Learn how an app registration, its redirect URIs, its client secret and a test user are created in a real tenant.
>
> **Prerequisites:** [Match OIDC Users to Jackrabbit or LDAP Roles](../09-match-oidc-users-to-jackrabbit-or-ldap-roles/guide.md), and the **Entra ID simulator (8280)** row green in [Before You Start](../01-before-you-start/guide.md)'s check panel.
>
> **Estimated time:** 15 minutes

---

> **Note:**
>
> #### The lab's Entra ID is a simulator
>
> The lab server runs a stand-in for Microsoft Entra ID on `http://localhost:8280`, for a lab tenant called `pentahoacademylab.onmicrosoft.com`. It speaks OpenID Connect as Entra ID does and issues tokens shaped like Entra ID's, so everything you configure in Pentaho is what a customer's server needs. The difference is on Microsoft's side: the simulator signs in whoever you name and checks no password or client secret, and its endpoints are on `localhost` instead of `login.microsoftonline.com`. Nothing in this module reaches Microsoft or needs a tenant of your own.

<div align="center">
<figure>
<img src="../_assets/images/entra-registration.png" alt="Four things from the Entra app registration go into Pentaho: the client ID as entra.client-id, the client secret value encrypted into entra.client-secret, the five endpoints from the metadata document, and the redirect URI that must match entra.redirect-uri" width="800">
<figcaption>What the app registration gives you, and where each value goes</figcaption>
</figure>
</div>

:::: tabs

### 1. Read the registration's values

1. Read the lab registration's values, and where an administrator finds each one in a real tenant's Microsoft Entra admin center:

| Value | In the lab | In the Entra admin center |
| --- | --- | --- |
| Tenant ID | `ef97b478-01fc-42f0-ae9d-cd9ef026261c` | **Entra ID > Overview**: **Tenant ID**; also the app's **Overview**: **Directory (tenant) ID** |
| Tenant domain | `pentahoacademylab.onmicrosoft.com` | **Entra ID > Domain names** |
| Application (client) ID | `2b1d6c4e-5a7f-4c83-9e10-6f2a8b4d3c71` | **App registrations > Pentaho Server > Overview** |
| Client secret | `Lab~Entra.Secret-2026` | **App registrations > Pentaho Server > Certificates & secrets**, where an app keeps its signing certificates and client secrets: the secret's **Value**, shown once |
| Redirect URIs | `http://localhost:8080/pentaho/login/oauth2/code/entra` and `http://localhost:8080/pentaho/` | **App registrations > Pentaho Server > Authentication** |
| Test user | `suzy@pentahoacademylab.onmicrosoft.com` | **Entra ID > Users**: the user's **User principal name** |

The tenant ID and client ID are in the form Entra ID uses, `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`. The client secret is a lab value; a real one is a generated string of about 40 characters.

> **Under the hood:**
>
> #### The client secret belongs to the server, not to a user
>
> The client ID and secret identify the Pentaho Server to Entra ID when it exchanges an authorization code for tokens; they never sign anyone in. That is why one registration serves a server however many users sign in through it, and why its redirect URI names the server's address. A real client secret also expires, at most two years after it is made: on that day every Entra ID sign-in fails until a new one is pasted into Pentaho.
>
> **Why it matters:** on a customer's server the secret is the one value that ages. Put its expiry date in the operations calendar, the way you would a TLS certificate's.

### 2. Read the tenant's endpoints

1. Fetch the tenant's OpenID Connect metadata document, the public file every OIDC client reads its endpoints from:

```bash
# Ask the lab's Entra ID for the tenant's metadata document, and print the six
# values Pentaho needs. No sign-in: the document is public.
curl -s http://localhost:8280/ef97b478-01fc-42f0-ae9d-cd9ef026261c/.well-known/openid-configuration \
  | python3 -c 'import json,sys
d = json.load(sys.stdin)
for k in ("issuer", "authorization_endpoint", "token_endpoint", "jwks_uri", "userinfo_endpoint", "end_session_endpoint"): print(k, d[k])'
```

> **Success:** Checkpoint: `issuer http://localhost:8280/ef97b478-01fc-42f0-ae9d-cd9ef026261c`, then the five endpoints under the same address, ending in `/authorize`, `/token`, `/jwks`, `/userinfo` and `/endsession`.

<div align="center">
<figure>
<img src="../_assets/images/auth-11-metadata.png" alt="Terminal: the lab tenant's metadata document lists the issuer http://localhost:8280/ef97b478-01fc-42f0-ae9d-cd9ef026261c and the authorize, token, jwks, userinfo and endsession endpoints under it" width="800">
<figcaption>The lab tenant's endpoints, from its metadata document</figcaption>
</figure>
</div>

2. Compare them with what a real tenant publishes, at `https://login.microsoftonline.com/<tenant ID>/v2.0/.well-known/openid-configuration`:

| Key in the document | The lab's Entra ID | A real tenant |
| --- | --- | --- |
| `issuer` | `http://localhost:8280/<tenant ID>` | `https://login.microsoftonline.com/<tenant ID>/v2.0` |
| `authorization_endpoint` | `.../<tenant ID>/authorize` | `https://login.microsoftonline.com/<tenant ID>/oauth2/v2.0/authorize` |
| `token_endpoint` | `.../<tenant ID>/token` | `https://login.microsoftonline.com/<tenant ID>/oauth2/v2.0/token` |
| `jwks_uri` | `.../<tenant ID>/jwks` | `https://login.microsoftonline.com/<tenant ID>/discovery/v2.0/keys` |
| `userinfo_endpoint` | `.../<tenant ID>/userinfo` | `https://graph.microsoft.com/oidc/userinfo` |
| `end_session_endpoint` | `.../<tenant ID>/endsession` | `https://login.microsoftonline.com/<tenant ID>/oauth2/v2.0/logout` |

The five endpoints are the values the next workshop puts in `entra.authorization-uri`, `entra.token-uri`, `entra.jwk-set-uri`, `entra.user-info-uri` and `entra.end-session-endpoint`.

> **Under the hood:**
>
> #### Pentaho takes the endpoints as given
>
> Pentaho does not read the metadata document itself: each endpoint is a separate key in its registration, so it calls whatever addresses you give it. That is why one simulator on `localhost` can stand in for Entra ID, and why the values must be copied exactly. In a real tenant every endpoint carries the tenant's ID, so the sign-in happens in that tenant only; `userinfo_endpoint` is the one exception, the same for every tenant, because Microsoft Graph reads the tenant from the token.
>
> **Why it matters:** when a customer gives you only a tenant ID, this one request against `login.microsoftonline.com` gives you every endpoint Pentaho needs, without access to their admin center.

::::

## How a registration is made in a real tenant <!-- no-step -->

At a customer, you or their Entra ID administrator make the registration in the Microsoft Entra admin center at `https://entra.microsoft.com`. Creating it needs the **Application Developer** role (or **Application Administrator** to manage other people's registrations); creating test users needs **User Administrator**. None of it needs Global Administrator.

1. **The app registration.** **Entra ID > App registrations > New registration**: **Name** `Pentaho Server`; **Supported account types** **Accounts in this organizational directory only (Single tenant)**; **Redirect URI**, platform **Web**, the Pentaho callback for a registration named `entra`, such as `https://bi.example.com/pentaho/login/oauth2/code/entra`. **Register**, then copy the **Application (client) ID** and **Directory (tenant) ID** from **Overview**.
2. **The redirect URIs.** **Authentication > Web > Redirect URIs**: add the server's `/pentaho/` address, where Entra ID sends the browser after sign-out. Under **Implicit grant and hybrid flows**, leave both **Access tokens** and **ID tokens** cleared: Pentaho uses the authorization code flow.
3. **The client secret.** **Certificates & secrets** holds an app's signing certificates and client secrets: open **Client secrets > New client secret**, then copy the secret's **Value** at once: Entra ID shows it only on that page. The **Secret ID** beside it is not the secret.
4. **A test user.** **Entra ID > Users > New user > Create new user**, with a user principal name in the tenant's domain. A user created there must change the password at first sign-in.

> **Note:**
>
> #### Plain http only for localhost
>
> Entra ID requires redirect URIs to use `https`, with one exception: `http://localhost`, which never leaves the machine. An authorization code sent over plain `http` to any other host could be read on the network and exchanged for the user's tokens. On a customer's server, the Pentaho Server must be reachable over `https` before Entra ID accepts its redirect URI.

## Troubleshooting <!-- no-step -->

<details>

<summary>The metadata request prints nothing, or an error</summary>

The Entra ID simulator is not running. Look at the **Entra ID simulator (8280)** row in [Before You Start](../01-before-you-start/guide.md), or start it with `sudo systemctl start entra-sim`. Its log is `sudo journalctl -u entra-sim`.

</details>

<details>

<summary>At a customer: New registration is grayed out</summary>

Your account cannot register applications in that tenant. Ask the tenant's administrator for the **Application Developer** role, or for a registration they create and make you an owner of.

</details>

## Lab Files

This lab ships no files of its own: the values are in the table in tab 1.

### Solution <!-- no-step -->

A worksheet of the lab registration's values, where each lives in a real tenant's admin center, and the endpoints in both forms.

[entra-values.txt](./files/solution/entra-values.txt)
