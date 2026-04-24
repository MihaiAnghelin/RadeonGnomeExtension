function kbOf(text, key) {
    const re = new RegExp(`^${key}:\\s+(\\d+)\\s+kB`, 'm');
    const m = text.match(re);
    return m ? Number(m[1]) * 1024 : null;
}

export function parse(text) {
    const totalBytes = kbOf(text, 'MemTotal');
    const availBytes = kbOf(text, 'MemAvailable');
    if (totalBytes === null || availBytes === null) {
        return { usedBytes: null, totalBytes: null, percent: null };
    }
    const usedBytes = totalBytes - availBytes;
    const percent = Math.round((usedBytes / totalBytes) * 100);
    return { usedBytes, totalBytes, percent };
}

export function createReader({ readText }) {
    return {
        read() {
            return parse(readText('/proc/meminfo'));
        },
    };
}
