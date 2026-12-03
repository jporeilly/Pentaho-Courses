# Capstone: Pentaho on K3s for a Client

> **Capstone Project — bring it all together.**

You're the Pentaho consultant at Larkfield Retail, a chain of garden centers moving its reporting onto Kubernetes. Larkfield's platform team runs K3s and wants the Pentaho Server as one Helm release they can upgrade and roll back. They want their own image, so they can see in the cluster which build is running, and their security team has one rule: no password goes into a file anyone hands over.

This capstone uses every module of the course: the image build, the softwareOverride layers, K3s's own image store and Helm. The Compose stack isn't part of Larkfield's estate.

> **Objectives:**
>
> - Build Larkfield's own Pentaho Server image, with a layer of their own on top of the shipped configuration.
> - Run it on K3s as one Helm release, `larkfield`, in a namespace of its own, sized and with its secret kept apart from its settings.
> - Hand over the settings, the release's status and a runbook Larkfield's operations team can follow.
> - Produce something portfolio-worthy ("I built this for my Specialty course accreditation").
>
> **Estimated time:** 90-120 minutes, about 20 of them waiting for the build and the server.

---

## Inputs

You start from the lab machine as [Install via Helm](../09-helm-install/guide.md) left it: K3s running with no Pentaho release, the image-build project in `~/pentaho-image`, with the K3s configuration baked in, and the chart in `~/helm-chart`. One file comes with the capstone:

| File | What it is | Where you use it |
| ---- | ---------- | ---------------- |
| [runbook-template.md](./files/runbook-template.md) | The headings of the runbook Larkfield's operations team expects | Stage 6 |

Larkfield's requirements:

| Requirement | Larkfield's value |
| ----------- | ----------------- |
| Their layer | A page at `/larkfield/` that names Larkfield Retail, from a softwareOverride folder `5_larkfield` |
| Image | `localhost/larkfield/pentaho-server`, tag `11.0.0.3-312` |
| Release | `larkfield`, from the course's `pentaho` chart |
| Namespace | `larkfield` |
| Server memory limit | `7Gi`, with the JVM's maximum heap at `5120m` |
| PostgreSQL superuser password | Their own, not the chart's default, in a values file of its own that is never handed over |
| Access | `http://localhost/pentaho/Login` and `http://localhost/larkfield/` through the release's ingress on port 80, with no port-forward |

The picture shows what you are building, from the layer to the hand-over.

<div align="center">
<figure>
<img src="../_assets/images/capstone-larkfield.png" alt="Larkfield's layer, softwareOverride/5_larkfield, is built with ./build.sh into the image larkfield/pentaho-server, tag 11.0.0.3-312 from .env, which is imported into K3s's containerd; helm install larkfield reads values-larkfield.yaml (namespace, image, the 7Gi limit) and secrets-larkfield.yaml (the superuser password, kept back); the release runs postgres and pentaho-server in the namespace larkfield, reached through the Traefik ingress on port 80 at /pentaho/Login and /larkfield/, and keeps its revisions in the namespace default; ~/capstone/handover holds values-larkfield.yaml, helm-status.txt and runbook.md, with no password" width="800">
<figcaption>Larkfield Retail: one layer, one image, one release</figcaption>
</figure>
</div>

Read it from the top: everything Larkfield asks for is a setting in one of two places, the image or the release. The image carries what must be the same everywhere it runs, the layer; the release carries what this cluster decides, the namespace, the size and the secret.

## Required behavior

Each stage names the workshop that taught it. The steps are yours to choose: the brief says what done looks like, not how to get there.

### 1. Larkfield's layer *(Build the Pentaho Image)*

Add a softwareOverride folder `5_larkfield` to `~/pentaho-image` that puts a page, `index.html`, at `/larkfield/` on the server. The page must name Larkfield Retail; the rest of its content is yours.

**Done when** `~/pentaho-image/softwareOverride/5_larkfield/tomcat/webapps/larkfield/index.html` exists, beside the shipped `2_repository` and `4_others`:

```bash
ls ~/pentaho-image/softwareOverride
ls -l ~/pentaho-image/softwareOverride/5_larkfield/tomcat/webapps/larkfield/index.html
```

### 2. Larkfield's image *(Build the Pentaho Image)*

Build the image under Larkfield's name, from the same project, without changing anything but its tag.

**Done when** `podman images localhost/larkfield/pentaho-server` lists the tag `11.0.0.3-312`, and `podman images localhost/pentaho/pentaho-server` still lists the workshops' image:

```bash
podman images localhost/larkfield/pentaho-server
podman images localhost/pentaho/pentaho-server
```

### 3. Into K3s *(Deploy to K3s)*

**Done when** Larkfield's image is listed in K3s's own store:

```bash
sudo k3s ctr images ls -q | grep larkfield
```

### 4. Larkfield's release *(Install via Helm)*

Write Larkfield's settings in `~/capstone/handover/values-larkfield.yaml`, and the superuser password in `~/capstone/secrets-larkfield.yaml`, outside the hand-over: `mkdir -p ~/capstone/handover` makes both folders. Install the release `larkfield` from the chart folder, `~/helm-chart/pentaho`, with both files.

