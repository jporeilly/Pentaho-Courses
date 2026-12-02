# LDAP with OpenLDAP

> **Warning:**
>
> #### Workshop - LDAP with OpenLDAP
>
> Switch the Pentaho Server from its built-in Jackrabbit users to the lab's OpenLDAP directory, so `admin`, `suzy`, `pat` and `tiffany` sign in with their directory passwords and get their Pentaho roles from directory groups.
>
> **What you'll do**
>
> * Load the lab directory and check it with `ldapsearch`.
> * Switch the security provider from Jackrabbit to LDAP.
> * Set the connection, user search and group search for OpenLDAP.
> * Map the `Pentaho Admins` group to the Pentaho Administrator role.
> * Sign in as each directory user and check their roles.
>
> **Prerequisites:** [Overview of Directory Sign-On](../03-overview-of-directory-sign-on/guide.md). OpenLDAP running on the lab machine on port `389`, with the base `dc=pentaho,dc=local`.
>
> **Estimated time:** 20 minutes

---

> **Note:**
>
> #### LDAP with OpenLDAP
>
> Every change in this workshop is to a file in `pentaho-server/pentaho-solutions/system`. The Pentaho Server reads these files only when it starts, so you stop it before you edit and start it again at the end.

<div align="center">
<figure>
<img src="../_assets/images/ldap-config-files.png" alt="Four changes in pentaho-solutions/system: security.properties sets provider=ldap and the administrator mapping, applicationContext-security-ldap.properties holds the connection, searches and role mapping, repository.spring.properties names the repository owner, and the jackrabbit/repository folder is deleted so the old users are gone" width="800">
<figcaption>The files you change, and what each one decides</figcaption>
</figure>
</div>

:::: tabs

### 1. Load and check the directory

1. Save [pentaho-directory.ldif](./files/pentaho-directory.ldif) from **Lab Files**, then, from the folder you saved it in, load the lab's users and groups. Enter the directory administrator's password, `password`, when prompted.

```bash
# Load the lab's users and groups into OpenLDAP.
# -x: simple bind; -H: the directory; -D: bind as the directory administrator;
# -W: prompt for that password; -f: the LDIF file to load.
ldapadd -x -H ldap://localhost -D "cn=admin,dc=pentaho,dc=local" -W -f pentaho-directory.ldif
```

2. Look up `suzy`, and the groups she belongs to:

```bash
# List the groups suzy belongs to, by their cn.
# -b: search under ou=groups; the filter matches groups with suzy as a member.
ldapsearch -x -H ldap://localhost -D "cn=admin,dc=pentaho,dc=local" -W \
  -b "ou=groups,dc=pentaho,dc=local" "(member=uid=suzy,ou=users,dc=pentaho,dc=local)" cn
```

> **Success:** Checkpoint: the search returns one entry, `cn: Power User`.

<div align="center">
<figure>
<img src="../_assets/images/auth-04-directory.png" alt="Terminal: ldapsearch for the groups with suzy as a member returns one entry, cn=Power User,ou=groups,dc=pentaho,dc=local, with cn: Power User" width="800">
<figcaption>suzy's one group in the lab directory: Power User</figcaption>
</figure>
</div>

The directory now holds four users under `ou=users` and four groups under `ou=groups`:

| User | Group | Pentaho role it should give |
| ---- | ----- | --------------------------- |
| `admin` | `Pentaho Admins` | Administrator |
| `suzy` | `Power User` | Power User |
| `pat` | `Business Analyst` | Business Analyst |
| `tiffany` | `Report Author` | Report Author |

### 2. Stop and back up

1. Stop the Pentaho Server:

```bash
# Stop the Pentaho Server. It reads its configuration files only at startup.
sudo systemctl stop pentaho-server
```

2. Copy the three files this workshop changes to a `.bak` beside each one:

```bash
# Back up security.properties, the LDAP settings and the repository settings.
cd /opt/pentaho/server/pentaho-server/pentaho-solutions/system
for f in security.properties applicationContext-security-ldap.properties repository.spring.properties; do cp "$f" "$f.bak"; done
```

> **Success:** Checkpoint: three `.bak` files sit beside the originals.

<div align="center">
<figure>
<img src="../_assets/images/auth-04-backups.png" alt="Terminal: the Pentaho Server stopped, then ls -l lists security.properties.bak, applicationContext-security-ldap.properties.bak and repository.spring.properties.bak" width="800">
<figcaption>The three backups beside the files they copy</figcaption>
</figure>
</div>

### 3. Switch the provider to LDAP

1. Open `security.properties` and change the provider:

```properties
# Take users and roles from the LDAP directory instead of Jackrabbit.
provider=ldap
```

