# Keycloak as the Identity Provider

> **Warning:**
>
> #### Workshop - Keycloak as the Identity Provider
>
> Set Keycloak up as the identity provider for the Pentaho Server: a realm for Pentaho, a client that represents the Pentaho Server, and users who match Pentaho's default accounts.
>
> **What you'll do**
>
> * Create a `pentaho` realm in Keycloak.
> * Create the `pentaho-server` client and copy its secret.
> * Create the users `admin`, `suzy`, `pat` and `tiffany`.
> * Check the realm's discovery document.
>
> **Prerequisites:** [How OIDC Sign-On Works in Pentaho 11](../06-how-oidc-sign-on-works-in-pentaho-11/guide.md). Keycloak running on the lab machine at `http://localhost:8180`.
>
> **Estimated time:** 20 minutes

---

> **Note:**
>
> #### Keycloak as the Identity Provider
>
> Keycloak groups users and applications into **realms**. You leave the `master` realm for Keycloak's own administration and create a separate realm for Pentaho.

<div align="center">
<figure>
<img src="../_assets/images/keycloak-realm.png" alt="The pentaho realm in Keycloak holds the pentaho-server client, the users and the discovery document; the client ID and secret, the username and the endpoint URLs each feed a Pentaho Server setting" width="800">
<figcaption>What you build in Keycloak, and what each piece gives Pentaho</figcaption>
</figure>
</div>

:::: tabs

### 1. Create the realm

1. Open the Keycloak Admin Console with the button below, and sign in as the Keycloak administrator, `admin`, with the password `password`.

<button data-launch="keycloak">Log into Keycloak Admin Console</button>

The console shows a banner: **You are logged in as a temporary admin user**. The lab's Keycloak creates `admin` from startup settings, as a stand-in until someone makes a permanent administrator; on a real Keycloak, do that first and delete the temporary account. For the lab, leave it as it is.

2. Open the realm list at the top of the left menu, and select **Create realm**.
3. Set **Realm name** to `pentaho`, and select **Create**.

> **Success:** Checkpoint: the left menu shows **pentaho** as the current realm.

<div align="center">
<figure>
<img src="../_assets/images/auth-07-realm.png" alt="Keycloak Admin Console with the pentaho realm selected in the realm list" width="800">
<figcaption>The pentaho realm in Keycloak</figcaption>
</figure>
</div>

### 2. Create the Pentaho client

1. In the left menu, select **Clients**, then **Create client**.
2. Set **Client type** to `OpenID Connect` and **Client ID** to `pentaho-server`. Select **Next**.
3. Turn **Client authentication** on. Under **Authentication flow**, keep **Standard flow** selected and clear **Direct access grants**. Select **Next**.
4. Set **Valid redirect URIs** to `http://localhost:8080/pentaho/login/oauth2/code/keycloak`, the Pentaho callback for a registration named `keycloak`. Set **Valid post logout redirect URIs** to `http://localhost:8080/pentaho*`, and **Web origins** to `http://localhost:8080`. Select **Save**.
5. Open the **Credentials** tab and copy the **Client Secret**. You paste it into Pentaho in the next workshop.

> **Success:** Checkpoint: the **pentaho-server** client is listed under **Clients**, and its **Credentials** tab shows a client secret.

<div align="center">
<figure>
<img src="../_assets/images/auth-07-client.png" alt="Keycloak's pentaho-server client, Credentials tab: Client Authenticator Client Id and Secret, with the client secret hidden" width="800">
<figcaption>The pentaho-server client's secret, on its Credentials tab</figcaption>
</figure>
</div>

Before you move on, look at what those settings told Keycloak.

> **Under the hood:**
>
> #### Keycloak now treats the Pentaho Server as a confidential client
>
> Turning on **Client authentication** makes `pentaho-server` a confidential client: when Pentaho exchanges an authorization code for tokens, it must prove its identity with the client secret. **Standard flow** is Keycloak's name for the authorization code flow Pentaho uses. The redirect URI list is a safety net - Keycloak refuses to send a code anywhere not on it. Pentaho 11's callback is always `/login/oauth2/code/` followed by the registration's `registration-id`, under the Pentaho address, so the one exact URI is enough. The post-logout list ends in `*` so that it accepts both `http://localhost:8080/pentaho` and addresses below it.
>
> **Why it matters:** a wrong redirect URI is the most common reason an OIDC sign-on fails. Keycloak shows `Invalid parameter: redirect_uri` instead of its login page.

