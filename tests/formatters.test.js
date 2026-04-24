import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bytes } from '../formatters.js';

test('bytes formats GB with one decimal', () => {
    assert.equal(bytes(11705057280), '10.9G');
});

test('bytes formats MB when under 1G', () => {
    assert.equal(bytes(536870912), '512.0M');
});

test('bytes formats KB when under 1M', () => {
    assert.equal(bytes(2048), '2.0K');
});

test('bytes formats raw bytes when under 1K', () => {
    assert.equal(bytes(512), '512B');
});

test('bytes handles zero', () => {
    assert.equal(bytes(0), '0B');
});

test('bytes handles null as --', () => {
    assert.equal(bytes(null), '--');
});

import { temp, topbar } from '../formatters.js';

test('temp converts millideg to degC with suffix', () => {
    assert.equal(temp(45000), '45°C');
});

test('temp rounds to nearest integer', () => {
    assert.equal(temp(45499), '45°C');
    assert.equal(temp(45500), '46°C');
});

test('temp returns -- for null', () => {
    assert.equal(temp(null), '--');
});

test('topbar renders full snapshot', () => {
    const snap = {
        cpu: { percent: 23 },
        mem: { usedBytes: 8.2 * 1024 ** 3, totalBytes: 12.6 * 1024 ** 3, percent: 65 },
        gpu: { busyPercent: 42, vramUsed: 11.4 * 1024 ** 3, vramTotal: 12.6 * 1024 ** 3, vramPercent: 90 },
    };
    assert.equal(
        topbar(snap),
        'CPU 23% RAM 8.2G/65% │ GPU 42% VRAM 11.4G/90%'
    );
});

test('topbar renders -- for missing fields', () => {
    const snap = {
        cpu: { percent: null },
        mem: { usedBytes: null, totalBytes: null, percent: null },
        gpu: { busyPercent: null, vramUsed: null, vramTotal: null, vramPercent: null },
    };
    assert.equal(
        topbar(snap),
        'CPU --% RAM --/--% │ GPU --% VRAM --/--%'
    );
});
