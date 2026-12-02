#!/usr/bin/env bash
# Seeds Meridian Freight's users and groups in the lab's simulated Active
# Directory domain (PENTAHO.LAB) for the Single Sign-On for a Client capstone.
# Each Meridian group is nested inside the Pentaho role group it should grant,
# so roles reach the users only through nesting.
#
# Run on the domain controller as root: sudo bash meridian-domain.sh
# It asks once for the password to give all three users. AD's password rules
# apply: at least eight characters, mixing upper case, lower case and digits.
set -euo pipefail

# Ask for the password without echoing it (-s), then end the prompt line.
read -rsp "Password for the Meridian users: " MERIDIAN_PW
echo

# An organizational unit for Meridian's groups. || true lets the script run again.
samba-tool ou create "OU=Meridian,DC=pentaho,DC=lab" || true

# user  -> Meridian group
declare -A USERS=(
  [mira.chen]="Meridian IT"
  [dev.patel]="Meridian Analysts"
  [contractor.lee]="Meridian Contractors"
)

# Meridian group -> the Pentaho role group it is nested inside
declare -A NESTING=(
  ["Meridian IT"]="Pentaho Admins"
  ["Meridian Analysts"]="Business Analyst"
  ["Meridian Contractors"]="Report Author"
)

# Create the Meridian groups.
for g in "${!NESTING[@]}"; do
  samba-tool group add "$g" --groupou="OU=Meridian" || true
done

# Create each user, and put them in their Meridian group.
for u in "${!USERS[@]}"; do
  samba-tool user create "$u" "$MERIDIAN_PW" || true
  samba-tool group addmembers "${USERS[$u]}" "$u" || true
done

# Nest each Meridian group inside its Pentaho role group.
for g in "${!NESTING[@]}"; do
  samba-tool group addmembers "${NESTING[$g]}" "$g" || true
done

# Show each Pentaho role group's members, to check the nesting.
for p in "Pentaho Admins" "Business Analyst" "Report Author"; do
  echo "== $p"
  samba-tool group listmembers "$p"
done
