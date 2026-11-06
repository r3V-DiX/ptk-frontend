// Path: src/tests/overview-helpers.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';

import { gradeFor, isHealthyGrade, pointsToNextGrade } from '../lib/utils/score-grade.ts';
import { isCompletedStatus, isUnsuccessfulStatus, normalizeStatus, statusLabel } from '../lib/utils/scan-status.ts';
import {
  buildDonutSlices, buildFindingsPoints, buildIdleInsight, buildScorePoints, countOutcomes, countPlotted, deriveSetupSteps,
  findingsDomain, formatDuration, isSetupReady, showFirstScanPrompt, hasScoreHistory, readSeverityCounts, ringLength, safeCount, scaleValue, scoreDomain,
  severityPercent, severityTotal, smoothPath, toScanRuns,
} from '../features/targets/components/overview/overview-helpers.ts';

const scan = (over) => ({ id: 'x', status: 'COMPLETED', findings_count: 0, findings_by_severity: {}, duration_seconds: 10, started_at: '2026-01-01T10:00:00Z', completed_at: null, ...over });
const runs = (list) => toScanRuns(list, normalizeStatus, list.length);

test('scan status normalization', async (t) => {
  await t.test('API statuses are lowercased before lookup', () => {
    assert.equal(normalizeStatus('COMPLETED'), 'completed');
    assert.equal(normalizeStatus(' Failed '), 'failed');
    assert.equal(normalizeStatus(null), '');
  });
  await t.test('one label map', () => {
    assert.equal(statusLabel('COMPLETED'), 'Completed');
    assert.equal(statusLabel('FAILED'), 'Failed');
    assert.equal(statusLabel('CANCELLED'), 'Cancelled');
    assert.equal(statusLabel('TIMEOUT'), 'Timed out');
    assert.equal(statusLabel('RUNNING'), 'Running');
    assert.equal(statusLabel('QUEUED'), 'Queued');
    assert.equal(statusLabel(''), 'Unknown');
  });
  await t.test('completed and unsuccessful groups', () => {
    assert.ok(isCompletedStatus('COMPLETED'));
    for (const s of ['FAILED', 'CANCELLED', 'TIMEOUT']) assert.ok(isUnsuccessfulStatus(s), s);
    for (const s of ['RUNNING', 'QUEUED', 'COMPLETED']) assert.ok(!isUnsuccessfulStatus(s), s);
  });
});

test('grades use one A–F scale', async (t) => {
  await t.test('thresholds', () => {
    const cases = [[100, 'A'], [85, 'A'], [84, 'B'], [65, 'B'], [64, 'C'], [45, 'C'], [44, 'D'], [20, 'D'], [19, 'F'], [0, 'F']];
    for (const [score, grade] of cases) assert.equal(gradeFor(score), grade, String(score));
  });
  await t.test('points to the next grade come from the same thresholds', () => {
    assert.deepEqual(pointsToNextGrade(54), { grade: 'B', points: 11 });
    assert.deepEqual(pointsToNextGrade(64), { grade: 'B', points: 1 });
    assert.deepEqual(pointsToNextGrade(64.2), { grade: 'B', points: 1 });
    assert.deepEqual(pointsToNextGrade(10), { grade: 'D', points: 10 });
    assert.deepEqual(pointsToNextGrade(65), { grade: 'A', points: 20 });
    assert.equal(pointsToNextGrade(85), null);
    assert.equal(pointsToNextGrade(100), null);
  });
  await t.test('healthy is A or B, at risk is C to F', () => {
    for (const g of ['A', 'B']) assert.ok(isHealthyGrade(g));
    for (const g of ['C', 'D', 'F']) assert.ok(!isHealthyGrade(g));
  });
});

