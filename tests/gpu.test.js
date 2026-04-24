import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse, createReader } from '../sources/gpu.js';

function fx(name) {
    return readFileSync(`tests/fixtures/${name}.txt`, 'utf8');
}

const fullMap = {
    gpu_busy_percent: fx('gpu_busy_percent'),
    mem_info_vram_used: fx('mem_info_vram_used'),
    mem_info_vram_total: fx('mem_info_vram_total'),
    temp1_input: fx('temp1_input'),
    temp2_input: fx('temp2_input'),
    temp3_input: fx('temp3_input'),
    fan1_input: fx('fan1_input'),
};

test('parse returns full snapshot when all files present', () => {
    const snap = parse(fullMap);
    assert.equal(snap.busyPercent, 42);
    assert.equal(snap.vramUsed, 11705057280);
    assert.equal(snap.vramTotal, 12868124672);
    assert.equal(snap.vramPercent, 91);
    assert.deepEqual(snap.temps, { edge: 45000, junction: 52000, memory: 40000 });
    assert.equal(snap.fanRpm, 1200);
});

test('parse returns null for missing keys', () => {
    const snap = parse({});
    assert.equal(snap.busyPercent, null);
    assert.equal(snap.vramUsed, null);
    assert.equal(snap.vramTotal, null);
    assert.equal(snap.vramPercent, null);
    assert.deepEqual(snap.temps, { edge: null, junction: null, memory: null });
    assert.equal(snap.fanRpm, null);
});

test('createReader reads all files through injected reader', () => {
    const reader = createReader({
        readText: (path) => {
            const key = path.split('/').pop();
            return fullMap[key];
        },
    });
    const snap = reader.read('/sys/class/drm/card0');
    assert.equal(snap.busyPercent, 42);
});

test('createReader returns nulls when reader throws for a file', () => {
    const reader = createReader({
        readText: (path) => {
            if (path.endsWith('fan1_input')) throw new Error('ENOENT');
            const key = path.split('/').pop();
            return fullMap[key];
        },
    });
    const snap = reader.read('/sys/class/drm/card0');
    assert.equal(snap.fanRpm, null);
    assert.equal(snap.busyPercent, 42);
});
