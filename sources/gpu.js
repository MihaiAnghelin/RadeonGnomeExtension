function toInt(text) {
    if (text === undefined || text === null) return null;
    const n = parseInt(String(text).trim(), 10);
    return Number.isFinite(n) ? n : null;
}

export function parse(map) {
    const busyPercent = toInt(map.gpu_busy_percent);
    const vramUsed = toInt(map.mem_info_vram_used);
    const vramTotal = toInt(map.mem_info_vram_total);
    const vramPercent =
        vramUsed !== null && vramTotal !== null && vramTotal > 0
            ? Math.round((vramUsed / vramTotal) * 100)
            : null;
    return {
        busyPercent,
        vramUsed,
        vramTotal,
        vramPercent,
        temps: {
            edge: toInt(map.temp1_input),
            junction: toInt(map.temp2_input),
            memory: toInt(map.temp3_input),
        },
        fanRpm: toInt(map.fan1_input),
    };
}

const CARD_FILES = [
    'gpu_busy_percent',
    'mem_info_vram_used',
    'mem_info_vram_total',
];

const HWMON_FILES = ['temp1_input', 'temp2_input', 'temp3_input', 'fan1_input'];

function tryRead(readText, path) {
    try {
        return readText(path);
    } catch {
        return null;
    }
}

export function createReader({ readText, findHwmonDir }) {
    return {
        read(cardPath) {
            const map = {};
            for (const name of CARD_FILES) {
                map[name] = tryRead(readText, `${cardPath}/device/${name}`);
            }
            let hwmonDir = null;
            try {
                hwmonDir = findHwmonDir
                    ? findHwmonDir(cardPath)
                    : `${cardPath}/device/hwmon/hwmon0`;
            } catch {
                hwmonDir = null;
            }
            if (hwmonDir) {
                for (const name of HWMON_FILES) {
                    map[name] = tryRead(readText, `${hwmonDir}/${name}`);
                }
            }
            return parse(map);
        },
    };
}
