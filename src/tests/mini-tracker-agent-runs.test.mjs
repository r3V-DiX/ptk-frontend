// Path: src/tests/mini-tracker-agent-runs.test.mjs
// AI Pentest assessments in the global mini tracker: adapter, visibility, stale cap, de-duplication, launch event.
import test from 'node:test';
import assert from 'node:assert/strict';
import './helpers/ts-resolve.mjs';

const H = await import('../components/scans/mini-tracker/agent-run-helpers.ts');
const { isAgentRunItem, isBulkItem, runningLabel } = await import('../components/scans/mini-tracker/tracker-helpers.ts');
const { AGENT_RUN_STARTED_EVENT, announceAgentRunStarted, runFromStartedEvent } = await import('../features/ai-pentest/utils/run-started-event.ts');

const NOW = Date.UTC(2026, 10, 27, 12, 0, 0);
const ago = (ms) => new Date(NOW - ms).toISOString();
const MIN = 60_000;

const run = (over = {}) => ({
  id: 'arun_1',
  status: 'ATTACK_PLANNING',
  current_phase: 'Attack Planning',
  progress_percent: 40,
  application_domain: 'https://shop.example.com/app',
  started_at: ago(5 * MIN),
  completed_at: null,
  error_message: null,
  ...over,
});

test('adapter: every active status is running, with the phase as activity', () => {
  for (const status of ['PENDING', 'SURFACE_MAPPING', 'ATTACK_PLANNING', 'MUTATING', 'RUNNING', 'FINALIZING']) {
    const item = H.transformAgentRun(run({ status }), NOW);
    assert.equal(item.state, 'running', status);
    assert.equal(item.kind, 'agent-run');
    assert.equal(item.activity, 'Attack Planning');
    assert.equal(item.host, 'shop.example.com');
    assert.equal(item.pct, 40);
    assert.equal(item.elapsed, '05:00');
  }
});

test('adapter: terminal statuses', () => {
  const done = H.transformAgentRun(run({ status: 'COMPLETED', progress_percent: 80, completed_at: ago(MIN) }), NOW);
  assert.equal(done.state, 'done');
  assert.equal(done.pct, 100);
  assert.equal(done.activity, 'Assessment complete in 04:00');
  const failed = H.transformAgentRun(run({ status: 'FAILED', error_message: 'Target unreachable', completed_at: ago(MIN) }), NOW);
  assert.equal(failed.state, 'failed');
  assert.equal(failed.activity, 'Target unreachable');
  assert.equal(failed.pct, 40);
  assert.equal(H.transformAgentRun(run({ status: 'FAILED', completed_at: ago(MIN) }), NOW).activity, 'Assessment failed');
  const cancelled = H.transformAgentRun(run({ status: 'CANCELLED', completed_at: ago(MIN) }), NOW);
  assert.equal(cancelled.state, 'cancelled');
  assert.equal(cancelled.activity, 'Cancelled by user');
});

test('adapter: unknown and missing statuses keep running; bad numbers are clamped', () => {
  assert.equal(H.transformAgentRun(run({ status: 'SOMETHING_NEW' }), NOW).state, 'running');
  assert.equal(H.transformAgentRun(run({ status: '' }), NOW).state, 'running');
  assert.equal(H.transformAgentRun(run({ progress_percent: 250 }), NOW).pct, 100);
  assert.equal(H.transformAgentRun(run({ progress_percent: -5 }), NOW).pct, 0);
  assert.equal(H.transformAgentRun(run({ progress_percent: Number.NaN }), NOW).pct, 0);
  assert.equal(H.transformAgentRun(run({ current_phase: '' }), NOW).activity, 'Testing');
  assert.equal(H.transformAgentRun(run({ application_domain: null }), NOW).host, 'target');
});

