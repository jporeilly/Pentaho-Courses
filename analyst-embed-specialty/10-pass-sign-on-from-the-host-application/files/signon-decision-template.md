# Sign-on decision: <host application> and Pentaho

Answer each heading in a sentence or two. Write no password, client
secret or token anywhere in this file.

## The host application

- Name, and the address users open:
- How users sign in to it today (its own login form, SSO with an identity provider, Windows sign-in):
- The address of the Pentaho Server it embeds from:
- Same site (one registrable domain, for example `portal.example.com` and `bi.example.com`) or different sites:

## The approach

- Chosen approach (shared single sign-on, a reverse proxy on one site, a trusted host, or the Pentaho login page):
- Why it fits this host application:
- Approaches ruled out, and why (URL parameter authentication must appear here):

## What the Pentaho Server needs

- Files and settings changed on the Pentaho Server:
- `requestParameterAuthenticationEnabled` (must stay `false`):
- Cross-origin settings (CORS), and the exact origins allowed:
- Framing: which origins may put Pentaho pages in an iframe, and where that is set:

## Users and roles

- Where a signed-in user's Pentaho roles come from:
- How a user's data is limited (never by a hidden URL parameter alone):

## Risks left, and who accepts them

-
