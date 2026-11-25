/**
 * Bulk Scan Tool results: per-target coverage and cross-target aggregation.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const { aggregateTools, toolGroup } = await import(
  pathToFileURL(path.resolve('src/app/dashboard/scans/bulk/[id]/bulk-scan-progress.ts')).href
);

const IDS = ['httpx', 'arjun', 'ffuf'];

test('timed_out counts as failed; pending is in progress only while live', () => {
  assert.equal(toolGroup('timed_out', false), 'failed');
  assert.equal(toolGroup('failed', false), 'failed');
  assert.equal(toolGroup('pending', true), 'running');
  assert.equal(toolGroup('pending', false), 'notRun');
  assert.equal(toolGroup(undefined, false), 'notRun');
  assert.equal(toolGroup('skipped', false), 'notRun');
  assert.equal(toolGroup('cancelled', false), 'notRun');
});

test('a tool failed on any target is failed, with the exact count', () => {
  const targets = [
    { statuses: { httpx: 'done', arjun: 'failed', ffuf: 'done' }, live: false },
    { statuses: { httpx: 'done', arjun: 'timed_out', ffuf: 'done' }, live: false },
  ];
  const rows = Object.fromEntries(aggregateTools(IDS, targets).map(row => [row.id, row]));
  assert.equal(rows.arjun.group, 'failed');
  assert.equal(rows.arjun.failed, 2);
  assert.equal(rows.arjun.targets, 2);
  assert.equal(rows.httpx.group, 'succeeded');
  assert.equal(rows.httpx.passed, 2);
});

test('failure wins over running, running over success, success over not run', () => {
  const targets = [
    { statuses: { httpx: 'done', arjun: 'running', ffuf: 'skipped' }, live: false },
    { statuses: { httpx: 'failed', arjun: 'done', ffuf: 'done' }, live: false },
  ];
  const rows = Object.fromEntries(aggregateTools(IDS, targets).map(row => [row.id, row.group]));
  assert.deepEqual(rows, { httpx: 'failed', arjun: 'running', ffuf: 'succeeded' });
});

test('findings are summed only when every target has them loaded', () => {
  const withFindings = (count) => ({ statuses: { httpx: 'done' }, live: false, findings: new Map([['httpx', { count }]]) });
  assert.equal(aggregateTools(['httpx'], [withFindings(2), withFindings(3)])[0].findings, 5);
  assert.equal(aggregateTools(['httpx'], [withFindings(2), { statuses: { httpx: 'done' }, live: false }])[0].findings, null);
  assert.equal(aggregateTools(['httpx'], [])[0].findings, null);
});
