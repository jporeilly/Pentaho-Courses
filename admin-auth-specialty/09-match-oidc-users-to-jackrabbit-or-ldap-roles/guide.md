# Match OIDC Users to Jackrabbit or LDAP Roles

> **Warning:**
>
> #### Workshop - Match OIDC Users to Jackrabbit or LDAP Roles
>
> See how Pentaho gives a user who signed in through Keycloak their roles, first from Jackrabbit and then from the lab's OpenLDAP directory.
>
> **What you'll do**
>
> * Compare what `admin` and `suzy` can see after signing in through Keycloak.
> * Sign in as a Keycloak user who has no Pentaho account, and see the result.
> * Switch the security provider to LDAP, with Keycloak still signing users in.
>
> **Prerequisites:** [Enable OAuth and Register the Pentaho Client](../08-enable-oauth-and-register-the-pentaho-client/guide.md) and [LDAP with OpenLDAP](../04-ldap-with-openldap/guide.md).
>
> **Estimated time:** 20 minutes

---

> **Note:**
>
> #### Match OIDC Users to Jackrabbit or LDAP Roles
>
> Keycloak tells Pentaho the user's name. Pentaho then asks its security provider which roles that name holds. This workshop shows the match working, failing, and moving to a different provider.

<div align="center">
<figure>
<img src="../_assets/images/oidc-role-lookup.png" alt="Keycloak accepts suzy and newhire and sends their names to Pentaho, which looks each name up in the security provider: suzy is found and has Power User, newhire is not found and is refused with User account not found" width="800">
<figcaption>Keycloak names the user; the security provider decides</figcaption>
</figure>
</div>

:::: tabs

### 1. Roles from Jackrabbit

1. Open the User Console and sign in through Keycloak as `admin`.

<button data-launch="puc">Log into Pentaho User Console</button>

2. Open the **Administration** perspective.

> **Success:** Checkpoint: `admin` sees the **Administration** perspective, because Jackrabbit gives `admin` the Administrator role.

<div align="center">
<figure>
<img src="../_assets/images/auth-09-admin.png" alt="The User Console signed in through Keycloak as admin, with the Administration perspective" width="800">
<figcaption>admin through Keycloak, Administrator from Jackrabbit</figcaption>
</figure>
</div>

3. Sign out, then sign in through Keycloak as `suzy`.

> **Success:** Checkpoint: `suzy` has no **Administration** perspective. Her Power User role comes from Jackrabbit.

### 2. A user Pentaho does not know

1. In the Keycloak Admin Console, create a user named `newhire` in the `pentaho` realm, as you created `suzy`: email `newhire@pentaho.lab`, first name `Newhire`, last name `Pentaho`, and the password `password` with **Temporary** cleared.
2. Sign in to the User Console through Keycloak as `newhire`.

> **Success:** Checkpoint: Keycloak accepts `newhire`'s password and sends the browser back, but Pentaho refuses the sign-in: its login page shows **User account not found. Please contact your system administrator for assistance.**

<div align="center">
<figure>
<img src="../_assets/images/auth-09-newhire.png" alt="The Pentaho login page after newhire signed in at Keycloak: User account not found. Please contact your system administrator for assistance." width="800">
<figcaption>newhire: Keycloak says yes, Pentaho says no</figcaption>
</figure>
</div>

What happened comes down to one lookup.

> **Under the hood:**
>
> #### Pentaho matches on the user's name
>
> Pentaho reads the user's name from the token claim that the registration's `user-name-attribute-name` names, and looks for a user of that name in the security provider. The lab's Keycloak registration sets it to `preferred_username`, which holds the Keycloak username. Point it at another claim, such as `email`, and Pentaho looks up that value instead.
>
> **Why it matters:** a user the security provider does not know is refused outright, not let in with no roles, so every OIDC user needs a matching account there. In production the identity provider and the directory are usually fed from the same source.

### 3. Roles from LDAP

1. Stop the Pentaho Server:

```bash
# Stop the Pentaho Server. It reads its configuration files only at startup.
sudo systemctl stop pentaho-server
```

2. In `/opt/pentaho/server/pentaho-server/pentaho-solutions/system`, copy `applicationContext-security-ldap.properties.openldap` - the OpenLDAP settings you saved in [Active Directory with a Simulated Domain](../05-active-directory-with-a-simulated-domain/guide.md) - over `applicationContext-security-ldap.properties`.
3. In `security.properties`, set the security provider to LDAP, and leave OAuth switched on:

```properties
# Roles now come from the LDAP directory.
provider=ldap
# OAuth stays on, so Keycloak still signs users in.
enable-oauth-authentication=true
```

4. Delete the `jackrabbit/repository` folder, as in [LDAP with OpenLDAP](../04-ldap-with-openldap/guide.md), and keep `jackrabbit/repository.xml`. Then start the Pentaho Server:

```bash
# Delete the repository folder only; repository.xml beside it stays.
rm -rf /opt/pentaho/server/pentaho-server/pentaho-solutions/system/jackrabbit/repository
```

```bash
# Start the Pentaho Server, so it reads the changed files. It takes a minute or two.
sudo systemctl start pentaho-server
```

5. Sign in through Keycloak as `suzy`.

> **Success:** Checkpoint: `suzy` is signed in through Keycloak as a Power User, with **Create New** and no **Administration** perspective. The role now comes from her OpenLDAP group, `Power User`.

<div align="center">
<figure>
<img src="../_assets/images/auth-09-ldap-suzy.png" alt="The User Console signed in through Keycloak as suzy, with roles from her OpenLDAP group" width="800">
<figcaption>suzy through Keycloak, with her role from OpenLDAP</figcaption>
</figure>
</div>

::::

## Troubleshooting <!-- no-step -->

<details>

<summary>Keycloak signs the user in, but Pentaho says "User account not found"</summary>

Pentaho did not find a user of that name in its security provider. Check that a user of exactly the same name exists there - Jackrabbit or LDAP - and that the name Keycloak sends, `preferred_username`, matches it, including letter case. If the name is right, look at Keycloak's log for `invalid_client_credentials`: the client secret may be wrong, as [Enable OAuth and Register the Pentaho Client](../08-enable-oauth-and-register-the-pentaho-client/guide.md) explains.

</details>

## Lab Files

This lab ships no files of its own. It uses the Keycloak realm from [Keycloak as the Identity Provider](../07-keycloak-as-the-identity-provider/guide.md) and the LDAP settings from [LDAP with OpenLDAP](../04-ldap-with-openldap/guide.md).

---

> **Tip:** You have OIDC sign-on working end to end with Keycloak, with roles from Jackrabbit or LDAP. The next module adds Microsoft Entra ID as a second identity provider: [Overview of Entra ID Sign-On](../10-overview-of-entra-id-sign-on/guide.md).
