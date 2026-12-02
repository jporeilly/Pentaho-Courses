# Enable OAuth and Register the Pentaho Client

> **Warning:**
>
> #### Workshop - Enable OAuth and Register the Pentaho Client
>
> Switch on OAuth in the Pentaho Server, register Keycloak as an identity provider, and sign in to the User Console through Keycloak.
>
> **What you'll do**
>
> * Return the Pentaho Server to its built-in Jackrabbit users.
> * Set `enable-oauth-authentication=true` and keep Jackrabbit as the security provider.
> * Turn on global logout, and add the Keycloak registration: client ID, client secret, endpoints and the username claim.
> * Restart the Pentaho Server and sign in through Keycloak.
>
> **Prerequisites:** [Keycloak as the Identity Provider](../07-keycloak-as-the-identity-provider/guide.md), with the `pentaho-server` client secret copied.
>
> **Estimated time:** 20 minutes

---

> **Note:**
>
> #### Enable OAuth and Register the Pentaho Client
>
> Every change in this workshop is to a file in `pentaho-server/pentaho-solutions/system`. The Pentaho Server reads these files only when it starts, so you stop it before you edit and start it again afterward.

<div align="center">
<figure>
<img src="../_assets/images/oauth-registration.png" alt="The Keycloak client ID, encrypted client secret and redirect URI go into the keycloak registration in the oauth properties file, which adds a Keycloak button to the login page; two switches, enable-oauth-authentication and enable-global-logout, turn OIDC on and make sign-out end the Keycloak session" width="800">
<figcaption>Keycloak's values, the registration they fill, and the button it adds</figcaption>
</figure>
</div>

:::: tabs

### 1. Return the server to Jackrabbit

The directory workshops left the Pentaho Server on Active Directory. This module starts from Pentaho's built-in Jackrabbit users, so you put the server back first.

1. Stop the Pentaho Server:

```bash
# Stop the Pentaho Server. It reads its configuration files only at startup.
sudo systemctl stop pentaho-server
```

2. In `/opt/pentaho/server/pentaho-server/pentaho-solutions/system`, restore the two files you backed up in [LDAP with OpenLDAP](../04-ldap-with-openldap/guide.md): copy `security.properties.bak` over `security.properties`, and `repository.spring.properties.bak` over `repository.spring.properties`.
3. Delete the `jackrabbit/repository` folder (not `jackrabbit/repository.xml`). When the server next starts, it builds a fresh repository with its default users, `admin`, `suzy`, `pat` and `tiffany`, each with the password `password`.
4. Back up `applicationContext-spring-security-oauth.properties`, the file that holds the OIDC registrations, to a `.bak` beside it.

```bash
# Delete the repository folder only; repository.xml beside it stays.
rm -rf /opt/pentaho/server/pentaho-server/pentaho-solutions/system/jackrabbit/repository
```

> **Success:** Checkpoint: `security.properties` says `provider=jackrabbit`, and `repository.spring.properties` says `singleTenantAdminUserName=admin`.

<div align="center">
<figure>
<img src="../_assets/images/auth-08-restore.png" alt="Terminal: the two backups copied back; grep shows provider=jackrabbit and singleTenantAdminUserName=admin" width="800">
<figcaption>Back on Jackrabbit, with admin as the repository's administrator</figcaption>
</figure>
</div>

### 2. Switch on OAuth

1. Open `security.properties` in a text editor.
2. Set `enable-oauth-authentication` to `true`:

```properties
# Switch on OAuth sign-in: adds the identity provider buttons to the login page.
enable-oauth-authentication=true
```

3. Check that the security provider is Jackrabbit:

```properties
# Take users and roles from Pentaho's own Jackrabbit repository.
provider=jackrabbit
```

4. Save the file.

> **Under the hood:**
>
> #### OAuth sits in front of the security provider, not instead of it
>
> `enable-oauth-authentication` adds the identity providers' buttons to the login page and the redirect handling behind them. `provider` still decides where users and roles come from. Pentaho keeps the two apart on purpose, so you can change the identity provider without touching anyone's roles.
>
> **Why it matters:** in the next workshop you switch `provider` to LDAP while Keycloak keeps signing users in.

<div align="center">
<figure>
<img src="../_assets/images/auth-08-oauth-on.png" alt="nano showing security.properties with provider=jackrabbit and enable-oauth-authentication=true" width="800">
<figcaption>OAuth switched on, roles still from Jackrabbit</figcaption>
</figure>
</div>

### 3. Register Keycloak

1. Open `applicationContext-spring-security-oauth.properties` in `pentaho-server/pentaho-solutions/system`. As shipped, it holds one live sample registration, `azure.`, and commented-out samples for `keycloak.` and `okta.`.
2. Put a `#` in front of every `azure.` line. Its placeholder values cannot sign anyone in, and Pentaho would otherwise add a button for it.
3. At the top of the file, set `enable-global-logout` to `true`:

```properties
# Also end the session at the identity provider when a user signs out of the User Console.
# Ships as false, which ends only the Pentaho session.
enable-global-logout=true
```