**Done when** `helm list` shows `larkfield` as `deployed`, `kubectl get pods -n larkfield` shows `postgres` and `pentaho-server` both `1/1`, and the server container's memory limit reads `7Gi`:

```bash
helm list
kubectl get pods -n larkfield
kubectl get deployment pentaho-server -n larkfield -o jsonpath='{.spec.template.spec.containers[0].resources.limits.memory}'; echo
```

### 5. Through the ingress *(Deploy to K3s)*

Larkfield's page must be reachable the same way as the sign-in page, through the release's ingress, with the change in `values-larkfield.yaml`.

**Done when** `http://localhost/pentaho/Login` opens the sign-in page and `http://localhost/larkfield/` opens Larkfield's page, both in the lab machine's browser, with no port-forward running. From a terminal, both print `200`:

```bash
curl -s -o /dev/null -w "%{http_code}\n" http://localhost/pentaho/Login
curl -s -o /dev/null -w "%{http_code}\n" http://localhost/larkfield/
kubectl get ingress -n larkfield
```

### 6. Hand-over *(the whole course)*

Save the release's status, `helm status larkfield`, as `helm-status.txt`, and write `runbook.md` from the template, both in `~/capstone/handover`. See **Deliverables** for the exact list.

**Done when** the hand-over holds the three files, the secrets file outside it is readable by you alone, and a search for your password in the hand-over finds nothing (put your own password in place of `YOUR-PASSWORD`):

```bash
ls -l ~/capstone ~/capstone/handover
head -n 5 ~/capstone/handover/helm-status.txt
grep -rn -F 'YOUR-PASSWORD' ~/capstone/handover || echo "the password is not in the hand-over"
```

---

## Suggested architecture

```text
~/pentaho-image/softwareOverride/
├── 2_repository                   shipped: the repository on the Service postgres
├── 4_others                       shipped
└── 5_larkfield                    yours: copied last, at every start
    └── tomcat/webapps/larkfield/index.html

K3s
├── namespace default              the release's revisions (Secrets)
└── namespace larkfield            postgres, pentaho-server, volume claims, ingress

~/capstone/
├── secrets-larkfield.yaml         the superuser password; never handed over
└── handover/
    ├── values-larkfield.yaml      namespace, image, memory limit and heap
    ├── helm-status.txt            helm status larkfield
    └── runbook.md                 from the template
```

The course's checks read `~/pentaho-image` and `~/capstone/handover`, and ask the two pages through the ingress, before your course accreditation is issued.

---

## Hints for the tricky bits

- **The layer's folder name orders it.** The entrypoint copies each softwareOverride folder over the server in alphabetical order at every start, so `5_larkfield` lands after the two shipped ones. Inside it, the path is the path under `pentaho-server`, as it is in `2_repository`.
- **A new folder under `tomcat/webapps` is a new web application.** Tomcat deploys it at startup under its folder's name, outside Pentaho's own `/pentaho` and its sign-in, so the page needs no login.
- **`build.sh` takes its tag from `.env`.** Setting the tag on the command line isn't enough: `build.sh` reads `.env` after your shell, and its value wins. Read `IMAGE_TAG` there.
- **Podman puts `localhost/` in front of a local build's name.** The chart's `repository` needs the full name, as the K3s workshop found.
- **The chart's namespace is a value.** `kubectl` and `helm template` show where `global.namespace` is used. The release itself stays in `default`, as it did in Install via Helm.
- **Two values files, one release.** `helm install` and `helm upgrade` take `-f` more than once; a later file wins where both set a value. Pass both files every time, or a value you leave out goes back to the chart's default.
- **The heap must fit the limit.** Read `pentaho.jvm` in the chart's `values.yaml`: a heap as large as the limit gets the pod killed, `OOMKilled`, under load.
- **The ingress routes by path.** The chart's second ingress rule has no `host`, so `localhost` on port 80 reaches the release, as the node's address did in Deploy to K3s, but only for the paths it lists. Traefik's own `404 page not found` means no rule matched; Tomcat's 404 page means the request reached the server. `curl` from inside the pod, `kubectl exec -n larkfield deploy/pentaho-server -- curl -s -o /dev/null -w "%{http_code}\n" http://localhost:8080/larkfield/`, tells the two apart.
- **A list in a values file replaces the chart's list whole.** Helm merges maps key by key, but a list such as `ingress.rules` comes from one file only: restate every rule you want to keep.
- **An upgrade replaces only what changed.** A new ingress path changes the Ingress and leaves the server pod running; a new limit or image replaces the pod.
- **The runbook's backup runs inside the pod.** The repository is the `jackrabbit`, `quartz` and `hibernate` databases in the `postgres` pod. `kubectl exec` runs PostgreSQL's own dump tool there, and its output, redirected on your side, lands in a file on the node.
- **Before you hand over, search for the secret itself.** `grep -rn` your password in `~/capstone/handover` must find nothing. The admin sign-in the chart's notes print is the server's shipped default, not your secret.

