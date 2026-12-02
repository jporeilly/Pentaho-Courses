# Capstone: Single Sign-On for a Client

> **Capstone Project — bring it all together.**

You're the Pentaho consultant at Meridian Freight, a logistics company putting Pentaho in front of everyone who plans its routes. Meridian's security team has one rule: nobody gets a Pentaho password. Office staff sit at domain-joined desktops and must be signed in silently. Contractors work from their own laptops and sign in through Meridian's Keycloak. Every user's access comes from Meridian's Active Directory groups, and only one break-glass administrator may still use the login form.

This capstone exercises every module of the course except Microsoft Entra ID: Directory Sign-On, OpenID Connect with Keycloak, and Kerberos and IWA. Microsoft Entra ID is not part of Meridian's estate, so it comes out of the login page.

> **Objectives:**
>
> - Configure one Pentaho Server 11 that signs Meridian's office staff in silently with Kerberos, signs contractors in through a `meridian` Keycloak realm, and takes every role from Active Directory.
> - Give roles through Meridian's own groups, nested inside Pentaho's, without assigning a single role in Pentaho itself.
> - Hand over the configuration with every secret removed, and a decision record Meridian's security team can review.
> - Produce something portfolio-worthy ("I built this for my Specialty course accreditation").
>
> **Estimated time:** 90-120 minutes for a clean, well-documented setup.

---

## Inputs

You start from the server as [Enable Kerberos SPNEGO Silent Login](../15-enable-kerberos-spnego-silent-login/guide.md) left it: roles from Active Directory, SPNEGO on, and OAuth on with the lab's Keycloak and Entra ID registrations. Two files come with the capstone:

| File | What it is | Where you use it |
| ---- | ---------- | ---------------- |
| [meridian-domain.sh](./files/meridian-domain.sh) | Creates Meridian's users and groups in the `PENTAHO.LAB` domain, and nests each group inside a Pentaho role group | Stage 1, on the domain controller |
| [sso-decisions-template.md](./files/sso-decisions-template.md) | The headings of the decision record Meridian's security team expects | Stage 6 |

`meridian-domain.sh` creates three people, each standing for a kind of Meridian user:

| User | Who they are | Meridian group | Nested inside | Pentaho role they should get |
| ---- | ------------ | -------------- | ------------- | ---------------------------- |
| `mira.chen` | IT lead, domain-joined desktop | `Meridian IT` | `Pentaho Admins` | Administrator |
| `dev.patel` | Route analyst, domain-joined desktop | `Meridian Analysts` | `Business Analyst` | Business Analyst |
| `contractor.lee` | Contract report writer, own laptop | `Meridian Contractors` | `Report Author` | Report Author |

The picture shows the setup you are building: three ways in, one role source.

<div align="center">
<figure>
<img src="../_assets/images/capstone-three-ways-in.png" alt="Meridian's office staff sign in with a Kerberos ticket, contractors through the Meridian button and Keycloak's meridian realm, and the break-glass pentahoadmin on the login form; all three hand a name to the same LDAP provider on Active Directory, which follows the nesting to Pentaho Admins, Business Analyst or Report Author" width="800">
<figcaption>Meridian Freight: three ways in, one role source</figcaption>
</figure>
</div>

The three ways in differ only in how Pentaho learns the user's name: from a Kerberos ticket, from Keycloak's ID token, or from a password the directory accepts. From there the path is the same for everyone: the LDAP provider looks the name up in Active Directory and follows the nesting to a Pentaho role group. That is why no role is set in Keycloak or in Pentaho itself.

## Required behavior

Each stage names the module that taught it. The steps are yours to choose: the brief says what done looks like, not how to click there.

### 1. Meridian's directory *(Directory Sign-On)*

Run `meridian-domain.sh` on the domain controller. It asks for a password, so copy it into the `dc1` container and run it there with a terminal attached (`-it`), rather than passing it in on standard input as you did with `pentaho-domain.sh`. From the folder you saved it in:

```bash
# Copy the script into the domain controller's container, then run it there interactively.
sudo podman cp meridian-domain.sh dc1:/root/meridian-domain.sh
sudo podman exec -it dc1 bash /root/meridian-domain.sh
```

It asks once for the password to give all three users. Then check the nesting with `sudo podman exec dc1 samba-tool group listmembers` on each Pentaho group.

**Done when** each Pentaho role group lists its Meridian group as a member, and each Meridian group lists its one user.

### 2. Roles from Active Directory *(Directory Sign-On)*

Meridian's roles must come through nesting, so the LDAP provider has to follow nested groups, and it must find a user by a typed name and by a Kerberos principal.

**Done when** `applicationContext-security-ldap.properties` uses AD's nested-group search for the populator and the two-form user search for users, and each Meridian user gets the role in the table above when they sign in (stages 3 to 5 prove it).

### 3. Contractors through Keycloak *(OpenID Connect with Keycloak)*

Create a `meridian` realm in Keycloak with a confidential `pentaho-server` client and the user `contractor.lee`. Replace the lab's two OIDC registrations with a single `meridian` registration, so the login page offers only Meridian's provider.

**Done when** the login page shows one identity provider button, and `contractor.lee` signs in through it with the Report Author role and nothing more.

### 4. Office staff sign in silently *(Kerberos and IWA)*

**Done when**, on the Ubuntu server, `kinit dev.patel` followed by `http://pentaho.pentaho.lab:8080/pentaho` opens the User Console as `dev.patel@PENTAHO.LAB` with the Business Analyst role and no login page, and `kinit mira.chen` opens it as `mira.chen@PENTAHO.LAB` with the **Administration** perspective.

### 5. The break-glass administrator *(Directory Sign-On)*

**Done when**, with no Kerberos ticket (`kdestroy`), `pentahoadmin` still signs in on the login form with a password and has the **Administration** perspective, and a wrong password is refused.

### 6. Hand-over *(the whole course)*

Copy the configuration into your capstone folder with every secret replaced by a placeholder, export the `meridian` realm, and write the decision record from the template. See **Deliverables** for the exact list.

---

## Suggested architecture

```text
Login page                         one button: Meridian (Keycloak, realm meridian) + the password form
├── office staff                   Kerberos ticket → SPNEGO → no login page
├── contractors                    Meridian button → Keycloak → back to Pentaho
└── pentahoadmin                   the password form only

Roles                              Active Directory, through the LDAP provider
├── Meridian IT          ⊂ Pentaho Admins     → Administrator
├── Meridian Analysts    ⊂ Business Analyst   → Business Analyst
└── Meridian Contractors ⊂ Report Author      → Report Author

~/Workshop-AUTH-Specialty/capstone/solution/  (on the Ubuntu server)
├── security.properties
├── applicationContext-security-ldap.properties           the bind password replaced by <placeholder>
├── applicationContext-spring-security-oauth.properties   the client secret replaced by <placeholder>
├── applicationContext-spring-security.xml
├── meridian-realm.json                                   Keycloak's partial export, no secrets
├── signins.md                                            who signed in, how, and with which role
└── sso-decisions.md                                      the decision record
```

Read the first two trees together: whichever branch of the login page a user takes, the `Roles` tree below it applies, because every branch ends at the same Active Directory groups.

The capstone folder is `~/Workshop-AUTH-Specialty/capstone/solution` on the Ubuntu server. The course's checks read it, together with the live configuration, before your course accreditation is issued: create it with `mkdir -p ~/Workshop-AUTH-Specialty/capstone/solution`.

---

## Hints for the tricky bits