4. Encrypt the client secret you copied from Keycloak. Pentaho reads `client-secret` only in the encrypted form its `encr.sh` tool writes; a secret pasted as plain text is refused. From the `pentaho-server` folder, with your secret in place of `<client secret>`:

```bash
cd /opt/pentaho/server/pentaho-server
# Encrypt the secret the way Pentaho reads it. The single quotes keep the shell off it.
./encr.sh -kettle '<client secret>'
```

> **Success:** Checkpoint: the last line of the output starts with `Encrypted`, followed by a long string of hexadecimal digits. Copy the whole line, `Encrypted` included.

5. At the end of the file, add a registration for Keycloak, pasting the encrypted secret from the last step:

```properties
# Order of this button on the login page, counting from 0.
keycloak.position=0
# Names the registration. Must equal the key prefix, keycloak, and ends the redirect URI.
keycloak.registration-id=keycloak
# Label on the login page button.
keycloak.client-name=Keycloak
# Client ID of the Keycloak client: Clients > pentaho-server.
keycloak.client-id=pentaho-server
# Client secret from the client's Credentials tab in Keycloak, encrypted with encr.sh -kettle.
keycloak.client-secret=<the whole Encrypted ... line from encr.sh>
# OIDC scopes Pentaho asks Keycloak for.
keycloak.scope=openid,profile,email
# Pentaho callback: /login/oauth2/code/ plus the registration-id. Must be on the client's Valid redirect URIs.
keycloak.redirect-uri=http://localhost:8080/pentaho/login/oauth2/code/keycloak
# Where Pentaho exchanges the authorization code for tokens (token_endpoint in the realm's discovery document).
keycloak.token-uri=http://localhost:8180/realms/pentaho/protocol/openid-connect/token
# Where the browser is sent to sign in (authorization_endpoint).
keycloak.authorization-uri=http://localhost:8180/realms/pentaho/protocol/openid-connect/auth
# Public keys Pentaho checks token signatures with (jwks_uri).
keycloak.jwk-set-uri=http://localhost:8180/realms/pentaho/protocol/openid-connect/certs
# Where Pentaho reads the user's details (userinfo_endpoint).
keycloak.user-info-uri=http://localhost:8180/realms/pentaho/protocol/openid-connect/userinfo
# Logo on the button: a path on the Pentaho Server, or a web address. Copied there in the next step.
keycloak.image-uri=/pentaho-style/images/keycloak.svg
# The OAuth flow Pentaho uses. Always authorization_code.
keycloak.authorization-grant-type=authorization_code
# Token claim that becomes the Pentaho username. In Keycloak, preferred_username holds the username.
keycloak.user-name-attribute-name=preferred_username
# Where Pentaho ends the Keycloak session when enable-global-logout=true (end_session_endpoint).
keycloak.end-session-endpoint=http://localhost:8180/realms/pentaho/protocol/openid-connect/logout
# Where the browser lands after sign-out. Must match the client's Valid post logout redirect URIs.
keycloak.post-logout-redirect-uri=http://localhost:8080/pentaho
```

6. Save the file.
7. Pentaho ships no Keycloak logo, so copy the one in **Lab Files**, [keycloak.svg](./files/keycloak.svg), to the folder `image-uri` points at. From the folder you saved it in:

```bash
# The pentaho-style web application serves /pentaho-style/images/ on the server.
cp keycloak.svg /opt/pentaho/server/pentaho-server/tomcat/webapps/pentaho-style/images/
```

> **Success:** Checkpoint: the file has `enable-global-logout=true` at the top, no live `azure.` lines, and one `keycloak.` registration whose `registration-id` is `keycloak`.

<div align="center">
<figure>
<img src="../_assets/images/auth-08-registration.png" alt="nano showing the end of applicationContext-spring-security-oauth.properties: the keycloak registration with registration-id keycloak, client-id pentaho-server, an Encrypted client secret, and the pentaho realm's endpoints on localhost:8180" width="800">
<figcaption>The Keycloak registration, with its secret encrypted</figcaption>
</figure>
</div>

Two of those values have to agree with others.

> **Under the hood:**
>
> #### The prefix, the registration ID and the callback are one name
>
> Pentaho finds a registration by its key prefix, and the prefix must equal the `registration-id` value. The same name ends the callback, `/login/oauth2/code/keycloak`, which is how Pentaho knows which provider a returning browser has come from. `enable-global-logout=true` makes signing out of the User Console also end the Keycloak session, through `end-session-endpoint`; left at `false`, only the Pentaho session ends.
>
> **Why it matters:** rename the prefix without the `registration-id`, or the `registration-id` without the redirect URI and Keycloak's **Valid redirect URIs**, and the sign-in breaks.

The secret, too, is read in a way worth knowing.

