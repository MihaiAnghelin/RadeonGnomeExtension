import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse, createReader } from '../sources/memory.js';

const meminfo = readFileSync('tests/fixtures/proc_meminfo.txt', 'utf8');

test('parse returns used, total, and percent', () => {
    const { usedBytes, totalBytes, percent } = parse(meminfo);
    assert.equal(totalBytes, 65691604 * 1024);
    assert.equal(usedBytes, (65691604 - 31714752) * 1024);
    assert.equal(percent, 52);
});

test('parse returns nulls when keys missing', () => {
    const { usedBytes, totalBytes, percent } = parse('SomeOtherKey: 123 kB\n');
    assert.equal(usedBytes, null);
    assert.equal(totalBytes, null);
    assert.equal(percent, null);
});

test('createReader reads via injected reader', () => {
    const reader = createReader({ readText: () => meminfo });
    const { percent } = reader.read();
    assert.equal(percent, 52);
});
