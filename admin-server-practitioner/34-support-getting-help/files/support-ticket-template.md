# Support case

**Impact (first line):** <who is affected, what they cannot do, since when, and the business deadline if there is one>

**Severity:** <production down / production degraded / non-production / question> - <one sentence why>

## Environment

- Pentaho Server version: <from summary.txt, e.g. 11.0.0.3-312>
- PDI client version (if involved): <./pan.sh -version>
- Operating system and Java: <from summary.txt>
- Repository database: <e.g. PostgreSQL 17>
- Authentication: <Local / LDAP / OIDC>

## What happened

1. Steps to reproduce: <numbered, from login to the error>
2. Expected: <what should happen>
3. Actual: <what happens>
4. Exact error, copied from the log (with its time):

```text
<paste the ERROR line and the stack trace's first lines from pentaho.log or catalina.out>
```

## What changed

<the last change before it started: upgrade, service pack, configuration, data, network, certificate - or "nothing we know of">

## What we have tried

- <restart? cache refresh (Tools > Refresh)? another user? another browser?>

## Attachments

- pentaho-diagnostics-<host>-<date>-<time>.tar.gz (checked for secrets before sending)
- <screenshots, the report or transformation file if it is safe to share>