> **Under the hood:**
>
> #### Pentaho decrypts the client secret before it uses it
>
> When the server starts, it builds each registration from this file and passes `client-secret` through the same decoder the PDI tools use for stored passwords. `encr.sh -kettle` writes that format: `Encrypted` and a hexadecimal string. A secret in plain text is "decoded" into something else, Pentaho sends that to Keycloak's token endpoint, and Keycloak refuses it. The browser has by then signed in at Keycloak, so the failure appears only on the way back, as **User account not found** on the Pentaho login page.
>
> **Why it matters:** the encryption keeps the secret from being read at a glance in a file many people can open, but it is an obfuscation with a key built into Pentaho, not protection. Keep the file readable only by the account the server runs as.

### 4. Restart and sign in through Keycloak

1. Start the Pentaho Server:

```bash
# Start the Pentaho Server, so it reads the changed files. It takes a minute or two.
sudo systemctl start pentaho-server
```
2. Open the User Console with the button below.

<button data-launch="puc">Log into Pentaho User Console</button>

> **Success:** Checkpoint: the login page shows a button to sign in with Keycloak, beside the usual username and password fields.

<div align="center">
<figure>
<img src="../_assets/images/auth-08-login.png" alt="The Pentaho User Console login page with a Sign-in with Keycloak button, its key logo, above the username and password fields" width="800">
<figcaption>The login page with the Keycloak button</figcaption>
</figure>
</div>

3. Select the Keycloak button. Sign in on the Keycloak page as `suzy` with the password `password`.

> **Success:** Checkpoint: the User Console opens signed in as `suzy`, without the Pentaho login form.

4. Sign out.

> **Success:** Checkpoint: the browser goes to Keycloak to end the session, then lands back on `http://localhost:8080/pentaho`.

5. Select the Keycloak button again.

> **Success:** Checkpoint: Keycloak asks for a username and password again, because global logout ended the Keycloak session too.

The picture compares the sign-out you just made with the one Pentaho ships:

<div align="center">
<figure>
<img src="../_assets/images/global-logout.png" alt="With enable-global-logout=true, signing out ends the Pentaho session, redirects to Keycloak's end-session-endpoint, which ends Keycloak's session and redirects to the post-logout-redirect-uri, so the next sign-in asks for a password; with false, only the Pentaho session ends, Keycloak's stays open, and the Keycloak button signs suzy straight back in without a password" width="800">
<figcaption>Signing out with global logout on, and off</figcaption>
</figure>
</div>

With `enable-global-logout=true`, sign-out is a round trip: Pentaho ends its own session, then sends the browser to Keycloak's `end-session-endpoint`, and Keycloak sends it back to the `post-logout-redirect-uri`. With `false`, the trip to Keycloak never happens. Keycloak's session is still open, so the next time the user selects the Keycloak button, a code comes back at once, and the user is signed in again without typing anything. On a shared or public computer, that is the difference between signed out and not.

::::

## Troubleshooting <!-- no-step -->

<details>

<summary>Keycloak shows "Invalid parameter: redirect_uri"</summary>

The redirect URI Pentaho sent is not on the client's **Valid redirect URIs** list. In Keycloak, open **Clients > pentaho-server** and check that the list holds `http://localhost:8080/pentaho/login/oauth2/code/keycloak`, exactly as `keycloak.redirect-uri` has it.

</details>

<details>

<summary>Keycloak signs you in, then Pentaho says "User account not found"</summary>

First look at Keycloak's log: `sudo journalctl -u keycloak -n 20 --no-pager`. A line with `CODE_TO_TOKEN_ERROR` and `invalid_client_credentials` means Pentaho sent the wrong client secret. Check that `keycloak.client-secret` holds the whole `Encrypted ...` line from `encr.sh -kettle`, made from the secret on the client's **Credentials** tab now: **Regenerate** there makes a new one. Restart the server after you fix it.

With no such line, Pentaho received the user but did not find them: the name in `user-name-attribute-name` (`preferred_username`) must be a user the security provider knows.

</details>

<details>

<summary>The login page has no Keycloak button</summary>

Check that `enable-oauth-authentication=true` is saved in `security.properties`, and that the server was restarted after the change. Then check that the `keycloak.` prefix and `keycloak.registration-id` are the same, and check the Pentaho Server log for errors that name the OIDC registration.

</details>

<details>

<summary>After signing out, the Keycloak button signs you straight back in</summary>

Only the Pentaho session ended. Check that `enable-global-logout=true` is saved at the top of `applicationContext-spring-security-oauth.properties`, that `keycloak.end-session-endpoint` is set, and that the server was restarted after the change.

</details>

## Lab Files

The logo for the Keycloak button, copied to the server in step 3.

[keycloak.svg](./files/keycloak.svg)

### Solution <!-- no-step -->

The Keycloak registration as this lab writes it, with a placeholder where your encrypted client secret goes: Keycloak generates a different secret for every client, so no file can carry yours. Compare it with your own file.

[oauth-keycloak.properties](./files/solution/oauth-keycloak.properties)

---

> **Tip:** Pentaho now signs users in through Keycloak, with roles still from Jackrabbit. Next, you look at how those roles are matched, and switch the roles to LDAP: [Match OIDC Users to Jackrabbit or LDAP Roles](../09-match-oidc-users-to-jackrabbit-or-ldap-roles/guide.md).
