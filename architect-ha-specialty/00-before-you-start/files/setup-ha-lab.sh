#!/usr/bin/env bash
# setup-ha-lab.sh - prepares the lab for the course
# "Solution Architect - High Availability Specialty".
# Run it once, as root, on the course's Ubuntu 24.04 machine; a prepared lab
# VM has already had it run:
#
#   sudo bash setup-ha-lab.sh
#
# The course builds a cluster across eight Ubuntu hosts. This machine plays
# all eight: each host is a Podman container with systemd, sshd and sudo, its
# own name and its own address on the lab network ha-lab, 10.0.1.0/24, the
# installation guide's reference addresses:
#
#   pentaho-node-01  10.0.1.10   pentaho-node-02  10.0.1.11
#   lb-01            10.0.1.20   lb-02            10.0.1.21   (VIP 10.0.1.100)
#   db-01            10.0.1.30
#   carte-master     10.0.1.40   carte-slave-01   10.0.1.41   carte-slave-02  10.0.1.42
#
# The hosts start empty, as a fresh server does: the workshops install Java,
# PostgreSQL, HAProxy, Keepalived and Pentaho on them with apt and the
# archives. Each host has:
#   * the user labuser, with sudo and no password, which you sign in as:
#     `ssh pentaho-node-01` from this machine (this script writes the
#     ssh configuration and the host names into /etc/hosts);
#   * the archive the workshops unpack, read-only in its home folder:
#     pentaho-server-ee-11.0.0.3-312.zip on db-01 and the two Pentaho nodes,
#     pdi-ee-client-11.0.0.3-312.zip on the three Carte hosts;
#   * on the Pentaho nodes and the Carte hosts, this machine's Pentaho
#     license file, read-only as ~/elmLicInfo.plt: the Enterprise scheduler
#     and Carte refuse to run without one. It is the file the Installation
#     course's License Manager step left in ~/.pentaho/.elmLicInfo.plt (or
#     LICENSE_FILE); without it the hosts get none, and the guide says so;
#   * the PostgreSQL project's apt repository (PGDG), for postgresql-17,
#     as the Installation course added it on its server;
#   * apt going through a package cache on this machine (apt-cacher-ng on
#     10.0.1.1:3142), which this script fills with every package the
#     workshops install, so the installs are quick and work offline.
# The hosts share this machine's clock, and start again at every boot
# (podman-restart.service). They are kept, with everything installed on
# them, until you reset one:
#
#   sudo bash setup-ha-lab.sh --reset db-01        # one host, back to empty
#   sudo bash setup-ha-lab.sh --reset all          # every host
#
# Running it again without --reset changes nothing that is already in place.
# The archives are looked for in ARCHIVE_DIR, by default the Downloads folder
# of the user who runs sudo.
set -euo pipefail

PENTAHO_ZIP=pentaho-server-ee-11.0.0.3-312.zip
PDI_ZIP=pdi-ee-client-11.0.0.3-312.zip
HOST_IMAGE=localhost/ha-lab-host:6
NET=ha-lab
SUBNET=10.0.1.0/24
GATEWAY=10.0.1.1
LAB_DIR=/etc/ha-lab
# name address archive
HOSTS="pentaho-node-01 10.0.1.10 $PENTAHO_ZIP
pentaho-node-02 10.0.1.11 $PENTAHO_ZIP
lb-01 10.0.1.20 -
lb-02 10.0.1.21 -
db-01 10.0.1.30 $PENTAHO_ZIP
carte-master 10.0.1.40 $PDI_ZIP
carte-slave-01 10.0.1.41 $PDI_ZIP
carte-slave-02 10.0.1.42 $PDI_ZIP"
VIP=10.0.1.100
# What the workshops install, with apt, on the hosts: the cache is filled with these.
PACKAGES="openjdk-21-jdk unzip postgresql-17 postgresql-client-17 haproxy keepalived"

[ "$(id -u)" -eq 0 ] || { echo "Run this with sudo: sudo bash $0" >&2; exit 1; }
step() { printf '\n== %s\n' "$*"; }
LAB_USER=${SUDO_USER:-}
[ -n "$LAB_USER" ] && [ "$LAB_USER" != root ] || { echo "Run this with sudo from your own account, not as root." >&2; exit 1; }
LAB_HOME=$(getent passwd "$LAB_USER" | cut -d: -f6)
ARCHIVE_DIR=${ARCHIVE_DIR:-$LAB_HOME/Downloads}

RESET=""
if [ "${1:-}" = "--reset" ]; then
    RESET=${2:?--reset needs a host name, or all}
    [ "$RESET" = all ] || grep -q "^$RESET " <<<"$HOSTS" || { echo "No host $RESET." >&2; exit 1; }
fi

# -- 1. Packages on this machine -----------------------------------------
step "Podman and the package cache (apt-cacher-ng)"
need=""
command -v podman >/dev/null || need+=" podman"
dpkg -s apt-cacher-ng >/dev/null 2>&1 || need+=" apt-cacher-ng"
if [ -n "$need" ]; then
    echo "apt-cacher-ng apt-cacher-ng/tunnelenable boolean false" | debconf-set-selections
    apt-get -o DPkg::Lock::Timeout=600 update -qq
    DEBIAN_FRONTEND=noninteractive apt-get -o DPkg::Lock::Timeout=600 install -y $need >/dev/null