---

## Lab Files

Copy this to `~/capstone/handover/runbook.md` in stage 6, and fill it in.

[runbook-template.md](./files/runbook-template.md)

The capstone ships no solution: the image, the release and the runbook are yours to build.

---

## Verification checks

> **Warning:** These eight checks decide your course accreditation. The course reads these files on the lab machine and asks these two pages through the ingress, so work in exactly these places:
>
> - `~/pentaho-image/softwareOverride/5_larkfield/tomcat/webapps/larkfield/index.html`, Larkfield's page
> - `~/capstone/handover/values-larkfield.yaml`, with `localhost/larkfield/pentaho-server`, `namespace: larkfield` and `7Gi`
> - `~/capstone/handover/helm-status.txt`, the output of `helm status larkfield`, with `STATUS: deployed`
> - `~/capstone/handover/runbook.md`, with the command that rolls the release back, `helm rollback larkfield`
> - `http://localhost/pentaho/Login` and `http://localhost/larkfield/`, answering through the ingress when the checks run, so leave the release running

A correct build gives these results. Check each one yourself before you ask for your course accreditation: each stage's **Done when** has the commands ready to copy. Then select **Run checks**, below, to run the eight checks on this machine.

| Check | Expected result |
| ----- | --------------- |
| `podman images localhost/larkfield/pentaho-server` | One image, tag `11.0.0.3-312` |
| `sudo k3s ctr images ls -q \| grep larkfield` | `localhost/larkfield/pentaho-server:11.0.0.3-312` |
| `helm list` | `larkfield`, `deployed`, in the namespace `default` |
| `kubectl get pods -n larkfield` | `postgres` and `pentaho-server`, both `1/1` and `Running` |
| `kubectl get deployment pentaho-server -n larkfield -o jsonpath='{.spec.template.spec.containers[0].image}'` | `localhost/larkfield/pentaho-server:11.0.0.3-312` |
| `curl -s -o /dev/null -w "%{http_code}\n" http://localhost/larkfield/` | `200` |
| `curl -s -o /dev/null -w "%{http_code}\n" http://localhost/pentaho/Login` | `200` |
| `grep -rn` with your superuser password, in `~/capstone/handover` | Nothing |

## Deliverables

* [ ] `5_larkfield` in `~/pentaho-image/softwareOverride`, with Larkfield's page at `tomcat/webapps/larkfield/index.html`.
* [ ] The image `localhost/larkfield/pentaho-server:11.0.0.3-312`, in Podman and in K3s.
* [ ] The release `larkfield`, deployed, with its pods in the namespace `larkfield` and a `7Gi` limit.
* [ ] `values-larkfield.yaml` in `~/capstone/handover`, with no password in it.
* [ ] `secrets-larkfield.yaml` in `~/capstone`, outside the hand-over, readable by you alone.
* [ ] `helm-status.txt`: the output of `helm status larkfield`.
* [ ] `runbook.md`: every heading of the template answered, with Larkfield's exact commands.

### Checkpoints along the way <!-- no-step -->

These pictures come from a finished build on the lab machine. They show what done looks like at four of the stages, not how to get there: your page, ages and times will differ.

<div align="center">
<figure>
<img src="../_assets/images/con-10-image.png" alt="Terminal: podman images lists localhost/larkfield/pentaho-server with the tag 11.0.0.3-312, and k3s ctr images ls lists localhost/larkfield/pentaho-server:11.0.0.3-312 in K3s's own store" width="800">
<figcaption>Stages 2 and 3: Larkfield's image, in Podman and in K3s</figcaption>
</figure>
</div>

<div align="center">
<figure>
<img src="../_assets/images/con-10-release.png" alt="Terminal: helm list shows the release larkfield in the namespace default, deployed; kubectl get pods -n larkfield lists postgres and pentaho-server, both 1/1 and Running; the server container's memory limit reads 7Gi" width="800">
<figcaption>Stage 4: the release larkfield, deployed and sized</figcaption>
</figure>
</div>

<div align="center">
<figure>
<img src="../_assets/images/con-10-ingress.png" alt="Terminal: curl through the ingress on port 80 prints 200 for /pentaho/Login and 200 for /larkfield/, and kubectl get ingress -n larkfield lists pentaho-ingress with the class traefik on port 80" width="800">
<figcaption>Stage 5: both pages through the ingress</figcaption>
</figure>
</div>

<div align="center">
<figure>
<img src="../_assets/images/con-10-handover.png" alt="Terminal: ~/capstone holds the handover folder and secrets-larkfield.yaml, readable by its owner alone; the handover folder holds helm-status.txt, runbook.md and values-larkfield.yaml; helm-status.txt begins NAME: larkfield, NAMESPACE: default, STATUS: deployed" width="800">
<figcaption>Stage 6: the hand-over, with the secret kept outside it</figcaption>
</figure>
</div>

---

> **Tip:** Finished? Take the course exam from the sidebar to check what you've learned across the whole course: 30 questions drawn from a pool of 35, with a pass mark of 80%.
