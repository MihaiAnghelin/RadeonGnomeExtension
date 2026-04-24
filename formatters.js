export function bytes(n) {
    if (n === null || n === undefined) return '--';
    if (n < 1024) return `${n}B`;
    if (n < 1024 ** 2) return `${(n / 1024).toFixed(1)}K`;
    if (n < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(1)}M`;
    return `${(n / 1024 ** 3).toFixed(1)}G`;
}

export function temp(milliC) {
    if (milliC === null || milliC === undefined) return '--';
    return `${Math.round(milliC / 1000)}°C`;
}

function pct(n) {
    return n === null || n === undefined ? '--' : Math.round(n);
}

export function topbar(snap) {
    const cpu = pct(snap.cpu.percent);
    const ramUsed = bytes(snap.mem.usedBytes);
    const ramPct = pct(snap.mem.percent);
    const gpu = pct(snap.gpu.busyPercent);
    const vramUsed = bytes(snap.gpu.vramUsed);
    const vramPct = pct(snap.gpu.vramPercent);
    return `CPU ${cpu}% RAM ${ramUsed}/${ramPct}% │ GPU ${gpu}% VRAM ${vramUsed}/${vramPct}%`;
}
