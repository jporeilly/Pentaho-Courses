#!/usr/bin/env bash
# Seeds the lab's simulated Active Directory domain (a Samba AD domain
# controller for PENTAHO.LAB) with the users and groups this workshop uses.
# Run on the domain controller as root: sudo bash pentaho-domain.sh
set -euo pipefail

PW='Passw0rd!'   # AD password rules need a stronger password than "password"

# An organizational unit for Pentaho's role groups. || true lets the script run again.
samba-tool ou create "OU=Pentaho Groups,DC=pentaho,DC=lab" || true

# The users, all with the same lab password.
for u in pentahoadmin suzy pat tiffany maria; do
  samba-tool user create "$u" "$PW" || true
done

# The groups: one per Pentaho role, plus Sales Analysts for the nesting example.
for g in "Pentaho Admins" "Power User" "Business Analyst" "Report Author" "Sales Analysts"; do
  samba-tool group add "$g" --groupou="OU=Pentaho Groups" || true
done

# Direct members: one user per role group.
samba-tool group addmembers "Pentaho Admins"   pentahoadmin || true
samba-tool group addmembers "Power User"       suzy || true
samba-tool group addmembers "Business Analyst" pat || true
samba-tool group addmembers "Report Author"    tiffany || true
# Nested: maria is in Sales Analysts, and Sales Analysts is in Power User.
samba-tool group addmembers "Sales Analysts"   maria || true
samba-tool group addmembers "Power User"       "Sales Analysts" || true
# Show the groups, to check they exist.
samba-tool group list | grep -E "Pentaho Admins|Power User|Business Analyst|Report Author|Sales Analysts"
