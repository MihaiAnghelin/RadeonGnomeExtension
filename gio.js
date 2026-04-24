import Gio from 'gi://Gio';
import GLib from 'gi://GLib';

function decode(bytes) {
    const decoder = new TextDecoder('utf-8');
    return decoder.decode(bytes);
}

export function readText(path) {
    const file = Gio.File.new_for_path(path);
    const [ok, contents] = file.load_contents(null);
    if (!ok) throw new Error(`read failed: ${path}`);
    return decode(contents);
}

export function listDir(path) {
    const dir = Gio.File.new_for_path(path);
    let enumerator;
    try {
        enumerator = dir.enumerate_children(
            'standard::name',
            Gio.FileQueryInfoFlags.NONE,
            null
        );
    } catch (e) {
        throw new Error(`listDir failed: ${path}: ${e.message}`);
    }
    const names = [];
    let info;
    while ((info = enumerator.next_file(null)) !== null) {
        names.push(info.get_name());
    }
    enumerator.close(null);
    return names;
}

// Re-export GLib.timeout_add_seconds plumbing so indicator.js doesn't import gi directly
export function timeoutAddSeconds(seconds, callback) {
    return GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, seconds, () => {
        callback();
        return GLib.SOURCE_CONTINUE;
    });
}

export function sourceRemove(id) {
    if (id) GLib.Source.remove(id);
}
