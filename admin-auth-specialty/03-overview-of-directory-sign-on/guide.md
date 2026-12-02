# Overview of Directory Sign-On

<div class="pcm-intro">

LDAP and Active Directory are the two directory providers Pentaho ships with. In this module you point the Pentaho Server at each in turn, so users sign in with their directory password and get their Pentaho roles from directory groups. Both use the same LDAP provider; what changes is a handful of settings.

</div>

**What You'll Learn**

* **How the LDAP provider works** - the bind user, the user search, the group search and the role mapping.
* **LDAP vs Active Directory** - the same provider with different search filters (`uid` vs `sAMAccountName`) and group attributes.
* **Where the settings live** - `security.properties`, `applicationContext-security-ldap.properties` and `repository.spring.properties`.

:::: tabs

### 1. How the LDAP Provider Works

> **Note:**
>
> #### **How the LDAP Provider Works**
>
> When someone signs in, the LDAP provider makes three trips to the directory: one to find the user, one to check the password, and one to find the user's groups. Each group's name becomes a Pentaho role.

| Step | What Pentaho does | The settings behind it |
| ---- | ----------------- | ---------------------- |
| 1 | Binds to the directory as a service account, and searches for the name typed on the login page | `contextSource.*`, `userSearch.*` |
| 2 | Binds again as the user it found, with the password the user typed. If the bind succeeds, the password is right | No setting: the directory checks the password |
| 3 | Searches for the groups whose members include the user, and turns each group's name into a role | `populator.*` |
| 4 | Maps one group to Pentaho's Administrator role, and one user to the system administrator | `adminRole`, `adminUser` |

The picture follows `suzy` through those trips on the lab's OpenLDAP directory, with the settings in `applicationContext-security-ldap.properties` behind each step on the same row:

<div align="center">
<figure>
<img src="../_assets/images/ldap-sign-in.png" alt="suzy signs in on the login form; Pentaho binds to OpenLDAP as the service account (contextSource keys), finds uid=suzy with userSearch.searchBase and (uid={0}), binds as that entry with her typed password, finds her group cn Power User with the populator keys and (member={0}), turns each cn into a role (populator.groupRoleAttribute, adminRole, adminUser), and signs her in as Power User" width="800">
<figcaption>One sign-in, step by step, and the keys behind each</figcaption>
</figure>
</div>

In the picture, steps 1 and 2 use Pentaho's own service account: it binds, then finds the entry whose `uid` matches the typed name. Step 3 is the password check, and the only trip made as suzy herself: the directory accepts or refuses the bind, so Pentaho never compares a password. Steps 4 and 5 turn her group entries into Pentaho roles, by name.

Two more searches fill the lists the User Console offers when someone shares a file or a folder: every role (`allAuthoritiesSearch.*`) and every user (`allUsernamesSearch.*`).

Pentaho never stores a directory user's password. Change it in the directory, and the next sign-in uses the new one.

### 2. LDAP vs Active Directory

> **Note:**
>
> #### **LDAP vs Active Directory**
>
> Active Directory is an LDAP directory with its own schema. Pentaho talks to both with the same provider; you change the names it searches for.

| Setting | OpenLDAP in this lab | Active Directory in this lab |
| ------- | -------------------- | ---------------------------- |
| Bind account | `cn=admin,dc=pentaho,dc=local` | `pentahoadmin@pentaho.lab` |
| Users sign in with | `uid` | `sAMAccountName` |
| User object class | `inetOrgPerson` | `user`, with the category `person` |
| Group object class | `groupOfNames` | `group` |
| A group's members | `member`, direct only | `member`, and nested groups through a matching rule |

Nested groups are the difference that matters most to customers: in Active Directory, access is often granted to a group of groups. The Active Directory workshop switches on the filter that follows them.

### 3. Where the Settings Live

> **Note:**
>
> #### **Where the Settings Live**
>
> Three files in `pentaho-server/pentaho-solutions/system` move the Pentaho Server from its built-in users to a directory. Both workshops edit them, and both stop the server first.

| File | What you set | Why |
| ---- | ------------ | --- |
| `security.properties` | `provider=ldap` | Swaps the built-in Jackrabbit users for the LDAP provider |
| `applicationContext-security-ldap.properties` | The connection, the searches and the administrator mapping | Tells the LDAP provider where to look and what to look for |
| `repository.spring.properties` | `singleTenantAdminUserName` | Names the directory user Pentaho uses as the repository's administrator, for system work |

When the repository's administrator changes, the workshops also delete the `jackrabbit/repository` folder, so the Pentaho Server builds a fresh repository for the new administrator. [Before You Start](../01-before-you-start/guide.md) explains why that is safe on the lab server, and what to do instead on a real one.

<div class="pcm-embed-card" data-href="https://docs.pentaho.com/pdia-admin/secure-the-pentaho-system/user-security/advanced-security-providers/ldap-security" data-title="LDAP security"></div>

::::

---

> **Tip:** Next, you point the Pentaho Server at the lab's OpenLDAP directory: [LDAP with OpenLDAP](../04-ldap-with-openldap/guide.md).
