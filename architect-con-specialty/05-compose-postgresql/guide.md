# Pentaho Server + PostgreSQL

> **Warning:**
>
> #### Workshop - Pentaho Server + PostgreSQL
>
> Run the Pentaho Server with Podman Compose against PostgreSQL 15, with HashiCorp Vault holding the repository passwords. `deploy.sh` builds the image from the project's own `Containerfile`, initializes the three repository databases and starts the server on port 8090.
>
> **What you'll do**
>
> * Stage the archive and create `.env` from `.env.template`
> * Create the PostgreSQL password secret the compose file expects
> * Deploy with `deploy.sh`: image build, PostgreSQL, Vault and the Pentaho Server
> * Check the three repository databases and sign in to the Pentaho User Console (PUC) on port 8090
> * Stop and start the stack, and see the repository survive it
>
> **Prerequisites:**
>
> * [Build the Pentaho Image](../03-image-build/guide.md): the archive staged in `~/pentaho-image/stagedArtifacts`, and its test stack stopped
> * Ports 8090, 8443, 5432 and 8200 free on the host
> * Internet access from the host: the stack pulls `docker.io/library/postgres:15`, `docker.io/hashicorp/vault:1.15` and Debian packages
>
> **Estimated time:** 60 minutes

:::: tabs

### 1. Prepare the Project

> **Note:**
>
> #### Prepare the Project
>
> The project builds its own image from `image/` and mounts `softwareOverride/` into the server at start, so the server's configuration stays on the host instead of in the image.

1. Copy this lab's project to your home folder.

   ```bash
   CONTENT=~/.local/share/com.pentaho.content-manager/content
   cp -r "$CONTENT/05-compose-postgresql/files/Pentaho-Server-PostgreSQL" ~/Pentaho-Server-PostgreSQL
   ls ~/Pentaho-Server-PostgreSQL
   ```

> **Success:** Checkpoint: `~/Pentaho-Server-PostgreSQL` holds `compose.yaml`, `deploy.sh`, `image`, `scripts`, `softwareOverride`, `db_init_postgres`, `postgres-config`, `vault` and the project's guides.

<div align="center">
<figure>
<img src="../_assets/images/con-05-copy.png" alt="Terminal: the Compose project copied to the home folder, and ls listing compose.yaml, deploy.sh, image, scripts, softwareOverride, db_init_postgres and the project's other files" width="800">
<figcaption>The Compose project in your home folder</figcaption>
</figure>
</div>

2. Go to the project and make its scripts executable. The `vault-init` container runs `scripts/vault-init.sh` straight from the folder you mount.

   ```bash
   cd ~/Pentaho-Server-PostgreSQL
   chmod +x deploy.sh scripts/*.sh image/entrypoint/docker-entrypoint.sh
   ls -l deploy.sh scripts/ image/entrypoint/
   ```

> **Success:** Checkpoint: `deploy.sh`, the scripts in `scripts/` and `docker-entrypoint.sh` show `-rwxrwxr-x`.

<div align="center">
<figure>
<img src="../_assets/images/con-05-chmod.png" alt="Terminal: chmod +x on deploy.sh, the scripts and the entrypoint, then ls -l showing them with the x permission bits" width="800">
<figcaption>The scripts made executable</figcaption>
</figure>
</div>

3. Stage the archive you used in the image build. The project expects it in `image/stagedArtifacts/`, a folder it doesn't ship.

   ```bash
   mkdir -p image/stagedArtifacts
   cp ~/pentaho-image/stagedArtifacts/pentaho-server-ee-11.0.0.3-312.zip image/stagedArtifacts/
   ls -lh image/stagedArtifacts/
   ```

> **Success:** Checkpoint: `image/stagedArtifacts/` lists `pentaho-server-ee-11.0.0.3-312.zip`, at `1.1G`.

<div align="center">
<figure>
<img src="../_assets/images/con-05-stage.png" alt="Terminal: the archive copied into image/stagedArtifacts, and ls -lh listing pentaho-server-ee-11.0.0.3-312.zip at 1.1G" width="800">
<figcaption>The archive staged for the Compose build</figcaption>
</figure>
</div>