### 3. Create the users

1. In the left menu, select **Users**, then **Create new user**.
2. Turn **Email verified** on, and set these fields:

| Field | Value |
| ----- | ----- |
| **Username** | `suzy` |
| **Email** | `suzy@pentaho.lab` |
| **First name** | `Suzy` |
| **Last name** | `Pentaho` |

   Select **Create**.
3. Open the **Credentials** tab, select **Set password**, set the password to `password`, clear **Temporary**, and select **Save**.
4. Repeat for `admin`, `pat` and `tiffany`, each with the password `password`, an email of the username followed by `@pentaho.lab`, the username with a capital letter as the first name, and `Pentaho` as the last name.

Keycloak's user profile requires an email, a first name and a last name. A user created without them is stopped at their first sign-in by an **Update Account Information** form before Keycloak sends them back to Pentaho.

> **Success:** Checkpoint: **Users** lists `admin`, `pat`, `suzy` and `tiffany`.

<div align="center">
<figure>
<img src="../_assets/images/auth-07-users.png" alt="Keycloak's Users list in the pentaho realm: admin, pat, suzy and tiffany with their @pentaho.lab emails and names" width="800">
<figcaption>The four users, with email, first and last name</figcaption>
</figure>
</div>

The choice of usernames is deliberate.

> **Under the hood:**
>
> #### Why the usernames match Pentaho's default accounts
>
> Keycloak only proves who the user is. Pentaho then looks the user up in its security provider - Jackrabbit, in this lab - to find their roles. Using the same usernames as Pentaho's default accounts means `admin` arrives with the Administrator role and `suzy` with Power User, without any role mapping yet.
>
> **Why it matters:** an OIDC user who does not exist in the security provider is refused at the Pentaho login page, however good their Keycloak password.

### 4. Check the discovery document

1. Open `http://localhost:8180/realms/pentaho/.well-known/openid-configuration` in the browser.
2. Find `authorization_endpoint`, `token_endpoint`, `jwks_uri`, `userinfo_endpoint` and `end_session_endpoint`.

> **Success:** Checkpoint: each endpoint begins with `http://localhost:8180/realms/pentaho/protocol/openid-connect/`.

<div align="center">
<figure>
<img src="../_assets/images/auth-07-discovery.png" alt="The realm's openid-configuration document in the browser, with authorization_endpoint, token_endpoint, userinfo_endpoint, jwks_uri and end_session_endpoint under http://localhost:8180/realms/pentaho" width="800">
<figcaption>The pentaho realm's discovery document</figcaption>
</figure>
</div>

::::

## Troubleshooting <!-- no-step -->

<details>

<summary>The Keycloak Admin Console does not load</summary>

Keycloak runs on the lab server as the systemd service `keycloak`, a container started at boot. Check it, and restart it if it is not running:

```bash
# Is Keycloak running? Look for "active (running)".
systemctl status keycloak --no-pager
# Restart it. It answers on port 8180 again after about 20 seconds.
sudo systemctl restart keycloak
# Its log, when it does not come back.
sudo journalctl -u keycloak -n 50 --no-pager
```

</details>

## Lab Files

This lab builds the realm by hand. The finished realm is also exported below: in the Keycloak Admin Console, **Create realm** and **Browse** to the file to import it in one go.

### Solution <!-- no-step -->

The `pentaho` realm with the `pentaho-server` client and the four users, each with the password `password`. Import it to start the next workshop from a known state.

[pentaho-realm.json](./files/solution/pentaho-realm.json)

---

> **Tip:** Keycloak is ready. Next, you switch on OAuth in the Pentaho Server and register it as the `pentaho-server` client: [Enable OAuth and Register the Pentaho Client](../08-enable-oauth-and-register-the-pentaho-client/guide.md).
