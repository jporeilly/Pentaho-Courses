# Course diagrams

Hand-laid SVG from the shared kit,
[`scripts/diagram-kit.mjs`](../../../../scripts/diagram-kit.mjs), in the same
style as every course (COURSE-STANDARD section 6). Each diagram is
`<name>.svg.mjs`; run it from this folder and it writes `<name>.svg` and
renders `../images/<name>.png` at twice its size:

```bash
node server-anatomy.svg.mjs
```

The PNG is twice the SVG's size, so a figure's `width` is the SVG's width,
capped at 800. Commit the script, the `.svg` and the `.png` together. Each
script's header comment lists the facts it draws and where they come from
(the lab server, Pentaho 11.0.0.3 on Ubuntu 24.04, and the workshops).

Color by role: slate Tomcat and its files, violet the Pentaho Server and
its web applications, teal the platform's settings and log4j2's loggers,
green a database, a schema or a log file, amber the browser or a step of
a method, blue a tool you use (the PDI client, `import-export.sh`).

Icons, one per thing as in the other courses: `globe` the browser,
`server` the Pentaho Server, `shield` Tomcat, `lock` HTTPS and TLS,
`arrow-right-left` the HTTP connector, `power` the shutdown port,
`terminal` a command-line tool, `workflow` the PDI client, `database` a
PostgreSQL database, `folder-tree` the Jackrabbit repository, `clock`
quartz, `file-cog` a configuration file, `file-text` a log file,
`scroll-text` the logging tables, `table-2` the Operations Mart,
`chart-column` a report, `filter` a log4j2 logger.

| Diagram | Page |
| --- | --- |
| `course-map` | Before You Start, Tomcat Overview, Capstone: the server and the module that covers each part |
| `server-anatomy` | Tomcat Overview: connectors, web applications and the three PostgreSQL databases |
| `https-redirect` | Enforce HTTPS: an HTTP request redirected to the TLS connector |
| `config-files` | Pentaho Server Configuration overview: which file decides what, and the workshops that change it |
| `repository-access` | Pentaho Repository Management overview: one repository, three ways in |
| `pdi-client-files` | PDI Client overview: `~/.kettle` and `lib` |
| `ops-mart-flow` | PDI Logging and BA & PDI Operations Mart: from a run to a report |
| `server-logs` | Support overview: where each layer writes its evidence |
| `triage-method` | Identifying & Reproducing Issues: the four steps |
| `log4j2-routing` | Logging Framework: how the shipped `log4j2.xml` routes a message |