4. Create `.env` from the template:

   ```bash
   cp .env.template .env
   ls -a
   ```

> **Success:** Checkpoint: `ls -a` lists `.env` next to `.env.template`.

<div align="center">
<figure>
<img src="../_assets/images/con-05-env.png" alt="Terminal: cp .env.template .env, then ls -a listing .env next to .env.template and the project's files" width="800">
<figcaption>The stack's settings file</figcaption>
</figure>
</div>

5. Open `.env` in a text editor, such as `nano`, and check these values. Keep them as they are, and close the editor (`Ctrl+X` in `nano`).

   ```bash
   nano .env
   ```

| Setting                                 | Value                                         | Used for                                                                 |
| --------------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------ |
| `PENTAHO_VERSION`                       | `11.0.0.3-312`                                | The build argument that names the archive                                |
| `PENTAHO_IMAGE_NAME`                    | `pentaho/pentaho-server`                      | The image the build tags                                                 |
| `PENTAHO_IMAGE_TAG`                     | `11.0.0.3-312`                                | Its tag                                                                  |
| `POSTGRES_PASSWORD`                     | `password`                                    | Stored in Vault by `vault-init`; used by `scripts/validate-deployment.sh` |
| `POSTGRES_PORT`                         | `5432`                                        | Host port for PostgreSQL                                                 |
| `PENTAHO_HTTP_PORT`                     | `8090`                                        | Host port for the server's 8080                                          |
| `PENTAHO_HTTPS_PORT`                    | `8443`                                        | Host port for the server's 8443                                          |
| `PENTAHO_MIN_MEMORY`                    | `4096m`                                       | Passed to the container (see below)                                      |
| `PENTAHO_MAX_MEMORY`                    | `8192m`                                       | Passed to the container (see below)                                      |
| `LICENSE_URL`                           | empty                                         | No license is installed                                                  |
| `INSTALLATION_PATH`                     | `/opt/pentaho`                                | Must match the `Containerfile`                                              |
| `PENTAHO_SERVER_PATH`                   | `/opt/pentaho/pentaho-server`                 | Must match the `Containerfile`                                              |

`PENTAHO_MIN_MEMORY` and `PENTAHO_MAX_MEMORY` reach the container as environment variables, but the server's start doesn't use them: the image's command, the archive's `start-pentaho.sh`, sets `-Xms2048m -Xmx6144m` itself.

<div align="center">
<figure>
<img src="../_assets/images/con-05-env-nano.png" alt="nano with the Compose project's .env open: PENTAHO_VERSION, the image name and tag, and the PostgreSQL settings, with their comments" width="800">
<figcaption>The stack's settings in nano</figcaption>
</figure>
</div>

6. Create the secret file the compose file reads for the PostgreSQL superuser, and list its folder. Keep the value `password`: it must match `POSTGRES_PASSWORD` in `.env`, and the repository scripts need it (see the panel in part 3).

   ```bash
   mkdir -p secrets
   echo "password" > secrets/postgres_password.txt
   ls secrets
   ```

> **Success:** Checkpoint: `secrets` lists `postgres_password.txt`.

<div align="center">
<figure>
<img src="../_assets/images/con-05-prepare.png" alt="Terminal: mkdir -p secrets, the password written to secrets/postgres_password.txt, and ls secrets listing postgres_password.txt" width="800">
<figcaption>The PostgreSQL superuser's secret file</figcaption>
</figure>
</div>

### 2. Deploy

> **Note:**
>
> #### Deploy
>
> `deploy.sh` checks the host, builds the image with `--no-cache`, starts PostgreSQL and waits for its health check, then starts the server. Starting the server starts what it depends on first: Vault, and the one-off `vault-init` job.

1. Run the deployment. If the host has less than 10 GB free, or a port is in use, the script asks whether to continue: enter `yes` only if you know why. The build takes several minutes.

   ```bash
   ./deploy.sh
   ```

