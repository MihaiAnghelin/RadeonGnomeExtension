# RadeonGnomeExtension — Design

**Date:** 2026-04-24
**UUID:** `radeon-top@mihaianghelin.ro`
**Target:** GNOME Shell 48 (ESM extension format)

## Purpose

GNOME Shell topbar indicator showing live system metrics — CPU, RAM, AMD GPU, VRAM — sourced entirely from the Linux kernel `sysfs` and `procfs`. No subprocess, no root, no external deps.

## Scope

In scope:
- Topbar label with CPU%, RAM used (GB + %), GPU%, VRAM (GB + %)
- Dropdown menu with per-metric readouts, optional per-core CPU bars, GPU temps (edge/junction/memory), fan RPM
- Preferences window (libadwaita) for polling interval and dropdown toggles
- Auto-detection of first AMD card via PCI vendor id `0x1002`

Out of scope:
- NVIDIA / Intel GPU support
- Multi-GPU display
- GPU hotplug handling
- Historical graphs / logging
- Per-block GPU stats (ta, sx, spi, etc.) — sysfs exposes only aggregate `gpu_busy_percent`

## Topbar format

```
CPU 23% RAM 8.2G/65% │ GPU 42% VRAM 11.4G/90%
```

Separator `│` (U+2502) groups CPU/RAM on left, GPU/VRAM on right. Missing values render as `--`.

## Data sources

| Metric | Source |
|--------|--------|
| CPU aggregate & per-core | `/proc/stat` (delta between samples) |
| RAM used / total | `/proc/meminfo` (`MemTotal − MemAvailable`) |
| GPU busy % | `/sys/class/drm/cardN/device/gpu_busy_percent` |
| VRAM used / total | `/sys/class/drm/cardN/device/mem_info_vram_{used,total}` |
| Temps (edge/junction/memory) | `/sys/class/drm/cardN/device/hwmon/hwmon*/temp{1,2,3}_input` (÷1000 = °C) |
| Fan RPM | `/sys/class/drm/cardN/device/hwmon/hwmon*/fan1_input` |
| AMD card detection | `/sys/class/drm/card*/device/vendor` == `0x1002` |

All files are small, kernel-virtual — synchronous `Gio.File.load_contents()` is safe and blocks only microseconds.

## Architecture

### File layout

```
radeon-top@mihaianghelin.ro/
├── extension.js                 Extension lifecycle (enable/disable)
├── indicator.js                 RadeonIndicator (PanelMenu.Button)
├── prefs.js                     Adw.PreferencesWindow
├── formatters.js                bytes(), topbar(), temp()
├── metadata.json                GNOME Shell 48 manifest
├── stylesheet.css               Menu row styling
├── sources/
│   ├── cardDetect.js            findAmdCard() → cardPath
│   ├── cpu.js                   createReader() → read() / parse()
│   ├── memory.js                read() / parse()
│   └── gpu.js                   read(cardPath) / parse()
├── schemas/
│   └── org.gnome.shell.extensions.radeon-top.gschema.xml
└── tests/
    ├── fixtures/                recorded /proc + /sys samples
    └── *.test.js                node:test pure-function tests
```

### Component responsibilities

**`extension.js`** — subclasses `Extension` from `resource:///org/gnome/shell/extensions/extension.js`.
- `enable()`: load GSettings, call `findAmdCard()`, construct `RadeonIndicator(settings, cardPath)`, add to `Main.panel` right box. If card detection throws, call `Main.notifyError()` and leave indicator unconstructed (extension inert but loaded).
- `disable()`: destroy indicator, drop refs.

