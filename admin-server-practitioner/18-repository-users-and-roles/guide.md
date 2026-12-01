# Users & Roles

> **Warning:**
>
> #### Workshop - Users & Roles
>
> Users get their rights through roles, and roles get them through operation permissions. Create a role that can read, run and schedule content but administer nothing, give a new user that role, and deal with the sample users whose passwords every evaluator knows.
>
> **What you'll do**
>
> * Create the role `Sales Analyst` and choose its operation permissions
> * Create the user `analyst1` and give it the role
> * Change a sample user's password, and delete another sample user
> * Log in as `analyst1` and see what the role allows
>
> **Prerequisites:** [Configure Log File Rotation (log4j2)](../16-server-log-rotation/guide.md), and the User Console at `http://localhost:8080/pentaho`
>
> **Estimated time:** 20 minutes

<figure>

<figcaption class="pcm-video-caption">Walkthrough: coming soon</figcaption>

</figure>

---

> **Note:**
>
> #### Where users live
>
> With the default **Local** authentication, users, passwords and role memberships are stored in the Pentaho Repository and managed in **Administration > Users & Roles**. Operation permissions belong to roles, never to users: to change what someone can do, change their roles.

:::: tabs

### 1. Create the Role

1. Log in to the User Console as `admin` / `password`.
2. Open the perspective menu (**Home** at the top left) and select **Administration**.
3. Select **Users & Roles**, then open the **Manage Roles** tab.
4. Select the **New** (**+**) icon above **Roles**. In **New Role**, set **Name** to `Sales Analyst` and select **OK**.
5. With **Sales Analyst** selected, under **Operation Permissions** select **Read Content**, **Execute** and **Schedule Content**, and leave every other permission clear.

> **Success:** Checkpoint: **Sales Analyst** is in the **Roles** list, with three permissions selected. The change is saved as you select each one.

<div align="center">
<figure>
<img src="../_assets/images/adm-18-role.png" alt="Users & Roles, Manage Roles tab: the Sales Analyst role selected, with Read Content, Execute and Schedule Content checked under Operation Permissions" width="800">
<figcaption>Sales Analyst with three operation permissions</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### Each check box is a logical role
>
> The permissions are named actions the platform checks before it lets a request through: **Read Content** is `org.pentaho.repository.read`, **Execute** is `org.pentaho.repository.execute`, **Schedule Content** is `org.pentaho.scheduler.manage`. The server stores the mapping from your role to those actions in the repository, and every REST call and console page asks "does any role of this user carry this action?".
>
> **Why it matters:** **Administer Security** is the one that makes someone an administrator. Give it to a role only when you mean exactly that.

### 2. Create the User

1. Open the **Manage Users** tab, and select the **New** (**+**) icon above **Users**.
2. In **New User**, set **User Name** to `analyst1`, and **Password** and **Confirm Password** to `Analyst#2026`. Select **OK**.
3. With **analyst1** selected, select **Sales Analyst** in **Available**, and select the right-pointing arrow between the lists to move it to **Selected**.

> **Success:** Checkpoint: **analyst1** in the **Users** list, with **Sales Analyst** under **Selected**.

<div align="center">
<figure>
<img src="../_assets/images/adm-18-user.png" alt="Manage Users tab: analyst1 selected, with Sales Analyst under Selected" width="800">
<figcaption>analyst1 in the Sales Analyst role</figcaption>
</figure>
</div>

### 3. Deal with the Sample Users

1. Select **suzy**, and select **Edit...** beside **Password**.
2. In **Change Password**, set **New Password** and **Confirm Password** to `Suzy#2026`, set **Administrator Password** to `password`, and select **OK**.
3. Select **tiffany**, and select the **Delete** (**×**) icon above **Users**. At **Are you sure you want to permanently delete the selected user(s)?**, select **Yes, Delete**.

> **Success:** Checkpoint: the **Users** list is `admin`, `analyst1`, `pat` and `suzy` (and any users your environment added); `tiffany` is gone.

<div align="center">
<figure>
<img src="../_assets/images/adm-18-password.png" alt="The Change Password dialog with New Password, Confirm Password and Administrator Password" width="800">
<figcaption>Change Password asks for the administrator's password too</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### Changing a password asks for yours
>
> **Change Password** wants the administrator's own password as well as the new one. The server checks it before it changes anyone else's, so a session left open at an unlocked screen cannot be used to take over accounts. On a production server you would delete `suzy`, `pat` and `tiffany` and give `admin` a strong password. This course keeps `admin` / `password` so every workshop's commands work, and the capstone changes it.
>
> **Why it matters:** the sample users and their password are published in every Pentaho guide. Leaving them is leaving a door open.

### 4. Check the Role at Work

1. Ask the server, from a terminal, for the users and for `analyst1`'s roles:

```bash
curl -s -u admin:password -H 'Accept: application/json' http://localhost:8080/pentaho/api/userroledao/users; echo
curl -s -u admin:password -H 'Accept: application/json' 'http://localhost:8080/pentaho/api/userroledao/userRoles?userName=analyst1'; echo
```

> **Success:** Checkpoint: a `users` list with `analyst1` and without `tiffany`, and `{"roles":["Sales Analyst"]}`.

2. Try an administrator's action as `analyst1`: creating a user.

```bash
curl -s -o /dev/null -w '%{http_code}\n' -u 'analyst1:Analyst#2026' -X PUT -H 'Content-Type: application/json' \
  --data '{"userName":"x1","password":"x"}' http://localhost:8080/pentaho/api/userroledao/createUser
```

> **Success:** Checkpoint: `403`, Forbidden: the role has no **Administer Security**.

3. Log out of the console (**admin > Log Out**), and log in as `analyst1` / `Analyst#2026`. Open the perspective menu.

> **Success:** Checkpoint: **Home**, **Browse Files** and the other content perspectives, and no **Administration**. **Home** shows **Browse Files** and **Documentation**, without **Create New** or **Manage Data Sources**.

<div align="center">
<figure>
<img src="../_assets/images/adm-18-analyst.png" alt="The User Console as analyst1, with the perspective menu open and no Administration entry" width="800">
<figcaption>What analyst1 sees: no Administration</figcaption>
</figure>
</div>

4. Log out, and log in again as `admin`.

::::

## Lab Files

Click a file to download. It saves to your **Downloads** folder, where this lab's commands expect it.

### Solution <!-- no-step -->

The same changes through the REST API the Administration perspective calls: it creates the role with its three permissions and the user, changes `suzy`'s password and deletes `tiffany`. Run it as yourself with `bash ~/Downloads/users-and-roles.sh`.

[users-and-roles.sh](./files/solution/users-and-roles.sh)
