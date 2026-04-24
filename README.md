# Radeon Top

GNOME Shell 48 topbar extension showing CPU%, RAM used, AMD GPU%, and VRAM usage.

## Install (dev)

```bash
./install.sh
```

Then reload GNOME Shell (X11: Alt+F2 → `r`; Wayland: log out / log in) and enable:

```bash
gnome-extensions enable radeon-top@mihaianghelin.ro
```

## Tests

```bash
npm test
```
