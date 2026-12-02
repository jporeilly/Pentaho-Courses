# Overview of Kerberos and IWA

<div class="pcm-intro">

Integrated Windows Authentication (IWA) signs users in to Pentaho silently: a user who has already signed in to the domain opens the User Console and is in, with no login page and no password. Underneath, the browser hands the Pentaho Server a Kerberos ticket through a protocol called SPNEGO. This is platform sign-on, separate from the Kerberos Pentaho uses to reach secured big-data clusters.

</div>

**What You'll Learn**

* **The SPNEGO handshake** - how the browser, the domain's Key Distribution Center (KDC) and the Pentaho Server pass a ticket between them.
* **What IWA needs** - a service account, a service principal name (SPN), a keytab, and a browser that trusts the Pentaho site.
* **Where roles come from** - Kerberos proves who the user is; Active Directory, through the LDAP provider, still says what the user may do.

:::: tabs

### 1. The SPNEGO Handshake

> **Note:**
>
> #### **The SPNEGO Handshake**
>
> SPNEGO lets a browser and a web server agree on Kerberos over plain HTTP. The user's password never crosses the network: the browser proves the user's identity with a ticket the domain issued when the user signed in.

| Step | What happens |
| ---- | ------------ |
| 1 | The browser asks for the User Console. Pentaho answers `401 Unauthorized` with the header `WWW-Authenticate: Negotiate`. |
| 2 | The browser asks the domain's KDC for a **service ticket** for the Pentaho site, `HTTP/pentaho.pentaho.lab`, using the ticket the user received at sign-in. |
| 3 | The browser repeats the request with the header `Authorization: Negotiate <ticket>`. |
| 4 | Pentaho decrypts the ticket with the key in its **keytab**. If it decrypts, the domain vouches for the user, for example `suzy@PENTAHO.LAB`. |
| 5 | Pentaho looks the user up in Active Directory for their roles, and signs them in. |

The picture draws the handshake in full, including the ticket the user received long before opening the browser:

<div align="center">
<figure>
<img src="../_assets/images/spnego-flow.png" alt="Browser on a domain-joined PC, domain controller and Pentaho Server: 1 the user holds a TGT from domain sign-in; 2 GET /pentaho; 3 401 Negotiate; 4 and 5 the KDC issues a ticket for HTTP/pentaho.pentaho.lab; 6 the browser sends it; 7 Pentaho decrypts it with the keytab and gets suzy@PENTAHO.LAB; 8 roles come from Active Directory over LDAP; 9 signed in; 10 with no ticket, the login page appears" width="800">
<figcaption>The SPNEGO handshake, from domain sign-in to the User Console</figcaption>
</figure>
</div>

Only hop 1 in the picture involves a password, and it happened when the user signed in to the domain. Every later step trades tickets: the browser exchanges its ticket-granting ticket for a service ticket, and Pentaho proves the service ticket genuine by decrypting it. The domain controller appears twice, once as the KDC that issues the ticket and once as the Active Directory that supplies the roles.

If the browser has no ticket, or does not trust the site, it cannot answer the challenge, and the user sees the normal login page instead. Nothing breaks: users outside the domain still sign in with a password.

### 2. What IWA Needs

> **Note:**
>
> #### **What IWA Needs**
>
> Four things have to agree before a ticket works: the name the browser uses for the site, the SPN in the domain, the key in the keytab, and the clocks on every machine.

| Piece | What it is | In this lab |
| ----- | ---------- | ----------- |
| **Service account** | An Active Directory account that represents the Pentaho Server | `pentaho-http` |
| **Service principal name** | The name tickets are issued for, which must match the address in the browser | `HTTP/pentaho.pentaho.lab` |
| **Keytab** | A file holding the service account's key, so Pentaho can decrypt tickets without a password | `/etc/pentaho/pentaho.keytab` |
| **Kerberos client** | `krb5.conf` on the Ubuntu server, naming the realm and its KDC | `PENTAHO.LAB`, KDC `dc1.pentaho.lab` |
| **Browser trust** | A setting that lets the browser send tickets to the site | Firefox: `network.negotiate-auth.trusted-uris` |

The browser must open the site by the name in the SPN. `http://localhost:8080/pentaho` cannot work with Kerberos, because there is no SPN for `localhost`; from this module on, you open `http://pentaho.pentaho.lab:8080/pentaho`.

Kerberos also rejects tickets when clocks differ by more than five minutes, so the Ubuntu server and the domain controller must keep time in step.

The service account, its SPN and the keytab form one chain.

> **Under the hood:**
>
> #### The name, the SPN and the keytab are one chain
>
> The browser asks the KDC for a ticket to `HTTP/` followed by the host name in its address bar. The KDC finds the account that owns that SPN, `pentaho-http`, and encrypts the ticket with that account's key. The keytab holds the same key, so the Pentaho Server, and nothing else, can open the ticket. Break any link and the chain fails: a name with no SPN, an SPN on the wrong account, or a keytab exported before the account's key last changed.
>
> **Why it matters:** that is why the site needs a real DNS name. `localhost` and an IP address have no SPN, so the browser gets no ticket and the login page appears, with no error to say why.

### 3. Where Roles Come From

> **Note:**
>
> #### **Where Roles Come From**
>
> Like OpenID Connect, Kerberos is an authentication mechanism only. Once Pentaho knows the user is `suzy@PENTAHO.LAB`, it asks the LDAP provider, pointed at Active Directory, for her groups.

This module puts the Pentaho Server back on the Active Directory settings from [Active Directory with a Simulated Domain](../05-active-directory-with-a-simulated-domain/guide.md), with one change: the user search also matches the full principal name, `suzy@PENTAHO.LAB`, because that is the name a Kerberos ticket carries.

Pentaho runs on Ubuntu in this course, so the Windows-only route in older Pentaho guides, with IIS in front of Tomcat, does not apply. The Pentaho Server checks tickets itself, with the Spring Security Kerberos extension.

::::

---

> **Tip:** Next, you prepare the domain and the Ubuntu server: the service account, its SPN, the keytab and the browser setting: [Configure IWA Prerequisites](../14-configure-iwa-prerequisites/guide.md).
