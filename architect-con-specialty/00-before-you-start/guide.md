# Before You Start

> **Note:**
>
> #### Get Ready — Before You Start
>
> Welcome! This page shows you how to work with this guide and checks your lab machine for the workshops: Podman for the image and Compose workshops, K3s and Helm for the Kubernetes ones, and the licensed Pentaho Server archive the image build needs. Doing it now means no workshop stops for setup.
>
> **What you'll do:**
>
> * Learn how the guide works: steps, copy buttons, the assistant
> * Meet the lab: one Ubuntu machine with Podman, K3s and Helm
> * Set up the lab with one script, then check it with the live panel
>
> **Prerequisites:** the Linux command line (`bash`, `sudo`, a text editor), and what a container image and a container are
>
> **Estimated time:** 15 minutes

## Meet your lab guide

This panel stays beside your tools for the whole workshop:

- **Float or dock** — drag the title bar to move the window anywhere
  (any monitor), or use the dock button to pin it to the right edge of
  the screen so maximized apps make room for it.
- **The sidebar** lists every section and lab. A <span data-icon="video"></span> badge means the lab
  includes a video; the `~15 min` tag is a time estimate.
- Use the **font-size** and **reading-mode** controls in the toolbar if
  you're on a small screen.

## Track your progress

Each workshop's steps sit in a numbered row at the top of the lab, one
dot per step. Work through them in order: the button at the end of a
step names the next one, and moving on puts a check mark on the step
you leave. Your
progress is saved on this machine and survives restarts, so you can
pick up exactly where you left off. (This page has no steps: tracking
starts in the first workshop.)

## Copy code with one click

Every code block has a **copy button** — hover over the block and select
the button, then paste into your terminal. Try it:

```bash
podman --version
```

## The lab: one Ubuntu machine

The workshops run on your lab machine, an **Ubuntu 24.04 LTS** machine
with this guide on it. You work in a terminal there: open one with
`Ctrl+Alt+T`. Every workshop copies its project from the guide to your
home folder with `cp`, then works on it there.

The machine has what the workshops use:

* **Podman**, with `podman-compose`, rootless: containers run as your own user, with no daemon. The image build and the Compose workshop use it.
* **K3s**, a single-node Kubernetes, with `kubectl` set up for your user. The K3s and Helm workshops deploy to it.
* **Helm 3**, for the Helm workshop.
* **The Pentaho Server archive**, `pentaho-server-ee-11.0.0.3-312.zip`, in `~/Downloads`: the image build stages it.

<div align="center">
<figure>
<img src="../_assets/images/con-lab-machine.png" alt="The lab machine: an Ubuntu 24.04 machine with this guide, a terminal, a browser and the archive in Downloads; rootless Podman with its image store and podman-compose; K3s with containerd, kubectl and Helm; the image crosses from Podman to containerd through podman save piped into sudo k3s ctr images import; setup-con-lab.sh installs and checks all of it once" width="800">
<figcaption>One machine, two container runtimes</figcaption>
</figure>
</div>

Read the diagram from the top: you work in the terminal, and the
commands you run there drive two separate runtimes. Podman, as your own
user, builds the image and runs the Compose stack. K3s keeps its own
image store, containerd, so the K3s workshop copies the image across
before it deploys.

## Set up the lab

A prepared lab VM has all of it already; skip to **Check your lab**.

On your own Ubuntu 24.04 machine, with 16 GB of memory, 4 cores and
40 GB of free disk, run the course's setup script once. First download
`pentaho-server-ee-11.0.0.3-312.zip` from the Pentaho Support Portal
into your **Downloads** folder. Save
[setup-con-lab.sh](./files/setup-con-lab.sh) from **Lab Files**, then,
from the folder you saved it in:

```bash
# Install Podman, K3s and Helm, and pull the workshop images. Takes 2 to 5 minutes.
sudo bash setup-con-lab.sh
```

> **Success:** Checkpoint: the script ends with `The lab is ready.` and a line each for Podman, podman-compose, K3s, kubectl, Helm and the archive.

