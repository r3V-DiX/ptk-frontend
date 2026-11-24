/**
 * src/tests/scan-loader-terminal-sync.test.mjs
 *
 * Verifies scan loader / status-sync fixes:
 *  1. Stale poll/WS responses can't move a scan backwards (monotonic status).
 *  2. Loaders animate only for live statuses (not failed/cancelled/timeout).
 *  3. ScanProgressBar stays mounted through 'merging' (no unmount/remount flicker).
 *  4. Progress never moves backwards while live.
 *  5. Stale 'running' engines on terminal scans are rendered static.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const polling = read('features/scans/hooks/use-scan-polling.ts');
const detail = read('features/scans/hooks/use-scan-detail.ts');
const page = read('app/dashboard/scans/[id]/page.tsx');
const risk = read('features/scans/components/ScanRiskOverviewCard.tsx');
const pipeline = read('components/scans/ops/ScanPipeline.tsx');

// Mirror of the helpers in use-scan-polling.ts (source is asserted to match below).
const RANK = { queued: 0, initializing: 1, running: 2, merging: 3, cancelling: 4, completed: 5, failed: 5, cancelled: 5, timeout: 5 };
const isForward = (cur, next) => cur === null || RANK[next] >= RANK[cur];
const LIVE = new Set(['queued', 'initializing', 'running', 'merging', 'cancelling']);
const isLive = (s) => !!s && LIVE.has(s);

test('scan loader / status sync', async (t) => {
  await t.test('source defines the same rank table and live set', () => {
    for (const [k, v] of Object.entries(RANK)) {
      assert.match(polling, new RegExp(`${k}:\\s*${v}`), `rank for ${k}`);
    }
    assert.match(polling, /export function isForwardStatus/);
    assert.match(polling, /export function isLiveScanStatus/);
  });

  await t.test('stale RUNNING after MERGING is rejected; forward and equal accepted', () => {
    assert.equal(isForward('merging', 'running'), false);
    assert.equal(isForward('running', 'merging'), true);
    assert.equal(isForward('merging', 'merging'), true);
    assert.equal(isForward('merging', 'completed'), true);
    assert.equal(isForward('completed', 'running'), false);
    assert.equal(isForward(null, 'running'), true);
  });

  await t.test('both poll and WebSocket paths apply the guard and reset per scan', () => {
    assert.match(polling, /isForwardStatus\(lastStatusRef\.current, data\.status\)/);
    assert.match(polling, /isForwardStatus\(lastStatusRef\.current, normalizedStatus\)/);
    assert.match(polling, /lastStatusRef\.current = null;/);
  });

  await t.test('only live statuses animate loaders', () => {
    for (const s of ['queued', 'initializing', 'running', 'merging', 'cancelling']) assert.equal(isLive(s), true);
    for (const s of ['completed', 'failed', 'cancelled', 'timeout', null, undefined]) assert.equal(isLive(s), false);
  });

  await t.test('risk card animations are driven by showLoaders, not !isCompleted', () => {
    assert.match(risk, /const showLoaders = isLive \?\? !isCompleted;/);
    assert.equal(/\{!isCompleted \|\| score == null/.test(risk), false);
    assert.equal(/\{!isCompleted && \(\s*<span className="animate-ping/.test(risk), false);
    assert.match(page, /isLive=\{isLive\}/);
  });

  await t.test('progress bar stays mounted for running and merging', () => {
    assert.match(page, /\(currentStatus === 'running' \|\| currentStatus === 'merging'\) && \(\s*<ScanProgressBar/);
  });

  await t.test('progress never regresses while live (clamp) but terminal passes through', () => {
    assert.match(detail, /Math\.max\(rawProgress, maxSoFar\)/);
    assert.match(detail, /isLiveScanStatus\(currentStatus\)/);
    let max = 0;
    const clamp = (raw, live) => (live ? (max = Math.max(max, raw)) : raw);
    assert.equal(clamp(92, true), 92);
    assert.equal(clamp(90, true), 92);
    assert.equal(clamp(100, false), 100);
  });

  await t.test('pipeline view settles stale running engines on terminal scans', () => {
    assert.match(pipeline, /scanStatus === 'failed'\) status = 'failed'/);
    assert.match(pipeline, /scanStatus === 'timeout'\) status = 'timed_out'/);
    assert.match(pipeline, /scanStatus === 'cancelled'\) status = 'cancelled'/);
  });

  await t.test('live progress is capped below 100; only terminal passes the server value', () => {
    assert.match(detail, /Math\.min\(99, Math\.max\(rawProgress, maxSoFar\)\)/);
    let max = 0;
    const shown = (raw, live) => (live ? Math.min(99, (max = Math.max(max, raw))) : raw);
    assert.equal(shown(100, true), 99);   // stale/early 100 from a live scan
    assert.equal(shown(85, true), 99);    // merging frame can't drag it back below the clamp
    assert.equal(shown(92, true), 99);
    assert.equal(shown(100, false), 100); // backend-confirmed COMPLETED
  });
});
