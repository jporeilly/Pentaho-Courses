# Active Directory with a Simulated Domain

> **Warning:**
>
> #### Workshop - Active Directory with a Simulated Domain
>
> Point the Pentaho Server at a simulated Active Directory domain - a Samba AD domain controller for `PENTAHO.LAB` in the lab - so you configure real AD attributes such as `sAMAccountName`, `member` and nested groups without a Windows server.
>
> **What you'll do**
>
> * Seed the domain with users and groups, including one nested group.
> * Bind Pentaho to AD with a service account in `user@domain` form.
> * Search users by `sAMAccountName` and groups by `member`.
> * Turn on AD's nested-group search, and see a nested member gain a role.
>
> **Prerequisites:** [LDAP with OpenLDAP](../04-ldap-with-openldap/guide.md). The lab's domain controller `dc1.pentaho.lab` running, and reachable from the Pentaho Server on port `389`.
>
> **Estimated time:** 20 minutes

---

> **Note:**
>
> #### Active Directory with a Simulated Domain
>
> Active Directory is an LDAP directory with its own schema, so Pentaho uses the same LDAP provider you set up in the last workshop. What changes is the bind account, the attribute users sign in with, and how groups are found.

:::: tabs

### 1. Seed the domain

1. Run [pentaho-domain.sh](./files/pentaho-domain.sh) on the domain controller. In the lab, the domain controller `dc1` runs in a container on the Ubuntu server, so `podman exec` runs the script inside it, as root, where `samba-tool` lives. From the folder you saved the script in:

```bash
# Run the script inside the dc1 container: -i passes the file in on standard input.
sudo podman exec -i dc1 bash < pentaho-domain.sh
```

2. Read the result. The script creates five users with the password `Passw0rd!` and five groups in `OU=Pentaho Groups,DC=pentaho,DC=lab`:

| User | Group | Pentaho role it should give |
| ---- | ----- | --------------------------- |
| `pentahoadmin` | `Pentaho Admins` | Administrator |
| `suzy` | `Power User` | Power User |
| `pat` | `Business Analyst` | Business Analyst |
| `tiffany` | `Report Author` | Report Author |
| `maria` | `Sales Analysts`, which is a member of `Power User` | Power User, once nested groups are on |

> **Success:** Checkpoint: the script's last command lists the five groups.

<div align="center">
<figure>
<img src="../_assets/images/auth-05-seed.png" alt="Terminal: pentaho-domain.sh run inside dc1 adds the OU Pentaho Groups, five users, five groups and their members, then lists Pentaho Admins, Business Analyst, Sales Analysts, Power User and Report Author" width="800">
<figcaption>The domain seeded: five users, five groups</figcaption>
</figure>
</div>

The domain controller is Samba, not Windows - and that makes no difference to Pentaho.

> **Under the hood:**
>
> #### Why a Samba domain controller
>
> Samba 4 runs a full Active Directory domain controller on Linux: the same schema, the same `sAMAccountName` and `memberOf` attributes, and the same LDAP matching rules as a Windows server. To Pentaho it is Active Directory, so every setting in this workshop carries over to a customer's real domain unchanged.
>
> **Why it matters:** the AD password rules are real too, which is why the users here have `Passw0rd!` rather than `password`.

### 2. Stop and back up

1. Stop the Pentaho Server:

```bash
# Stop the Pentaho Server. It reads its configuration files only at startup.
sudo systemctl stop pentaho-server
```

2. In `/opt/pentaho/server/pentaho-server/pentaho-solutions/system`, copy `applicationContext-security-ldap.properties` to `applicationContext-security-ldap.properties.openldap`, so you can go back to the last workshop's settings.

`security.properties` already says `provider=ldap` from the last workshop, so it does not change.

<div align="center">
<figure>
<img src="../_assets/images/auth-05-backup.png" alt="Terminal: the server stopped and the OpenLDAP settings copied; ls lists applicationContext-security-ldap.properties with its .bak and .openldap copies" width="800">
<figcaption>The OpenLDAP settings kept as .openldap</figcaption>
</figure>
</div>

### 3. Bind to Active Directory

1. Open `applicationContext-security-ldap.properties`, and set the connection:

```properties
# The domain controller, over plain LDAP. Colons are escaped with \ in this file.
contextSource.providerUrl=ldap\://dc1.pentaho.lab\:389
# The account Pentaho binds as, in Active Directory's user@domain form.
contextSource.userDn=pentahoadmin@pentaho.lab
# That account's password: the lab's Active Directory password.
contextSource.password=Passw0rd!
```

