# Authentication Method

> **Warning:**
>
> #### Workshop - Authentication Method
>
> Decide where the server checks passwords, and how good those passwords must be. Look at the two authentication methods the User Console offers, find the file that records the choice, and turn on the password rules, which Pentaho 11.0 ships turned off.
>
> **What you'll do**
>
> * Read the **Authentication** page and the `provider` in `security.properties`
> * Prove that today the server accepts a five-letter password
> * Require 10 characters and a special character in `security.properties`
> * Check the rules in the console and through the REST API
>
> **Prerequisites:** [Upload & Download Content](../19-repository-upload-download/guide.md)
>
> **Estimated time:** 10 minutes

<figure>

<figcaption class="pcm-video-caption">Walkthrough: coming soon</figcaption>

</figure>

---

> **Note:**
>
> #### Local or external
>
> **Local** keeps users and passwords in the Pentaho Repository: what you managed in [Users & Roles](../18-repository-users-and-roles/guide.md). **External** hands the password check to an LDAP or Active Directory server and maps its groups to Pentaho roles. Moving to LDAP, OpenID Connect or Kerberos is the subject of the Integrating Authentication Mechanisms Specialty course; here you stay on **Local** and make it stricter.

:::: tabs

### 1. Read the Current Method

1. In the User Console, open **Administration > Authentication**.

> **Success:** Checkpoint: **Authentication Method** with **Local - Use basic Pentaho authentication** selected, and **External - Use LDAP / Active Directory server** clear. Leave it as it is.

2. Read the file the page writes to:

```bash
grep -v '^#' /opt/pentaho/server/pentaho-server/pentaho-solutions/system/security.properties | grep -v '^$'
```

> **Success:** Checkpoint: `provider=jackrabbit`, `enable-oauth-authentication=false`, `requestParameterAuthenticationEnabled=false`, `skipUserVerificationOnPrincipalCreation=true`, `PUC_USER_PASSWORD_LENGTH=0` and `PUC_USER_PASSWORD_REQUIRE_SPECIAL_CHARACTER=false`.

<div align="center">
<figure>
<img src="../_assets/images/adm-20-auth-page.png" alt="Administration &gt; Authentication: Local - Use basic Pentaho authentication selected, External - Use LDAP / Active Directory server clear" width="800">
<figcaption>The Authentication page on Local</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### provider picks a set of Spring Security files
>
> At start, the server reads `provider` and loads the matching `applicationContext-spring-security-<provider>.xml` and `applicationContext-pentaho-security-<provider>.xml` from `pentaho-solutions/system`: `jackrabbit` for the repository's own users, `ldap`, `jdbc` or `memory` for the others (list them with `ls /opt/pentaho/server/pentaho-server/pentaho-solutions/system/applicationContext-spring-security-*.xml`). Because the files are read at start, a change of provider takes effect only after a restart.
>
> **Why it matters:** if logins stop working after someone experimented with the Authentication page, this one line is the first thing to check.

3. Create a user with a five-letter password, then delete it:

```bash
curl -s -o /dev/null -w '%{http_code}\n' -u admin:password -X PUT -H 'Content-Type: application/json' \
  --data '{"userName":"pwtest","password":"short"}' http://localhost:8080/pentaho/api/userroledao/createUser
curl -s -o /dev/null -w '%{http_code}\n' -u admin:password -X PUT \
  'http://localhost:8080/pentaho/api/userroledao/deleteUsers?userNames=pwtest'
```

> **Success:** Checkpoint: `204` and `204`: the server took `short` as a password.

### 2. Turn On the Password Rules

1. Stop the Pentaho Server:

```bash
sudo systemctl stop pentaho-server
```

2. Open `security.properties`:

```bash
sudo nano /opt/pentaho/server/pentaho-server/pentaho-solutions/system/security.properties
```

3. Set the two password rules, and save the file:

```properties
PUC_USER_PASSWORD_LENGTH=10
PUC_USER_PASSWORD_REQUIRE_SPECIAL_CHARACTER=true
```

4. Start the server, and wait for the login page:

```bash
sudo systemctl start pentaho-server
until curl -sf -o /dev/null http://localhost:8080/pentaho/Login; do sleep 5; done; echo ready
```

<div align="center">
<figure>
<img src="../_assets/images/adm-20-security-properties.png" alt="nano showing security.properties with PUC_USER_PASSWORD_LENGTH=10 and PUC_USER_PASSWORD_REQUIRE_SPECIAL_CHARACTER=true" width="800">
<figcaption>The two password rules in security.properties</figcaption>
</figure>
</div>

### 3. Check the Rules

1. In **Administration > Users & Roles**, select the **New** (**+**) icon. Set **User Name** to `weakuser` and both passwords to `short`, and select **OK**.

> **Success:** Checkpoint: **Sorry, we weren't able to create the new user. Please try again. New password must: have at least 10 characters, have at least one special character.** Select **OK**, then **Cancel**.

2. Try three passwords through the REST API:

```bash
for p in short longenough1 'Long#enough1'; do
  curl -s -o /dev/null -w "$p: %{http_code}\n" -u admin:password -X PUT -H 'Content-Type: application/json' \
    --data "{\"userName\":\"pwtest\",\"password\":\"$p\"}" http://localhost:8080/pentaho/api/userroledao/createUser
done
curl -s -o /dev/null -u admin:password -X PUT 'http://localhost:8080/pentaho/api/userroledao/deleteUsers?userNames=pwtest'
```

> **Success:** Checkpoint: `short: 400`, `longenough1: 400` (no special character) and `Long#enough1: 204`.

<div align="center">
<figure>
<img src="../_assets/images/adm-20-weak.png" alt="The New User dialog refusing a weak password: New password must have at least 10 characters and at least one special character" width="800">
<figcaption>A weak password refused</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### The rules apply when a password is set, not to passwords already stored
>
> The server checks a new password against the two rules when a user is created or a password is changed, in the console and in the REST API alike. Existing passwords are stored as hashes, so it cannot test them: `admin` can still log in with `password`, and `pat` with `password`, until someone changes them.
>
> **Why it matters:** turn the rules on before you create your users, or force a password change for every user afterwards.

::::

## Lab Files

Click a file to download. It saves to your **Downloads** folder, where this lab's commands expect it.

### Solution <!-- no-step -->

The finished change as a script: it prints the provider, sets the two password rules and restarts the server. Run it with `sudo bash ~/Downloads/password-policy.sh`.

[password-policy.sh](./files/solution/password-policy.sh)
