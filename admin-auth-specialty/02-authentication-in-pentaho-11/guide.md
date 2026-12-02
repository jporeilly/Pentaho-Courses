# Authentication in Pentaho 11

<div class="pcm-intro">

Pentaho separates who you are from what you may do. A **security provider** holds users and their roles; an **authentication mechanism** only proves who is at the keyboard. This page maps the options Pentaho 11 offers, says where each fits, and sets up the one rule the rest of the course keeps returning to: however a user signs in, their roles come from a security provider.

</div>

**What You'll Learn**

* **Security provider vs authentication mechanism** - Jackrabbit and LDAP hold users and roles; OpenID Connect and Kerberos only prove who the user is.
* **The options in Pentaho 11** - Jackrabbit, LDAP, Active Directory, OpenID Connect and Kerberos, and which file switches each on.
* **Choosing for a customer** - which option fits which situation, and how they combine.
* **SAML and CAS** - the sign-on of earlier releases, and where they stand now.

:::: tabs

### 1. Security Provider vs Authentication Mechanism

> **Note:**
>
> #### **Security Provider vs Authentication Mechanism**
>
> Every sign-in answers two questions. Who is this? And what may they do? In Pentaho 11, different parts answer them, and you can change one without touching the other.

<div align="center">
<figure>
<img src="../_assets/images/sign-in-two-halves.png" alt="Two halves of a sign-in: on the left, who is this, answered by the login form, OpenID Connect through Keycloak or Entra ID, or a Kerberos ticket from the Windows domain, all of which hand Pentaho a username; on the right, what may they do, answered by the security provider, Jackrabbit or LDAP for OpenLDAP and Active Directory, which supplies the roles Pentaho Server signs the user in with; roles never come from the identity provider" width="800">
<figcaption>The two halves of every sign-in: a mechanism proves who, a security provider says what</figcaption>
</figure>
</div>

With the login form, the security provider answers both questions: it checks the password and supplies the roles. With OpenID Connect or Kerberos, someone else checks who the user is, and hands Pentaho only a name. Pentaho then asks the security provider for that name's roles. That is why every module after the first keeps a security provider in place, and why names have to match between systems.

| Option | Kind | Switched on in | Course module |
| ------ | ---- | -------------- | ------------- |
| Jackrabbit | Security provider: users and roles stored in Pentaho's own repository | `provider=jackrabbit` in `security.properties` (the default) | Used from the start |
| LDAP | Security provider: users and roles from a directory such as OpenLDAP | `provider=ldap` in `security.properties` | Directory Sign-On |
| Active Directory | Security provider: the LDAP provider with Active Directory's attributes | `provider=ldap`, with AD settings in `applicationContext-security-ldap.properties` | Directory Sign-On |
| OpenID Connect (OAuth 2.0) | Authentication mechanism: sign-in at an identity provider such as Keycloak or Entra ID | `enable-oauth-authentication=true` in `security.properties`, registrations in `applicationContext-spring-security-oauth.properties` | OpenID Connect with Keycloak, and with Microsoft Entra ID |
| Kerberos (IWA) | Authentication mechanism: silent sign-in with a domain ticket | The SPNEGO beans in `applicationContext-spring-security.xml` | Kerberos and IWA |

### 2. Choosing for a Customer

> **Note:**
>
> #### **Choosing for a Customer**
>
> Pick the security provider from where the customer's users already live, and the authentication mechanism from how those users already sign in to everything else.

| The customer has | Security provider | Authentication mechanism |
| ---------------- | ----------------- | ------------------------ |
| A small team, and no directory | Jackrabbit | The login form |
| An LDAP directory such as OpenLDAP | LDAP | The login form |
| Active Directory | LDAP, with Active Directory settings | The login form |
| A cloud identity provider, or contractors outside the domain | LDAP or Active Directory, for roles | OpenID Connect |
| Domain-joined desktops, and users who expect no login page | Active Directory | Kerberos, with the login form as fallback |

The mechanisms combine: one Pentaho Server can offer a Kerberos ticket, several identity provider buttons and the login form at once, as the capstone does. The security provider does not: roles always come from one place. Keep the users' names the same everywhere, and the rest follows.

### 3. SAML and CAS

> **Note:**
>
> #### **SAML and CAS**
>
> Earlier Pentaho releases offered SAML and CAS for single sign-on. You will meet them in older installations, so recognize them; this course does not configure them.

* **SAML** appears among the security providers in the Pentaho 10.2 documentation, as a plugin from the Support Portal, but not in the Pentaho 11 list.
* **CAS** 7 is still certified in the Pentaho 11 components reference, but its documented setup uses client libraries from 2010.

For an estate that signs in with either, the way forward is OpenID Connect: modern identity providers, including Keycloak and Entra ID, speak it, and Pentaho 11 ships it. A customer who must keep SAML should ask Pentaho support whether the plugin is available for their release before planning around it.

### 4. What Pentaho 11 Ships

> **Note:**
>
> #### **What Pentaho 11 Ships**
>
> Pentaho 11 builds its security on Spring Security 6.5, on Java 21 and Tomcat 10. What is in the box decides what you configure and what you add.

| In the box | Not in the box |
| ---------- | -------------- |
| The Jackrabbit and LDAP security providers | Kerberos (SPNEGO) libraries |
| The Spring Security OAuth2 client, and Pentaho's OpenID Connect wiring in `applicationContext-spring-security-oauth.xml` | A SAML plugin |
| `applicationContext-spring-security-oauth.properties`, for the identity provider registrations and global logout | |

OpenID Connect is therefore configuration only: switch it on, and add a registration. Kerberos needs two libraries added to the Pentaho webapp first, which the Kerberos module does.

<div class="pcm-embed-card" data-href="https://docs.pentaho.com/pdia-admin/secure-the-pentaho-system/user-security/advanced-security-providers" data-title="Advanced security providers"></div>

::::

---

> **Tip:** Next, the first module puts Pentaho's users and roles in a directory: [Overview of Directory Sign-On](../03-overview-of-directory-sign-on/guide.md).
