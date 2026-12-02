# Overview of Entra ID Sign-On

<div class="pcm-intro">

Microsoft Entra ID, formerly Azure Active Directory, is the identity provider most customers already run. To Pentaho it is one more OpenID Connect provider: the same authorization code flow you worked through with Keycloak, with different endpoints. In this module you add Entra ID beside Keycloak, so the login page offers both, against an Entra ID simulator that runs on the lab server.

</div>

**What You'll Learn**

* **Entra ID terms** - tenant, app registration, client ID, client secret and redirect URI, and how they map to the Keycloak settings you already know.
* **Two providers at once** - one registration per identity provider, and how the login page lists them side by side.
* **Matching Entra ID users** - why an Entra ID user arrives as `suzy@yourtenant.onmicrosoft.com`, not `suzy`, and what that means for roles.
* **The lab's Entra ID** - what the simulator does as Entra ID does, and what only a real tenant does.

:::: tabs

### 1. Entra ID Terms

> **Note:**
>
> #### **Entra ID Terms**
>
> Entra ID uses its own names for the pieces you configured in Keycloak. The flow is the same; only the vocabulary changes.

| Entra ID | What it is | Keycloak equivalent |
| -------- | ---------- | ------------------- |
| **Tenant** | Your organization's directory, identified by a **Directory (tenant) ID** | The `pentaho` realm |
| **App registration** | The record that represents the Pentaho Server in the tenant | The `pentaho-server` client |
| **Application (client) ID** | A GUID that names the app registration | The client ID `pentaho-server` |
| **Client secret** | A password the Pentaho Server proves itself with when it exchanges a code | The client secret on the **Credentials** tab |
| **Redirect URI** | Where Entra ID may send the browser back to | **Valid redirect URIs** |

An app registration is single-tenant by default: only users of your own tenant can sign in through it.

### 2. Two Providers at Once

> **Note:**
>
> #### **Two Providers at Once**
>
> Pentaho 11 reads one registration per identity provider. Every registration it finds adds a sign-in button to the login page, so Keycloak and Entra ID can sit side by side, and Okta can join them the same way.

Each registration carries the same 16 keys under its own prefix, and the prefix must equal its `registration-id`: client ID, client secret, scope, the endpoints, the username claim and the rest. Only the values differ, and each registration's redirect URI ends in its own `registration-id`. For Entra ID, every endpoint sits under `https://login.microsoftonline.com/<tenant ID>/`, and all of them are listed in the tenant's discovery document:

`https://login.microsoftonline.com/<tenant ID>/v2.0/.well-known/openid-configuration`

Okta and any other OIDC provider are added the same way: register the Pentaho Server with the provider, then add a registration with that provider's endpoints.

### 3. Matching Entra ID Users

> **Note:**
>
> #### **Matching Entra ID Users**
>
> Entra ID names users by their **user principal name** (UPN), which looks like an email address: `suzy@yourtenant.onmicrosoft.com`. That is the name Pentaho receives, and the name it looks up in the security provider.

With Keycloak you avoided the problem by naming the users `admin`, `suzy`, `pat` and `tiffany`. With Entra ID the name always carries a domain, so a directory that knows only `suzy` does not know the Entra ID user, and Pentaho refuses the sign-in. In this module you see that happen, then fix it by giving the directory a user with the Entra ID name.

The picture shows the two providers feeding one directory, and where the two suzys part ways:

<div align="center">
<figure>
<img src="../_assets/images/two-idps-one-directory.png" alt="Keycloak sends suzy and Entra ID sends the UPN suzy@yourtenant.onmicrosoft.com, both in the preferred_username claim; Pentaho looks each name up in OpenLDAP with (uid={0}): uid=suzy is found and has Power User, while the UPN has no entry, so Pentaho refuses that sign-in with User account not found until entra-suzy.ldif adds one" width="800">
<figcaption>Two identity providers, one directory, two different names</figcaption>
</figure>
</div>

Both registrations set `user-name-attribute-name` to `preferred_username`, but the two providers put different values in that claim. Keycloak sends the username, `suzy`; Entra ID sends the UPN. Pentaho does not know they are the same person: it looks up whichever name arrives, so to the directory they are two users, and only the one it holds may sign in.

Which claim Pentaho reads as the username is up to the registration: `user-name-attribute-name` names it. Entra ID offers three likely choices:

| Claim | What Entra ID puts in it | As a Pentaho username |
| ----- | ------------------------ | --------------------- |
| `preferred_username` | The UPN, `suzy@yourtenant.onmicrosoft.com` | Unique in the tenant. This course's choice |
| `email` | The user's mail address, when the account has one | Sent only for accounts with a mail address |
| `name` | The display name, `Suzy` or `Suzy Smith` | A poor choice: not unique, and it contains spaces |

The `azure.` sample in Pentaho's shipped file uses `name`. This course sets `preferred_username` instead, so every Entra ID user arrives under a unique name. Whichever claim you pick, the directory must still know that exact name. This module adds the UPN to the directory; on a customer's server, you can instead pick the claim whose values the directory already holds.

<div class="pcm-embed-card" data-href="https://docs.pentaho.com/pdia-admin/secure-the-pentaho-system/user-security/advanced-security-providers/oidc-oauth-2.0" data-title="OIDC / OAuth 2.0"></div>

### 4. The Lab's Entra ID

> **Note:**
>
> #### **An Entra ID Simulator on the Lab Server**
>
> Signing in to Microsoft Entra ID needs a tenant, and every tenant belongs to an organization that governs it. So that the workshops need no tenant and change nothing outside your lab server, the lab runs a stand-in: an OpenID Connect server on `http://localhost:8280` for a lab tenant called `pentahoacademylab.onmicrosoft.com`. It was set up with the rest of the lab by `setup-auth-lab.sh`.

What you configure in Pentaho is the same for the simulator and for a real tenant; only the addresses differ. What happens on the other side is not:

| | The lab's Entra ID simulator | A real Entra ID tenant |
| --- | --- | --- |
| Endpoints | `http://localhost:8280/<tenant ID>/...` | `https://login.microsoftonline.com/<tenant ID>/...` |
| Tokens | Signed, with `preferred_username` = the UPN, `email`, `name`, `tid` | The same claims, and more |
| Who can sign in | Anyone, by typing a user principal name; no password is checked | Users of the tenant, with their password and any MFA the tenant requires |
| Client ID, secret and redirect URI | Not checked | Checked: a wrong secret is `AADSTS7000215`, a wrong redirect URI `AADSTS50011` |
| Client secret expiry | Never | At most two years |
| App registration | Not needed | Made in the Microsoft Entra admin center |

The next workshop shows how a real registration is made; both workshops point out where a real tenant behaves differently.

::::

---

> **Tip:** Next, you read the lab registration's values and the tenant's endpoints, and see how a real registration is made: [Register Pentaho in Microsoft Entra ID](../11-register-pentaho-in-microsoft-entra-id/guide.md).
