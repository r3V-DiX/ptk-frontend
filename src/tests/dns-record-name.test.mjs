import test from 'node:test';
import assert from 'node:assert/strict';
import { relativeRecordName } from '../features/targets/lib/dns-record-name.ts';

test('relativeRecordName strips the registrable domain', async (t) => {
  const cases = [
    ['_ptk-challenge.ajinkyaspace.online', '_ptk-challenge'],
    ['_ptk-challenge.admin.ajinkyaspace.online', '_ptk-challenge.admin'],
    ['_ptk-challenge.abc.xyz.com', '_ptk-challenge.abc'],
    ['_ptk-challenge.a.b.example.co.uk', '_ptk-challenge.a.b'],
    ['_ptk-challenge.example.co.uk', '_ptk-challenge'],
  ];
  for (const [full, expected] of cases) {
    await t.test(full, () => assert.equal(relativeRecordName(full), expected));
  }

  await t.test('returns null when there is no registrable domain', () => {
    assert.equal(relativeRecordName('_ptk-challenge.localhost'), null);
    assert.equal(relativeRecordName('_ptk-challenge.10.0.0.1'), null);
  });
});
