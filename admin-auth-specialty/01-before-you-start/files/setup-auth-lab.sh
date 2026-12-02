#!/usr/bin/env bash
# setup-auth-lab.sh - prepares the lab server for the course
# "Administrator - Integrating Authentication Mechanisms Specialty".
# Run it once, as root, on the Ubuntu 24.04 server that runs the Pentaho
# Server; a prepared lab VM has already had it run:
#
#   sudo bash setup-auth-lab.sh
#
# It sets up, and leaves starting at every boot:
#   OpenLDAP   slapd on ldap://localhost:389, suffix dc=pentaho,dc=local,
#              administrator cn=admin,dc=pentaho,dc=local. Empty: the
#              workshop LDAP with OpenLDAP loads the users and groups.
#   dc1        a Samba AD domain controller for the domain PENTAHO.LAB, in
#              a Podman container with an address of its own, 10.89.10.10
#              (dc1.pentaho.lab), so its LDAP port 389 does not clash with
#              OpenLDAP's. Empty: Active Directory with a Simulated Domain
#              seeds it.
#   Keycloak   26.8 in a Podman container on http://localhost:8180, with
#              no realm yet: Keycloak as the Identity Provider creates it.
#   entra-sim  the course's stand-in for Microsoft Entra ID: an OpenID
#              Connect server (navikt/mock-oauth2-server) on
#              http://localhost:8280, for the lab tenant
#              pentahoacademylab.onmicrosoft.com. It issues tokens shaped
#              like Entra ID's (preferred_username = the user principal
#              name, tid, ver 2.0) for whatever name is entered on its
#              sign-in page, and checks no password or client secret, so
#              the Entra ID workshops need no Microsoft tenant and change
#              nothing outside this server.
# and ldap-utils (ldapsearch, ldapadd, ldapmodify). The Kerberos client
# tools (krb5-user) are installed by the workshop that uses them.
#
# Running it again changes nothing that is already in place. Its check is
# the environment panel on the course's Before You Start page.
#
# The lab's passwords: they are lab values, printed in Before You Start.
#   LDAP_ADMIN_PASSWORD      OpenLDAP's cn=admin              (password)
#   KEYCLOAK_ADMIN_PASSWORD  Keycloak's admin                 (password)
#   DC_ADMIN_PASSWORD        the domain's Administrator       (Passw0rd!)
set -euo pipefail

LDAP_ADMIN_PASSWORD=${LDAP_ADMIN_PASSWORD:-password}
KEYCLOAK_ADMIN_PASSWORD=${KEYCLOAK_ADMIN_PASSWORD:-password}
DC_ADMIN_PASSWORD=${DC_ADMIN_PASSWORD:-Passw0rd!}
KEYCLOAK_IMAGE=quay.io/keycloak/keycloak:26.8.2
ENTRA_SIM_IMAGE=ghcr.io/navikt/mock-oauth2-server:7.0.2
# The simulated tenant: its ID is the issuer path, as an Entra tenant ID is.
ENTRA_TENANT_ID=ef97b478-01fc-42f0-ae9d-cd9ef026261c
ENTRA_TENANT_DOMAIN=pentahoacademylab.onmicrosoft.com
ENTRA_SIM_DIR=/etc/pentaho-lab/entra-sim
DC_IMAGE=localhost/pentaho-lab-dc:2
DC_IP=10.89.10.10
QUADLET=/etc/containers/systemd

[ "$(id -u)" -eq 0 ] || { echo "Run this with sudo: sudo bash $0" >&2; exit 1; }
step() { printf '\n== %s\n' "$*"; }

# -- 1. OpenLDAP -------------------------------------------------------
step "OpenLDAP (slapd) for dc=pentaho,dc=local"
# The answers the slapd package would otherwise ask for.
debconf-set-selections <<EOF
slapd slapd/no_configuration boolean false
slapd slapd/domain string pentaho.local
slapd shared/organization string Pentaho
slapd slapd/password1 password $LDAP_ADMIN_PASSWORD
slapd slapd/password2 password $LDAP_ADMIN_PASSWORD
slapd slapd/purge_database boolean true
slapd slapd/move_old_database boolean true
EOF
export DEBIAN_FRONTEND=noninteractive
if ! dpkg -s slapd ldap-utils podman >/dev/null 2>&1; then
    apt-get update -q
    apt-get install -y -q slapd ldap-utils podman
