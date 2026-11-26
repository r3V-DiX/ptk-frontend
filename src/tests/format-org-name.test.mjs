import test from 'node:test';
import assert from 'node:assert/strict';
import { formatOrgName } from '../lib/utils/string.ts';

test('formatOrgName sanitizes percent-encoded and malformed org names', async (t) => {
  await t.test('decodes %20 to spaces', () => {
    assert.equal(formatOrgName('QuantumEdge%20Labs'), 'QuantumEdge Labs');
    assert.equal(formatOrgName('ByteForge%20Systems'), 'ByteForge Systems');
    assert.equal(formatOrgName('ZenithWave%20Solutions'), 'ZenithWave Solutions');
  });

  await t.test('decodes multiple encoded characters like %26 and %2F', () => {
    assert.equal(formatOrgName('Alpha%20%26%20Omega'), 'Alpha & Omega');
  });

  await t.test('handles plus signs in encoded strings', () => {
    assert.equal(formatOrgName('DataBridge+Technologies'), 'DataBridge Technologies');
  });

  await t.test('handles normal names without change', () => {
    assert.equal(formatOrgName('ovaledge-scanning'), 'ovaledge-scanning');
    assert.equal(formatOrgName('Acme Corporation'), 'Acme Corporation');
  });

  await t.test('gracefully handles malformed URI strings without throwing', () => {
    assert.equal(formatOrgName('100% Security'), '100% Security');
    assert.equal(formatOrgName('100%20Security'), '100 Security');
  });

  await t.test('handles null, undefined, and empty string', () => {
    assert.equal(formatOrgName(null), '');
    assert.equal(formatOrgName(undefined), '');
    assert.equal(formatOrgName(''), '');
    assert.equal(formatOrgName('   '), '');
  });
});
