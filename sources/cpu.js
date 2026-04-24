function sumFields(fields) {
    // fields: [user, nice, system, idle, iowait, irq, softirq, steal, guest, guest_nice]
    // Treat `idle` (and `iowait` when present) as not-busy time.
    const total = fields.reduce((a, b) => a + b, 0);
    const idle = fields[3] + (fields[4] ?? 0);
    return { total, idle };
}

function parseStatLines(text) {
    const agg = { total: 0, idle: 0 };
    const cores = [];
    for (const line of text.split('\n')) {
        if (!line.startsWith('cpu')) continue;
        const parts = line.trim().split(/\s+/);
        const label = parts[0];
        const nums = parts.slice(1).map(Number).filter(n => Number.isFinite(n));
        if (nums.length < 4) continue;
        const sample = sumFields(nums);
        if (label === 'cpu') {
            agg.total = sample.total;
            agg.idle = sample.idle;
        } else if (/^cpu\d+$/.test(label)) {
            cores.push(sample);
        }
    }
    return { agg, cores };
}

function deltaPercent(prev, curr) {
    const totalDelta = curr.total - prev.total;
    const idleDelta = curr.idle - prev.idle;
    if (totalDelta <= 0) return 0;
    return Math.round(((totalDelta - idleDelta) / totalDelta) * 100);
}

export function parse(text, prev) {
    const curr = parseStatLines(text);
    if (prev === null || prev === undefined) {
        return {
            next: curr,
            percent: 0,
            perCore: curr.cores.map(() => 0),
        };
    }
    const percent = deltaPercent(prev.agg, curr.agg);
    const perCore = curr.cores.map((c, i) => {
        const p = prev.cores[i];
        return p ? deltaPercent(p, c) : 0;
    });
    return { next: curr, percent, perCore };
}

export function createReader({ readText }) {
    let prev = null;
    return {
        read() {
            const text = readText('/proc/stat');
            const { next, percent, perCore } = parse(text, prev);
            prev = next;
            return { percent, perCore };
        },
    };
}
