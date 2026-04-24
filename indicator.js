import Clutter from 'gi://Clutter';
import GObject from 'gi://GObject';
import St from 'gi://St';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';

import { topbar } from './formatters.js';
import { readText, listDir, timeoutAddSeconds, sourceRemove } from './gio.js';
import { createReader as createCpuReader } from './sources/cpu.js';
import { createReader as createMemReader } from './sources/memory.js';
import { createReader as createGpuReader } from './sources/gpu.js';
import { findHwmonDir } from './sources/cardDetect.js';

export const RadeonIndicator = GObject.registerClass(
class RadeonIndicator extends PanelMenu.Button {
    _init(settings, cardPath) {
        super._init(0.0, 'Radeon Top');

        this._settings = settings;
        this._cardPath = cardPath;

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

        this._timerId = null;
        this._startTimer();

        this._settingsHandlerId = this._settings.connect(
            'changed::update-interval',
            () => this._startTimer()
        );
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
        this._label.set_text(topbar(snap));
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
        if (this._settingsHandlerId) {
            this._settings.disconnect(this._settingsHandlerId);
            this._settingsHandlerId = null;
        }
        super.destroy();
    }
});

function safe(fn, fallback) {
    try { return fn(); }
    catch { return fallback; }
}
