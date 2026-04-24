import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import Gtk from 'gi://Gtk?version=4.0';
import { ExtensionPreferences } from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

export default class RadeonTopPrefs extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();

        const page = new Adw.PreferencesPage();
        window.add(page);

        const general = new Adw.PreferencesGroup({ title: 'General' });
        page.add(general);

        const interval = new Adw.SpinRow({
            title: 'Update interval (seconds)',
            adjustment: new Gtk.Adjustment({
                lower: 1, upper: 10, step_increment: 1, page_increment: 1,
            }),
        });
        settings.bind('update-interval', interval, 'value', Gio.SettingsBindFlags.DEFAULT);
        general.add(interval);

        const display = new Adw.PreferencesGroup({ title: 'Dropdown display' });
        page.add(display);

        const addSwitch = (key, title) => {
            const row = new Adw.SwitchRow({ title });
            settings.bind(key, row, 'active', Gio.SettingsBindFlags.DEFAULT);
            display.add(row);
        };

        addSwitch('show-per-core', 'Show per-core CPU bars');
        addSwitch('show-temps', 'Show GPU temperatures');
        addSwitch('show-fan', 'Show GPU fan RPM');
    }
}
