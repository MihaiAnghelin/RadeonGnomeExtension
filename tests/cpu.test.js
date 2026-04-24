import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse, createReader } from '../sources/cpu.js';

const a = readFileSync('tests/fixtures/proc_stat_a.txt', 'utf8');
const b = readFileSync('tests/fixtures/proc_stat_b.txt', 'utf8');

test('parse with null prev returns zero percents and a next state', () => {
    const { next, percent, perCore } = parse(a, null);
    assert.equal(percent, 0);
    assert.deepEqual(perCore, [0, 0, 0, 0]);
    assert.equal(next.agg.total, 10000);
    assert.equal(next.agg.idle, 8500);
    assert.equal(next.cores.length, 4);
});

test('parse computes aggregate percent from delta', () => {
    const first = parse(a, null);
    const { percent } = parse(b, first.next);
    assert.equal(percent, 20);
});

test('parse computes per-core percents from delta', () => {
    const first = parse(a, null);
    const { perCore } = parse(b, first.next);
    assert.equal(perCore[0], 27);
    assert.equal(perCore.length, 4);
});

test('parse skips malformed lines without throwing', () => {
    const garbage = 'not-a-cpu-line\n' + a;
    const result = parse(garbage, null);
    assert.equal(result.next.cores.length, 4);
});

test('createReader accepts a file-reader function and returns a stateful read', () => {
    const queue = [a, b];
    const reader = createReader({ readText: () => queue.shift() });
    const first = reader.read();
    assert.equal(first.percent, 0);
    const second = reader.read();
    assert.equal(second.percent, 20);
});