> **Under the hood:**
>
> #### Active Directory accepts three forms of the bind name
>
> Besides a full DN such as `CN=pentahoadmin,CN=Users,DC=pentaho,DC=lab`, Active Directory accepts the user principal name form `pentahoadmin@pentaho.lab` (user@domain, the account's `userPrincipalName`) and the Windows domain form `PENTAHO\pentahoadmin`. The user principal name form is the easiest to get right, because it does not depend on where the account sits in the tree.
>
> **Why it matters:** on a customer's domain, Pentaho binds with a dedicated service account that can read the directory, not with an administrator.

The lab's connection is plain LDAP on port `389`, which a real domain controller would not accept.

> **Warning:** A real domain controller refuses a simple bind over plain LDAP on port `389`: the password would cross the network unencrypted. The lab's domain controller is set to allow it (`ldap server require strong auth = no` in Samba's `smb.conf`), so the workshop can show one thing at a time. On a customer's domain, use `ldaps://<domain controller>:636`, and import the domain controller's CA certificate (its TLS signing authority) into the truststore of the Java the Pentaho Server runs on.

<div align="center">
<figure>
<img src="../_assets/images/auth-05-bind.png" alt="nano showing the Active Directory connection: ldap\://dc1.pentaho.lab\:389, bind user pentahoadmin@pentaho.lab with password Passw0rd!" width="800">
<figcaption>The bind to the domain controller</figcaption>
</figure>
</div>

### 4. Search users and groups the AD way

1. In the same file, set the user search. AD users sign in with their `sAMAccountName`:

```properties
# Where Active Directory keeps its users.
userSearch.searchBase=CN\=Users,DC\=pentaho,DC\=lab
# Find the user by their Windows logon name: {0} is the name they typed.
userSearch.searchFilter=(sAMAccountName\={0})
```

2. Set the populator, with the direct-membership filter for now:

```properties
# Where the Pentaho role groups are.
populator.groupSearchBase=OU\=Pentaho Groups,DC\=pentaho,DC\=lab
# Groups that list the user as a direct member: {0} is the user's full DN.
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

3. Set the all-roles and all-users searches. AD groups have the object class `group`:

```properties
# Every role Pentaho can offer: where the groups are,
allAuthoritiesSearch.searchBase=OU\=Pentaho Groups,DC\=pentaho,DC\=lab
# which entries are groups,
allAuthoritiesSearch.searchFilter=(objectClass\=group)
# and which attribute names each role.
allAuthoritiesSearch.roleAttribute=cn
# Every user Pentaho can list: where the users are,
allUsernamesSearch.searchBase=CN\=Users,DC\=pentaho,DC\=lab
# people only, not computer accounts,
allUsernamesSearch.searchFilter=(&(objectClass\=user)(objectCategory\=person))
# and which attribute holds the username.
allUsernamesSearch.usernameAttribute=sAMAccountName
```

`allUsernamesSearch.searchFilter` excludes computer accounts: in AD, computers have the object class `user` too, but not the category `person`. The domain's built-in accounts, `Administrator`, `Guest` and `krbtgt`, are people to AD, so they still appear in the list; a real deployment narrows `allUsernamesSearch.searchBase` to the OU that holds its Pentaho users.

<div align="center">
<figure>
<img src="../_assets/images/auth-05-search.png" alt="nano showing the AD searches: users under CN=Users with (sAMAccountName={0}), groups under OU=Pentaho Groups with (member={0}), all users (&(objectClass=user)(objectCategory=person))" width="800">
<figcaption>Users by sAMAccountName, groups by direct membership</figcaption>
</figure>
</div>

### 5. Map the administrator

1. In the same file, name the administrator and the group mapped to Administrator, then save the file:

```properties
# The directory entry of Pentaho's administrator.
adminUser=CN\=pentahoadmin,CN\=Users,DC\=pentaho,DC\=lab
# The directory group that holds the Administrator role.
adminRole=CN\=Pentaho Admins,OU\=Pentaho Groups,DC\=pentaho,DC\=lab
```

2. Open `repository.spring.properties`, and set the repository's administrator to the AD account's `sAMAccountName`. Save the file.

```properties
# The user who owns the repository: Active Directory's pentahoadmin.
singleTenantAdminUserName=pentahoadmin
```

3. Delete the `jackrabbit/repository` folder in `pentaho-server/pentaho-solutions/system` again, because the administrator has changed. Do not delete `jackrabbit/repository.xml`.

```bash
# Delete the repository folder only; repository.xml beside it stays.
rm -rf /opt/pentaho/server/pentaho-server/pentaho-solutions/system/jackrabbit/repository
```

4. Start the Pentaho Server:

```bash
# Start the Pentaho Server, so it reads the changed files. It takes a minute or two.
sudo systemctl start pentaho-server
```

5. Sign in to the User Console as `pentahoadmin` with `Passw0rd!`, then as `suzy`.

<button data-launch="puc">Log into Pentaho User Console</button>

> **Success:** Checkpoint: `pentahoadmin` sees the **Administration** perspective; `suzy` signs in as a Power User.

<div align="center">
<figure>
<img src="../_assets/images/auth-05-pentahoadmin.png" alt="The User Console signed in as pentahoadmin, with the Administration perspective open" width="800">
<figcaption>pentahoadmin, the domain's administrator, has Administration</figcaption>
</figure>
</div>

### 6. Turn on nested groups

1. Sign in as `maria` with `Passw0rd!`.

> **Success:** Checkpoint: `maria` signs in, but her only role is `Sales Analysts`, the group she belongs to directly. It carries no permissions in Pentaho, so she sees no **Create New** button.

2. Stop the Pentaho Server. In `applicationContext-security-ldap.properties`, change the populator's filter to AD's nested-group search, and save:

```properties
# Follow nested groups: 1.2.840.113556.1.4.1941 is Active Directory's in-chain matching rule.
populator.groupSearchFilter=(member\:1.2.840.113556.1.4.1941\:\={0})
```

3. Start the Pentaho Server, and sign in as `maria` again.

> **Success:** Checkpoint: `maria` now has the Power User role, through `Sales Analysts` being a member of `Power User`.

<div align="center">
<figure>
<img src="../_assets/images/auth-05-maria.png" alt="The User Console's Home signed in as maria, with Create New beside Browse Files: her Power User role arrives through Sales Analysts" width="800">
<figcaption>maria, with nested groups on: Create New appears</figcaption>
</figure>
</div>

The diagram puts maria's chain of groups beside the two filters you have now tried:

<div align="center">
<figure>
<img src="../_assets/images/ad-nested-groups.png" alt="maria is a member of Sales Analysts, which is a member of the Power User role group; the direct filter (member={0}) finds only Sales Analysts, so no Power User role, while the in-chain filter with 1.2.840.113556.1.4.1941 finds both groups in one search, because the domain controller walks the chain, so maria gets Power User; OpenLDAP has no such rule" width="800">
<figcaption>maria's groups, found with and without the in-chain rule</figcaption>
</figure>
</div>

On the left is what the directory holds: maria is a member of `Sales Analysts` only, and `Sales Analysts` is a member of `Power User`. The direct filter returns the groups that name maria herself, so it stops at `Sales Analysts`. The in-chain filter returns every group on the way up, so `Power User` arrives too, and its `cn` becomes her role.

One change to the filter made the difference.

> **Under the hood:**
>
> #### One filter that walks the whole group tree
>
> `1.2.840.113556.1.4.1941` is AD's `LDAP_MATCHING_RULE_IN_CHAIN`. With it, `member` matches not only groups that list the user directly but every group above them, however deep the nesting. The domain controller walks the chain, so Pentaho still sends a single search.
>
> **Why it matters:** customers often grant access through nested groups. Without this filter, those users sign in with fewer roles than they should have. The rule is Active Directory's own; OpenLDAP does not have it.

::::

## Troubleshooting <!-- no-step -->

<details>

<summary>The server log shows "Strong(er) authentication required"</summary>

The domain controller refuses a simple bind over plain LDAP. Use `ldaps://dc1.pentaho.lab:636`, and import the domain controller's CA (its TLS signing authority) into `java/lib/security/cacerts`, or, on the lab's domain controller only, allow simple binds.

</details>

<details>

<summary>Sign-in fails with "Invalid credentials" for every user</summary>

Check `contextSource.userDn` and its password first: the bind account must work before any user can sign in. Then check that users are typing their `sAMAccountName` (`suzy`), not their full name or email address.

</details>

## Lab Files

Seed the domain with this script in step 1.

[pentaho-domain.sh](./files/pentaho-domain.sh)

### Solution <!-- no-step -->

The finished `applicationContext-security-ldap.properties` for the domain, with nested groups on. Compare it with your own file.

[applicationContext-security-ldap.properties](./files/solution/applicationContext-security-ldap.properties)

---

> **Tip:** Pentaho now signs users in against Active Directory, nested groups included. Next, you move sign-in itself off the Pentaho login page, with OpenID Connect: [How OIDC Sign-On Works in Pentaho 11](../06-how-oidc-sign-on-works-in-pentaho-11/guide.md).
