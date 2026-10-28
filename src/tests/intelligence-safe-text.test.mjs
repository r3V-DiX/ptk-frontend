// Path: src/tests/intelligence-safe-text.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';

import { safeText } from '../features/targets/intelligence/safe-text.ts';

test('safeText: display sanitising for scan-derived strings', async (t) => {
  await t.test('passes ordinary hosts, ports and versions through unchanged', () => {
    assert.equal(safeText('api.acme.org'), 'api.acme.org');
    assert.equal(safeText('nginx 1.25.3'), 'nginx 1.25.3');
    assert.equal(safeText('<b>x</b>'), '<b>x</b>'); // React escapes markup; nothing to strip here
  });

  await t.test('strips bidi override / isolate marks used for spoofing', () => {
    assert.equal(safeText('evil\u202Emoc.com'), 'evilmoc.com');
    assert.equal(safeText('a\u2066b\u2069c'), 'abc');
  });

  await t.test('strips control and zero-width characters', () => {
    assert.equal(safeText('ho\u0000st\u0007.com'), 'host.com');
    assert.equal(safeText('ex​ample.org'), 'example.org');
    assert.equal(safeText('﻿host'), 'host');
  });

  await t.test('handles null / undefined / numbers', () => {
    assert.equal(safeText(null), '');
    assert.equal(safeText(undefined), '');
    assert.equal(safeText(443), '443');
  });

  await t.test('truncates overly long values', () => {
    const out = safeText('a'.repeat(500), 20);
    assert.equal(out.length, 22);
    assert.ok(out.endsWith('...'));
  });
});