2. Save the file.
3. Open `repository.spring.properties` and check the repository's administrator name:

```properties
# The user who owns the repository: the directory's admin user.
singleTenantAdminUserName=admin
```

It must be the sign-in name of the directory user you make the Pentaho system administrator. The lab directory has a user called `admin`, so it stays as it is. Save and close the file.

> **Under the hood:**
>
> #### The provider decides where users and roles come from
>
> `provider` chooses which beans Pentaho's Spring security wires in at startup: `jackrabbit` for the users stored in the repository, `ldap` for a directory. The repository still exists, but from now on nobody signs in with a Jackrabbit password. `singleTenantAdminUserName` is the account Pentaho uses for system work such as creating home folders, so it has to be a user the directory knows.
>
> **Why it matters:** a wrong name here is easy to miss. On the lab's Pentaho 11.0.0.3, a `singleTenantAdminUserName` the directory does not have made no visible difference: the server started and users signed in. So nothing warns you; check it by hand every time the administrator account changes.

<div align="center">
<figure>
<img src="../_assets/images/auth-04-provider.png" alt="nano showing security.properties with provider=ldap on the first line, then enable-oauth-authentication=false" width="800">
<figcaption>security.properties with the provider switched to LDAP</figcaption>
</figure>
</div>

### 4. Connect to OpenLDAP

1. Open `applicationContext-security-ldap.properties`.
2. Set the connection: the directory's address, and the account Pentaho binds with to search it.

```properties
# The directory to connect to. Colons and equals signs are escaped with \ in this file.
contextSource.providerUrl=ldap\://localhost\:389
# The account Pentaho binds as to search the directory.
contextSource.userDn=cn\=admin,dc\=pentaho,dc\=local
# That account's password.
contextSource.password=password
```

3. Set the user search, so Pentaho finds the entry for the name typed on the login page:

```properties
# Where to look for a user who signs in.
userSearch.searchBase=ou\=users,dc\=pentaho,dc\=local
# How to find them: {0} is the name they typed.
userSearch.searchFilter=(uid\={0})
```

> **Under the hood:**
>
> #### Pentaho binds twice
>
> When someone signs in, Pentaho first binds as `contextSource.userDn` and searches `userSearch.searchBase` with the filter, `{0}` replaced by the name typed on the login page. Then it binds again as the entry it found, with the password the user typed. If the second bind succeeds, the password is right. Pentaho never reads or stores the user's password itself.
>
> **Why it matters:** OpenLDAP users sign in with `uid`; Active Directory users sign in with `sAMAccountName`. The filter is where that difference lives.

The backslashes are part of the Java properties format: `=` and `:` inside a value must be escaped as `\=` and `\:`.

<div align="center">
<figure>
<img src="../_assets/images/auth-04-connection.png" alt="nano showing applicationContext-security-ldap.properties: contextSource.providerUrl=ldap\://localhost\:389, the bind DN cn=admin,dc=pentaho,dc=local and its password, then the user search under ou=users with (uid={0})" width="800">
<figcaption>The connection and the user search for OpenLDAP</figcaption>
</figure>
</div>

### 5. Search for the user's groups

1. In the same file, set the populator. It finds the groups of the user who has just signed in:

```properties
# Where to look for the signed-in user's groups.
populator.groupSearchBase=ou\=groups,dc\=pentaho,dc\=local
# Groups that list the user as a member: {0} is the user's full DN.
populator.groupSearchFilter=(member\={0})
# The group attribute that becomes the role name.
populator.groupRoleAttribute=cn
# No prefix in front of role names.
populator.rolePrefix=
# Keep role names in their own letter case.
populator.convertToUpperCase=false
# Search only directly under the base, not in sub-folders.
populator.searchSubtree=false
```

2. Set the all-roles and all-users searches. They fill the lists the User Console offers when someone shares a file or a folder:

```properties
# Every role Pentaho can offer, for permission dialogs: where the groups are,
allAuthoritiesSearch.searchBase=ou\=groups,dc\=pentaho,dc\=local
# which entries are groups,
allAuthoritiesSearch.searchFilter=(objectClass\=groupOfNames)
# and which attribute names each role.
allAuthoritiesSearch.roleAttribute=cn
# Every user Pentaho can list: where the users are,
allUsernamesSearch.searchBase=ou\=users,dc\=pentaho,dc\=local
# which entries are users,
allUsernamesSearch.searchFilter=objectClass\=inetOrgPerson
# and which attribute holds the username.
allUsernamesSearch.usernameAttribute=uid
```

Here `{0}` in `populator.groupSearchFilter` is the user's full DN, such as `uid=suzy,ou=users,dc=pentaho,dc=local`, and each group's `cn` becomes a Pentaho role name. That is why the lab's groups are named exactly like Pentaho's default roles.