<div align="center">
<figure>
<img src="../_assets/images/con-00-setup.png" alt="Terminal: the end of setup-con-lab.sh: the images it pulled into Podman and into K3s, the archive in Downloads, then The lab is ready. with the Podman, podman-compose, K3s, kubectl, Helm and archive lines" width="800">
<figcaption>The setup script's summary</figcaption>
</figure>
</div>

Running it again is safe: it changes only what is missing. Then open a
new terminal, so that it reads the `KUBECONFIG` line the script added
to `~/.bashrc`.

> **Under the hood:**
>
> #### What the setup script prepares
>
> * **Podman and `podman-compose`** from Ubuntu's own packages. Rootless Podman maps the container's users to a range of subordinate user IDs; the script checks that your account has one in `/etc/subuid`, and turns on *lingering* for it, so your containers keep a runtime directory when no session is open.
> * **K3s** from `get.k3s.io`, as a `systemd` service that starts at every boot. Its `kubectl` reads `/etc/rancher/k3s/k3s.yaml`, which only `root` can open, so the script gives you your own copy in `~/.kube/config` and sets `KUBECONFIG` in `~/.bashrc`. Helm reads the same variable.
> * **Helm 3** from the Helm project's `get-helm-3` script, in `/usr/local/bin`.
> * **The images the workshops pull**: `debian:trixie-slim`, `postgres:15` and `hashicorp/vault:1.15` into your Podman, and `postgres:15` and `busybox:1.36` into K3s's own container runtime, containerd. K3s doesn't use Podman's images: the K3s workshop copies the Pentaho image across itself.
>
> **Why it matters:** two container runtimes run side by side on this machine, each with its own images. Knowing which one a command talks to, `podman` or `kubectl`, is half of the troubleshooting in this course.

Podman on Ubuntu searches no registry for a short image name:
`postgres:15` fails with `short-name ... did not resolve`. Every image in
this course is written in full, such as `docker.io/library/postgres:15`.

## Check your lab

This panel checks your lab machine live: Podman, K3s, `kubectl`, Helm,
the workshop images and the archive.

* **<span class="pcm-c-ok">Green</span>** — the check passed.
* **<span class="pcm-c-warn">Amber</span>** — usable, but worth a look; K3s that is still starting is amber too, and rechecked.
* **<span class="pcm-c-danger">Red</span>** — it will block a workshop; the row tells you the fix.

<div data-env-check="ubuntu-server"></div>

> **Success:** Checkpoint: no red rows.

### Check by hand <!-- no-step -->

The same in a terminal:

```bash
podman --version
podman info --format '{{.Host.Security.Rootless}}'
kubectl get nodes
helm version --short
ls -lh ~/Downloads/pentaho-server-ee-11.0.0.3-312.zip
```

> **Success:** Checkpoint: `podman version 4.9.3`, `true`, one node `Ready`, a Helm version beginning `v3.`, and the archive at `1.1G`.

<div align="center">
<figure>
<img src="../_assets/images/con-00-by-hand.png" alt="Terminal: podman version 4.9.3, rootless true, kubectl get nodes lists one node Ready with its K3s version, helm version v3, and the archive pentaho-server-ee-11.0.0.3-312.zip at 1.1G in Downloads" width="800">
<figcaption>The lab machine, checked by hand</figcaption>
</figure>
</div>

## Where the files go

Each workshop copies its project to your home folder and works there:

```text
~
├── Downloads
│   └── pentaho-server-ee-11.0.0.3-312.zip     the archive, from the Support Portal
├── pentaho-image                  Build the Pentaho Image: build.sh, Containerfile, test-compose.yml
│   ├── stagedArtifacts            the archive, staged for the build
│   └── db_init_postgres           the repository scripts the smoke test runs
├── Pentaho-Server-PostgreSQL      Pentaho Server + PostgreSQL: compose.yaml, deploy.sh, Vault
├── Pentaho-K3s-PostgreSQL         Deploy to K3s: deploy.sh, destroy.sh, manifests/
├── helm-chart                     Install via Helm: the pentaho chart
└── capstone                       the Capstone Project: your secrets file
    └── handover                   what you hand the client
```

