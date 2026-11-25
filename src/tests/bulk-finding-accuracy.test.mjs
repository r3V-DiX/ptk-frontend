/**
 * Bulk Scan data accuracy: findings belong to child scans (not hostnames), and evidence is shown and copied as recorded.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const load = (file) => import(pathToFileURL(path.resolve(file)).href);
const { findingScanId, groupFindingsByScan, scanLabels } = await load('src/app/dashboard/scans/bulk/[id]/bulk-scan-progress.ts');
const { plainEvidence, parseEvidence } = await load('src/features/scans/lib/scan-findings-utils.ts');

const f = (id, scan, host = 'example.com') => ({ id, target: host, scan_id: scan, scan_info: { scan_id: scan } });

test('findings are grouped by child scan id, so a shared hostname never merges scans', () => {
  const findings = [f('a', 's1'), f('b', 's1'), f('c', 's2')]; // s1 and s2 are both "example.com"
  const byScan = groupFindingsByScan(findings);
  assert.deepEqual(byScan.get('s1').map((x) => x.id), ['a', 'b']);
  assert.deepEqual(byScan.get('s2').map((x) => x.id), ['c']);
});

test('scan_info.scan_id wins; a finding with no scan id is attributed to nobody', () => {
  assert.equal(findingScanId({ scan_id: 'x', scan_info: { scan_id: 'y' } }), 'y');
  assert.equal(findingScanId({ scan_id: 'x' }), 'x');
  assert.equal(findingScanId({ scan_info: {} }), null);
  assert.equal(groupFindingsByScan([{ id: 'n', target: 'example.com' }]).size, 0);
});

test('duplicate hostnames get distinct labels; unique ones stay plain', () => {
  const findings = [f('a', 's1'), f('b', 's2'), f('c', 's3', 'other.com'), f('d', 's1')];
  const labels = scanLabels(findings, (x) => x.target);
  assert.equal(labels.get('a'), 'example.com (1)');
  assert.equal(labels.get('d'), 'example.com (1)');
  assert.equal(labels.get('b'), 'example.com (2)');
  assert.equal(labels.get('c'), 'other.com');
});

test('evidence is only trimmed: content, markdown and blank lines survive', () => {
  const raw = '\n  # Heading kept\n$ curl -I https://x\n\n\n\nHTTP/1.1 200\n';
  const shown = plainEvidence(raw);
  assert.equal(shown, '# Heading kept\n$ curl -I https://x\n\n\n\nHTTP/1.1 200');
  assert.equal(parseEvidence(shown).map((line) => line.text).join('\n'), shown);
});

test('non-string evidence is empty, never a placeholder', () => {
  assert.equal(plainEvidence(null), '');
  assert.equal(plainEvidence(undefined), '');
  assert.equal(plainEvidence(42), '');
});