<div align="center">
<figure>
<img src="../_assets/images/auth-04-populator.png" alt="nano showing the populator settings: group search base ou=groups, filter (member={0}), role attribute cn, no prefix, then the all-roles and all-users searches" width="800">
<figcaption>The group search that turns groups into roles</figcaption>
</figure>
</div>

### 6. Map the administrator

1. In the same file, name the Pentaho system administrator, and the group that maps to the Administrator role:

```properties
# The directory entry of Pentaho's administrator.
adminUser=uid\=admin,ou\=users,dc\=pentaho,dc\=local
# The directory group that holds the Administrator role.
adminRole=cn\=Pentaho Admins,ou\=groups,dc\=pentaho,dc\=local
```

2. Save the file.
3. Clear the repository that still holds the Jackrabbit users. Delete the `jackrabbit/repository` folder in `pentaho-server/pentaho-solutions/system`. Do not delete `jackrabbit/repository.xml`.

> **Danger:** Deleting `jackrabbit/repository` removes everything stored in the Pentaho repository. On the lab machine that is only the sample content; on a real server, export what you need first.

```bash
# Delete the repository folder only; repository.xml beside it stays.
rm -rf /opt/pentaho/server/pentaho-server/pentaho-solutions/system/jackrabbit/repository
```

> **Success:** Checkpoint: `applicationContext-security-ldap.properties` matches [the solution file](./files/solution/applicationContext-security-ldap.properties).

<div align="center">
<figure>
<img src="../_assets/images/auth-04-admin.png" alt="nano showing adminUser=uid=admin,ou=users,dc=pentaho,dc=local and adminRole=cn=Pentaho Admins,ou=groups,dc=pentaho,dc=local at the end of the file" width="800">
<figcaption>The administrator and the group mapped to Administrator</figcaption>
</figure>
</div>

### 7. Sign in as directory users

1. Start the Pentaho Server:

```bash
# Start the Pentaho Server, so it reads the changed files. It takes a minute or two.
sudo systemctl start pentaho-server
```

2. Open the User Console, and sign in as `admin` with the password `password`.

<button data-launch="puc">Log into Pentaho User Console</button>

> **Success:** Checkpoint: `admin` sees the **Administration** perspective. The Administrator role comes from the `Pentaho Admins` group through `adminRole`.

3. Open **Administration > Users & Roles**, and look at the roles listed under **Manage Roles**.

> **Success:** Checkpoint: the roles are the directory's groups: `Administrator`, which `adminRole` maps from `Pentaho Admins`, then `Business Analyst`, `Power User` and `Report Author`. There is no user list to manage anymore: with a directory provider, users are created and changed in the directory, not in Pentaho.

<div align="center">
<figure>
<img src="../_assets/images/auth-04-users-roles.png" alt="The User Console's Administration perspective, Users & Roles, Manage Roles, signed in as the directory's admin: the roles Administrator, Business Analyst, Power User and Report Author, from the OpenLDAP groups" width="800">
<figcaption>Users & Roles: the roles now come from the directory's groups</figcaption>
</figure>
</div>

4. Sign out, and sign in as `suzy`. Then try `suzy` with a wrong password.

> **Success:** Checkpoint: `suzy` signs in with `password` and has no **Administration** perspective; a wrong password is refused.

::::

## Troubleshooting <!-- no-step -->

<details>

<summary>Every sign-in fails, even for admin</summary>

Pentaho cannot bind to the directory. Check `contextSource.providerUrl` and the bind password, then run the `ldapsearch` from step 1 with the same DN and password. If that fails too, the problem is the directory, not Pentaho. For more detail, raise the security log level: [Security issues](https://docs.pentaho.com/pdia-admin/troubleshooting-overview-cp/security-issues).

</details>

<details>

<summary>A user signs in but has no roles</summary>

The populator found no groups. Check that `populator.groupSearchFilter` is `(member\={0})`, and that the group entries list the user's full DN in `member`, exactly as the user search returns it.

</details>

## Lab Files

Load the directory from this file in step 1.

[pentaho-directory.ldif](./files/pentaho-directory.ldif)

### Solution <!-- no-step -->

The finished `applicationContext-security-ldap.properties`. Compare it with your own file.

[applicationContext-security-ldap.properties](./files/solution/applicationContext-security-ldap.properties)

---

> **Tip:** Pentaho now signs users in against OpenLDAP. Next, you point it at Active Directory instead, where the same provider needs different attributes: [Active Directory with a Simulated Domain](../05-active-directory-with-a-simulated-domain/guide.md).