test('severity counts and percentages', async (t) => {
  await t.test('keys are lowercased, unknown keys and bad numbers are dropped', () => {
    assert.deepEqual(readSeverityCounts({ CRITICAL: 2, high: 3, bogus: 9, low: -1, info: NaN }), { critical: 2, high: 3, low: 0, info: 0 });
    assert.deepEqual(readSeverityCounts(null), {});
    assert.deepEqual(readSeverityCounts({}), {});
  });
  await t.test('percent guards a total of 0', () => {
    assert.equal(severityPercent(5, 0), 0);
    assert.equal(severityPercent(0, 0), 0);
    assert.equal(severityPercent(1, 3), 33);
    assert.equal(severityPercent(9, 3), 100);
    assert.equal(severityPercent(-4, 10), 0);
  });
  await t.test('safeCount only accepts finite non-negative numbers', () => {
    assert.equal(safeCount(4), 4);
    for (const v of [-1, NaN, Infinity, '3', null, undefined]) assert.equal(safeCount(v), 0);
  });
  await t.test('idle insight follows the priority order', () => {
    assert.deepEqual(buildIdleInsight({ critical: 1, high: 2, medium: 7 }), { kind: 'urgent', count: 3, percent: 30, fixFirst: 'critical' });
    assert.equal(buildIdleInsight({ high: 2, low: 2 }).fixFirst, 'high');
    assert.deepEqual(buildIdleInsight({ medium: 4, low: 4 }), { kind: 'medium', count: 4, percent: 50, fixFirst: 'medium' });
    assert.equal(buildIdleInsight({ low: 3, info: 1 }).kind, 'minor');
    assert.equal(buildIdleInsight({}).kind, 'none');
  });
});

test('donut slice geometry', async (t) => {
  const r = 66;
  const C = 2 * Math.PI * r;
  await t.test('lengths cover the circle minus the gaps', () => {
    const slices = buildDonutSlices({ high: 10, low: 30 }, r, 5);
    assert.equal(slices.length, 2);
    assert.ok(Math.abs(slices.reduce((n, s) => n + s.length, 0) - (C - 10)) < 1e-9);
    assert.ok(Math.abs(slices[0].start - 2.5) < 1e-9);
    assert.deepEqual(slices.map(s => s.percent), [25, 75]);
  });
  await t.test('pop-out follows each slice mid-angle (angle 0 is 3 o\'clock, clockwise)', () => {
    const [a, b] = buildDonutSlices({ critical: 1, low: 3 }, r, 0, 11);
    assert.ok(a.dx > 0 && a.dy > 0, 'first quarter: right and down');
    assert.ok(Math.abs(a.dx - Math.cos(Math.PI / 4) * 11) < 1e-9, 'quarter slice: mid-angle is 45 degrees');
    assert.ok(b.dx < 0 && b.dy < 0, 'remaining three quarters: left and up');
    const [h1, h2] = buildDonutSlices({ high: 1, low: 1 }, r, 0, 11);
    assert.ok(Math.abs(h1.dx) < 1e-9 && Math.abs(h1.dy - 11) < 1e-9, 'first half points straight down');
    assert.ok(Math.abs(h2.dx) < 1e-9 && Math.abs(h2.dy + 11) < 1e-9, 'second half points straight up');
    assert.ok(Math.abs(Math.hypot(a.dx, a.dy) - 11) < 1e-9);
  });
  await t.test('a single slice has no gap and fills the circle', () => {
    const [only] = buildDonutSlices({ info: 4 }, r);
    assert.ok(Math.abs(only.length - C) < 1e-9);
    assert.ok(Math.abs(only.dx - -11) < 1e-9 && Math.abs(only.dy) < 1e-9);
  });
  await t.test('empty input gives no slices', () => {
    assert.deepEqual(buildDonutSlices({}, r), []);
    assert.deepEqual(buildDonutSlices({ high: 0 }, r), []);
    assert.deepEqual(buildDonutSlices({ high: 1 }, 0), []);
  });
  await t.test('ring length is clamped', () => {
    assert.ok(Math.abs(ringLength(50, 10) - Math.PI * 10) < 1e-9);
    assert.equal(ringLength(-5, 10), 0);
    assert.ok(Math.abs(ringLength(500, 10) - 2 * Math.PI * 10) < 1e-9);
  });
});