- **A Keycloak user needs the same name as the directory.** Keycloak's `contractor.lee` and Active Directory's `contractor.lee` must match exactly, or Pentaho refuses the contractor with **User account not found**, as it refused `newhire` in [Match OIDC Users to Jackrabbit or LDAP Roles](../09-match-oidc-users-to-jackrabbit-or-ldap-roles/guide.md).
- **A contractor's role comes from Active Directory, not Keycloak.** Do not add roles in Keycloak: Pentaho never reads them.
- **The nested-group filter** is the one from [Active Directory with a Simulated Domain](../05-active-directory-with-a-simulated-domain/guide.md): `(member\:1.2.840.113556.1.4.1941\:\={0})`. Without it, every Meridian user signs in with only their Meridian group as a role, which carries no permissions, because none of them is a direct member of a Pentaho group.
- **Silent sign-in only works by name.** Open `pentaho.pentaho.lab`, never `localhost`, and get a fresh ticket with `kinit` each time you switch users. `klist` shows whose ticket the browser will send.
- **One name, three places.** The `meridian.` prefix, `meridian.registration-id` and the end of the callback, `/login/oauth2/code/meridian`, must all be `meridian`, and the callback must be on the `meridian` client's **Valid redirect URIs**.
- **Removing a registration** removes its button only after a restart, like adding one.
- **Exporting the realm:** in the Keycloak Admin Console, **Realm settings**, then **Action > Partial export**, with clients included. Keycloak masks the client secret in the export.
- **Delete, don't comment out.** Remove the lab's `keycloak.` and `entra.` lines from the live file rather than putting a `#` in front of them: a commented-out line still carries its encrypted client secret, and it would go into your hand-over with the rest of the file.
- **Redact before you copy.** Replace `contextSource.password` and the OIDC client secret with `<placeholder>` in the copies, never in the live files. Then search the copies: `grep -n 'secret\|password' *` should show only placeholders and the shipped samples' `your-client-secret`.

---

## Lab Files

Run this on the domain controller in stage 1.

[meridian-domain.sh](./files/meridian-domain.sh)

Copy this to your capstone folder as `sso-decisions.md` in stage 6, and fill it in.

[sso-decisions-template.md](./files/sso-decisions-template.md)

The capstone ships no solution: the setup is yours to build, and the decision record yours to argue.

---

## Verification checks

A correct build gives these results. Check each one yourself before you ask for your course accreditation; the course's own checks then read the same configuration and your capstone folder.

| Check | Expected result |
| ----- | --------------- |
| `kinit dev.patel`, then `http://pentaho.pentaho.lab:8080/pentaho` in Firefox | The User Console as `dev.patel@PENTAHO.LAB`, no login page, **Create New** but no **Administration** |
| `kinit mira.chen`, then the same address | The User Console as `mira.chen@PENTAHO.LAB`, with the **Administration** perspective |
| `kdestroy`, then the **Meridian** button as `contractor.lee` | Signed in through Keycloak as `contractor.lee`, with the Report Author role only |
| `kdestroy`, then the login form as `pentahoadmin` | Signed in, with the **Administration** perspective; a wrong password is refused |
| The login page | Exactly one identity provider button, **Meridian**, beside the password form |
| `grep -rn 'secret\|password' ~/Workshop-AUTH-Specialty/capstone/solution` | Only `<placeholder>` values and the shipped samples' `your-client-secret` |
| `grep -c login/oauth2/code/meridian ~/Workshop-AUTH-Specialty/capstone/solution/meridian-realm.json` | At least `1`: the export includes the `pentaho-server` client |

## Deliverables

* [ ] `meridian-domain.sh` run, with the three Meridian groups nested in Pentaho's role groups.
* [ ] `applicationContext-security-ldap.properties` with the nested-group populator and the two-form user search, copied to the capstone folder with the bind password redacted.
* [ ] One OIDC registration, `meridian`, and no others; the file copied with its client secret redacted.
* [ ] `meridian-realm.json`, the Keycloak partial export of the `meridian` realm.
* [ ] `applicationContext-spring-security.xml` with SPNEGO wired in, copied to the capstone folder.
* [ ] `signins.md`: one row for each of `mira.chen`, `dev.patel`, `contractor.lee` and `pentahoadmin`, with how they signed in and the role they had.
* [ ] `sso-decisions.md`: every heading of the template answered, in a sentence or two each.
* [ ] No password, client secret or keytab anywhere in the capstone folder.

---

> **Tip:** Finished? Take the course exam from the sidebar to check what you've learned across the whole course: 30 questions drawn from a pool of 48, with a pass mark of 80%.