Each project is also the workshop's solution: run as the workshop says,
it produces what the workshop describes.

## Ports at a glance

| Service                        | Address                         | Notes                                              |
| ------------------------------ | ------------------------------- | -------------------------------------------------- |
| Pentaho Server, smoke test     | `http://localhost:8080/pentaho` | `admin` / `password`                               |
| Pentaho Server, Compose        | `http://localhost:8090/pentaho` | `admin` / `password`                               |
| PostgreSQL                     | `localhost:5432`                | The image smoke test and the Compose stack, one at a time |
| HashiCorp Vault                | `http://localhost:8200`         | The Compose stack                                  |
| K3s API                        | `6443`                          | `kubectl` and Helm talk to this                    |
| Traefik ingress                | ports 80 and 443 of the lab machine | The K3s and Helm workshops                         |
| Ollama — the Chat tab          | `127.0.0.1:11434`               | The guide's assistant                              |

## Ask the AI assistant

The **Chat** tab in the bottom panel answers questions about Pentaho,
grounded in the official docs — ask it anything from "what does this
probe do?" to "why won't my pod start?". It runs on a local model, so it
works even when the machine is offline.

## How this course is organized

Each section starts with an **overview page** (<span data-icon="page"></span> — background reading,
no checkboxes) followed by **hands-on workshops** (<span data-icon="workshop"></span> — tracked steps).
The first workshop builds the Pentaho Server image; the later ones run
the same server with Podman Compose, then on K3s, then from a Helm chart.
The **Capstone Project** at the end puts it all together for a client,
and its checks decide your course accreditation. Head to the first
section whenever you're ready.

## The exam

When you have worked through the sections, the **Exam** in the sidebar
checks what you have picked up: 30 questions drawn from a pool of 35,
on the image, Compose, K3s and Helm. It is
open-book — take your time, browse any section to refresh your memory,
or ask the assistant. Your answers are saved as you go, so leaving the
page to look something up is fine, and the explanations show afterward
so you can learn from anything you missed. The pass mark is **80%**.
Your course accreditation needs both: a passed exam, and the capstone's
checks all green.

## Troubleshooting <!-- no-step -->

<details>

<summary>"/usr/bin/env: 'bash\r': No such file or directory"</summary>

A script reached your lab machine with Windows line endings, from a copy of the
course made before it pinned them to LF. Each workshop's troubleshooting
gives the `sed -i 's/\r$//'` line for its own scripts.

</details>

<details>

<summary>kubectl says "open /etc/rancher/k3s/k3s.yaml: permission denied"</summary>

`KUBECONFIG` isn't set in this terminal. Set it, and check that
`~/.bashrc` sets it for new terminals:

```bash
export KUBECONFIG=~/.kube/config
grep KUBECONFIG ~/.bashrc
```

</details>

<details>

<summary>The Pentaho Server is killed, or the machine runs out of memory</summary>

Check what is free with `free -g`. Each workshop stops its stack before
the next one starts: if an earlier one still runs, stop it. `podman ps`
lists the Compose and smoke-test containers, and `kubectl get pods -A` lists
what runs in K3s.

</details>

<details>

<summary>kubectl get nodes says "connection refused", or the node is NotReady</summary>

K3s is not running yet, or not at all. It starts at boot and takes a
minute; check it, and start it if it is stopped:

```bash
systemctl status k3s --no-pager | head -5
sudo systemctl start k3s
```

</details>

<details>

<summary>podman: "cannot find UID/GID for user"</summary>

Rootless Podman needs a range of subordinate user IDs for your user.
Ubuntu adds one when it creates a user; for an older account, add it:

```bash
sudo usermod --add-subuids 100000-165535 --add-subgids 100000-165535 $USER
podman system migrate
```

</details>

## Lab Files

The lab setup script, for your own Ubuntu 24.04 machine:

[setup-con-lab.sh](./files/setup-con-lab.sh)

---

> **Tip:** You can revisit this lab any time from the sidebar.
