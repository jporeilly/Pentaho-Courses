# Entra ID as a Second Provider

> **Warning:**
>
> #### Workshop - Entra ID as a Second Provider
>
> Add Microsoft Entra ID to the Pentaho Server beside Keycloak, so the login page offers both, then give the Entra ID user a matching account in the lab's directory so she signs in with her Pentaho role.
>
> **What you'll do**
>
> * Add an Entra ID registration next to the Keycloak one.
> * Restart, and see both providers on the login page.
> * Sign in through Entra ID, and see why the user has no Pentaho role yet.
> * Add the Entra ID user to the OpenLDAP directory, and sign in again.
>
> **Prerequisites:** [Register Pentaho in Microsoft Entra ID](../11-register-pentaho-in-microsoft-entra-id/guide.md), with the lab's Entra ID simulator running (the **Entra ID simulator (8280)** row in [Before You Start](../01-before-you-start/guide.md)). The Pentaho Server as [Match OIDC Users to Jackrabbit or LDAP Roles](../09-match-oidc-users-to-jackrabbit-or-ldap-roles/guide.md) left it: OAuth on, with roles from OpenLDAP.
>
> **Estimated time:** 20 minutes

---

> **Note:**
>
> #### Entra ID as a Second Provider
>
> You add Entra ID without removing anything: the Keycloak registration and the OpenLDAP security provider stay exactly as they are. That is the point of the workshop. An identity provider is only a way in; the directory still decides what each user may do.

<div align="center">
<figure>
<img src="../_assets/images/second-provider.png" alt="Adding the entra registration beside keycloak puts a second button on the login page; suzy's first Entra sign-in is refused because OpenLDAP has no entry for her UPN, until entra-suzy.ldif adds one in the Power User group and she signs in as Power User" width="800">
<figcaption>What you add, and what the user sees</figcaption>
</figure>
</div>

:::: tabs

### 1. Add the Entra ID registration

1. Stop the Pentaho Server:

```bash
# Stop the Pentaho Server. It reads its configuration files only at startup.
sudo systemctl stop pentaho-server
```

2. In `/opt/pentaho/server/pentaho-server/pentaho-solutions/system`, open `applicationContext-spring-security-oauth.properties`, which holds the Keycloak registration.
3. Encrypt the lab registration's client secret, as you did for Keycloak in [Enable OAuth and Register the Pentaho Client](../08-enable-oauth-and-register-the-pentaho-client/guide.md), and keep the whole `Encrypted ...` line it prints:

```bash
# Encrypt the client secret from Register Pentaho in Microsoft Entra ID.
cd /opt/pentaho/server/pentaho-server
./encr.sh -kettle 'Lab~Entra.Secret-2026'
```

4. Below the Keycloak registration, add a registration for Entra ID, with the encrypted line in place of `<...>`:

```properties
# Order of this button on the login page: after Keycloak's 0.
entra.position=1
# Names the registration. Must equal the key prefix, entra, and ends the redirect URI.
entra.registration-id=entra
# Label on the login page button.
entra.client-name=Entra ID
# Application (client) ID from the app registration's Overview page.
entra.client-id=2b1d6c4e-5a7f-4c83-9e10-6f2a8b4d3c71
# Client secret Value from the app registration's Client secrets tab, not the Secret ID, encrypted with encr.sh -kettle.
entra.client-secret=<the whole Encrypted ... line from encr.sh>
# OIDC scopes Pentaho asks Entra ID for. profile puts preferred_username in the ID token.
entra.scope=openid,profile,email
# Pentaho callback: /login/oauth2/code/ plus the registration-id. Must be on the app registration's Redirect URIs.
entra.redirect-uri=http://localhost:8080/pentaho/login/oauth2/code/entra
# Where Pentaho exchanges the authorization code for tokens (token_endpoint in the tenant's metadata document).
entra.token-uri=http://localhost:8280/ef97b478-01fc-42f0-ae9d-cd9ef026261c/token
# Where the browser is sent to sign in (authorization_endpoint).
entra.authorization-uri=http://localhost:8280/ef97b478-01fc-42f0-ae9d-cd9ef026261c/authorize
# Public keys Pentaho checks token signatures with (jwks_uri).
entra.jwk-set-uri=http://localhost:8280/ef97b478-01fc-42f0-ae9d-cd9ef026261c/jwks
# Where Pentaho reads the user's details (userinfo_endpoint).
entra.user-info-uri=http://localhost:8280/ef97b478-01fc-42f0-ae9d-cd9ef026261c/userinfo
# Icon on the button: the Entra ID icon, which the lab's simulator serves.
entra.image-uri=http://localhost:8280/static/entra-id.png
# The OAuth flow Pentaho uses. Always authorization_code.
entra.authorization-grant-type=authorization_code
# Token claim that becomes the Pentaho username: the UPN. The shipped sample's name is the display name, which is not unique.
entra.user-name-attribute-name=preferred_username
# Where Pentaho ends the Entra ID session when enable-global-logout=true (end_session_endpoint).
entra.end-session-endpoint=http://localhost:8280/ef97b478-01fc-42f0-ae9d-cd9ef026261c/endsession
# Where the browser lands after sign-out. Must be on the app registration's Redirect URIs.
entra.post-logout-redirect-uri=http://localhost:8080/pentaho/
```

