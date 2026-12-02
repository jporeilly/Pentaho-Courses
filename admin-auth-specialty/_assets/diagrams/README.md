# Course diagrams

The Integrating Authentication Mechanisms course's diagrams are hand-laid
SVG, drawn with the shared kit every course uses,
[`scripts/diagram-kit.mjs`](../../../../scripts/diagram-kit.mjs): panels
with a colored title strip, same-size boxes with a Lucide icon in a white
disc, full-width bars, and arrows with their labels in white pills. Icons
come from the app's own `lucide-react` package, so they match the icons
in the guide.

* Each diagram is `<name>.svg.mjs`, ending in `d.write(import.meta.url)`.
  Run it from this folder, and it writes `<name>.svg` and renders
  `../images/<name>.png` at twice its size through headless Chrome or
  Edge:

  ```bash
  # Rebuild one diagram: writes oidc-code-flow.svg and ../images/oidc-code-flow.png.
  node oidc-code-flow.svg.mjs
  ```

* The sign-in flows are sequence diagrams. [`sequence.mjs`](sequence.mjs)
  draws them with the kit's own parts: one panel per actor as a tall lane
  with a dashed lifeline, one kit arrow per numbered message, and a pill
  on a lifeline for a step an actor takes alone. It is a helper, not a
  diagram, so it has no `.svg` of its own.
* Each script's header comment lists the facts it draws, and the lessons
  they come from. Change a fact in a lesson, and change the diagram too.

Color by role: blue the browser, violet the Pentaho Server and its
beans, teal an identity provider, green a directory (the security
provider), slate the domain controller and the checks you run, amber the
user, and what the workshop adds or the user sees, red a failure or its
fix, and white a result. Keep one icon per thing across the diagrams:

| Icon | Stands for |
| --- | --- |
| `globe` | the browser |
| `log-in` | an authentication mechanism, in general |
| `rectangle-ellipsis` | Pentaho's login form |
| `shield` | a rule that holds whatever the mechanism |
| `monitor` | a domain-joined PC |
| `laptop` | a contractor's own laptop |
| `user`, `users` | a user; a group of users |
| `server` | the Pentaho Server |
| `key-round` | Keycloak, and an identity provider in general |
| `shield-check` | Microsoft Entra ID; the authenticationManager |
| `book-user` | a directory: OpenLDAP, Active Directory, the LDAP provider |
| `building-2` | the domain controller (KDC) |
| `ticket` | a Kerberos ticket, and the SPNEGO beans that handle one |
| `ticket-check` | the Kerberos authentication provider |
| `file-key` | the keytab |
| `file-cog` | a configuration file's settings |
| `search` | a directory search |
| `log-in` | the login form |
| `lock` | Basic authentication |
| `door-open` | an authentication entry point |
| `filter` | the Spring Security filter chain |
| `user-check`, `user-x` | a lookup that found the user, or did not |
| `wrench` | a fix |

The PNG is twice the SVG's size, so a figure's `width` is the SVG's
width, capped at 800 (the reading column). Edit the `.svg.mjs`, run it,
and commit the script, the `.svg` and the `.png` together.

| Diagram | Page |
| --- | --- |
| `sign-in-two-halves` | Authentication in Pentaho 11: the two questions every sign-in answers, the three mechanisms that answer who, and the security provider that answers what |
| `ldap-sign-in` | Overview of Directory Sign-On: the LDAP provider's trips to the directory when suzy signs in, with the `applicationContext-security-ldap.properties` keys behind each |
| `ad-nested-groups` | Active Directory with a Simulated Domain: maria's nested groups, found with the direct filter and with the in-chain matching rule |
| `oidc-code-flow` | How OIDC Sign-On Works in Pentaho 11: the authorization code flow, Browser, Pentaho Server and Keycloak, in ten numbered steps, with the back channel marked |
| `global-logout` | Enable OAuth and Register the Pentaho Client: signing out with `enable-global-logout` true and false |
| `two-idps-one-directory` | Overview of Entra ID Sign-On: Keycloak and Entra ID feeding one OpenLDAP directory, and why `suzy` and the Entra ID UPN are different users |
| `spnego-flow` | Overview of Kerberos and IWA: the SPNEGO handshake between the browser, the domain controller and the Pentaho Server, and the login-page fallback |
| `spnego-filter-chain` | Enable Kerberos SPNEGO Silent Login: where the SPNEGO filter, the Kerberos provider and the SPNEGO entry point sit in Spring Security |
| `iwa-troubleshooting` | Troubleshooting IWA Login Failures: the six checks, in order, when silent sign-in does not happen |
| `capstone-three-ways-in` | Capstone: Meridian Freight's three ways in, and Active Directory as the one role source |
| `lab-setup` | Before You Start: the one Ubuntu lab server and its services, the Entra ID simulator included |
| `ldap-config-files` | LDAP with OpenLDAP: the four changes and what each decides |
| `keycloak-realm` | Keycloak as the Identity Provider: the realm's client, users and discovery document, and the Pentaho setting each feeds |
| `oauth-registration` | Enable OAuth and Register the Pentaho Client: Keycloak's values, the registration they fill, and the login button it adds |
| `oidc-role-lookup` | Match OIDC Users to Jackrabbit or LDAP Roles: Keycloak names the user, the security provider finds the roles or refuses |
| `entra-registration` | Register Pentaho in Microsoft Entra ID: the four values you collect and the entra.* key each goes into |
| `second-provider` | Entra ID as a Second Provider: the second registration, the refused first sign-in, and the directory entry that fixes it |
| `iwa-prerequisites` | Configure IWA Prerequisites: the service account, SPN and keytab on the domain controller, and the client, keytab and browser trust on the server |
