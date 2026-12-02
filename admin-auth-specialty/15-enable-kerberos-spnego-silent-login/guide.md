# Enable Kerberos SPNEGO Silent Login

> **Warning:**
>
> #### Workshop - Enable Kerberos SPNEGO Silent Login
>
> Turn on SPNEGO in the Pentaho Server, so a domain user with a Kerberos ticket opens the User Console and is signed in without a login page, with their roles from Active Directory.
>
> **What you'll do**
>
> * Put the Pentaho Server back on Active Directory, matching Kerberos principal names too.
> * Add the Spring Security Kerberos libraries.
> * Wire the SPNEGO filter, entry point and ticket validator into Pentaho's Spring Security.
> * Sign in silently as `suzy`, and see the login page return without a ticket.
>
> **Prerequisites:** [Configure IWA Prerequisites](../14-configure-iwa-prerequisites/guide.md), with the keytab at `/etc/pentaho/pentaho.keytab` and Firefox trusting `.pentaho.lab`.
>
> **Estimated time:** 20 minutes

---

> **Note:**
>
> #### Enable Kerberos SPNEGO Silent Login
>
> Every change in this workshop is to a file under `pentaho-server`, and the Pentaho Server reads them only when it starts. Stop it before you edit, and back up each file to a `.bak` beside it before you change it.

:::: tabs

### 1. Put the server back on Active Directory

1. Stop the Pentaho Server:

```bash
# Stop the Pentaho Server. It reads its configuration files only at startup.
sudo systemctl stop pentaho-server
```

2. Save `applicationContext-security-ldap.properties` from the **Lab Files** of [Active Directory with a Simulated Domain](../05-active-directory-with-a-simulated-domain/guide.md), its solution, and copy it over `/opt/pentaho/server/pentaho-server/pentaho-solutions/system/applicationContext-security-ldap.properties`. It already holds the lab password, `Passw0rd!`.
3. In the same file, change the user search so it matches a Kerberos principal as well as a sign-in name:

```properties
# Find the user by logon name or by Kerberos principal: {0} is a typed name or user@REALM.
userSearch.searchFilter=(|(sAMAccountName\={0})(userPrincipalName\={0}))
```

4. In `repository.spring.properties`, set the repository's administrator to the Active Directory account:

```properties
# The user who owns the repository: Active Directory's pentahoadmin.
singleTenantAdminUserName=pentahoadmin
```

5. Delete the `jackrabbit/repository` folder, because the administrator has changed. Do not delete `jackrabbit/repository.xml`.

```bash
# Delete the repository folder only; repository.xml beside it stays.
rm -rf /opt/pentaho/server/pentaho-server/pentaho-solutions/system/jackrabbit/repository
```

> **Success:** Checkpoint: `security.properties` says `provider=ldap`, and `applicationContext-security-ldap.properties` points at `ldap://dc1.pentaho.lab:389` with the new user search filter.

<div align="center">
<figure>
<img src="../_assets/images/auth-15-search.png" alt="nano showing the Active Directory settings with userSearch.searchFilter=(|(sAMAccountName\={0})(userPrincipalName\={0}))" width="800">
<figcaption>The user search that finds a typed name or a principal</figcaption>
</figure>
</div>

The new filter is what lets one directory serve both a typed name and a ticket.

> **Under the hood:**
>
> #### A ticket carries the full principal name
>
> When suzy types her name on the login page, Pentaho searches for `suzy`. When she arrives with a Kerberos ticket, the name in it is `suzy@PENTAHO.LAB`. Active Directory stores that form in `userPrincipalName`, as `suzy@pentaho.lab`, and matches it without regard to letter case. The `(|...)` filter accepts either form, so password and ticket sign-ins both find her.
>
> **Why it matters:** a user who signs in both ways appears in Pentaho under the name she used, so she has a separate home folder for each. On a customer's server, pick one form and use it everywhere.

### 2. Add the Spring Security Kerberos libraries

The Pentaho Server ships Spring Security 6.5, with the OAuth2 client libraries but none for Kerberos. Spring Security Kerberos 2.2.0 is built against Spring Security 6.5 and Jakarta Servlet 6, which is what Pentaho 11 runs on Tomcat 10, and it needs nothing else the server does not already have.

1. Download the `core` and `web` jars from Maven Central into the Pentaho webapp's library folder:

```bash
# Start from the pentaho-server folder.
cd /opt/pentaho/server/pentaho-server
# Go to the Pentaho webapp's library folder.
cd tomcat/webapps/pentaho/WEB-INF/lib
# Download the two Spring Security Kerberos jars, core and web, from Maven Central.
for a in core web; do
  wget https://repo1.maven.org/maven2/org/springframework/security/kerberos/spring-security-kerberos-$a/2.2.0/spring-security-kerberos-$a-2.2.0.jar
done
# Return to the pentaho-server folder.
cd -
```