test('scan runs and findings-per-scan points', async (t) => {
  await t.test('runs are oldest first, numbered, with a lowercase status', () => {
    const out = runs([
      scan({ id: 'c', started_at: '2026-01-03T10:00:00Z' }),
      scan({ id: 'a', started_at: '2026-01-01T10:00:00Z', status: 'FAILED' }),
      scan({ id: 'b', started_at: '2026-01-02T10:00:00Z' }),
    ]);
    assert.deepEqual(out.map(r => [r.id, r.status]), [['a', 'failed'], ['b', 'completed'], ['c', 'completed']]);
  });
  await t.test('falls back to created_at; keeps newest-first API order reversed when there is no time', () => {
    const out = runs([
      scan({ id: 'new', started_at: null, created_at: null }),
      scan({ id: 'old', started_at: null, created_at: null }),
    ]);
    assert.deepEqual(out.map(r => r.id), ['old', 'new']);
    assert.equal(runs([scan({ started_at: null, created_at: '2026-02-01T00:00:00Z' })])[0].at, '2026-02-01T00:00:00Z');
    assert.equal(runs([scan({ started_at: 'nope', created_at: null })])[0].at, null);
  });
  await t.test('an empty breakdown means "no breakdown", never an invented one', () => {
    assert.equal(runs([scan({ findings_by_severity: {} })])[0].severity, null);
    assert.equal(runs([scan({ findings_by_severity: undefined })])[0].severity, null);
    assert.deepEqual(runs([scan({ findings_by_severity: { low: 3, medium: 1 } })])[0].severity, { low: 3, medium: 1 });
  });
  await t.test('duration uses duration_seconds, then timestamps, else null', () => {
    assert.equal(runs([scan({ duration_seconds: 42 })])[0].durationSeconds, 42);
    assert.equal(runs([scan({ duration_seconds: null, started_at: '2026-01-01T10:00:00Z', completed_at: '2026-01-01T10:01:30Z' })])[0].durationSeconds, 90);
    assert.equal(runs([scan({ duration_seconds: null, completed_at: null })])[0].durationSeconds, null);
    assert.equal(runs([scan({ duration_seconds: -5, completed_at: null })])[0].durationSeconds, null);
  });
  await t.test('completed scans plot findings; failed, cancelled and timed-out scans become markers; running ones are left out', () => {
    const points = buildFindingsPoints(runs([
      scan({ id: '1', status: 'COMPLETED', findings_count: 5, started_at: '2026-01-01T10:00:00Z' }),
      scan({ id: '2', status: 'FAILED', findings_count: 9, started_at: '2026-01-01T11:00:00Z' }),
      scan({ id: '3', status: 'CANCELLED', started_at: '2026-01-01T12:00:00Z' }),
      scan({ id: '4', status: 'TIMEOUT', started_at: '2026-01-01T13:00:00Z' }),
      scan({ id: '5', status: 'RUNNING', started_at: '2026-01-01T14:00:00Z' }),
      scan({ id: '6', status: 'QUEUED', started_at: '2026-01-01T15:00:00Z' }),
      scan({ id: '7', status: 'COMPLETED', findings_count: undefined, findings_by_severity: {}, started_at: '2026-01-01T16:00:00Z' }),
    ]));
    assert.deepEqual(points.map(p => [p.label, p.value]), [['#1', 5], ['#2', null], ['#3', null], ['#4', null], ['#7', 0]]);
    assert.equal(points[4].run.severity, null);
    assert.equal(countPlotted(points), 2);
  });
  await t.test('outcome counts', () => {
    const out = countOutcomes(runs([
      scan({ status: 'COMPLETED' }), scan({ status: 'COMPLETED' }), scan({ status: 'FAILED' }), scan({ status: 'CANCELLED' }), scan({ status: 'RUNNING' }),
    ]));
    assert.deepEqual(out, { completed: 2, failed: 2 });
  });
});

