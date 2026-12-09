# Sign-on decision: Steel Wheels Portal and Pentaho

One possible answer for the lab's portal. Yours may choose differently
and still be right, as long as every heading is argued.

## The host application

- Name, and the address users open: the Steel Wheels Portal, `http://localhost:8000` in the lab; `https://portal.steelwheels.example` in production.
- How users sign in to it today: through the company's OpenID Connect identity provider.
- The address of the Pentaho Server it embeds from: `http://localhost:8080/pentaho` in the lab; `https://bi.steelwheels.example/pentaho` in production.
- Same site or different sites: the same site in both cases (`localhost`, and `steelwheels.example`), so the browser sends the Pentaho session cookie to embedded content.

## The approach

- Chosen approach: shared single sign-on. The portal and the Pentaho Server both sign users in with the same OpenID Connect identity provider, so a user signed in to the portal reaches Pentaho with no second login.
- Why it fits: the portal already uses the identity provider, and Pentaho 11 supports OpenID Connect out of the box. No password ever passes through the portal or a URL.
- Approaches ruled out: URL parameter authentication, because it puts the password in URLs, history and logs. A trusted host, because the portal has no server-side component to make the call, and a browser must never be trusted to name its own user.

## What the Pentaho Server needs

- Files and settings changed: the OpenID Connect registration and `security.properties`, as in the Integrating Authentication Mechanisms Specialty course.
- `requestParameterAuthenticationEnabled`: `false`, the default.
- Cross-origin settings: CORS on, for `https://portal.steelwheels.example` only, in `pentaho.xml` (`cors-requests-allowed` and `cors-requests-allowed-domains`) only, because the portal renders a CDE dashboard in its own page.
- Framing: the report and the Analyzer view are framed by the portal only. Set where the deployment adds its response headers (the reverse proxy in production).

## Users and roles

- Roles come from the company directory, through the Pentaho Server's security provider, by user name.
- Data is limited on the server: by the report's and the model's own security, never by a parameter the portal hides.

## Risks left, and who accepts them

- A user signed out of the identity provider keeps a Pentaho session until it times out (30 minutes by default). Accepted by the portal owner.
