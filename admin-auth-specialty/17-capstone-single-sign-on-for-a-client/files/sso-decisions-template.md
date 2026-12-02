# Pentaho sign-on at Meridian Freight: decision record

Answer each heading in a sentence or two. Write for Meridian's security team: say what you chose, and why.

## 1. Who signs in, and how

For each kind of user (office staff, contractors, the break-glass administrator), the way they sign in and why that way fits them.

## 2. Where roles come from

Which security provider Pentaho uses, why roles come only from Active Directory, and how a new Meridian employee gets access without anyone touching Pentaho.

## 3. Names

The name each sign-in method hands Pentaho (a typed name, a Kerberos principal, a Keycloak username), and how the LDAP user search makes all three find the same person.

## 4. Secrets and where they live

The bind password, the Keycloak client secret and the keytab: where each is stored on the server, who can read it, and what happens when it is changed or expires.

## 5. When something fails

What a user sees when Kerberos, Keycloak or Active Directory is unavailable, and the first thing an administrator should check in each case.

## 6. What you would change for production

At least three things you would do differently on Meridian's real servers, for example `https` and `ldaps://`, a dedicated bind account, or a second Keycloak node.
