# Radeon Top

GNOME Shell 48 topbar extension showing live CPU%, RAM used, AMD GPU%, and VRAM usage, sourced entirely from `procfs` and `sysfs`. No subprocess, no root.

## Topbar format

```
CPU 23% RAM 8.2G/65% │ GPU 42% VRAM 11.4G/90%
```

Click the label to open a dropdown with per-metric readouts. Enable per-core CPU, GPU temps, or fan RPM from preferences.

## Requirements

- GNOME Shell 48
- AMD GPU (PCI vendor `0x1002`) with amdgpu driver
- `glib-compile-schemas` (from `libglib2.0-dev-bin` on Debian/Ubuntu)

## Install (dev / from source)

```bash
./install.sh
```

The script symlinks the repo into `~/.local/share/gnome-shell/extensions/radeon-top@mihaianghelin.ro` and compiles the GSettings schema. Reload GNOME Shell (X11: Alt+F2 → `r`; Wayland: log out / log in), then:

```bash
gnome-extensions enable radeon-top@mihaianghelin.ro
```

## Preferences

```bash
gnome-extensions prefs radeon-top@mihaianghelin.ro
```

- **Update interval** — seconds between polls (1–10, default 2)
- **Show per-core CPU bars** — one row per logical CPU in the dropdown
- **Show GPU temperatures** — edge / junction / memory
- **Show GPU fan RPM** — `fan1_input`

## Development

```bash
npm test
```

Parser tests run under Node's built-in test runner using fixtures in `tests/fixtures/`. GJS-dependent code (indicator, extension lifecycle, prefs window) is exercised manually — see the in-tree plan at `docs/superpowers/plans/2026-04-24-radeon-gnome-extension.md`.

Tail Shell logs while developing:

```bash
journalctl --user -t gnome-shell -f
```

## Uninstall

```bash
gnome-extensions disable radeon-top@mihaianghelin.ro
rm ~/.local/share/gnome-shell/extensions/radeon-top@mihaianghelin.ro
```

## Data sources

| Metric | File |
|--------|------|
| CPU | `/proc/stat` |
| RAM | `/proc/meminfo` |
| GPU busy | `/sys/class/drm/cardN/device/gpu_busy_percent` |
| VRAM | `/sys/class/drm/cardN/device/mem_info_vram_{used,total}` |
| Temps | `/sys/class/drm/cardN/device/hwmon/hwmon*/temp{1,2,3}_input` |
| Fan | `/sys/class/drm/cardN/device/hwmon/hwmon*/fan1_input` |
