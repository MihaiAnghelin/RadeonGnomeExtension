const CARD_RE = /^card\d+$/;

export function findAmdCard({ listDir, readText }) {
    const entries = listDir('/sys/class/drm');
    const cards = entries.filter((e) => CARD_RE.test(e)).sort();
    for (const name of cards) {
        const cardPath = `/sys/class/drm/${name}`;
        let vendor;
        try {
            vendor = readText(`${cardPath}/device/vendor`).trim();
        } catch {
            continue;
        }
        if (vendor === '0x1002') return cardPath;
    }
    throw new Error('No AMD GPU found');
}

export function findHwmonDir({ listDir }, cardPath) {
    const base = `${cardPath}/device/hwmon`;
    let entries;
    try {
        entries = listDir(base);
    } catch {
        return null;
    }
    const dirs = (entries ?? []).filter((e) => /^hwmon\d+$/.test(e)).sort();
    if (dirs.length === 0) return null;
    return `${base}/${dirs[0]}`;
}