fi
# A slapd installed earlier for another suffix is set up again for ours.
if ! ldapsearch -x -LLL -H ldap://localhost -b dc=pentaho,dc=local -s base dn >/dev/null 2>&1; then
    dpkg-reconfigure -f noninteractive slapd
fi
systemctl enable --now slapd >/dev/null
ldapwhoami -x -H ldap://localhost -D cn=admin,dc=pentaho,dc=local -w "$LDAP_ADMIN_PASSWORD" >/dev/null \
    || { echo "OpenLDAP is up, but cn=admin,dc=pentaho,dc=local does not accept the password." >&2; exit 1; }
echo "OpenLDAP answers on ldap://localhost:389"

# -- 2. The domain controller's image -----------------------------------
step "Samba AD domain controller image ($DC_IMAGE)"
if ! podman image exists "$DC_IMAGE"; then
    build=$(mktemp -d)
    cat > "$build/Containerfile" <<'EOF'
FROM docker.io/library/ubuntu:24.04
RUN apt-get update \
 && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
      samba samba-ad-dc samba-ad-provision samba-dsdb-modules samba-vfs-modules \
      winbind krb5-user ldb-tools smbclient \
 && rm -rf /var/lib/apt/lists/* /etc/samba/smb.conf
COPY dc-entrypoint.sh /usr/local/sbin/dc-entrypoint.sh
ENTRYPOINT ["/bin/bash", "/usr/local/sbin/dc-entrypoint.sh"]
EOF
    # The container's start: provision the domain the first time, then
    # run Samba in the foreground, where systemd and podman logs see it.
    cat > "$build/dc-entrypoint.sh" <<'EOF'
#!/bin/bash
set -e
if [ ! -f /var/lib/samba/private/sam.ldb ]; then
    rm -f /etc/samba/smb.conf
    samba-tool domain provision --realm=PENTAHO.LAB --domain=PENTAHO \
        --server-role=dc --dns-backend=SAMBA_INTERNAL --use-rfc2307 \
        --host-name=dc1 --host-ip="$DC_IP" --adminpass="$DC_ADMIN_PASSWORD" \
        --option="dns forwarder = 10.89.10.1"
    # Lab users keep their password: no 42-day expiry halfway through the course.
    samba-tool domain passwordsettings set --max-pwd-age=0
fi
# The lab binds over plain LDAP on 389. Set here, at every start, because
# provision keeps only one --option. A production DC keeps the default and
# Pentaho uses ldaps:// on 636.
grep -q "ldap server require strong auth" /etc/samba/smb.conf \
    || sed -i 's/^\[global\]$/[global]\n\tldap server require strong auth = no/' /etc/samba/smb.conf
cp /var/lib/samba/private/krb5.conf /etc/krb5.conf
exec samba --foreground --no-process-group --debug-stdout
EOF
    podman build -t "$DC_IMAGE" "$build"
    rm -rf "$build"
fi

# -- 3. The containers, as systemd services (Podman quadlets) ----------
step "Keycloak image ($KEYCLOAK_IMAGE)"
podman image exists "$KEYCLOAK_IMAGE" || podman pull -q "$KEYCLOAK_IMAGE"
step "Entra ID simulator image ($ENTRA_SIM_IMAGE)"
podman image exists "$ENTRA_SIM_IMAGE" || podman pull -q "$ENTRA_SIM_IMAGE"

step "Services: dc1, keycloak and entra-sim"
mkdir -p "$QUADLET"
CHANGED=" "
# put <file>: stdin becomes the unit file, only when it differs from what
# is there; a changed unit is restarted below, an unchanged one only started.
put() {
    local tmp; tmp=$(mktemp)
    cat > "$tmp"
    if cmp -s "$tmp" "$QUADLET/$1"; then rm -f "$tmp"; return; fi
    install -m 600 "$tmp" "$QUADLET/$1"; rm -f "$tmp"
    CHANGED+="${1%.*} "
}
# put_sim <file>: the same for the simulator's own files; a change restarts it.
put_sim() {
    local tmp; tmp=$(mktemp)
    cat > "$tmp"
    mkdir -p "$ENTRA_SIM_DIR"
    if cmp -s "$tmp" "$ENTRA_SIM_DIR/$1"; then rm -f "$tmp"; return; fi
    install -m 644 "$tmp" "$ENTRA_SIM_DIR/$1"; rm -f "$tmp"
    CHANGED+="entra-sim "
}
# put_sim_b64 <file>: the same for a binary file, given as base64 on stdin.
put_sim_b64() {
    local tmp; tmp=$(mktemp)
    base64 -d > "$tmp"
    mkdir -p "$ENTRA_SIM_DIR/$(dirname "$1")"
    if cmp -s "$tmp" "$ENTRA_SIM_DIR/$1"; then rm -f "$tmp"; return; fi
    install -m 644 "$tmp" "$ENTRA_SIM_DIR/$1"; rm -f "$tmp"
    CHANGED+="entra-sim "
}
put pentaho-lab.network <<EOF
# The lab's container network: the domain controller has a fixed address on it.
[Network]
NetworkName=pentaho-lab
Subnet=10.89.10.0/24
Gateway=10.89.10.1
EOF
put dc1.container <<EOF
# Samba AD domain controller for PENTAHO.LAB (setup-auth-lab.sh)
[Unit]
Description=Samba AD domain controller dc1.pentaho.lab

[Container]
ContainerName=dc1
Image=$DC_IMAGE
HostName=dc1.pentaho.lab
Network=pentaho-lab.network
IP=$DC_IP
Environment=DC_IP=$DC_IP
Environment=DC_ADMIN_PASSWORD=$DC_ADMIN_PASSWORD
Volume=dc1-etc:/etc/samba
Volume=dc1-lib:/var/lib/samba
# Samba stores Windows ACLs in security.* extended attributes.
PodmanArgs=--privileged

[Service]
Restart=always
TimeoutStartSec=300

[Install]
WantedBy=multi-user.target
EOF
put keycloak.container <<EOF
# Keycloak for the course's OpenID Connect workshops (setup-auth-lab.sh)
[Unit]
Description=Keycloak on http://localhost:8180

[Container]
ContainerName=keycloak
Image=$KEYCLOAK_IMAGE
Exec=start-dev --http-port=8180
PublishPort=8180:8180
Environment=KC_BOOTSTRAP_ADMIN_USERNAME=admin
Environment=KC_BOOTSTRAP_ADMIN_PASSWORD=$KEYCLOAK_ADMIN_PASSWORD
Volume=keycloak-data:/opt/keycloak/data

[Service]
Restart=always
TimeoutStartSec=300

[Install]
WantedBy=multi-user.target
EOF
put_sim config.json <<EOF
{
  "interactiveLogin": true,
  "httpServer": "NettyWrapper",
  "loginPagePath": "/sim/login.html",
  "staticAssetsPath": "/sim/static",
  "tokenCallbacks": [
    {
      "issuerId": "$ENTRA_TENANT_ID",
      "tokenExpiry": 3600,
      "requestMappings": [
        {
          "requestParam": "subject",
          "match": ".*",
          "claims": {
            "preferred_username": "\${subject}",
            "email": "\${subject}",
            "name": "\${subject}",
            "tid": "$ENTRA_TENANT_ID",
            "ver": "2.0"
          }
        }
      ]
    }
  ]
}
EOF
put_sim login.html <<EOF
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sign in - Entra ID simulator</title>
<style>
  body { margin: 0; font-family: "Segoe UI", system-ui, sans-serif; background: #f2efe6; color: #1f2a2e; }
  .card { width: 380px; margin: 10vh auto 0; background: #fffdf7; border: 1px solid #d9d2bf; border-radius: 6px; padding: 36px 40px; box-shadow: 0 2px 8px rgba(0,0,0,.08); }
  .tag { font-size: 12px; letter-spacing: .06em; text-transform: uppercase; color: #0f766e; font-weight: 600; display: flex; align-items: center; gap: 10px; }
  .tag img { width: 32px; height: 32px; }
  h1 { font-size: 22px; font-weight: 600; margin: 6px 0 4px; }
  .tenant { font-size: 13px; color: #5b6468; margin-bottom: 20px; }
  label { display: block; font-size: 13px; margin: 14px 0 4px; }
  input { width: 100%; box-sizing: border-box; font-size: 15px; padding: 8px 2px; border: none; border-bottom: 1px solid #8a8f91; background: transparent; }
  input:focus { outline: none; border-bottom: 2px solid #0f766e; }
  button { margin-top: 24px; float: right; background: #0f766e; color: #fff; border: none; border-radius: 3px; padding: 8px 28px; font-size: 15px; cursor: pointer; }
  .note { clear: both; padding-top: 22px; font-size: 12px; color: #5b6468; line-height: 1.5; }
</style>
</head>
<body>
<form class="card" method="post">
  <div class="tag"><img src="/static/entra-id.png" alt="">Entra ID simulator</div>
  <h1>Sign in</h1>
  <div class="tenant">Pentaho Academy lab tenant, $ENTRA_TENANT_DOMAIN</div>
  <label for="username">User principal name</label>
  <input id="username" name="username" type="text" autofocus autocomplete="off" placeholder="suzy@$ENTRA_TENANT_DOMAIN" required>
  <label for="password">Password</label>
  <input id="password" type="password" autocomplete="off" placeholder="any password">
  <button type="submit">Sign in</button>
  <p class="note">This is the course's stand-in for Microsoft Entra ID, running on this lab server. It issues tokens shaped like Entra ID's for whatever user principal name you enter, and does not check the password: a real tenant does both.</p>
</form>
</body>
</html>
EOF
# The Microsoft Entra ID icon, for the sign-in page and Pentaho's Entra ID
# button; served at http://localhost:8280/static/entra-id.png.
put_sim_b64 static/entra-id.png <<'EOF'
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
RU5ErkJggg==
EOF
put entra-sim.container <<EOF
# The course's Microsoft Entra ID simulator (setup-auth-lab.sh)
[Unit]
Description=Entra ID simulator on http://localhost:8280

[Container]
ContainerName=entra-sim
Image=$ENTRA_SIM_IMAGE
PublishPort=8280:8280
Environment=SERVER_PORT=8280
Environment=JSON_CONFIG_PATH=/sim/config.json
Volume=$ENTRA_SIM_DIR:/sim:ro

[Service]
Restart=always
TimeoutStartSec=300

[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
for u in dc1 keycloak entra-sim; do
    if [[ "$CHANGED" == *" $u "* || "$CHANGED" == *" pentaho-lab "* ]]; then
        systemctl restart "$u.service"
    else
        systemctl start "$u.service"
    fi
done

# The domain controller's name, for every program on this server.
grep -q "dc1.pentaho.lab" /etc/hosts || echo "$DC_IP dc1.pentaho.lab dc1" >> /etc/hosts

# -- 4. Wait until both answer ------------------------------------------
step "Waiting for the domain controller, Keycloak and the Entra ID simulator (first start: 1-2 minutes)"
port() { timeout 3 bash -c "exec 3<>/dev/tcp/$1/$2" 2>/dev/null; }
for i in $(seq 1 60); do
    port "$DC_IP" 389 && port "$DC_IP" 88 && break
    sleep 5
done
port "$DC_IP" 389 || { echo "dc1 does not answer on $DC_IP:389; see: sudo journalctl -u dc1" >&2; exit 1; }
for i in $(seq 1 60); do
    curl -sf -o /dev/null http://localhost:8180/realms/master && break
    sleep 5
done
curl -sf -o /dev/null http://localhost:8180/realms/master \
    || { echo "Keycloak does not answer on 8180; see: sudo journalctl -u keycloak" >&2; exit 1; }
ENTRA_META=http://localhost:8280/$ENTRA_TENANT_ID/.well-known/openid-configuration
for i in $(seq 1 30); do
    curl -sf -o /dev/null "$ENTRA_META" && break
    sleep 2
done
curl -sf -o /dev/null "$ENTRA_META" \
    || { echo "The Entra ID simulator does not answer on 8280; see: sudo journalctl -u entra-sim" >&2; exit 1; }
ldapsearch -x -LLL -H "ldap://dc1.pentaho.lab" -D "Administrator@PENTAHO.LAB" -w "$DC_ADMIN_PASSWORD" \
    -b DC=pentaho,DC=lab -s base dn >/dev/null \
    || { echo "dc1 answers, but refuses a simple bind as Administrator." >&2; exit 1; }

cat <<EOF

The lab is ready.
  OpenLDAP          ldap://localhost:389            cn=admin,dc=pentaho,dc=local / $LDAP_ADMIN_PASSWORD
  Domain controller ldap://dc1.pentaho.lab:389      PENTAHO.LAB, Administrator / (DC_ADMIN_PASSWORD)
                    its terminal: sudo podman exec -it dc1 bash
  Keycloak          http://localhost:8180/admin     admin / (KEYCLOAK_ADMIN_PASSWORD)
  Entra ID sim.     http://localhost:8280              tenant $ENTRA_TENANT_DOMAIN ($ENTRA_TENANT_ID)
                    any user principal name, any password; endpoints: $ENTRA_META
EOF