2. Check that they sit beside the server's own Spring Security jars:

```bash
# List the Spring Security jars, to check the Kerberos ones sit beside core and web.
ls tomcat/webapps/pentaho/WEB-INF/lib | grep -E 'spring-security-(core|web|kerberos)'
```

> **Success:** Checkpoint: the list shows `spring-security-kerberos-core-2.2.0.jar` and `spring-security-kerberos-web-2.2.0.jar`, beside `spring-security-core-6.5.x.jar` and `spring-security-web-6.5.x.jar`.

<div align="center">
<figure>
<img src="../_assets/images/auth-15-jars.png" alt="Terminal: ls lists spring-security-core-6.5.10.jar, spring-security-kerberos-core-2.2.0.jar, spring-security-kerberos-web-2.2.0.jar and spring-security-web-6.5.10.jar" width="800">
<figcaption>The Kerberos jars beside Spring Security 6.5</figcaption>
</figure>
</div>

If a later Pentaho release moves to Spring Security 7, use the Kerberos classes that Spring Security 7 includes instead, and remove these two jars.

### 3. Wire SPNEGO into Spring Security

1. Open `pentaho-server/pentaho-solutions/system/applicationContext-spring-security.xml`.
2. Add the three Kerberos beans below the `authenticationManager` bean. They are in [spnego-beans.xml](./files/solution/spnego-beans.xml):

```xml
<!-- Checks a Kerberos ticket from the browser, then loads the user's roles from the security provider. -->
<bean id="kerberosServiceAuthenticationProvider"
      class="org.springframework.security.kerberos.authentication.KerberosServiceAuthenticationProvider">
  <!-- Decrypts and validates the ticket with the Pentaho Server's own key. -->
  <property name="ticketValidator">
    <bean class="org.springframework.security.kerberos.authentication.sun.SunJaasKerberosTicketValidator">
      <!-- The service principal the browser asked a ticket for. -->
      <property name="servicePrincipal" value="HTTP/pentaho.pentaho.lab@PENTAHO.LAB" />
      <!-- The keytab that holds that principal's key. -->
      <property name="keyTabLocation" value="file:/etc/pentaho/pentaho.keytab" />
    </bean>
  </property>
  <!-- Pentaho's user lookup: the roles come from LDAP or Active Directory. -->
  <property name="userDetailsService" ref="UserDetailsService" />
</bean>

<!-- Reads the Negotiate header a browser sends, and hands its ticket to the authentication manager. -->
<bean id="spnegoAuthenticationProcessingFilter"
      class="org.springframework.security.kerberos.web.authentication.SpnegoAuthenticationProcessingFilter">
  <property name="authenticationManager" ref="authenticationManager" />
</bean>

<!-- Answers a request without a session with a Negotiate challenge; a browser without a ticket goes to /Login instead. -->
<bean id="spnegoEntryPoint"
      class="org.springframework.security.kerberos.web.authentication.SpnegoEntryPoint">
  <constructor-arg value="/Login" />
</bean>
```

3. In the `authenticationManager` bean, add the provider to the list, just above the `anonymousAuthenticationProvider` reference. Leave the OAuth provider that Pentaho 11 already lists there as it is:

```xml
<!-- Let the authentication manager accept Kerberos tickets. -->
<ref bean="kerberosServiceAuthenticationProvider" />
```

4. In the `filterChainProxy` bean, find the last filter chain, `pattern="/**"`, and add `spnegoAuthenticationProcessingFilter` to its `filters` list, just before `authenticationProcessingFilter`. The OAuth filters already in that list stay where they are, so Keycloak sign-in keeps working.
5. In the `userNavigationAwareAuthenticationEntryPoint` bean, change the first entry's `value-ref` from `authenticationProcessingFilterEntryPoint` to `spnegoEntryPoint`:

```xml
<!-- Browser page requests without a session get the SPNEGO challenge first. -->
<entry key-ref="userNavigationRequestMatcher" value-ref="spnegoEntryPoint" />
```

6. Save the file.

> **Success:** Checkpoint: `grep -c spnego pentaho-solutions/system/applicationContext-spring-security.xml` counts at least five matches.

<div align="center">
<figure>
<img src="../_assets/images/auth-15-beans.png" alt="nano showing applicationContext-spring-security.xml with the kerberosServiceAuthenticationProvider bean, its SunJaasKerberosTicketValidator for HTTP/pentaho.pentaho.lab@PENTAHO.LAB and the keytab, then the spnegoAuthenticationProcessingFilter and spnegoEntryPoint beans" width="800">
<figcaption>The three Kerberos beans below the authentication manager</figcaption>
</figure>
</div>

The picture shows where each new bean sits in Pentaho's Spring Security, with the new parts in amber:

<div align="center">
<figure>
<img src="../_assets/images/spnego-filter-chain.png" alt="The new spnegoAuthenticationProcessingFilter sits before the login form's filter in the /** chain and hands tickets to the authenticationManager's new kerberosServiceAuthenticationProvider, which decrypts them with the keytab and takes roles from the LDAP provider; browser page requests now meet spnegoEntryPoint, a Negotiate challenge with the login page, while other requests keep Basic authentication" width="800">
<figcaption>What the SPNEGO beans add to Spring Security</figcaption>
</figure>
</div>

Read it from the right. A browser with no session meets `spnegoEntryPoint`, which sends the Negotiate challenge with the login page in the same response. When the browser answers with a ticket, `spnegoAuthenticationProcessingFilter` catches it before the login form's filter, and passes it to the Kerberos provider, which checks the ticket and then fetches the roles. A browser that sends no ticket goes on down the chain to the login form, exactly as before.

The browser, the filter and the keytab now each have a bean to talk to.

> **Under the hood:**
>
> #### Three beans, three jobs
>
> `spnegoEntryPoint` answers a browser that is not signed in with `401` and `WWW-Authenticate: Negotiate`, and shows the `/Login` page in the same response, so a browser without a ticket still gets the form. `spnegoAuthenticationProcessingFilter` catches the browser's `Authorization: Negotiate` reply and hands the ticket to the authentication manager. `kerberosServiceAuthenticationProvider` decrypts the ticket with the keytab, then asks `UserDetailsService`, which is the LDAP provider here, for the user's roles.
>
> **Why it matters:** only the user-navigation entry changes, so API calls from scripts and the design tools still get Basic authentication, exactly as before.

### 4. Sign in without a password

1. Start the Pentaho Server:

```bash
# Start the Pentaho Server, so it reads the changed files. It takes a minute or two.
sudo systemctl start pentaho-server
```

2. In a terminal on the Ubuntu server, sign in to the domain as `suzy`, with the password `Passw0rd!`:

```bash
# Get a Kerberos ticket as suzy; the browser sends it to the Pentaho Server.
kinit suzy
```

3. In Firefox, open `http://pentaho.pentaho.lab:8080/pentaho`. Use the full name, not `localhost`.

> **Success:** Checkpoint: the User Console opens with no login page and no password asked for, signed in as `suzy@PENTAHO.LAB`: the name in her ticket. She has the Power User role from Active Directory.

<div align="center">
<figure>
<img src="../_assets/images/auth-15-silent.png" alt="The User Console opened at pentaho.pentaho.lab with no login page, signed in as suzy@PENTAHO.LAB" width="800">
<figcaption>Signed in silently, as suzy@PENTAHO.LAB</figcaption>
</figure>
</div>

4. Remove the ticket, close Firefox, and open the same address again:

```bash
# Throw away your Kerberos tickets, so the browser has none to send.
kdestroy
```

> **Success:** Checkpoint: without a ticket, the normal login page appears, and `pentahoadmin` can still sign in with a password.

::::

## Troubleshooting <!-- no-step -->

<details>

<summary>The login page appears even with a ticket</summary>

Firefox did not send the ticket. Check that you opened `pentaho.pentaho.lab`, not `localhost`, that `klist` shows a ticket, and that `network.negotiate-auth.trusted-uris` is `.pentaho.lab`. [Troubleshooting IWA Login Failures](../16-troubleshooting-iwa-login-failures/guide.md) goes through the other causes.

</details>

<details>

<summary>The Pentaho Server does not start, and the log names a Kerberos class</summary>

The Spring Security Kerberos jars are missing or the wrong version. Check that `spring-security-kerberos-core-2.2.0.jar` and `spring-security-kerberos-web-2.2.0.jar` are in `tomcat/webapps/pentaho/WEB-INF/lib`, beside Spring Security 6.5 jars.

</details>

## Lab Files

The finished files are below, under Solution. The lab also uses the keytab and `krb5.conf` from [Configure IWA Prerequisites](../14-configure-iwa-prerequisites/guide.md), and the Active Directory settings from [Active Directory with a Simulated Domain](../05-active-directory-with-a-simulated-domain/guide.md).

### Solution <!-- no-step -->

The three Kerberos beans and the edits to the existing ones, ready to compare with your `applicationContext-spring-security.xml`.

[spnego-beans.xml](./files/solution/spnego-beans.xml)

The Active Directory settings with the user search that matches Kerberos principals, with the lab password, `Passw0rd!`, in place.

[applicationContext-security-ldap.properties](./files/solution/applicationContext-security-ldap.properties)

---

> **Tip:** Domain users now sign in without a password. Kerberos fails quietly, falling back to the login page, so the next page shows how to find out why: [Troubleshooting IWA Login Failures](../16-troubleshooting-iwa-login-failures/guide.md).
