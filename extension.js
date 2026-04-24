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
        Main.panel.addToStatusArea('radeon-top', this._indicator, 0, 'right');
    }

    disable() {
        if (this._indicator) {
            this._indicator.destroy();
            this._indicator = null;
        }
        this._settings = null;
    }
}