5. Save the file.

> **Note:**
>
> #### The same registration against a real tenant
>
> At a customer, only the five endpoints change: they are the `https://login.microsoftonline.com/<tenant ID>/...` addresses from the tenant's metadata document (Register Pentaho in Microsoft Entra ID, tab 2), with `https://graph.microsoft.com/oidc/userinfo` for `user-info-uri`. The client ID and secret are the customer's registration's, and the redirect URIs name their server's `https` address. Everything else stays exactly as you have it here.

`user-name-attribute-name` is `preferred_username`, not the shipped `azure.` sample's `name`, for the reasons in [Overview of Entra ID Sign-On](../10-overview-of-entra-id-sign-on/guide.md). `enable-global-logout=true`, which you set at the top of the file for Keycloak, covers this registration too.

> **Success:** Checkpoint: the file holds two registrations, `keycloak.` and `entra.`, each with a `registration-id` equal to its prefix, and no `<...>` placeholder is left in the Entra ID one.

<div align="center">
<figure>
<img src="../_assets/images/auth-12-registration.png" alt="Terminal: the entra. keys in applicationContext-spring-security-oauth.properties, with the client ID, the encrypted client secret, the redirect URI and the simulator's five endpoints" width="800">
<figcaption>The Entra ID registration beside Keycloak's</figcaption>
</figure>
</div>

### 2. Restart and see both providers

1. Start the Pentaho Server:

```bash
# Start the Pentaho Server, so it reads the changed files. It takes a minute or two.
sudo systemctl start pentaho-server
```

2. Open the User Console with the button below.

<button data-launch="puc">Log into Pentaho User Console</button>

> **Success:** Checkpoint: the login page shows two sign-in buttons, one for Keycloak and one for Entra ID, beside the username and password fields.

<div align="center">
<figure>
<img src="../_assets/images/auth-12-buttons.png" alt="The Pentaho User Console login page with two buttons, Sign-in with Keycloak and Sign-in with Entra ID with the Entra ID icon, above the username and password fields" width="800">
<figcaption>One button for each registration</figcaption>
</figure>
</div>

Pentaho made one button for each registration it read at startup.

> **Under the hood:**
>
> #### One registration, one button
>
> At startup, Pentaho reads every registration in the file and builds an OAuth client for each, named by its `registration-id`, which equals its prefix. Each client gets its own button on the login page, labeled with its `client-name` and placed by its `position`, and its own redirect path, `/login/oauth2/code/<registration-id>`, so Pentaho knows which identity provider a returning browser has come from, and which token endpoint to exchange its code with.
>
> **Why it matters:** adding Okta or a customer's own provider is the same change again: one more registration, one more button, and nothing else on the server moves.

### 3. Sign in through Entra ID

1. Select the Entra ID button.
2. On the Entra ID simulator's **Sign in** page, enter the user principal name `suzy@pentahoacademylab.onmicrosoft.com` and any password, and select **Sign in**.

<div align="center">
<figure>
<img src="../_assets/images/auth-12-signin.png" alt="The Entra ID simulator's Sign in page, with the Entra ID icon, for the Pentaho Academy lab tenant, with suzy@pentahoacademylab.onmicrosoft.com entered as the user principal name" width="800">
<figcaption>The lab tenant's sign-in page</figcaption>
</figure>
</div>

> **Success:** Checkpoint: Entra ID accepts the sign-in and sends the browser back to Pentaho's login page, which says **User account not found. Please contact your system administrator for assistance.**, as it did for `newhire` in [Match OIDC Users to Jackrabbit or LDAP Roles](../09-match-oidc-users-to-jackrabbit-or-ldap-roles/guide.md).

<div align="center">
<figure>
<img src="../_assets/images/auth-12-not-found.png" alt="The Pentaho login page after suzy signed in at Entra ID: User account not found. Please contact your system administrator for assistance." width="800">
<figcaption>Entra ID accepted suzy; the directory does not know her name</figcaption>
</figure>
</div>

Keycloak's `suzy` and Entra ID's `suzy` are not the same name.

> **Under the hood:**
>
> #### Entra ID sends the user principal name
>
> Entra ID names the user `suzy@pentahoacademylab.onmicrosoft.com`, her user principal name, in the ID token's `preferred_username` claim, the claim `entra.user-name-attribute-name` points Pentaho at. Pentaho looks that name up in OpenLDAP with `(uid={0})` and finds nothing: the directory only knows `uid=suzy`. Entra ID proved who she is; the directory cannot say what she may do.
>
> **Why it matters:** this is the most common surprise when a customer moves to Entra ID. Either the directory holds the same names Entra ID sends, or `user-name-attribute-name` points Pentaho at a claim whose values the directory already holds, such as `email`. This lab takes the first way.