fi
systemctl enable --now apt-cacher-ng >/dev/null 2>&1
podman --version

# -- 2. The archives -------------------------------------------------------
step "The archives, in $ARCHIVE_DIR"
mkdir -p "$LAB_DIR/archives"
for z in "$PENTAHO_ZIP" "$PDI_ZIP"; do
    if [ ! -s "$LAB_DIR/archives/$z" ]; then
        src=$(find "$ARCHIVE_DIR" -maxdepth 3 -name "$z" -print -quit 2>/dev/null || true)
        [ -n "$src" ] || { echo "Missing: $z. Download it from the Pentaho Support Portal into $ARCHIVE_DIR and run this again." >&2; exit 1; }
        cp "$src" "$LAB_DIR/archives/$z"
    fi
    chmod 644 "$LAB_DIR/archives/$z"
    ls -lh "$LAB_DIR/archives/$z" | awk '{print "  " $5 "  " $9}'
done

step "The Pentaho license file"
LIC_SRC=${LICENSE_FILE:-}
if [ -z "$LIC_SRC" ]; then
    LIC_SRC=$(sed -n 's/^PENTAHO_LICENSE_INFORMATION_PATH=//p' /etc/environment | tr -d '"' | tail -1)
    [ -s "$LIC_SRC" ] || LIC_SRC="$LAB_HOME/.pentaho/.elmLicInfo.plt"
fi
if [ -s "$LIC_SRC" ]; then
    install -m 644 "$LIC_SRC" "$LAB_DIR/elmLicInfo.plt"
    echo "  from $LIC_SRC"
else
    rm -f "$LAB_DIR/elmLicInfo.plt"
    echo "  none found ($LIC_SRC): the hosts get no license, so the clustered scheduler"
    echo "  and Carte jobs will not run. Set LICENSE_FILE=<file> and run this again."
fi

# -- 3. The host image -------------------------------------------------------
step "The host image ($HOST_IMAGE): Ubuntu 24.04 with systemd, sshd, sudo"
if ! podman image exists "$HOST_IMAGE"; then
    build=$(mktemp -d)
    cat > "$build/Containerfile" <<'EOF'