test('score history points', async (t) => {
  await t.test('sorted oldest first; invalid samples dropped; at least two points enable the Score view', () => {
    const points = buildScorePoints([
      { score: 54, recorded_at: '2026-01-03T00:00:00Z' },
      { score: 44, recorded_at: '2026-01-01T00:00:00Z' },
      { score: NaN, recorded_at: '2026-01-02T00:00:00Z' },
      { score: 50, recorded_at: 'not a date' },
    ]);
    assert.deepEqual(points.map(p => p.value), [44, 54]);
    assert.ok(hasScoreHistory(points));
  });
  await t.test('0, 1 or missing samples never enable the Score view', () => {
    assert.ok(!hasScoreHistory(buildScorePoints(undefined)));
    assert.ok(!hasScoreHistory(buildScorePoints([])));
    assert.ok(!hasScoreHistory(buildScorePoints([{ score: 50, recorded_at: '2026-01-01T00:00:00Z' }])));
  });
});

test('chart domain and scale', async (t) => {
  await t.test('findings axis starts at 0 and leaves headroom', () => {
    const d = findingsDomain([0, 3, 16]);
    assert.equal(d.min, 0);
    assert.ok(d.max > 16);
    assert.deepEqual(d.ticks[0], 0);
    assert.equal(d.ticks[d.ticks.length - 1], d.max);
    assert.ok(d.ticks.length >= 3 && d.ticks.length <= 8);
  });
  await t.test('all-zero findings still give a usable axis', () => {
    const d = findingsDomain([0, 0]);
    assert.ok(d.max >= 1 && d.ticks.length >= 2);
  });
  await t.test('large values get a clean step', () => {
    const d = findingsDomain([480]);
    const step = d.ticks[1] - d.ticks[0];
    assert.ok([100, 200, 500].includes(step), String(step));
    assert.ok(d.max > 480);
  });
  await t.test('score axis pads the data and stays inside 0–100', () => {
    const d = scoreDomain([44, 54]);
    assert.ok(d.min <= 36 && d.max >= 62);
    assert.ok(scoreDomain([2, 99]).min >= 0 && scoreDomain([2, 99]).max <= 100);
  });
  await t.test('scaleValue maps the domain onto the size', () => {
    const d = { min: 0, max: 20, ticks: [] };
    assert.equal(scaleValue(0, d, 200), 0);
    assert.equal(scaleValue(10, d, 200), 100);
    assert.equal(scaleValue(20, d, 200), 200);
    assert.equal(scaleValue(5, { min: 3, max: 3, ticks: [] }, 200), 0);
  });
  await t.test('smoothPath and duration formatting', () => {
    assert.equal(smoothPath([]), '');
    assert.ok(smoothPath([[0, 0], [10, 10]]).startsWith('M0.00 0.00 C'));
    assert.equal(formatDuration(8), '8s');
    assert.equal(formatDuration(60), '1m');
    assert.equal(formatDuration(124), '2m 4s');
    assert.equal(formatDuration(null), '');
    assert.equal(formatDuration(-1), '');
  });
});

test('security setup derivation', async (t) => {
  const ids = (input) => deriveSetupSteps(input).map(s => `${s.id}:${s.done ? 1 : 0}`);
  const base = { hasCompletedScan: false, isVerified: false, credentialsTotal: 0, criticalHighOpen: 3 };

  await t.test('target added is always done', () => {
    assert.deepEqual(ids(base), ['added:1', 'scan:0', 'ownership:0', 'login:0', 'fix:0']);
  });
  await t.test('every combination of the four derived flags', () => {
    for (let mask = 0; mask < 16; mask += 1) {
      const input = {
        hasCompletedScan: Boolean(mask & 1),
        isVerified: Boolean(mask & 2),
        credentialsTotal: mask & 4 ? 2 : 0,
        criticalHighOpen: mask & 8 ? 0 : 5,
      };
      const done = Object.fromEntries(deriveSetupSteps(input).map(s => [s.id, s.done]));
      assert.equal(done.added, true);
      assert.equal(done.scan, Boolean(mask & 1));
      assert.equal(done.ownership, Boolean(mask & 2));
      assert.equal(done.login, Boolean(mask & 4));
      assert.equal(done.fix, Boolean(mask & 8));
    }
  });
  await t.test('a step with missing data is hidden, never guessed', () => {
    assert.deepEqual(ids({ ...base, hasCompletedScan: undefined }), ['added:1', 'ownership:0', 'login:0', 'fix:0']);
    assert.deepEqual(ids({ ...base, credentialsTotal: undefined }), ['added:1', 'scan:0', 'ownership:0', 'fix:0']);
    assert.deepEqual(ids({ ...base, criticalHighOpen: undefined }), ['added:1', 'scan:0', 'ownership:0', 'login:0']);
  });
  await t.test('everything done', () => {
    const steps = deriveSetupSteps({ hasCompletedScan: true, isVerified: true, credentialsTotal: 1, criticalHighOpen: 0 });
    assert.equal(steps.length, 5);
    assert.ok(steps.every(s => s.done));
  });
});

