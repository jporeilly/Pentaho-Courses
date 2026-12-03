# Larkfield Retail: Pentaho Server on K3s, runbook

Answer each heading for Larkfield's operations team. Give the exact command where a heading asks for one, with Larkfield's release, namespace and file names, so they can copy it.

## 1. Install

The command that installs the release from the chart folder, and which files it reads. Say where the secrets file lives and who may see it.

## 2. Change a setting

How to change a value such as the memory limit, and the command that applies the change. Say what happens to a value you leave out.

## 3. Roll back

How to see the release's revisions, and the command that returns the release to an earlier one.

## 4. Apply a service pack

The steps from a new Pentaho Server archive to a running pod: the image, the import into K3s, and the release.

## 5. Back up the repository

The command that saves the repository databases before an upgrade, and where the copy goes.

## 6. Where things live

Where the release's records, the pods, the volume claims and the ingress live, and what `helm uninstall` takes with it.
