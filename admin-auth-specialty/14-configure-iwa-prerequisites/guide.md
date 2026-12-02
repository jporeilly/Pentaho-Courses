# Configure IWA Prerequisites

> **Warning:**
>
> #### Workshop - Configure IWA Prerequisites
>
> Prepare the simulated domain and the Ubuntu server for Integrated Windows Authentication: a Kerberos client on the server, a service account with its service principal name, a keytab the Pentaho Server can read, and a browser that trusts the Pentaho site.
>
> **What you'll do**
>
> * Point the Ubuntu server's Kerberos client at the `PENTAHO.LAB` realm, and give the Pentaho site its own name.
> * Create the `pentaho-http` service account.
> * Register the SPN `HTTP/pentaho.pentaho.lab`.
> * Export the keytab and check it.
> * Set Firefox to send tickets to the Pentaho site.
>
> **Prerequisites:** [Overview of Kerberos and IWA](../13-overview-of-kerberos-and-iwa/guide.md). The domain controller `dc1.pentaho.lab` from [Active Directory with a Simulated Domain](../05-active-directory-with-a-simulated-domain/guide.md), seeded with its users.
>
> **Estimated time:** 20 minutes

---

> **Note:**
>
> #### Configure IWA Prerequisites
>
> You work in one terminal on the Ubuntu server, where Pentaho runs. Commands for the domain controller start with `sudo podman exec dc1`, which runs them inside its container; each step says which machine it acts on. Every name must match exactly, including letter case: the realm is always `PENTAHO.LAB` in capitals.

<div align="center">
<figure>
<img src="../_assets/images/iwa-prerequisites.png" alt="On the domain controller dc1 you create the pentaho-http service account, register the SPN HTTP/pentaho.pentaho.lab and export the keytab; on the Ubuntu server the keytab is copied to /etc/pentaho owned by pentaho with mode 600, the Kerberos client points at PENTAHO.LAB, and Firefox trusts .pentaho.lab" width="800">
<figcaption>Who holds what before Kerberos silent sign-in can work</figcaption>
</figure>
</div>

:::: tabs

### 1. Set up the Kerberos client

On the Ubuntu server:

1. Install the Kerberos client tools. If the installer asks for a default realm, enter `PENTAHO.LAB`.

```bash
# Install the Kerberos client tools: kinit, klist and kdestroy.
sudo apt install -y krb5-user
```

2. Copy [krb5.conf](./files/krb5.conf) over `/etc/krb5.conf`. From the folder you saved it in:

```bash
# Put the lab's Kerberos settings where the tools and Java look for them.
sudo cp krb5.conf /etc/krb5.conf
```

3. Give the Pentaho site a name in the domain. Find the server's IP address with `hostname -I`, then add a line to `/etc/hosts`, replacing `<server IP>` with that address:

```bash
# Give the Pentaho Server the name its service principal uses.
# tee -a appends the line to /etc/hosts as root.
echo "<server IP>  pentaho.pentaho.lab" | sudo tee -a /etc/hosts
```

4. Check that the realm answers, by getting a ticket as `pentahoadmin`. Enter `Passw0rd!` when prompted:

```bash
# Ask the domain for a ticket as pentahoadmin. It prompts for the password.
kinit pentahoadmin
# Show the ticket you now hold.
klist
```

> **Success:** Checkpoint: `klist` shows `Ticket cache: FILE:/home/<you>/krb5cc`, and a ticket for `krbtgt/PENTAHO.LAB@PENTAHO.LAB`, issued to `pentahoadmin@PENTAHO.LAB`.

<div align="center">
<figure>
<img src="../_assets/images/auth-14-kinit.png" alt="Terminal: kinit pentahoadmin asks for the password; klist shows the ticket cache FILE:/home/pentaho/krb5cc and a krbtgt/PENTAHO.LAB@PENTAHO.LAB ticket for pentahoadmin@PENTAHO.LAB" width="800">
<figcaption>A ticket from the domain, in the home folder's cache</figcaption>
</figure>
</div>

The ticket cache is in your home folder because the lab's `krb5.conf` says so, in `default_ccache_name`. Ubuntu installs Firefox as a snap, which has a private `/tmp`; with tickets in the usual `/tmp/krb5cc_<uid>`, Firefox would find none and show the login page instead of signing you in.

5. Remove the ticket with `kdestroy`.

### 2. Create the service account

On the domain controller. In the lab it is the `dc1` container on the Ubuntu server, so each command starts with `sudo podman exec dc1`, which runs the rest inside the container as its root user.

1. Create the account that represents the Pentaho Server, with a random password nobody needs to know:

```bash
# Create the service account the Pentaho Server's key belongs to, with a random password nobody types.
sudo podman exec dc1 samba-tool user create pentaho-http --random-password \
  --description="Pentaho Server SPNEGO service account"
# Stop the account from expiring, which would break silent sign-in.
sudo podman exec dc1 samba-tool user setexpiry pentaho-http --noexpiry
```

2. Let the account use AES keys. Without this, the domain gives it only the old RC4 key, which the Java the Pentaho Server runs on refuses. `msDS-SupportedEncryptionTypes` set to `24` means AES-128 and AES-256:

```bash
# Set the account's encryption types directly in the domain's database (-i: the change comes from standard input).
sudo podman exec -i dc1 ldbmodify -H /var/lib/samba/private/sam.ldb <<'EOF'
dn: CN=pentaho-http,CN=Users,DC=pentaho,DC=lab
changetype: modify
replace: msDS-SupportedEncryptionTypes
msDS-SupportedEncryptionTypes: 24
EOF
# A new random password makes the domain generate the account's AES keys.
sudo podman exec dc1 samba-tool user setpassword pentaho-http --random-password
```

> **Success:** Checkpoint: `sudo podman exec dc1 samba-tool user show pentaho-http` shows the account, with `accountExpires: 0` and `msDS-SupportedEncryptionTypes: 24`.

<div align="center">
<figure>
<img src="../_assets/images/auth-14-account.png" alt="Terminal: samba-tool user show pentaho-http lists the service account with sAMAccountName pentaho-http, accountExpires: 0 and msDS-SupportedEncryptionTypes: 24" width="800">
<figcaption>The service account: no expiry, AES encryption types</figcaption>
</figure>
</div>

On a Windows domain, the same setting is the account's **This account supports Kerberos AES 256 bit encryption** option, in **Active Directory Users and Computers**.

### 3. Register the SPN

On the domain controller:

1. Register the Pentaho site's service principal name on the service account:

```bash
# Tie the web service name browsers ask a ticket for to the service account.
sudo podman exec dc1 samba-tool spn add HTTP/pentaho.pentaho.lab pentaho-http
# Check that the account now holds that name.
sudo podman exec dc1 samba-tool spn list pentaho-http
```

> **Success:** Checkpoint: the list shows `HTTP/pentaho.pentaho.lab`.

<div align="center">
<figure>
<img src="../_assets/images/auth-14-spn.png" alt="Terminal: samba-tool spn list pentaho-http shows the servicePrincipalName HTTP/pentaho.pentaho.lab" width="800">
<figcaption>The SPN on the service account</figcaption>
</figure>
</div>

An SPN may belong to only one account in the domain.

> **Under the hood:**
>
> #### The SPN tells the KDC which key to use
>
> When the browser asks for a ticket to `HTTP/pentaho.pentaho.lab`, the KDC looks up which account owns that SPN, and encrypts the ticket with that account's key. Only something holding the same key, the keytab you export next, can open it.
>
> **Why it matters:** if two accounts claim the same SPN, the KDC cannot tell which key to use, and every ticket fails. On a customer's domain, check with `setspn -Q HTTP/<host>` before you add one.

### 4. Export the keytab

On the Ubuntu server, through the `dc1` container:

1. Export the service account's keys to a keytab, and copy it out of the container to the Ubuntu server:

```bash
# Write the service principal's keys to a keytab file inside the container.
sudo podman exec dc1 samba-tool domain exportkeytab /tmp/pentaho.keytab --principal=HTTP/pentaho.pentaho.lab
# Copy it out to the current folder on the Ubuntu server, then delete the copy in the container.
sudo podman cp dc1:/tmp/pentaho.keytab ./pentaho.keytab
sudo podman exec dc1 rm /tmp/pentaho.keytab
```

On a real domain, the keytab is a file to move as carefully as a password: over `scp`, never by email.

On the Ubuntu server:

2. Put the keytab where the Pentaho Server can read it, and nobody else can. The lab's server runs as the account `pentaho`; `systemctl show -p User pentaho-server` shows which account yours runs as.

```bash
# Create a folder for the keytab.
sudo mkdir -p /etc/pentaho
# Move the keytab into it.
sudo mv pentaho.keytab /etc/pentaho/pentaho.keytab
# Give it to the account the Pentaho Server runs as.
sudo chown pentaho:pentaho /etc/pentaho/pentaho.keytab
# Let only that account read it: the keytab works like a password.
sudo chmod 600 /etc/pentaho/pentaho.keytab
```

3. Check the keytab, then prove it works the way the server will use it: sign in as `suzy`, ask the domain for a ticket to the Pentaho site, as a browser does, and decrypt that ticket with the keytab. Enter `Passw0rd!` when prompted:

```bash
# List the keys in the keytab (-k), with their encryption types (-e).
sudo klist -k -e /etc/pentaho/pentaho.keytab
# Sign in to the domain as suzy.
kinit suzy
# Get a ticket for the Pentaho site, and decrypt it with the keytab (-k) to prove the key matches.
# sudo reads the keytab; KRB5CCNAME points it at suzy's tickets, in your home folder's krb5cc.
sudo KRB5CCNAME=FILE:$HOME/krb5cc kvno -k /etc/pentaho/pentaho.keytab HTTP/pentaho.pentaho.lab
# Throw the test tickets away.
kdestroy
```

> **Success:** Checkpoint: `klist` lists two keys, `aes256-cts-hmac-sha1-96` and `aes128-cts-hmac-sha1-96`, and `kvno` ends with `keytab entry valid`.

<div align="center">
<figure>
<img src="../_assets/images/auth-14-keytab.png" alt="Terminal: klist -k -e lists two keys for HTTP/pentaho.pentaho.lab@PENTAHO.LAB, aes256-cts-hmac-sha1-96 and aes128-cts-hmac-sha1-96; kvno -k reports keytab entry valid" width="800">
<figcaption>AES keys in the keytab, and a ticket it can open</figcaption>
</figure>
</div>

Why not `kinit` with the keytab? `kinit` signs in, and `HTTP/pentaho.pentaho.lab` is a service name, not a sign-in name: the domain answers `Client not found in Kerberos database`. The Pentaho Server never signs in with the keytab either. It only decrypts the tickets browsers bring, which is exactly what `kvno -k` tests.

A keytab is as good as a password for the service account.

> **Under the hood:**
>
> #### A keytab is a key, stored in a file
>
> The keytab holds the service account's secret key, one entry per encryption type, each with a key version number (KVNO). Pentaho decrypts tickets with it, so it never needs the account's password. If anyone resets the account's password, the KVNO goes up, the keytab no longer matches, and every ticket fails until you export a new one.
>
> **Why it matters:** keep the keytab readable only by the account the Pentaho Server runs as, and treat it like a password: anyone holding it can pose as the Pentaho Server to the domain. A keytab with only an `arcfour-hmac` (RC4) key is the other common failure: the domain issues tickets, but Java 21 refuses that cipher, so check the encryption types before you go on.

### 5. Set browser trust

On the Ubuntu server:

1. Open Firefox, type `about:config` in the address bar, and accept the warning.
2. Search for `network.negotiate-auth.trusted-uris`, and set it to `.pentaho.lab`. The leading dot covers every host in the domain.
3. Close and reopen Firefox.

> **Success:** Checkpoint: `about:config` shows `network.negotiate-auth.trusted-uris` set to `.pentaho.lab`.

<div align="center">
<figure>
<img src="../_assets/images/auth-14-trust.png" alt="Firefox about:config filtered to network.negotiate-auth.trusted-uris, set to .pentaho.lab" width="800">
<figcaption>Firefox trusts the .pentaho.lab sites for Negotiate</figcaption>
</figure>
</div>

Firefox only answers a Negotiate challenge from the sites on this list. On a company's computers the same setting is pushed to every browser by policy: Firefox's `policies.json`, Chrome's `AuthServerAllowlist`, or the **Local intranet** zone for Edge on Windows.

::::

## Troubleshooting <!-- no-step -->

<details>

<summary>kinit says "Cannot find KDC for realm PENTAHO.LAB"</summary>

The Ubuntu server cannot find the domain controller. Check that `/etc/krb5.conf` names `dc1.pentaho.lab` as the KDC, and that `ping dc1.pentaho.lab` answers. The realm is case-sensitive: `pentaho.lab` is not the same realm as `PENTAHO.LAB`.

</details>

<details>

<summary>kinit says "Clock skew too great"</summary>

The Ubuntu server and the domain controller disagree on the time by more than five minutes. Check both with `timedatectl`, and turn on time sync with `sudo timedatectl set-ntp true`.

</details>

<details>

<summary>kvno -k does not say "keytab entry valid"</summary>

The keytab's key is older than the account's, usually after the account's password was reset, or it holds only an `arcfour-hmac` key. Check the encryption types and key version with `sudo klist -k -e /etc/pentaho/pentaho.keytab`, then repeat step 2's encryption types if needed, export the keytab again as in step 4, and replace `/etc/pentaho/pentaho.keytab`.

</details>

## Lab Files

Copy this file over `/etc/krb5.conf` on the Ubuntu server in step 1.

[krb5.conf](./files/krb5.conf)

---

> **Tip:** The domain, the keytab and the browser are ready. Next, you switch the Pentaho Server over to Kerberos and sign in without a password: [Enable Kerberos SPNEGO Silent Login](../15-enable-kerberos-spnego-silent-login/guide.md).