> **Success:** Checkpoint: the script ends with `Deployment Successful!`, the URL `http://localhost:8090/pentaho` and `Login: admin / password`.

<div align="center">
<figure>
<img src="../_assets/images/con-05-deploy.png" alt="Terminal: the end of ./deploy.sh: PostgreSQL ready, the Pentaho Server started and ready, then Deployment Successful! with the URL http://localhost:8090/pentaho and Login: admin / password" width="800">
<figcaption>The Compose deployment, done</figcaption>
</figure>
</div>

The output includes each `podman` command that `podman compose` runs. When the script starts the server, `podman-compose` also tries to create PostgreSQL again and prints `Error: creating container storage: the container name "pentaho-postgres" is already in use`; it then starts the existing container, which is already running. `deploy.sh` watches the server's log for up to 300 seconds; if the server hasn't started by then, it says so above the summary. Either way, check the log yourself.

2. Follow the server's log until Tomcat reports that it has started, then press `Ctrl+C` to stop following:

   ```bash
   podman logs -f pentaho-server
   ```

> **Success:** Checkpoint: after the `Copying` lines, the `Pentaho Vault Integration` block reports `Vault is ready and unsealed`, `Successfully authenticated with Vault`, `Successfully fetched credentials from Vault` and `Vault integration complete!`. The log ends with a line containing `Server startup in`.

<div align="center">
<figure>
<img src="../_assets/images/con-05-server-log.png" alt="Terminal: the server's log, filtered: the Copying lines, then the Pentaho Vault Integration block with Vault is ready and unsealed, Successfully authenticated with Vault, Successfully fetched credentials from Vault and Vault integration complete!, and at the end Server startup in" width="800">
<figcaption>Vault first, then Tomcat</figcaption>
</figure>
</div>

3. Read the log of the one-off Vault job:

   ```bash
   podman logs pentaho-vault-init
   ```

> **Success:** Checkpoint: the log ends with `Vault Initialization Complete!`, with the root token, role ID and secret ID shown masked. The log holds every run of the job, and the second, started with the server, also shows `{"errors":["path is already in use at approle/"]}`: AppRole was enabled by the first run, Vault refuses to enable it twice, and the job carries on.

<div align="center">
<figure>
<img src="../_assets/images/con-05-vault-init.png" alt="Terminal: the end of the vault-init job's log: the secret stored, the AppRole pentaho created, and Vault Initialization Complete! with the root token, role ID and secret ID masked" width="800">
<figcaption>The one-off Vault job's log</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### Vault hands the passwords to Tomcat before Tomcat starts
>
> `vault-init` runs each time the server starts: Podman starts every container a service depends on with it, finished one-off jobs included. So the job is written to run again safely. On the first run it initializes Vault with five unseal key shares, three of which unseal it, and saves the keys and the root token to `vault-keys.json` in the `vault_data` volume. It enables the KV version 2 engine at `secret/`, stores the three repository users and their passwords at `secret/data/pentaho/postgresql`, and creates the AppRole `pentaho` with a read-only policy. The AppRole's `role_id` and `secret_id` go to `approle-creds.json`, in the same volume, which the server mounts read-only at `/vault/data`.
>
> In the server, `docker-entrypoint.sh` runs `extra-entrypoint.sh` from `softwareOverride/4_others`. It signs in with the AppRole, reads the secret, and rewrites the `password` of the `hibuser`, `pentaho_user` and `jcr_user` resources in `context.xml`, all before `start-pentaho.sh` runs.
>
> **Why it matters:** the passwords Tomcat uses come from Vault at every start, so `scripts/rotate-secrets.sh` can change them without a rebuild. The keys file next to the data is a lab shortcut: `vault-init.sh` itself warns that in production you distribute the keys and delete the file.

4. List the containers and their state:

   ```bash
   podman ps -a --format "{{.Names}}  {{.Status}}"
   ```