test('elapsed time reads zone-less backend timestamps as UTC in any time zone', () => {
  const original = process.env.TZ;
  try {
    for (const tz of ['UTC', 'Asia/Kolkata', 'America/Los_Angeles']) {
      process.env.TZ = tz;
      const item = H.transformAgentRun(run({ started_at: '2026-11-27T11:57:35' }), NOW);
      assert.equal(item.elapsed, '02:25', tz);
      assert.equal(H.withElapsed(item, NOW + 35_000).elapsed, '03:00', tz);
      assert.equal(item.createdAt, '2026-11-27T11:57:35.000Z', tz);
    }
  } finally {
    process.env.TZ = original;
  }
  assert.equal(H.transformAgentRun(run({ started_at: null }), NOW).elapsed, '00:00');
});

test('withElapsed leaves finished items alone', () => {
  const done = H.transformAgentRun(run({ status: 'COMPLETED', completed_at: ago(MIN) }), NOW);
  assert.equal(H.withElapsed(done, NOW + 10 * MIN), done);
});

test('visibility: hidden on the hub, the wizard and the run own page only', () => {
  assert.equal(H.isHiddenOnPath('arun_1', '/dashboard/ai-pentest/arun_1'), true);
  assert.equal(H.isHiddenOnPath('arun_1', '/dashboard/ai-pentest/arun_1/'), true);
  assert.equal(H.isHiddenOnPath('arun_1', '/dashboard/ai-pentest/arun_1/anything'), true);
  assert.equal(H.isHiddenOnPath('arun_1', '/dashboard/ai-pentest'), true);
  assert.equal(H.isHiddenOnPath('arun_1', '/dashboard/ai-pentest/'), true);
  assert.equal(H.isHiddenOnPath('arun_1', '/dashboard/ai-pentest/new'), true);
  assert.equal(H.isHiddenOnPath('arun_1', '/dashboard/ai-pentest/arun_2'), false, 'another run page');
  assert.equal(H.isHiddenOnPath('arun_1', '/dashboard/ai-pentest/arun_10'), false, 'id prefix is not the same run');
  for (const other of ['/dashboard', '/dashboard/targets', '/dashboard/scans', '/dashboard/findings']) {
    assert.equal(H.isHiddenOnPath('arun_1', other), false, other);
  }
  assert.equal(H.isHiddenOnPath('arun_1', null), false);
});

test('stale cap: a run active for more than 40 minutes is dropped', () => {
  assert.equal(H.AGENT_RUN_STALE_MS, 40 * MIN);
  assert.equal(H.isAgentRunStale(ago(39 * MIN), NOW), false);
  assert.equal(H.isAgentRunStale(ago(41 * MIN), NOW), true);
  assert.equal(H.isAgentRunStale(null, NOW), false);
  const tracked = H.selectTrackedRuns(
    [run({ id: 'fresh', started_at: ago(39 * MIN) }), run({ id: 'stuck', started_at: ago(41 * MIN) })],
    [],
    NOW,
  );
  assert.deepEqual(tracked.map((t) => t.id), ['fresh']);
});

test('selectTrackedRuns de-duplicates by id and supports several runs, newest first', () => {
  const tracked = H.selectTrackedRuns(
    [
      run({ id: 'a', started_at: ago(10 * MIN) }),
      run({ id: 'b', started_at: ago(2 * MIN) }),
      run({ id: 'a', started_at: ago(10 * MIN), progress_percent: 90 }),
      run({ id: 'c', started_at: ago(6 * MIN) }),
    ],
    [],
    NOW,
  );
  assert.deepEqual(tracked.map((t) => t.id), ['b', 'c', 'a']);
  assert.equal(tracked.find((t) => t.id === 'a').pct, 40, 'the first copy wins');
});

