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

export const DEFAULT_TOPBAR_TEMPLATE =
    'CPU {cpu_pct}% RAM {ram_used}/{ram_pct}% │ GPU {gpu_pct}% VRAM {vram_used}/{vram_pct}%';

const PLACEHOLDERS = {
    cpu_pct: (s) => `${pct(s.cpu.percent)}`,
    ram_used: (s) => bytes(s.mem.usedBytes),
    ram_total: (s) => bytes(s.mem.totalBytes),
    ram_pct: (s) => `${pct(s.mem.percent)}`,
    gpu_pct: (s) => `${pct(s.gpu.busyPercent)}`,
    vram_used: (s) => bytes(s.gpu.vramUsed),
    vram_total: (s) => bytes(s.gpu.vramTotal),
    vram_pct: (s) => `${pct(s.gpu.vramPercent)}`,
    gpu_temp_edge: (s) => temp(s.gpu.temps?.edge),
    gpu_temp_junction: (s) => temp(s.gpu.temps?.junction),
    gpu_temp_memory: (s) => temp(s.gpu.temps?.memory),
    fan_rpm: (s) => (s.gpu.fanRpm === null || s.gpu.fanRpm === undefined ? '--' : `${s.gpu.fanRpm}`),
};

export const TOPBAR_PLACEHOLDERS = Object.keys(PLACEHOLDERS);

export function topbar(snap, template) {
    const tpl = template && template.length > 0 ? template : DEFAULT_TOPBAR_TEMPLATE;
    return tpl.replace(/\{(\w+)\}/g, (match, key) => {
        const fn = PLACEHOLDERS[key];
        return fn ? fn(snap) : match;
    });
}