> **Success:** Checkpoint: `pentaho-vault`, `pentaho-postgres` and `pentaho-server` are `Up` and, once their health checks pass, `(healthy)`. `pentaho-vault-init` has `Exited (0)`.

<div align="center">
<figure>
<img src="../_assets/images/con-05-ps.png" alt="Terminal: podman ps -a lists pentaho-vault, pentaho-postgres and pentaho-server Up and healthy, and pentaho-vault-init Exited (0)" width="800">
<figcaption>Three services up, the Vault job finished</figcaption>
</figure>
</div>

### 3. Check the Repository

> **Note:**
>
> #### Check the Repository
>
> The repository is three databases and two schemas, created by the five scripts in `db_init_postgres/`. Query them inside the PostgreSQL container, where `psql` is installed.

1. List the databases:

   ```bash
   podman exec -e PGPASSWORD=password pentaho-postgres psql -U postgres -c "\l"
   ```

> **Success:** Checkpoint: 6 rows. Besides `postgres`, `template0` and `template1`, the three repository databases and their owners:
>
> | Database     | Owner          | Holds                            |
> | ------------ | -------------- | -------------------------------- |
> | `hibernate`  | `hibuser`      | Platform metadata, logging, mart |
> | `jackrabbit` | `jcr_user`     | The JCR content repository       |
> | `quartz`     | `pentaho_user` | The scheduler's job store        |

<div align="center">
<figure>
<img src="../_assets/images/con-05-databases.png" alt="Terminal: psql \l in the PostgreSQL container lists six databases: hibernate owned by hibuser, jackrabbit owned by jcr_user, quartz owned by pentaho_user, and postgres, template0 and template1" width="800">
<figcaption>The three repository databases and their owners</figcaption>
</figure>
</div>

2. List the scheduler's tables:

   ```bash
   podman exec -e PGPASSWORD=password pentaho-postgres psql -U pentaho_user -d quartz -c "\dt"
   ```

> **Success:** Checkpoint: 11 rows, all owned by `pentaho_user`, from `qrtz6_blob_triggers` to `qrtz6_triggers`.

<div align="center">
<figure>
<img src="../_assets/images/con-05-quartz.png" alt="Terminal: psql \dt in the quartz database lists 11 tables owned by pentaho_user, from qrtz6_blob_triggers to qrtz6_triggers" width="800">
<figcaption>The scheduler's tables</figcaption>
</figure>
</div>

3. List the schemas of `hibernate`:

   ```bash
   podman exec -e PGPASSWORD=password pentaho-postgres psql -U hibuser -d hibernate -c "\dn"
   ```

> **Success:** Checkpoint: 3 rows: `pentaho_dilogs` and `pentaho_operations_mart`, owned by `hibuser`, and `public`.

<div align="center">
<figure>
<img src="../_assets/images/con-05-schemas.png" alt="Terminal: psql \dn in the hibernate database lists pentaho_dilogs and pentaho_operations_mart owned by hibuser, and public" width="800">
<figcaption>The two schemas in hibernate</figcaption>
</figure>
</div>

4. Find where PostgreSQL ran the scripts:

   ```bash
   podman logs pentaho-postgres 2>&1 | grep -E "running /docker-entrypoint-initdb.d/|init process complete"
   ```

> **Success:** Checkpoint: one `running /docker-entrypoint-initdb.d/` line per script, `1_create_jcr_postgresql.sql` to `5_pentaho_mart_postgresql.sql`, and `PostgreSQL init process complete; ready for start up.`

