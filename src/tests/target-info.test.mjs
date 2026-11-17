// Path: src/tests/target-info.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { buildRows, creatorName, methodLabel, newestScan, updatedDiffers } from '../features/targets/components/target-info.ts';
import { formatDateTimeZone } from '../lib/utils/time.ts';

const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const base = { is_group: false, created_at: '2026-10-28T12:40:00Z', updated_at: '2026-10-29T12:40:00Z', last_scanned_at: '2026-10-29T17:00:00Z', is_verified: false, score: 54.4 };
const scans = [
  { status: 'FAILED', started_at: '2026-10-20T10:00:00Z' },
  { status: 'COMPLETED', started_at: '2026-10-29T17:36:00Z', duration_seconds: 233, findings_count: 16 },
  { status: 'RUNNING', started_at: 'bad', created_at: '2026-10-25T10:00:00Z' },
];
const kinds = rows => rows.map(r => r.kind);

test('Target info helpers', async (t) => {
  await t.test('absolute date: valid, invalid, missing', () => {
    assert.match(formatDateTimeZone('2026-10-28T12:40:52Z'), /2026/);
    assert.equal(formatDateTimeZone('nope'), null);
    assert.equal(formatDateTimeZone(null), null);
  });
  await t.test('newest scan, with fallback to created_at and to last_scanned_at', () => {
    assert.equal(newestScan(scans).scan.status, 'COMPLETED');
    assert.equal(newestScan([scans[2]]).at, '2026-10-25T10:00:00Z');
    assert.equal(newestScan([]), null);
    const row = buildRows(base, []).find(r => r.kind === 'scan');
    assert.deepEqual([row.status, row.at], [null, base.last_scanned_at]);
  });
  await t.test('last updated rule', () => {
    assert.equal(updatedDiffers('2026-10-28T12:40:00Z', '2026-10-28T12:40:30Z'), false);
    assert.equal(updatedDiffers('2026-10-28T12:40:00Z', '2026-10-28T12:42:00Z'), true);
    assert.equal(updatedDiffers('2026-10-28T12:40:00Z', 'bad'), false);
  });
  await t.test('creator name and method label', () => {
    assert.equal(creatorName('  Ada  '), 'Ada');
    assert.equal(creatorName('   '), null);
    assert.equal(creatorName('x'.repeat(200)).length, 80);
    assert.equal(methodLabel('DNS_TXT'), 'DNS TXT');
    assert.equal(methodLabel('SOME_NEW_CODE'), 'Some new code');
    assert.equal(methodLabel(''), null);
  });
  await t.test('row builder', () => {
    assert.deepEqual(kinds(buildRows(base, scans)), ['added', 'scan', 'updated', 'ownership', 'score']);
    assert.deepEqual(kinds(buildRows({ ...base, last_scanned_at: null }, [])), ['added', 'updated', 'ownership', 'score']);
    assert.equal(buildRows(base, scans)[0].name, null);
    assert.equal(buildRows({ ...base, created_by_name: 'Ada L' }, scans)[0].name, 'Ada L');
    assert.deepEqual(kinds(buildRows({ ...base, is_group: true, last_scanned_at: null }, [])).includes('scan'), false);
    const v = buildRows({ ...base, is_verified: true, verified_at: '2026-10-30T11:20:00Z', verification_method: 'DNS_TXT' }, scans).find(r => r.kind === 'ownership');
    assert.deepEqual([v.verified, v.method], [true, 'DNS TXT']);
    assert.equal(buildRows({ ...base, score: 140 }, []).find(r => r.kind === 'score').score, 100);
  });
  await t.test('static: popup makes no requests and no raw HTML', () => {
    const d = read('../features/targets/components/TargetInfoDialog.tsx');
    for (const bad of ['dangerouslySetInnerHTML', 'fetch(', 'axios', 'localStorage', 'sessionStorage', 'innerHTML']) assert.ok(!d.includes(bad), bad);
    assert.ok(!read('../features/targets/components/TargetHeader.tsx').includes('dangerouslySetInnerHTML'));
  });
});
