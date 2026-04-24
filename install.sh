#!/usr/bin/env bash
set -euo pipefail

UUID="radeon-top@mihaianghelin.ro"
SRC="$(cd "$(dirname "$0")" && pwd)"
DST="$HOME/.local/share/gnome-shell/extensions/$UUID"

mkdir -p "$HOME/.local/share/gnome-shell/extensions"
if [ -e "$DST" ] && [ ! -L "$DST" ]; then
    echo "Refusing to overwrite existing non-symlink: $DST" >&2
    exit 1
fi
ln -sfn "$SRC" "$DST"

glib-compile-schemas "$SRC/schemas"

echo "Installed symlink: $DST -> $SRC"
echo "Reload GNOME Shell (X11: Alt+F2 -> 'r'; Wayland: log out / log in), then:"
echo "  gnome-extensions enable $UUID"