<div align="center">
<figure>
<img src="../_assets/images/con-05-initdb.png" alt="Terminal: grep finds a running /docker-entrypoint-initdb.d line for each of the five scripts, then PostgreSQL init process complete; ready for start up." width="800">
<figcaption>The scripts ran once, on the empty volume</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### The SQL ran once, on an empty volume
>
> The `postgres:15` image runs the files in `/docker-entrypoint-initdb.d`, here the project's `db_init_postgres` folder, in name order, and only when its data directory is empty. The scripts connect as `postgres` to create the three users and databases, then reconnect as `pentaho_user` and `hibuser` to create the Quartz tables and the two schemas in `hibernate`. The image's start script gives those reconnects the superuser's password, from `secrets/postgres_password.txt`, which is why it has to equal the users' password, `password`.
>
> On every later start, the data directory in the `pentaho_postgres_data` volume already holds a database, and the image skips the folder.
>
> **Why it matters:** `podman compose down` keeps the repository; `podman compose down -v` deletes the volume, and the next start builds the repository from scratch. The first and third scripts begin with `drop database if exists`, so running them by hand against a live repository erases it.

5. See who owns the server's configuration folders, on the host and in the container:

   ```bash
   ls -ldn config/.kettle config/.pentaho
   podman exec pentaho-server ls -ld /home/pentaho/.kettle /home/pentaho/.pentaho
   ```

> **Success:** Checkpoint: on the host, both `config` folders belong to a number such as `104999`; in the container, to `pentaho`.

<div align="center">
<figure>
<img src="../_assets/images/con-05-owners.png" alt="Terminal: on the host, ls -ldn shows config/.kettle and config/.pentaho owned by the number 104999; in the container, ls -ld shows /home/pentaho/.kettle and /home/pentaho/.pentaho owned by pentaho" width="800">
<figcaption>One folder, two owners: the host's ID and the container's user</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### Rootless Podman runs the container in your own range of user IDs
>
> Rootless Podman maps `root` in the container to you, and the container's other users to the subordinate IDs `/etc/subuid` gives you, usually from 100000. The server runs as `pentaho`, UID 5000, which is 100000 + 4999 = 104999 on the host. A folder you create belongs to you, so inside the container it would belong to `root`, and the server could not write to it. The `:U` at the end of the two `config` mounts in `compose.yaml` makes Podman hand each folder to the container's user at every start.
>
> **Why it matters:** the server keeps its license and its own settings in `~/.pentaho`. Without `:U`, a license added in the console could not be saved. To read or edit those files on the host, go through the same mapping: `podman unshare cat config/.kettle/kettle.properties`.

6. Open `http://localhost:8090/pentaho` in a browser and sign in as `admin` with the password `password`.

> **Success:** Checkpoint: after you sign in, the console opens on **Licenses**, as in the image workshop, until you add a license with **+**.

<div align="center">
<figure>
<img src="../_assets/images/con-05-signed-in.png" alt="The Pentaho User Console at localhost:8090 after admin signs in: the Licenses page with Missing or expired license and an empty license table" width="800">
<figcaption>Signed in to the Compose stack's server</figcaption>
</figure>
</div>

### 4. Stop and Start

> **Note:**
>
> #### Stop and Start
>
> `down` removes the containers and the network but keeps the named volumes, so the next `up` starts from the same repository and the same Vault.

1. Stop the stack and list the volumes:

   ```bash
   podman compose down
   podman volume ls --format "{{.Name}}"
   ```

> **Success:** Checkpoint: `podman compose down` removed all four containers, and the volume list still has four names ending `_vault_data`, `_pentaho_postgres_data`, `_pentaho_solutions` and `_pentaho_data`.

<div align="center">
<figure>
<img src="../_assets/images/con-05-down.png" alt="Terminal: podman compose down removes the containers, with the warning that SIGTERM failed to stop pentaho-server in 60 seconds; podman volume ls lists the four volumes ending _vault_data, _pentaho_postgres_data, _pentaho_solutions and _pentaho_data, and a few unnamed ones" width="800">
<figcaption>The containers gone, the volumes kept</figcaption>
</figure>
</div>

`down` takes about a minute and warns `StopSignal SIGTERM failed to stop container pentaho-server in 60 seconds, resorting to SIGKILL`: Podman waits the `stop_grace_period` that `compose.yaml` sets, but the image's start script doesn't pass the stop signal on to Tomcat. The volume list also shows a few long hexadecimal names: unnamed volumes that the Vault image declares. `podman volume prune` removes them once no container uses them.

