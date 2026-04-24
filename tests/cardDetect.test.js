import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findAmdCard, findHwmonDir } from '../sources/cardDetect.js';

function makeFs({ entries = {}, reads = {} }) {
    return {
        listDir: (path) => entries[path] ?? [],
        readText: (path) => {
            if (!(path in reads)) throw new Error('ENOENT ' + path);
            return reads[path];
        },
    };
}

test('findAmdCard returns first card whose vendor is 0x1002', () => {
    const fs = makeFs({
        entries: {
            '/sys/class/drm': ['card0', 'card0-DP-1', 'card1', 'renderD128', 'version'],
        },
        reads: {
            '/sys/class/drm/card0/device/vendor': '0x8086\n',
            '/sys/class/drm/card1/device/vendor': '0x1002\n',
        },
    });
    assert.equal(findAmdCard(fs), '/sys/class/drm/card1');
});

test('findAmdCard throws when no AMD card present', () => {
    const fs = makeFs({
        entries: { '/sys/class/drm': ['card0'] },
        reads: { '/sys/class/drm/card0/device/vendor': '0x8086\n' },
    });
    assert.throws(() => findAmdCard(fs), /No AMD GPU/);
});

test('findHwmonDir returns first hwmon subdir', () => {
    const fs = makeFs({
        entries: { '/sys/class/drm/card0/device/hwmon': ['hwmon3'] },
    });
    assert.equal(
        findHwmonDir(fs, '/sys/class/drm/card0'),
        '/sys/class/drm/card0/device/hwmon/hwmon3'
    );
});

test('findHwmonDir returns null when hwmon missing', () => {
    const fs = makeFs({ entries: {} });
    assert.equal(findHwmonDir(fs, '/sys/class/drm/card0'), null);
});