### 4. Give the Entra ID user a directory account

1. Download [entra-suzy.ldif](./files/entra-suzy.ldif) from **Lab Files**. It adds a user whose `uid` is suzy's full user principal name, and makes her a member of `Power User`.
2. Load it into OpenLDAP. Enter the directory administrator's password, `password`, when prompted:

```bash
# Add the Entra ID user and her group membership to OpenLDAP.
# ldapmodify, not ldapadd, because the file also modifies an existing group.
ldapmodify -x -H ldap://localhost -D "cn=admin,dc=pentaho,dc=local" -W -f ~/Downloads/entra-suzy.ldif
```

3. Check that the new user is a member of `Power User`:

```bash
# Show the members of the Power User group.
ldapsearch -x -H ldap://localhost -D "cn=admin,dc=pentaho,dc=local" -W \
  -b "ou=groups,dc=pentaho,dc=local" "(cn=Power User)" member
```

> **Success:** Checkpoint: `Power User` lists two members: `uid=suzy,...` and `uid=suzy@pentahoacademylab.onmicrosoft.com,...`.

<div align="center">
<figure>
<img src="../_assets/images/auth-12-members.png" alt="Terminal: ldapsearch shows the Power User group with two members, uid=suzy and uid=suzy@pentahoacademylab.onmicrosoft.com" width="800">
<figcaption>Both suzys in the Power User group</figcaption>
</figure>
</div>

4. Open the User Console, and sign in through Entra ID as `suzy@pentahoacademylab.onmicrosoft.com` again. You do not need to restart the Pentaho Server: it reads the directory on every sign-in.

> **Success:** Checkpoint: suzy is signed in through Entra ID with the Power User role, and no **Administration** perspective.

<div align="center">
<figure>
<img src="../_assets/images/auth-12-home.png" alt="The User Console Home page for suzy@pentahoacademylab.onmicrosoft.com, with Browse Files, Create New and Documentation" width="800">
<figcaption>Signed in through Entra ID as a Power User</figcaption>
</figure>
</div>

5. Sign out.

> **Success:** Checkpoint: the browser goes to Entra ID's end-session endpoint to end the session there, because `enable-global-logout=true`, then lands back on `http://localhost:8080/pentaho/`.

::::

## Troubleshooting <!-- no-step -->

<details>

<summary>There is no Entra ID button on the login page</summary>

Pentaho did not read the registration. Check that every key starts with `entra.`, that `entra.registration-id` is `entra`, and that you restarted the Pentaho Server after saving the file. If it still has no button, look for errors near the end of `tomcat/logs/pentaho.log`.

</details>

<details>

<summary>The Entra ID button leads to an error page instead of the Sign in page</summary>

The browser cannot reach the simulator, or `entra.authorization-uri` is wrong. Look at the **Entra ID simulator (8280)** row in [Before You Start](../01-before-you-start/guide.md), and compare the URI with the `authorization_endpoint` from Register Pentaho in Microsoft Entra ID, tab 2.

</details>

<details>

<summary>suzy still gets User account not found after loading the LDIF</summary>

The directory name and the name Entra ID sends must match exactly. Run `ldapsearch -x -LLL -H ldap://localhost -b ou=users,dc=pentaho,dc=local uid` and check that `uid: suzy@pentahoacademylab.onmicrosoft.com` is listed, and that you signed in with exactly that name.

</details>

<details>

<summary>At a customer: AADSTS50011, the redirect URI does not match</summary>

The redirect URI Pentaho sent is not on the app registration's list. Compare `entra.redirect-uri` with **App registrations > Pentaho Server > Authentication** in the customer's Entra admin center, including the scheme, port and any trailing slash. The lab's simulator does not check redirect URIs, so you meet this error only against a real tenant.

</details>

<details>

<summary>At a customer: AADSTS7000215, invalid client secret</summary>

Pentaho sent the wrong secret. The most common cause is copying the **Secret ID** instead of the **Value**. Create a new client secret, copy its **Value**, encrypt it with `./encr.sh -kettle`, paste the whole `Encrypted ...` line into `entra.client-secret`, and restart the Pentaho Server. The same error appears when the secret has expired.

</details>

## Lab Files

Add the Entra ID user to the directory with this file in tab 4. It holds no password: Entra ID checks suzy's sign-in, so the directory only needs her name and her group.

[entra-suzy.ldif](./files/entra-suzy.ldif)

### Solution <!-- no-step -->

`applicationContext-spring-security-oauth.properties` with both registrations, Keycloak and the lab's Entra ID, with placeholders where the encrypted secrets go. Compare it with your own file.

[oauth-keycloak-and-entra.properties](./files/solution/oauth-keycloak-and-entra.properties)

---

> **Tip:** Pentaho now offers Keycloak and Entra ID side by side, with roles from OpenLDAP for both. The next module skips the login page altogether, for users on domain-joined machines: [Overview of Kerberos and IWA](../13-overview-of-kerberos-and-iwa/guide.md).
