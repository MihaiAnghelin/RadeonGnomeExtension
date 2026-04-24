import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import { Extension } from 'resource:///org/gnome/shell/extensions/extension.js';

import { readText, listDir } from './gio.js';
import { findAmdCard } from './sources/cardDetect.js';
import { RadeonIndicator } from './indicator.js';

export default class RadeonTopExtension extends Extension {
    enable() {
        this._settings = this.getSettings();

        let cardPath;
        try {
            cardPath = findAmdCard({ readText, listDir });
        } catch (e) {
            Main.notifyError('Radeon Top', e.message);
            return;
        }

        this._indicator = new RadeonIndicator(
            this._settings,
            cardPath,
            () => this.openPreferences()
        );
        Main.panel.addToStatusArea(
            'radeon-top',
            this._indicator,
            this._settings.get_int('position-index'),
            this._settings.get_string('position')
        );

        this._positionHandlerIds = [];
        for (const key of ['position', 'position-index']) {
            const id = this._settings.connect(`changed::${key}`, () => this._movePosition());
            this._positionHandlerIds.push(id);
        }
    }

    _movePosition() {
        if (!this._indicator) return;
        // Relies on Main.panel._{left,center,right}Box private API — stable across
        // GNOME 42..48 but worth reviewing when bumping shell-version.
        const boxes = {
            left: Main.panel._leftBox,
            center: Main.panel._centerBox,
            right: Main.panel._rightBox,
        };
        const target = boxes[this._settings.get_string('position')] ?? boxes.left;
        const index = this._settings.get_int('position-index');
        const container = this._indicator.container;
        const parent = container.get_parent();
        if (parent) parent.remove_child(container);
        const clamped = Math.min(index, target.get_n_children());
        target.insert_child_at_index(container, clamped);
    }

    disable() {
        if (this._positionHandlerIds && this._settings) {
            for (const id of this._positionHandlerIds) this._settings.disconnect(id);
            this._positionHandlerIds = null;
        }
        if (this._indicator) {
            this._indicator.destroy();
            this._indicator = null;
        }
        this._settings = null;
    }
}
