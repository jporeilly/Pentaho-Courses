#!/usr/bin/env bash
# new-tenant-theme.sh - lays down the folders for one tenant's User Console theme.
#
# It copies the Ruby theme in both places the User Console reads themes
# from, names the copy tenant<code> (lower case), renames the mantle style
# sheet to match, and puts the tenant's CSS file beside the copy. It does
# not edit themes.xml: you register the theme there yourself, in the
# workshop, so you see what the server reads.
#
# Stop the Pentaho Server before you run it. Example:
#   bash new-tenant-theme.sh EMEA
#
#   SERVER_HOME  the Pentaho Server folder (default
#                /opt/pentaho/server/pentaho-server)

set -euo pipefail

TENANT="${1:-}"
case "$TENANT" in
  EMEA|NA|APAC) ;;
  *) echo "Usage: bash new-tenant-theme.sh EMEA|NA|APAC"; exit 1 ;;
esac

SERVER_HOME="${SERVER_HOME:-/opt/pentaho/server/pentaho-server}"
HERE="$(cd "$(dirname "$0")" && pwd)"

code="${TENANT,,}"
theme="tenant$code"
css="$HERE/tenant-$code.css"

common_ui="$SERVER_HOME/pentaho-solutions/system/common-ui/resources/themes"
mantle="$SERVER_HOME/tomcat/webapps/pentaho/mantle/themes"

for root in "$common_ui" "$mantle"; do
  source="$root/ruby"
  target="$root/$theme"
  if [[ ! -d "$source" ]]; then echo "No Ruby theme at $source"; exit 1; fi
  if [[ -d "$target" ]]; then
    echo "Keeping the existing $target"
  else
    cp -r "$source" "$target"
    echo "Copied $source to $target"
  fi
done

# The mantle copy's style sheet carries the theme's name.
new_name="mantle${theme^}.css"
if [[ -f "$mantle/$theme/mantleRuby.css" ]]; then
  mv "$mantle/$theme/mantleRuby.css" "$mantle/$theme/$new_name"
  echo "Renamed mantleRuby.css to $new_name"
fi

# The tenant's own colors go beside the common-ui copy.
cp "$css" "$common_ui/$theme/tenant.css"
echo "Copied tenant-$code.css as $theme/tenant.css"

echo "Done. Now register $theme in both themes.xml files."