2. Start it again. The image already exists, so nothing is built.

   ```bash
   podman compose up -d
   ```

> **Success:** Checkpoint: `podman compose up -d` starts the four containers again and prints their IDs, with no build.

<div align="center">
<figure>
<img src="../_assets/images/con-05-up.png" alt="Terminal: podman compose up -d prints podman-compose's version lines, then the IDs of the four containers it starts again, with no build" width="800">
<figcaption>The stack started again</figcaption>
</figure>
</div>

3. Check what PostgreSQL and the Vault job did this time:

   ```bash
   podman logs pentaho-postgres 2>&1 | grep "Skipping initialization"
   podman logs pentaho-vault-init | grep ">>>"
   ```

> **Success:** Checkpoint: PostgreSQL logged `PostgreSQL Database directory appears to contain a database; Skipping initialization`. The Vault job logged `>>> Vault already initialized`, then `>>> Unsealing Vault...`: Vault restarts sealed, and the job unseals it with the saved keys. A second run follows, started with the server, and finds `>>> Vault is already unsealed`.

<div align="center">
<figure>
<img src="../_assets/images/con-05-up-again.png" alt="Terminal: podman compose up -d starts the stack again; PostgreSQL logged Skipping initialization, and the Vault job's lines show Vault already initialized, Unsealing Vault, and on the second run Vault is already unsealed" width="800">
<figcaption>Started again: nothing to initialize</figcaption>
</figure>
</div>

4. When `podman logs pentaho-server` shows `Server startup in` again, sign in at `http://localhost:8090/pentaho` as `admin`.

> **Success:** Checkpoint: `admin` signs in again: the users are in the repository, which survived `down` and `up`.

<div align="center">
<figure>
<img src="../_assets/images/con-05-signed-in-again.png" alt="The Pentaho User Console at localhost:8090 after the stack came back: admin signs in and the Licenses page opens, as before the restart" width="800">
<figcaption>admin signs in after down and up</figcaption>
</figure>
</div>

5. Stop the stack before the K3s workshop, to free the host's memory. The volumes stay.

   ```bash
   podman compose down
   ```

<div align="center">
<figure>
<img src="../_assets/images/con-05-final-down.png" alt="Terminal: podman compose down stops the stack before the K3s workshop, and podman ps lists no container" width="800">
<figcaption>The stack stopped, its volumes kept</figcaption>
</figure>
</div>

::::

## Troubleshooting <!-- no-step -->

<details>
<summary>Starting the workshop again: rm says "Permission denied", and cp puts the project inside the old one</summary>

The server's `config` folders belong to the container's `pentaho` user, which rootless Podman maps to a number such as `104999` on the host, so your own `rm -rf` can't delete them. Then `cp -r` copies the project into the folder that is left, as `~/Pentaho-Server-PostgreSQL/Pentaho-Server-PostgreSQL`. Stop the stack, delete the folder through the same mapping, and copy the project again:

```bash
cd ~/Pentaho-Server-PostgreSQL
podman compose down -v
cd ~
podman unshare rm -rf ~/Pentaho-Server-PostgreSQL
```

`down -v` also deletes the volumes, so the next deployment builds the repository and Vault from scratch.

</details>

<details>
<summary>"/usr/bin/env: 'bash\r': No such file or directory"</summary>

The scripts reached your lab machine with Windows line endings, from a copy of the course made before it pinned them to LF. Convert them and run the script again:

```bash
cd ~/Pentaho-Server-PostgreSQL
sed -i 's/\r$//' deploy.sh scripts/*.sh image/entrypoint/*.sh .env.template
```

</details>

<details>
<summary>deploy.sh stops at "PostgreSQL failed to become healthy"</summary>

Read the database's log: `podman compose logs postgres`. An error during the scripts, such as a failed `\connect quartz pentaho_user`, means `secrets/postgres_password.txt` doesn't hold `password`. Correct it, delete the half-built repository with `podman compose down -v`, and run `./deploy.sh` again.

