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
            0,
            this._settings.get_string('position')
        );

        this._positionHandlerId = this._settings.connect('changed::position', () => {
            this._movePosition();
        });
    }

    _movePosition() {
        if (!this._indicator) return;
        const boxes = {
            left: Main.panel._leftBox,
            center: Main.panel._centerBox,
            right: Main.panel._rightBox,
        };
        const target = boxes[this._settings.get_string('position')] ?? boxes.left;
        const container = this._indicator.container;
        const parent = container.get_parent();
        if (parent === target) return;
        if (parent) parent.remove_child(container);
        target.insert_child_at_index(container, 0);
    }

    disable() {
        if (this._positionHandlerId && this._settings) {
            this._settings.disconnect(this._positionHandlerId);
            this._positionHandlerId = null;
        }
        if (this._indicator) {
            this._indicator.destroy();
            this._indicator = null;
        }
        this._settings = null;
    }
}