test('severityTotal sums only known severities', () => {
  assert.equal(severityTotal({ critical: 1, high: 2, medium: 3, low: 4, info: 5 }), 15);
  assert.equal(severityTotal({}), 0);
});

test('scan labels', async (t) => {
  const three = [scan({ id: 'a', started_at: '2026-01-01T10:02:00' }), scan({ id: 'b', started_at: '2026-01-01T10:05:00' }), scan({ id: 'c', started_at: '2026-01-01T11:31:00' })];
  await t.test('#N only when every scan is loaded', () => {
    assert.deepEqual(toScanRuns(three, normalizeStatus, 3).map(r => r.label), ['#1', '#2', '#3']);
  });
  await t.test('start time when only part of the scans are loaded (same day)', () => {
    assert.deepEqual(toScanRuns(three, normalizeStatus, 80).map(r => r.label), ['10:02', '10:05', '11:31']);
    assert.deepEqual(toScanRuns(three, normalizeStatus, undefined).map(r => r.label), ['10:02', '10:05', '11:31']);
  });
  await t.test('date when scans span several days', () => {
    const labels = toScanRuns([scan({ started_at: '2026-10-28T09:00:00' }), scan({ started_at: '2026-10-29T09:00:00' })], normalizeStatus, 9).map(r => r.label);
    assert.deepEqual(labels, ['Oct 28', 'Oct 29']);
  });
});

test('security setup waits for all of its data', () => {
  const ok = { hasCompletedScan: true, isVerified: true, credentialsTotal: 1, criticalHighOpen: 0 };
  assert.ok(isSetupReady(ok));
  assert.ok(!isSetupReady({ ...ok, hasCompletedScan: undefined }));
  assert.ok(!isSetupReady({ ...ok, credentialsTotal: undefined }));
  assert.ok(!isSetupReady({ ...ok, criticalHighOpen: undefined }));
});

test('first-scan empty state', async (t) => {
  const base = { isGroup: false, scansReady: true, scanCount: 0, totalScans: 0 };
  await t.test('shown only for a loaded, never-scanned standalone target', () => {
    assert.ok(showFirstScanPrompt(base));
    assert.ok(!showFirstScanPrompt({ ...base, isGroup: true }));
    assert.ok(!showFirstScanPrompt({ ...base, scansReady: false }));
    assert.ok(!showFirstScanPrompt({ ...base, scanCount: 1 }));
    assert.ok(!showFirstScanPrompt({ ...base, totalScans: 2 }));
  });
  await t.test('Overview renders the card with the page scan action and the setup skeleton', async () => {
    const { readFileSync } = await import('node:fs');
    const ov = readFileSync(new URL('../features/targets/components/OverviewTab.tsx', import.meta.url), 'utf8');
    assert.ok(ov.includes('<FirstScanCard host={target.host} onRun={onScanLaunched}'));
    assert.ok(ov.includes('loading={!setupReady}'));
    const card = readFileSync(new URL('../features/targets/components/overview/FirstScanCard.tsx', import.meta.url), 'utf8');
    assert.ok(card.includes('Run a first scan') && card.includes('onClick={onRun}'));
  });
});
