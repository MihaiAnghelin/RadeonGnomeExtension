import Clutter from 'gi://Clutter';
import GObject from 'gi://GObject';
import St from 'gi://St';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';

import { bytes, temp, topbar } from './formatters.js';
import { readText, listDir, timeoutAddSeconds, sourceRemove } from './gio.js';
import { createReader as createCpuReader } from './sources/cpu.js';
import { createReader as createMemReader } from './sources/memory.js';
import { createReader as createGpuReader } from './sources/gpu.js';
import { findHwmonDir } from './sources/cardDetect.js';

export const RadeonIndicator = GObject.registerClass(
class RadeonIndicator extends PanelMenu.Button {
    _init(settings, cardPath, openPreferences) {
        super._init(0.0, 'Radeon Top');

        this._settings = settings;
        this._cardPath = cardPath;
        this._openPreferences = openPreferences;

        this._label = new St.Label({
            text: 'CPU --% RAM --/--% │ GPU --% VRAM --/--%',
            y_align: Clutter.ActorAlign.CENTER,
            style_class: 'radeon-top-label',
        });
        this.add_child(this._label);

        const fs = { readText, listDir };
        this._cpu = createCpuReader({ readText });
        this._mem = createMemReader({ readText });
        this._gpu = createGpuReader({
            readText,
            findHwmonDir: (cp) => findHwmonDir(fs, cp),
        });

        this._menuRows = {};
        this._buildMenu();
        this._applyFontSize();

        this._timerId = null;
        this._startTimer();

        this._settingsHandlerIds = [];
        for (const key of ['update-interval', 'show-per-core', 'show-temps', 'show-fan', 'topbar-format', 'font-size']) {
            const id = this._settings.connect(`changed::${key}`, () => {
                if (key === 'update-interval') this._startTimer();
                else if (key === 'topbar-format') {
                    if (this._lastSnap) this._renderLabel(this._lastSnap);
                } else if (key === 'font-size') this._applyFontSize();
                else this._buildMenu();
            });
            this._settingsHandlerIds.push(id);
        }
    }

    _applyFontSize() {
        const size = this._settings.get_int('font-size');
        this._label.set_style(size > 0 ? `font-size: ${size}pt;` : null);
    }

    _buildMenu() {
        this.menu.removeAll();
        this._menuRows = {};

        this._menuRows.cpu = this._addRow('CPU', '--');
        this._menuRows.mem = this._addRow('RAM', '--');
        this._menuRows.gpu = this._addRow('GPU', '--');
        this._menuRows.vram = this._addRow('VRAM', '--');

        if (this._settings.get_boolean('show-per-core')) {
            this._menuRows.cores = [];
            // Rows grow on first tick as per-core counts are discovered
        }

        if (this._settings.get_boolean('show-temps')) {
            this._menuRows.tempEdge = this._addRow('Temp edge', '--');
            this._menuRows.tempJunction = this._addRow('Temp junction', '--');
            this._menuRows.tempMemory = this._addRow('Temp memory', '--');
        }

        if (this._settings.get_boolean('show-fan')) {
            this._menuRows.fan = this._addRow('Fan', '--');
        }

        this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
        const prefsItem = new PopupMenu.PopupMenuItem('Preferences');
        prefsItem.connect('activate', () => {
            if (this._openPreferences) this._openPreferences();
        });
        this.menu.addMenuItem(prefsItem);
    }

    _addRow(label, value) {
        const item = new PopupMenu.PopupMenuItem('', { reactive: false });
        item.add_style_class_name('radeon-top-menu-row');
        item.label.set_text(label);
        const valueSt = new St.Label({
            text: value,
            x_align: Clutter.ActorAlign.END,
            x_expand: true,
        });
        item.add_child(valueSt);
        this.menu.addMenuItem(item);
        return { item, valueSt };
    }

    _setRow(row, text) {
        if (row) row.valueSt.set_text(text);
    }

    _startTimer() {
        sourceRemove(this._timerId);
        this._timerId = null;
        const interval = this._settings.get_int('update-interval');
        this._tick();
        this._timerId = timeoutAddSeconds(interval, () => this._tick());
    }

    _tick() {
        const snap = this._snapshot();
        this._lastSnap = snap;
        this._renderLabel(snap);
        this._renderMenu(snap);
    }

    _renderLabel(snap) {
        this._label.set_text(topbar(snap, this._settings.get_string('topbar-format')));
    }

    _renderMenu(snap) {
        this._setRow(this._menuRows.cpu, `${fmtPct(snap.cpu.percent)}%`);
        this._setRow(
            this._menuRows.mem,
            `${bytes(snap.mem.usedBytes)} / ${bytes(snap.mem.totalBytes)} (${fmtPct(snap.mem.percent)}%)`
        );
        this._setRow(this._menuRows.gpu, `${fmtPct(snap.gpu.busyPercent)}%`);
        this._setRow(
            this._menuRows.vram,
            `${bytes(snap.gpu.vramUsed)} / ${bytes(snap.gpu.vramTotal)} (${fmtPct(snap.gpu.vramPercent)}%)`
        );

        if (this._menuRows.cores) {
            while (this._menuRows.cores.length < snap.cpu.perCore.length) {
                const i = this._menuRows.cores.length;
                this._menuRows.cores.push(this._addRow(`CPU${i}`, '--'));
            }
            snap.cpu.perCore.forEach((p, i) => {
                this._setRow(this._menuRows.cores[i], `${fmtPct(p)}%`);
            });
        }

        this._setRow(this._menuRows.tempEdge, temp(snap.gpu.temps.edge));
        this._setRow(this._menuRows.tempJunction, temp(snap.gpu.temps.junction));
        this._setRow(this._menuRows.tempMemory, temp(snap.gpu.temps.memory));
        this._setRow(
            this._menuRows.fan,
            snap.gpu.fanRpm === null ? '--' : `${snap.gpu.fanRpm} RPM`
        );
    }

    _snapshot() {
        const cpu = safe(() => this._cpu.read(), { percent: null, perCore: [] });
        const mem = safe(() => this._mem.read(), {
            usedBytes: null, totalBytes: null, percent: null,
        });
        const gpu = safe(() => this._gpu.read(this._cardPath), {
            busyPercent: null, vramUsed: null, vramTotal: null, vramPercent: null,
            temps: { edge: null, junction: null, memory: null }, fanRpm: null,
        });
        return { cpu, mem, gpu };
    }

    destroy() {
        sourceRemove(this._timerId);
        this._timerId = null;
        if (this._settingsHandlerIds) {
            for (const id of this._settingsHandlerIds) this._settings.disconnect(id);
            this._settingsHandlerIds = null;
        }
        this._openPreferences = null;
        this._lastSnap = null;
        super.destroy();
    }
});

function safe(fn, fallback) {
    try { return fn(); }
    catch { return fallback; }
}

function fmtPct(n) {
    return n === null || n === undefined ? '--' : Math.round(n);
}
