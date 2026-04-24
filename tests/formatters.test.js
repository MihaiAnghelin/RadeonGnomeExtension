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
