# Troubleshooting IWA Login Failures

<div class="pcm-intro">

Kerberos fails quietly. When anything is wrong, the browser does not show an error: it shows the login page, as if IWA were not there. This page sorts the failures by what you see, and shows where to look for the reason: the ticket cache on the Ubuntu server, Firefox's own log, and the Pentaho Server's log.

</div>

**What You'll Learn**

* **Turning on the logs** - Kerberos and SPNEGO detail in `pentaho.log`, and Firefox's Negotiate log.
* **The login page instead of silent sign-in** - the browser is not sending a ticket, or Pentaho cannot read it.
* **Clock skew and keytab errors** - the causes behind most rejected tickets.
* **A valid ticket, but the user is not found** - the principal name and the LDAP user search.

:::: tabs

### 1. Turning On the Logs

> **Note:**
>
> #### **Turning On the Logs**
>
> Start every investigation with three checks on the Ubuntu server: `klist` to see whether the user has a ticket, Firefox's address bar to see which name the site was opened with, and `pentaho.log` to see whether a ticket arrived at all.

For Kerberos detail in the Pentaho Server's log, stop the server and make two changes, then start it again:

1. In `pentaho-server/tomcat/webapps/pentaho/WEB-INF/classes/log4j2.xml`, add a logger above the root element:

```xml
<!-- Log every step of Spring Security's Kerberos handling. -->
<Logger name="org.springframework.security.kerberos" level="DEBUG" />
```

2. Add the JDK's own Kerberos trace to the server's Java options. Tomcat reads `pentaho-server/tomcat/bin/setenv.sh` at every start, after `start-pentaho.sh` has set its own options; the lab server has none yet, so create it with these lines:

```bash
# tomcat/bin/setenv.sh - Tomcat reads it at every start.
# Turn on the JDK's own Kerberos and SPNEGO traces; they go to the Tomcat console log.
CATALINA_OPTS="$CATALINA_OPTS -Dsun.security.krb5.debug=true -Dsun.security.spnego.debug=true"
```

The trace goes to `pentaho-server/tomcat/logs/catalina.out`: a request with a ticket writes lines such as `SpNegoContext.acceptSecContext: received token of type = SPNEGO NegTokenInit`. If a `setenv.sh` already exists, add the line to it instead, so its other settings stay.

For Firefox's side, close it, start it from a terminal with the Negotiate log switched on, then read `~/negotiate.log`. The log goes in your home folder, because Ubuntu's Firefox is a snap with a private `/tmp`:

```bash
# Start Firefox with its Negotiate (SPNEGO) log at full detail, written to negotiate.log in your home folder.
MOZ_LOG=negotiateauth:5 MOZ_LOG_FILE=$HOME/negotiate.log firefox
```

Turn the debug settings off again when you are done: they write a line for every request.

<div align="center">
<figure>
<img src="../_assets/images/auth-16-trace.png" alt="Terminal: grep shows the JDK's SPNEGO trace in catalina.out: SpNegoContext.acceptSecContext entered with state STATE_NEW, receiving a SPNEGO NegTokenInit with the Kerberos mechanism" width="800">
<figcaption>The JDK's SPNEGO trace in catalina.out</figcaption>
</figure>
</div>

### 2. The Login Page Instead of Silent Sign-In

> **Note:**
>
> #### **The Login Page Instead of Silent Sign-In**
>
> If `pentaho.log` shows no SPNEGO activity for the request, the browser never sent a ticket. If it shows a ticket that failed to validate, the browser shows an HTTP 500 page instead of the login page: see **Clock Skew and Keytab Errors**.

| What you find | Cause | Fix |
| ------------- | ----- | --- |
| `klist` says `No credentials cache found` | The user has no ticket | `kinit suzy`, or sign in to the domain |
| `klist` lists a ticket in `/tmp/krb5cc_...` | The ticket is where the snap Firefox cannot see it | Check `default_ccache_name` in `/etc/krb5.conf`, then `kinit` again |
| The address bar says `localhost` or an IP address | No SPN exists for that name | Open `http://pentaho.pentaho.lab:8080/pentaho` |
| Firefox's log says the site is not trusted | `network.negotiate-auth.trusted-uris` does not cover the site | Set it to `.pentaho.lab`, then restart Firefox |
| `pentaho.log` shows no SPNEGO filter at all | The filter is not in the `/**` chain, or the entry point was not changed | Compare `applicationContext-spring-security.xml` with the solution file |

When you do not know where to start, work down this tree. It puts the checks from this tab and the next in the order the handshake needs them:

<div align="center">
<figure>
<img src="../_assets/images/iwa-troubleshooting.png" alt="When silent sign-in does not happen, and the login page or an HTTP 500 page appears instead, check in order, fixing the first that fails: a ticket (klist, in the home folder's cache), the SPN HTTP/pentaho.pentaho.lab on pentaho-http, the site opened as pentaho.pentaho.lab, browser trust for .pentaho.lab, clocks within five minutes, and a current keytab key version; if all pass, compare applicationContext-spring-security.xml with the solution" width="800">
<figcaption>Where silent sign-in stopped: six checks, in order</figcaption>
</figure>
</div>

The first four checks decide whether the browser sends a ticket at all: it needs one, it needs a name with an SPN, and it needs to trust the site. The last two decide whether Pentaho can open the ticket once it arrives; they fail with an HTTP 500 page rather than the login page, and their messages are in `catalina.out`, as the next tab explains. If all six pass, the fault is in the wiring, not in Kerberos.

### 3. Clock Skew and Keytab Errors

> **Note:**
>
> #### **Clock Skew and Keytab Errors**
>
> Once a ticket reaches Pentaho and is rejected, the browser does not fall back to the login page: it shows an **HTTP Status 500** error page. The JDK's Kerberos trace in `catalina.out` names the reason. Three messages cover most cases.

| Message in `catalina.out` | Cause | Fix |
| ------------------------- | ----- | --- |
| `Clock skew too great` | The Ubuntu server and the domain controller differ by more than five minutes | `sudo timedatectl set-ntp true` on both, then check with `timedatectl` |
| `KrbException: Checksum failed`, or `Specified version of key is not available` | The keytab's key version (KVNO) is older than the account's, usually after a password reset | Export the keytab again, as in [Configure IWA Prerequisites](../14-configure-iwa-prerequisites/guide.md), and restart the Pentaho Server |
| `Cannot find key of appropriate type to decrypt` | The keytab has no key for the encryption type the ticket uses, often only `arcfour-hmac`, or the SPN belongs to a different account | `sudo klist -k -e /etc/pentaho/pentaho.keytab` to see the types; `sudo podman exec dc1 samba-tool spn list pentaho-http` to check the owner |

`pentaho.log` adds one line for any of them: `BadCredentialsException: Kerberos validation not successful`. Also check that the Pentaho Server can read the keytab: it must belong to the account the server runs as, with permissions `600`.

<div align="center">
<figure>
<img src="../_assets/images/auth-16-checksum.png" alt="Terminal: catalina.out after the service account's password was reset: BadCredentialsException Kerberos validation not successful, caused by GSSException and KrbException: Checksum failed" width="800">
<figcaption>A stale keytab: Checksum failed</figcaption>
</figure>
</div>

### 4. The Ticket Is Valid but the User Is Not Found

> **Note:**
>
> #### **The Ticket Is Valid but the User Is Not Found**
>
> If the browser shows an **HTTP Status 500** page and `catalina.out` shows no Kerberos error, Kerberos worked. The problem is the LDAP lookup that follows it.

With the Kerberos logger on, `pentaho.log` tells the two halves apart: `Successfully validated suzy@PENTAHO.LAB`, then `Authentication failed with provider KerberosServiceAuthenticationProvider since User not found`. The name a ticket carries is the full principal, `suzy@PENTAHO.LAB`. If the LDAP user search only matches `sAMAccountName`, Pentaho finds no user of that name, and refuses the sign-in. Check that `userSearch.searchFilter` in `applicationContext-security-ldap.properties` is:

```properties
# Find the user by logon name or by Kerberos principal: {0} is a typed name or user@REALM.
userSearch.searchFilter=(|(sAMAccountName\={0})(userPrincipalName\={0}))
```

Then check the user's `userPrincipalName` on the domain controller with `sudo podman exec dc1 samba-tool user show suzy`. It must be `suzy@pentaho.lab`; letter case does not matter to Active Directory.

<div class="pcm-embed-card" data-href="https://docs.pentaho.com/pdia-admin/troubleshooting-overview-cp/security-issues" data-title="Security issues"></div>

<div align="center">
<figure>
<img src="../_assets/images/auth-16-notfound.png" alt="Terminal: pentaho.log shows KerberosServiceAuthenticationProvider Successfully validated suzy@PENTAHO.LAB, then Authentication failed with provider KerberosServiceAuthenticationProvider since User not found" width="800">
<figcaption>Kerberos worked; the LDAP lookup did not</figcaption>
</figure>
</div>

::::

---

> **Tip:** That completes the Kerberos module. The capstone brings the course together, with sign-on for a client's real mix of users: [Capstone: Single Sign-On for a Client](../17-capstone-single-sign-on-for-a-client/guide.md).