</details>

<details>
<summary>pentaho-server restarts, and its log stops at a Vault line</summary>

If the log ends at `Vault integration skipped` or `Continuing with default credentials`, `extra-entrypoint.sh` ended the start script before Tomcat ran. Check the Vault job: `podman logs pentaho-vault-init` must end with `Vault Initialization Complete!`. Then restart the server: `podman restart pentaho-server`.

</details>

<details>
<summary>A port is already in use</summary>

Find what holds it, for example `ss -tuln | grep 5432`. Stop it, or change `POSTGRES_PORT` or `PENTAHO_HTTP_PORT` in `.env` and deploy again.

</details>

<details>
<summary>The repository databases are missing</summary>

`\l` doesn't list `hibernate`, `jackrabbit` and `quartz` when the volume held a database before the scripts could run. Delete it and deploy again: `podman compose down -v`, then `./deploy.sh`. This deletes everything in the repository.

</details>

## Lab Files

Click a file to download.

The deployment, its configuration template and its script:

[compose.yaml](./files/Pentaho-Server-PostgreSQL/compose.yaml)

[.env.template](./files/Pentaho-Server-PostgreSQL/.env.template)

[deploy.sh](./files/Pentaho-Server-PostgreSQL/deploy.sh)

[Makefile](./files/Pentaho-Server-PostgreSQL/Makefile)

The image the project builds:

[Containerfile](./files/Pentaho-Server-PostgreSQL/image/Containerfile)

[docker-entrypoint.sh](./files/Pentaho-Server-PostgreSQL/image/entrypoint/docker-entrypoint.sh)

Vault: the one-off job, the script the server runs before Tomcat, and the server configuration:

[vault-init.sh](./files/Pentaho-Server-PostgreSQL/scripts/vault-init.sh)

[extra-entrypoint.sh](./files/Pentaho-Server-PostgreSQL/softwareOverride/4_others/extra-entrypoint.sh)

[vault.hcl](./files/Pentaho-Server-PostgreSQL/vault/config/vault.hcl)

The repository scripts, in the order PostgreSQL runs them:

[1_create_jcr_postgresql.sql](./files/Pentaho-Server-PostgreSQL/db_init_postgres/1_create_jcr_postgresql.sql)

[2_create_quartz_postgresql.sql](./files/Pentaho-Server-PostgreSQL/db_init_postgres/2_create_quartz_postgresql.sql)

[3_create_repository_postgresql.sql](./files/Pentaho-Server-PostgreSQL/db_init_postgres/3_create_repository_postgresql.sql)

[4_pentaho_logging_postgresql.sql](./files/Pentaho-Server-PostgreSQL/db_init_postgres/4_pentaho_logging_postgresql.sql)

[5_pentaho_mart_postgresql.sql](./files/Pentaho-Server-PostgreSQL/db_init_postgres/5_pentaho_mart_postgresql.sql)

The PostgreSQL server settings and access rules:

[custom.conf](./files/Pentaho-Server-PostgreSQL/postgres-config/custom.conf)

[pg_hba.conf](./files/Pentaho-Server-PostgreSQL/postgres-config/pg_hba.conf)

The repository connections the server uses, pointing at the host `repository`:

[context.xml](./files/Pentaho-Server-PostgreSQL/softwareOverride/2_repository/tomcat/webapps/pentaho/META-INF/context.xml)

The project's own documentation:

[README.md](./files/Pentaho-Server-PostgreSQL/README.md)

[ARCHITECTURE.md](./files/Pentaho-Server-PostgreSQL/ARCHITECTURE.md)

[CONFIGURATION.md](./files/Pentaho-Server-PostgreSQL/CONFIGURATION.md)

[TROUBLESHOOTING.md](./files/Pentaho-Server-PostgreSQL/TROUBLESHOOTING.md)

### Solution <!-- no-step -->

The `Pentaho-Server-PostgreSQL` project is the finished deployment: with the archive staged and the secret file created, `deploy.sh` produces the stack this workshop describes.
