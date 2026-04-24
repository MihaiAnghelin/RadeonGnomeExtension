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

        const positionValues = ['left', 'center', 'right'];
        const positionModel = new Gtk.StringList();
        for (const label of ['Left', 'Center', 'Right']) positionModel.append(label);
        const positionRow = new Adw.ComboRow({
            title: 'Topbar position',
            model: positionModel,
            selected: Math.max(0, positionValues.indexOf(settings.get_string('position'))),
        });
        positionRow.connect('notify::selected', () => {
            const next = positionValues[positionRow.selected];
            if (settings.get_string('position') !== next) settings.set_string('position', next);
        });
        const positionHandler = settings.connect('changed::position', () => {
            const idx = positionValues.indexOf(settings.get_string('position'));
            if (idx >= 0 && idx !== positionRow.selected) positionRow.selected = idx;
        });
        positionRow.connect('destroy', () => settings.disconnect(positionHandler));
        general.add(positionRow);

        const indexRow = new Adw.SpinRow({
            title: 'Position index',
            subtitle: '0 = closest to the edge; higher = toward center',
            adjustment: new Gtk.Adjustment({
                lower: 0, upper: 20, step_increment: 1, page_increment: 1,
            }),
        });
        settings.bind('position-index', indexRow, 'value', Gio.SettingsBindFlags.DEFAULT);
        general.add(indexRow);

        const fontSizeRow = new Adw.SpinRow({
            title: 'Font size',
            subtitle: '0 inherits the GNOME Shell topbar size; 6–32 set an explicit point size',
            adjustment: new Gtk.Adjustment({
                lower: 0, upper: 32, step_increment: 1, page_increment: 2,
            }),
        });
        settings.bind('font-size', fontSizeRow, 'value', Gio.SettingsBindFlags.DEFAULT);
        general.add(fontSizeRow);

        const format = new Adw.PreferencesGroup({
            title: 'Topbar format',
            description: 'Placeholders: {cpu_pct}, {ram_used}, {ram_total}, {ram_pct}, {gpu_pct}, {vram_used}, {vram_total}, {vram_pct}, {gpu_temp_edge}, {gpu_temp_junction}, {gpu_temp_memory}, {fan_rpm}. Null values render as --. Leave empty to use the default.',
        });
        page.add(format);

        const formatRow = new Adw.EntryRow({ title: 'Template' });
        settings.bind('topbar-format', formatRow, 'text', Gio.SettingsBindFlags.DEFAULT);
        format.add(formatRow);

        const resetRow = new Adw.ActionRow({
            title: 'Reset to default',
            subtitle: 'CPU {cpu_pct}% RAM {ram_used}/{ram_pct}% │ GPU {gpu_pct}% VRAM {vram_used}/{vram_pct}%',
            activatable: true,
        });
        resetRow.connect('activated', () => settings.reset('topbar-format'));
        format.add(resetRow);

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