FROM docker.io/library/ubuntu:24.04
ENV container=podman
RUN export DEBIAN_FRONTEND=noninteractive \
 && apt-get update \
 && apt-get install -y --no-install-recommends systemd systemd-sysv dbus openssh-server sudo \
      iproute2 iputils-ping netcat-openbsd curl ca-certificates gnupg nano less psmisc procps tzdata locales \
 && install -d /usr/share/postgresql-common/pgdg \
 && curl -fsSL -o /usr/share/postgresql-common/pgdg/apt.postgresql.org.asc https://www.postgresql.org/media/keys/ACCC4CF8.asc \
 && echo "deb [signed-by=/usr/share/postgresql-common/pgdg/apt.postgresql.org.asc] http://apt.postgresql.org/pub/repos/apt noble-pgdg main" > /etc/apt/sources.list.d/pgdg.list \
 && apt-get clean && rm -rf /var/lib/apt/lists/* \
 && locale-gen en_US.UTF-8 >/dev/null \
 && useradd -m -s /bin/bash -G sudo labuser \
 && echo "labuser ALL=(ALL) NOPASSWD:ALL" > /etc/sudoers.d/labuser && chmod 440 /etc/sudoers.d/labuser \
 && install -d -m 700 -o labuser -g labuser /home/labuser/.ssh \
 && rm -f /etc/ssh/ssh_host_* /usr/sbin/policy-rc.d \
 && systemctl mask systemd-udevd.service systemd-udevd-kernel.socket systemd-udevd-control.socket \
      getty@.service console-getty.service systemd-logind.service systemd-networkd-wait-online.service \
      systemd-resolved.service sys-kernel-config.mount sys-kernel-debug.mount systemd-remount-fs.service \
 && install -d /etc/systemd/system/ssh.service.d \
 && printf '[Service]\nExecStartPre=\nExecStartPre=/usr/bin/ssh-keygen -A\nExecStartPre=/usr/sbin/sshd -t\n' >/etc/systemd/system/ssh.service.d/hostkeys.conf \
 && systemctl disable ssh.service && systemctl enable ssh.socket \
 && echo 'Acquire::http::Proxy "http://10.0.1.1:3142";' > /etc/apt/apt.conf.d/01ha-lab-cache \
 && echo 'LANG=en_US.UTF-8' > /etc/default/locale
STOPSIGNAL SIGRTMIN+3
CMD ["/sbin/init"]
EOF
    podman build -q -t "$HOST_IMAGE" "$build" >/dev/null
    rm -rf "$build"
fi
echo "  $(podman image inspect "$HOST_IMAGE" --format '{{.Id}}' | cut -c1-12)"

# -- 4. The network and your ssh key -------------------------------------------
step "The lab network $NET ($SUBNET) and your ssh key"
podman network exists "$NET" || podman network create --subnet "$SUBNET" --gateway "$GATEWAY" "$NET" >/dev/null
KEY="$LAB_HOME/.ssh/id_ed25519"
if [ ! -f "$KEY" ]; then
    sudo -u "$LAB_USER" mkdir -p "$LAB_HOME/.ssh"
    sudo -u "$LAB_USER" ssh-keygen -q -t ed25519 -N "" -f "$KEY"
fi
install -m 644 "$KEY.pub" "$LAB_DIR/authorized_keys"

# -- 5. The hosts -----------------------------------------------------------------
step "The eight hosts"
while read -r name ip zip; do
    if [ "$RESET" = all ] || [ "$RESET" = "$name" ]; then
        podman rm -f "$name" >/dev/null 2>&1 && echo "  $name: removed"
    fi
    if podman container exists "$name"; then
        podman start "$name" >/dev/null
        echo "  $name: kept ($ip)"
        continue
    fi
    args=(--detach --name "$name" --hostname "$name" --network "$NET" --ip "$ip"
          --privileged --systemd always --restart always
          -v /etc/localtime:/etc/localtime:ro
          -v "$LAB_DIR/authorized_keys:/home/labuser/.ssh/authorized_keys:ro")
    [ "$zip" = - ] || args+=(-v "$LAB_DIR/archives/$zip:/home/labuser/$zip:ro")
    if [ "$zip" != - ] && [ "$name" != db-01 ] && [ -s "$LAB_DIR/elmLicInfo.plt" ]; then
        args+=(-v "$LAB_DIR/elmLicInfo.plt:/home/labuser/elmLicInfo.plt:ro")
    fi
    podman run "${args[@]}" "$HOST_IMAGE" >/dev/null
    echo "  $name: created ($ip)"
done <<<"$HOSTS"
systemctl enable podman-restart.service >/dev/null 2>&1

# -- 6. Names and ssh on this machine --------------------------------------------------
step "Host names in /etc/hosts and ssh settings for $LAB_USER"
{
    sed '/# ha-lab begin/,/# ha-lab end/d' /etc/hosts
    echo "# ha-lab begin (setup-ha-lab.sh)"
    while read -r name ip zip; do echo "$ip $name"; done <<<"$HOSTS"
    echo "$VIP ha-vip"
    echo "# ha-lab end"
} > /etc/hosts.ha-lab && cat /etc/hosts.ha-lab > /etc/hosts && rm -f /etc/hosts.ha-lab
CFG="$LAB_HOME/.ssh/config"
touch "$CFG"
{
    sed '/# ha-lab begin/,/# ha-lab end/d' "$CFG"
    cat <<EOF
# ha-lab begin (setup-ha-lab.sh)
Host pentaho-node-01 pentaho-node-02 lb-01 lb-02 db-01 carte-master carte-slave-01 carte-slave-02 10.0.1.*
    User labuser
    IdentityFile ~/.ssh/id_ed25519
    StrictHostKeyChecking no
    UserKnownHostsFile /dev/null
    LogLevel ERROR
# ha-lab end
EOF
} > "$CFG.new" && mv "$CFG.new" "$CFG"
chown "$LAB_USER:" "$CFG"; chmod 600 "$CFG"

# -- 7. Wait for sshd, then fill the package cache -----------------------------------------
step "Waiting for every host to answer ssh"
# sshd's banner, not only an open port: ssh.socket accepts a connection even
# when sshd itself cannot start.
banner() { timeout 5 bash -c "exec 3<>/dev/tcp/$1/22; head -c 7 <&3" 2>/dev/null | grep -q '^SSH-2.0'; }
while read -r name ip zip; do
    for i in $(seq 1 30); do banner "$ip" && break; sleep 2; done
    banner "$ip" || { echo "$name does not answer on $ip:22; see: sudo podman logs $name" >&2; exit 1; }
done <<<"$HOSTS"
echo "  all eight answer"

step "Filling the package cache with what the workshops install (first run: a few minutes)"
if [ ! -f "$LAB_DIR/cache-filled" ]; then
    podman exec db-01 bash -c "export DEBIAN_FRONTEND=noninteractive; apt-get update -qq && apt-get install -y -qq --download-only $PACKAGES >/dev/null && apt-get clean && rm -rf /var/lib/apt/lists/*"
    touch "$LAB_DIR/cache-filled"
fi
du -sh /var/cache/apt-cacher-ng 2>/dev/null | awk '{print "  cache: " $1}'

cat <<EOF

The lab is ready.
  Hosts      ssh pentaho-node-01 | pentaho-node-02 | lb-01 | lb-02 | db-01
                 carte-master | carte-slave-01 | carte-slave-02     (user labuser, sudo)
  Network    $NET $SUBNET; this machine is $GATEWAY; the VIP is $VIP (ha-vip)
  Archives   ~/$PENTAHO_ZIP on db-01 and the nodes, ~/$PDI_ZIP on the Carte hosts
  Reset      sudo bash $0 --reset <host>|all
EOF
