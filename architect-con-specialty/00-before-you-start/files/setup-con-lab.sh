#!/usr/bin/env bash
# setup-con-lab.sh - prepares the lab for the course
# "Solution Architect - Containers Specialty".
# Run it once, with sudo from your own account, on the course's Ubuntu 24.04
# machine; a prepared lab VM has already had it run:
#
#   sudo bash setup-con-lab.sh
#
# It installs what the workshops use, on this machine:
#   * Podman and podman-compose, from Ubuntu's own packages, rootless for
#     your account (it checks your subordinate user IDs);
#   * K3s, a single-node Kubernetes, from get.k3s.io, with your own copy of
#     its configuration in ~/.kube/config and KUBECONFIG set in ~/.bashrc;
#   * Helm 3, from the Helm project's get-helm-3 script;
#   * the container images the workshops pull, fetched now so the workshops
#     do not wait for them: debian:trixie-slim (the image build), postgres:15
#     and hashicorp/vault:1.15 (Compose) in your Podman, and postgres:15 and
#     busybox:1.36 (K3s and Helm) in K3s's containerd.
# It checks that the licensed archive pentaho-server-ee-11.0.0.3-312.zip is
# in ARCHIVE_DIR, by default the Downloads folder of the user who runs sudo:
# the image build stages it. The script never downloads it.
#
# Running it again changes nothing that is already in place.
set -euo pipefail

ARCHIVE=pentaho-server-ee-11.0.0.3-312.zip
PODMAN_IMAGES="docker.io/library/debian:trixie-slim docker.io/library/postgres:15 docker.io/hashicorp/vault:1.15"
K3S_IMAGES="docker.io/library/postgres:15 docker.io/library/busybox:1.36"

[ "$(id -u)" -eq 0 ] || { echo "Run this with sudo: sudo bash $0" >&2; exit 1; }
step() { printf '\n== %s\n' "$*"; }
LAB_USER=${SUDO_USER:-}
[ -n "$LAB_USER" ] && [ "$LAB_USER" != root ] || { echo "Run this with sudo from your own account, not as root." >&2; exit 1; }
LAB_HOME=$(getent passwd "$LAB_USER" | cut -d: -f6)
LAB_UID=$(id -u "$LAB_USER")
LAB_GID=$(id -g "$LAB_USER")
ARCHIVE_DIR=${ARCHIVE_DIR:-$LAB_HOME/Downloads}
# Commands as the lab user, with a login environment, so rootless Podman
# finds its runtime directory.
as_user() { sudo -u "$LAB_USER" -H env XDG_RUNTIME_DIR="/run/user/$LAB_UID" "$@"; }
export DEBIAN_FRONTEND=noninteractive
APT="apt-get -o DPkg::Lock::Timeout=600 -qq"

step "Packages: Podman, podman-compose, curl, unzip, jq"
$APT update
$APT install -y podman podman-compose curl unzip jq uidmap >/dev/null
podman --version

step "Rootless Podman for $LAB_USER"
if ! grep -q "^$LAB_USER:" /etc/subuid || ! grep -q "^$LAB_USER:" /etc/subgid; then
    usermod --add-subuids 100000-165535 --add-subgids 100000-165535 "$LAB_USER"
    echo "added subordinate IDs 100000-165535"
fi
# A user session gives rootless Podman its runtime directory; lingering keeps
# it there when the user has no session open (an ssh command, this script).
loginctl enable-linger "$LAB_USER"
for _ in $(seq 1 20); do [ -d "/run/user/$LAB_UID" ] && break; sleep 1; done
as_user podman system migrate >/dev/null 2>&1 || true
echo "rootless: $(as_user podman info --format '{{.Host.Security.Rootless}}')"

step "K3s"
if command -v k3s >/dev/null 2>&1; then
    echo "already installed: $(k3s --version | head -1)"
else
    curl -sfL https://get.k3s.io | sh - 2>&1 | tail -n 3
fi
for _ in $(seq 1 60); do
    k3s kubectl get nodes 2>/dev/null | grep -q ' Ready ' && break
    sleep 2
done
k3s kubectl get nodes

step "kubectl for $LAB_USER: ~/.kube/config"
install -d -o "$LAB_UID" -g "$LAB_GID" -m 700 "$LAB_HOME/.kube"
install -o "$LAB_UID" -g "$LAB_GID" -m 600 /etc/rancher/k3s/k3s.yaml "$LAB_HOME/.kube/config"
grep -q '^export KUBECONFIG=' "$LAB_HOME/.bashrc" 2>/dev/null \
    || echo 'export KUBECONFIG=~/.kube/config' >> "$LAB_HOME/.bashrc"
as_user env KUBECONFIG="$LAB_HOME/.kube/config" kubectl get nodes --no-headers

step "Helm 3"
if command -v helm >/dev/null 2>&1; then
    echo "already installed"
else
    curl -fsSL https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash 2>&1 | tail -n 1
fi
helm version --short

step "Images for the workshops"
for img in $PODMAN_IMAGES; do
    as_user podman image exists "$img" || as_user podman pull -q "$img" >/dev/null
    echo "podman:  $img"
done
for img in $K3S_IMAGES; do
    k3s ctr images ls -q | grep -qx "$img" || k3s ctr images pull "$img" >/dev/null
    echo "k3s:     $img"
done

step "The Pentaho Server archive"
if [ -f "$ARCHIVE_DIR/$ARCHIVE" ]; then
    ARCHIVE_STATE="$ARCHIVE_DIR/$ARCHIVE ($(du -h "$ARCHIVE_DIR/$ARCHIVE" | cut -f1))"
else
    ARCHIVE_STATE="MISSING: download $ARCHIVE from the Support Portal into $ARCHIVE_DIR"
fi
echo "$ARCHIVE_STATE"

step "The lab is ready."
cat <<EOF
  Podman          $(podman --version | cut -d' ' -f3), rootless for $LAB_USER; $(podman-compose version 2>/dev/null | tail -1)
  K3s             $(k3s --version | head -1 | cut -d' ' -f3), node $(k3s kubectl get nodes --no-headers | awk '{print $1, $2}')
  kubectl         $LAB_HOME/.kube/config (open a new terminal, or: export KUBECONFIG=~/.kube/config)
  Helm            $(helm version --short)
  Archive         $ARCHIVE_STATE
EOF
