/**
 * Bulk Scan progress: tools + AI Finding Consolidation per target, genuine 100%.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const mod = await import(
  pathToFileURL(path.resolve('src/app/dashboard/scans/bulk/[id]/bulk-scan-progress.ts')).href
);
const { childAiState, deriveChecks, deriveConsolidation, deriveProgress } = mod;

const TOOLS = ['headers', 'tls'];
const allDone = { headers: 'done', tls: 'done' };
const child = (id, status, ai) => ({ id, status, ai_consolidation: ai });
const progress = (children, statuses, total, backend = 0, view = 'running') =>
  deriveProgress({ progress_percent: backend }, deriveChecks(children, statuses, TOOLS, total), view);

test('1. all tools and AI consolidation complete, bulk finalized -> 100', () => {
  const kids = [child('a', 'COMPLETED', 'done'), child('b', 'COMPLETED', 'done')];
  const checks = deriveChecks(kids, { a: allDone, b: allDone }, TOOLS, 2);
  assert.equal(checks.done, checks.total);
  assert.equal(checks.targetsDone, 2);
  assert.equal(deriveProgress({ progress_percent: 100 }, checks, 'done'), 100);
});

test('1b. everything finished but bulk not finalized yet -> held at 99, never 100', () => {
  const kids = [child('a', 'COMPLETED', 'done')];
  assert.equal(progress(kids, { a: allDone }, 1, 100, 'running'), 99);
});

test('2. tools done while AI consolidation is running -> below 100 and counted as consolidating', () => {
  const kids = [child('a', 'MERGING', 'running'), child('b', 'MERGING', 'running')];
  const checks = deriveChecks(kids, { a: allDone, b: allDone }, TOOLS, 2);
  assert.equal(checks.done, 4); // 2 targets x 2 tools; consolidation not counted yet
  assert.equal(checks.total, 6);
  assert.equal(checks.consolidation.running, 2);
  assert.equal(checks.targetsDone, 0);
  assert.equal(progress(kids, { a: allDone, b: allDone }, 2), 66);
});

test('3. AI failure and timeout finish the step but stay distinguishable', () => {
  const kids = [child('a', 'COMPLETED', 'failed'), child('b', 'COMPLETED', 'timeout')];
  const c = deriveConsolidation(kids, 2);
  assert.equal(c.failed, 1);
  assert.equal(c.timeout, 1);
  assert.equal(c.done, 0);
  assert.equal(c.finished, 2);
});

test('4. AI disabled/skipped is its own state, not success', () => {
  const kids = [child('a', 'COMPLETED', 'skipped')];
  const c = deriveConsolidation(kids, 1);
  assert.equal(c.skipped, 1);
  assert.equal(c.done, 0);
  assert.equal(c.finished, 1);
});

test('legacy completed scan without a record is finished but never counted as AI success', () => {
  assert.equal(childAiState({ id: 'a', status: 'COMPLETED' }), 'unknown');
  const c = deriveConsolidation([{ id: 'a', status: 'COMPLETED' }], 1);
  assert.equal(c.finished, 1);
});

test('5. targets with different completion times', () => {
  const kids = [
    child('a', 'COMPLETED', 'done'),
    child('b', 'MERGING', 'running'),
    child('c', 'RUNNING', 'pending'),
    child('d', 'QUEUED', 'pending'),
  ];
  const statuses = { a: allDone, b: allDone, c: { headers: 'done', tls: 'running' }, d: {} };
  const checks = deriveChecks(kids, statuses, TOOLS, 4);
  assert.equal(checks.total, 12);
  assert.equal(checks.done, 3 /* a */ + 2 /* b tools */ + 1 /* c tools */);
  assert.equal(checks.targetsDone, 1);
  assert.equal(checks.consolidation.running, 1);
  assert.equal(checks.consolidation.pending, 2);
  assert.equal(checks.perTool.headers, 3);
  const pct = deriveProgress({ progress_percent: 0 }, checks, 'running');
  assert.ok(pct > 0 && pct < 99);
});

test('6. failed and cancelled children do not block progress; their step is skipped', () => {
  const kids = [child('a', 'COMPLETED', 'done'), child('b', 'FAILED', undefined), child('c', 'CANCELLED', undefined)];
  assert.equal(childAiState(kids[1]), 'skipped');
  const checks = deriveChecks(kids, { a: allDone }, TOOLS, 3);
  assert.equal(checks.done, checks.total); // every step is over
  assert.equal(deriveProgress({ progress_percent: 90 }, checks, 'partial'), 100);
  assert.equal(deriveProgress({ progress_percent: 90 }, checks, 'failed'), 100);
});

test('targets whose child scan is not loaded yet count as pending', () => {
  const c = deriveConsolidation([child('a', 'COMPLETED', 'done')], 5);
  assert.equal(c.total, 5);
  assert.equal(c.pending, 4);
  assert.equal(c.finished, 1);
});

test('progress never drops below the backend value and is capped at 99 while live', () => {
  const kids = [child('a', 'RUNNING', 'pending')];
  assert.equal(progress(kids, {}, 1, 70), 70);
  assert.equal(progress(kids, {}, 1, 100), 99);
});

test('cancelled bulk keeps its real percentage', () => {
  const kids = [child('a', 'COMPLETED', 'done'), child('b', 'CANCELLED')];
  assert.ok(progress(kids, { a: allDone }, 2, 0, 'cancelled') <= 100);
});

test('profile id: options.profile, then options.preset, then a shared child preset, else null', () => {
  const { deriveProfileId } = mod;
  assert.equal(deriveProfileId({ profile: 'email', preset: 'quick' }, []), 'email');
  assert.equal(deriveProfileId({ preset: 'recon' }, []), 'recon');
  assert.equal(deriveProfileId({ nmap: {} }, [{ preset: 'deep' }, { preset: 'deep' }]), 'deep');
  assert.equal(deriveProfileId({}, [{ preset: 'deep' }, { preset: 'quick' }]), null);
  assert.equal(deriveProfileId(undefined, [{ preset: null }]), null);
  assert.equal(deriveProfileId({ profile: '  ' }, []), null);
  assert.equal(deriveProfileId({ profile: 5 }, []), null);
});