**`indicator.js`** — `RadeonIndicator extends PanelMenu.Button`. Owns topbar `St.Label`, menu, polling timer, CPU reader closure.
- `_buildMenu()` creates menu row skeletons (visibility driven by settings).
- `_tick()` invoked by `GLib.timeout_add_seconds(interval)`. Reads all sources, builds snapshot, calls `_renderTopbar(snap)` and `_renderMenu(snap)`.
- `_onSettingsChanged(key)` handles `update-interval` (restart timer), `show-per-core` / `show-temps` / `show-fan` (rebuild menu section).
- `destroy()` removes timer via `GLib.source_remove`, disconnects settings, calls `super.destroy()`.

**`sources/cpu.js`** — `createReader()` returns a `read()` closure that parses `/proc/stat`, stores previous aggregate + per-core totals, and returns `{percent, perCore: [n]}`. Delta requires two samples; first call returns `0%` for aggregate and `0%` for each core. Exports `parse(text, prev)` separately for tests — `prev` is `{agg, cores[]}` or `null`, returns `{next, percent, perCore}` where `next` is the new state to pass to the following call.

**`sources/memory.js`** — `read()` reads `/proc/meminfo`, returns `{usedBytes, totalBytes, percent}`. Exports `parse(text)`.

**`sources/gpu.js`** — `read(cardPath)` reads sysfs + hwmon files under that card. Returns `{busyPercent, vramUsed, vramTotal, vramPercent, temps:{edge,junction,memory}, fanRpm}`. `vramPercent` derived in `parse()` as `vramUsed / vramTotal * 100`. Any missing or unreadable file → corresponding field `null`. Exports `parse(map)` taking a `{filename: content}` map for tests — keys: `gpu_busy_percent`, `mem_info_vram_used`, `mem_info_vram_total`, `temp1_input`, `temp2_input`, `temp3_input`, `fan1_input`.

**`sources/cardDetect.js`** — `findAmdCard()` iterates `/sys/class/drm/` entries matching `^card[0-9]+$` (regex filters out connector symlinks like `card0-DP-1`, `card0-HDMI-A-1`). For each match, reads `device/vendor`; returns first path whose content (trimmed) equals `0x1002`. Throws `Error('No AMD GPU found')` otherwise. Called once at `enable()`.

**`formatters.js`** — pure helpers:
- `bytes(n)` — 1024-based, one decimal → `"8.2G"` / `"512.0M"`
- `topbar(snap)` — builds the full topbar string, renders `"--"` for null fields
- `temp(milliC)` — `"45°C"`, `null` → `"--"`

**`prefs.js`** — `fillPreferencesWindow(window)` builds `Adw.PreferencesPage` with two groups:
- **General**: `Adw.SpinRow` for `update-interval` (range 1–10, step 1)
- **Display**: `Adw.SwitchRow` × 3 for `show-per-core`, `show-temps`, `show-fan`
- All bound via `settings.bind(key, widget, 'value' | 'active', Gio.SettingsBindFlags.DEFAULT)`

### GSettings schema

`schemas/org.gnome.shell.extensions.radeon-top.gschema.xml` — path `/org/gnome/shell/extensions/radeon-top/`.

| Key | Type | Default | Range |
|-----|------|---------|-------|
| `update-interval` | int | 2 | 1–10 |
| `show-per-core` | bool | false | — |
| `show-temps` | bool | true | — |
| `show-fan` | bool | true | — |

Compile: `glib-compile-schemas schemas/` (done once at install + after each schema change).

## Data flow

### Enable

1. `Main.panel` + GSettings available.
2. `findAmdCard()` → `cardPath` string (e.g. `/sys/class/drm/card0`).
3. `RadeonIndicator` instance built with settings + card path.
4. Menu skeleton constructed with all rows; visibility toggled by settings flags.
5. `GLib.timeout_add_seconds(interval, _tick)` started.
6. Immediate first `_tick()` call so label isn't empty on open.

### Tick (every N seconds)

