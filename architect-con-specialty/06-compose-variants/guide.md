# Database Variants

This course runs the repository on PostgreSQL. Pentaho Server 11 also
keeps its repository on MySQL, Microsoft SQL Server or Oracle, and
Pentaho's own container distribution for Pentaho Server 11 has a Compose
project for each: `pentaho-server-mysql`, `pentaho-server-sqlserver` and
`pentaho-server-oracle`, next to `pentaho-server-postgres`. They follow
the pattern you use in the Compose workshop, so this page shows what
changes when you swap the database. The variant projects aren't bundled
with this course.

## What changes with the database

Four things, all of them outside the image:

- **The database service.** `compose.yaml` runs the database's own
  image, with its port, its environment and its way of running the
  setup scripts on first start.
- **The repository scripts.** The same five, written in the database's
  own SQL: the `jackrabbit`, `quartz` and `hibernate` databases (or
  schemas and users, on Oracle), the Quartz tables, and the logging and
  operations mart.
- **The JDBC driver.** The Pentaho Server archive carries the PostgreSQL
  driver only. The other projects put theirs in
  `softwareOverride/1_drivers/tomcat/lib/`, the first pass the
  entrypoint copies over the server.
- **The connections.** `2_repository` holds the JDBC URLs, drivers and
  dialects of the three repository components: `context.xml` for the
  data sources, Jackrabbit's `repository.xml`, and the Quartz and
  Hibernate settings.

| Database             | Image                                     | JDBC driver in `1_drivers`        | URL in `context.xml`                                     | Setup scripts run from                |
| -------------------- | ----------------------------------------- | --------------------------------- | -------------------------------------------------------- | ------------------------------------- |
| PostgreSQL           | `postgres` (Docker Hub)                   | none: the archive carries it      | `jdbc:postgresql://repository:5432/hibernate`            | `/docker-entrypoint-initdb.d`         |
| MySQL                | `mysql` (Docker Hub)                      | `mysql-connector-java-8.0.17.jar` | `jdbc:mysql://repository:3306/hibernate`                 | `/docker-entrypoint-initdb.d`         |
| Microsoft SQL Server | `mcr.microsoft.com/mssql/server`          | `mssql-jdbc-12.8.0.jre11.jar`     | `jdbc:sqlserver://repository:1433;DatabaseName=hibernate` | a script the service runs at start    |
| Oracle               | `container-registry.oracle.com/database/free` | `ojdbc8.jar`                  | `jdbc:oracle:thin:@repository:1521/FREE`                 | `/opt/oracle/scripts/startup`         |

Every project names the database host `repository`, so the URLs differ
only in the driver's prefix, the port and the way each database names
the repository. The SQL Server and Oracle images come from their
vendors' registries, not Docker Hub, and their licenses apply: the SQL
Server service accepts Microsoft's license with `ACCEPT_EULA=Y`.

<div align="center">
<figure>
<img src="../_assets/images/db-variants.png" alt="Swapping the repository database: the database service, the five repository scripts, the JDBC driver in 1_drivers and the connections in 2_repository change with the database; the image build, the entrypoint and its passes, the server's health check, and the Compose and Kubernetes workflow stay the same" width="800">
<figcaption>What a database swap touches, and what it doesn't</figcaption>
</figure>
</div>

Read the diagram left to right: everything on the left is a file in the
project folder, which is why one image serves every database.

## What stays the same

The image build, the entrypoint and its passes, and the Compose and
Kubernetes workflow don't change: you build the image the same way, the
entrypoint lays `softwareOverride` over the server the same way, and you
start, stop and deploy the stack with the same commands. Swapping the
repository database is a change of configuration, scripts and the
database service, not of the way the server is packaged or run.

Anything this course ties to PostgreSQL moves with the database too: the
database's health check in `compose.yaml` (`pg_isready` here), the Vault
secret this course's project stores under `secret/data/pentaho/postgresql`,
and, on K3s, the `postgres` Deployment and Service and the init
container that waits for port 5432.