test('completion, failure and cancellation show only for runs that were tracked and just ended', () => {
  const before = H.selectTrackedRuns([run({ id: 'x' }), run({ id: 'y' }), run({ id: 'z' })], [], NOW);
  assert.equal(before.length, 3);
  const later = NOW + 10_000;
  const ended = H.selectTrackedRuns(
    [
      run({ id: 'x', status: 'COMPLETED', completed_at: new Date(NOW).toISOString() }),
      run({ id: 'y', status: 'FAILED', error_message: 'boom', completed_at: new Date(NOW).toISOString() }),
      run({ id: 'z', status: 'CANCELLED', completed_at: new Date(NOW).toISOString() }),
      run({ id: 'old', status: 'COMPLETED', completed_at: ago(10 * MIN), started_at: ago(20 * MIN) }),
    ],
    before,
    later,
  );
  assert.deepEqual(ended.map((e) => [e.id, e.state]).sort(), [['x', 'done'], ['y', 'failed'], ['z', 'cancelled']]);
  const expired = H.selectTrackedRuns([run({ id: 'x', status: 'COMPLETED', completed_at: new Date(NOW).toISOString() })], before, NOW + H.AGENT_RUN_RETAIN_MS + 1);
  assert.equal(expired.length, 0, 'finished items are dismissed after the retention window');
});

test('poll interval: 5s while a run is active, 30s when idle', () => {
  assert.equal(H.pollIntervalMs(true), 5000);
  assert.equal(H.pollIntervalMs(false), 30000);
});

test('launch event: payload parsing and instant add', () => {
  const launched = run({ id: 'new_1', status: 'PENDING', progress_percent: 0, current_phase: 'Queued' });
  assert.equal(runFromStartedEvent(new CustomEvent(AGENT_RUN_STARTED_EVENT, { detail: { run: launched } })).id, 'new_1');
  for (const bad of [null, {}, { run: null }, { run: { id: '', status: 'PENDING' } }, { run: { id: 'a' } }]) {
    assert.equal(runFromStartedEvent(new CustomEvent(AGENT_RUN_STARTED_EVENT, { detail: bad })), null);
  }
  assert.equal(runFromStartedEvent(new Event(AGENT_RUN_STARTED_EVENT)), null);

  const existing = H.selectTrackedRuns([run({ id: 'a' })], [], NOW);
  const added = H.addLaunchedRun(existing, launched, NOW);
  assert.deepEqual(added.map((i) => i.id).sort(), ['a', 'new_1']);
  assert.equal(added.length, 2);
  assert.equal(H.addLaunchedRun(added, launched, NOW).length, 2, 'adding twice does not duplicate');
  assert.equal(H.addLaunchedRun(existing, run({ id: 'q', status: 'COMPLETED' }), NOW).length, 1, 'a finished run is not added');
});

test('announceAgentRunStarted dispatches the window event', () => {
  const target = new EventTarget();
  const original = globalThis.window;
  globalThis.window = target;
  try {
    let received = null;
    target.addEventListener(AGENT_RUN_STARTED_EVENT, (e) => { received = runFromStartedEvent(e); });
    announceAgentRunStarted(run({ id: 'evt_1' }));
    assert.equal(received?.id, 'evt_1');
  } finally {
    globalThis.window = original;
  }
});

test('cache guard keeps only well-formed tracked items', () => {
  const good = H.transformAgentRun(run(), NOW);
  assert.equal(H.isTrackedAgentRun(good), true);
  for (const bad of [null, 5, {}, { ...good, kind: 'bulk' }, { ...good, state: 'weird' }, { ...good, pct: '40' }, { ...good, id: 7 }]) {
    assert.equal(H.isTrackedAgentRun(bad), false);
  }
});

test('discriminators and the running label', () => {
  const item = H.transformAgentRun(run(), NOW);
  assert.equal(isAgentRunItem(item), true);
  assert.equal(isBulkItem(item), false);
  assert.equal(isAgentRunItem({ id: 's', host: 'h', type: 't', state: 'running', pct: 1, activity: '', elapsed: '', rawStatus: 'running' }), false);
  assert.equal(runningLabel(1, 0), '1 scan running');
  assert.equal(runningLabel(3, 0), '3 scans running');
  assert.equal(runningLabel(0, 0), '0 scans running');
  assert.equal(runningLabel(0, 1), '1 assessment running');
  assert.equal(runningLabel(0, 2), '2 assessments running');
  assert.equal(runningLabel(2, 1), '3 running');
});