1. Each source `read()` invoked inside try/catch — exception → field(s) `null`, tick continues.
2. Snapshot object built: `{cpu:{percent, perCore}, mem:{usedBytes, totalBytes, percent}, gpu:{busyPercent, vramUsed, vramTotal, vramPercent, temps, fanRpm}}`.
3. `_renderTopbar(snap)` → `_label.set_text(topbar(snap))`.
4. `_renderMenu(snap)` updates each visible row's text. Invisible rows untouched.

### Settings change

- `changed::update-interval` → `GLib.source_remove(_timerId)`, reschedule.
- `changed::show-*` → rebuild affected menu rows (create/destroy).
- Label rendering is unaffected by visibility toggles (always same four metrics).

### Disable

1. `GLib.source_remove(_timerId)`, null `_timerId`.
2. Disconnect `_settings` `changed` signals.
3. `super.destroy()` — removes from panel, frees St actors.
4. Drop references in `extension.js`.

## Error handling

| Condition | Behaviour |
|-----------|-----------|
| No AMD card at enable | `Main.notifyError()`, extension inert (no indicator) |
| `gpu_busy_percent` missing (old GPU) | Field `null` → `"--"` |
| hwmon dir missing | Temp/fan fields `null`, rows show `"--"` |
| `/proc/stat` unreadable | CPU field `null` → `"--"` |
| Schema not compiled | Shell Extensions app surfaces error; nothing to handle in code |
| Read throws mid-tick | Caught at source boundary, tick completes |

Explicitly **not handled** (YAGNI):
- GPU hotplug during session
- Multi-GPU ranking / selection
- Suspend/resume (GLib timer pauses with Shell, no special case)
- Per-block GPU stats (would require radeontop subprocess — out of scope)

## Testing

### Pure-function tests (`node --test tests/`)

Parsers in `sources/*.js` and helpers in `formatters.js` accept raw string / map input and return structured data — no GJS deps in these code paths. Tests use Node's built-in `node:test` runner against fixtures in `tests/fixtures/`:

- `fixtures/proc_stat_sample_1.txt`, `..._2.txt` (two ticks to exercise delta)
- `fixtures/proc_meminfo.txt`
- `fixtures/gpu_busy_percent.txt`, `mem_info_vram_used.txt`, etc.

Cases: normal values, zero values, max values, missing fields, malformed lines (skip-not-crash).

### Manual integration checklist (in `README.md`)

1. `ln -s "$PWD" ~/.local/share/gnome-shell/extensions/radeon-top@mihaianghelin.ro`
2. `glib-compile-schemas schemas/`
3. Reload Shell: `Alt+F2` → `r` (X11) or logout/login (Wayland).
4. Enable via `gnome-extensions enable radeon-top@mihaianghelin.ro`.
5. Verify topbar label appears with four metrics, values non-zero after 2s.
6. Open dropdown — rows present, temps populated.
7. Toggle per-core in prefs — rows appear without Shell reload.
8. Change interval — next tick aligns with new value.
9. Disable extension — indicator cleanly removed, no dangling timer (check `journalctl --user -f /usr/bin/gnome-shell` for warnings).

### Lint

Optional `eslint` with `eslint-plugin-gjs`; not blocking for v1.

## Polling strategy

Single `GLib.timeout_add_seconds(interval, _tick)` in the indicator instance. Sync reads on that callback — sysfs/procfs reads are microseconds, no UI jank concern. Stopping the timer on `disable()` is mandatory (checked at code review). No worker threads, no async — would be overengineering for this workload.

## Packaging

- `metadata.json` declares `shell-version: ["48"]`, UUID, name, description, url, settings-schema.
- `make install` / install script optional — `ln -s` is sufficient for dev. Release: `gnome-extensions pack` generates `.zip` suitable for extensions.gnome.org submission (future, out of v1 scope).

## Future extensions (non-commitments)

- NVIDIA support via a new `sources/gpuNvidia.js` + card-detect branch
- Extensions.gnome.org submission
- Historical sparklines in dropdown
- Click-to-copy stats

These motivate the `sources/` split but are not built now.
