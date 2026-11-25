/**
 * src/tests/score-history.test.mjs
 *
 * Pure helpers behind the Scan Completed score-history chart: point building, Y range,
 * guide lines, delta, label thinning and the monotone curve.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_HISTORY_POINTS,
  dropRepeatedLabels,
  guideScores,
  layoutChart,
  monotonePath,
  pickLabelIndexes,
  scoreDelta,
  scoreRange,
  selectHistory,
  toHistoryEntry,
} from '../features/scans/lib/score-history.ts';

const scoreOf = (c) => Math.max(0, 100 - (c.critical * 25 + c.high * 10 + c.medium * 4 + c.low));
const scan = (over = {}) => ({
  id: 'a',
  status: 'completed',
  completed_at: '2026-11-03T10:00:00Z',
  findings_count: 3,
  findings_by_severity: { high: 1, low: 2 },
  ...over,
});
const entry = (id, time, score = 80) => ({ id, time, score, issues: 1 });

test('toHistoryEntry scores a completed scan and counts weighted issues only', () => {
  const e = toHistoryEntry(scan({ findings_by_severity: { high: 1, low: 2, info: 5 } }), scoreOf);
  assert.equal(e.score, 88);
  assert.equal(e.issues, 3);
});

test('toHistoryEntry skips scans that are not completed or have no usable data', () => {
  assert.equal(toHistoryEntry(scan({ status: 'failed' }), scoreOf), null);
  assert.equal(toHistoryEntry(scan({ status: 'running' }), scoreOf), null);
  assert.equal(toHistoryEntry(scan({ completed_at: null }), scoreOf), null);
  assert.equal(toHistoryEntry(scan({ completed_at: 'not a date' }), scoreOf), null);
  assert.equal(toHistoryEntry(scan({ findings_by_severity: {} }), scoreOf), null);
  assert.equal(toHistoryEntry(scan({ findings_by_severity: null, findings_count: null }), scoreOf), null);
  assert.equal(toHistoryEntry(scan({ findings_by_severity: { high: 'x' } }), scoreOf), null);
  assert.equal(toHistoryEntry(scan({ findings_by_severity: { high: -1 } }), scoreOf), null);
});

test('toHistoryEntry treats a finished scan with zero findings as a clean 100', () => {
  const e = toHistoryEntry(scan({ findings_by_severity: {}, findings_count: 0 }), scoreOf);
  assert.equal(e.score, 100);
  assert.equal(e.issues, 0);
});

test('selectHistory orders oldest to newest and always ends with the current scan', () => {
  const current = entry('cur', 500, 70);
  const out = selectHistory([entry('c', 300), entry('a', 100), entry('b', 200)], current);
  assert.deepEqual(out.map((p) => p.id), ['a', 'b', 'c', 'cur']);
  assert.equal(out.at(-1).score, 70);
});

test('selectHistory drops the current scan, duplicates and scans newer than the current one', () => {
  const current = entry('cur', 500);
  const out = selectHistory([entry('cur', 500, 1), entry('a', 100), entry('a', 100), entry('later', 900)], current);
  assert.deepEqual(out.map((p) => p.id), ['a', 'cur']);
});

test('selectHistory keeps same-timestamp scans in a stable order', () => {
  const out = selectHistory([entry('b', 100), entry('a', 100)], entry('cur', 200));
  assert.deepEqual(out.map((p) => p.id), ['a', 'b', 'cur']);
});

test('selectHistory caps to the latest points and handles a first scan', () => {
  const past = Array.from({ length: 30 }, (_, i) => entry(`s${String(i).padStart(2, '0')}`, i + 1));
  const out = selectHistory(past, entry('cur', 1000));
  assert.equal(out.length, MAX_HISTORY_POINTS);
  assert.equal(out[0].id, 's19');
  assert.deepEqual(selectHistory([], entry('cur', 1)).map((p) => p.id), ['cur']);
});

test('scoreDelta compares against the previous scan', () => {
  assert.equal(scoreDelta([entry('a', 1, 60), entry('b', 2, 68)]), 8);
  assert.equal(scoreDelta([entry('a', 1, 68), entry('b', 2, 60)]), -8);
  assert.equal(scoreDelta([entry('a', 1, 60), entry('b', 2, 60)]), 0);
  assert.equal(scoreDelta([entry('a', 1, 60)]), null);
});

test('scoreRange pads to tens, stays inside 0..100 and never collapses', () => {
  assert.deepEqual(scoreRange([58, 68]), { lo: 50, hi: 80 });
  assert.deepEqual(scoreRange([100, 100]), { lo: 90, hi: 100 });
  assert.deepEqual(scoreRange([0, 0]), { lo: 0, hi: 10 });
  for (const s of [[0], [100], [50, 50], [3, 97]]) {
    const { lo, hi } = scoreRange(s);
    assert.ok(hi > lo && lo >= 0 && hi <= 100);
  }
});

test('guideScores only returns 50/70/90 strictly inside the range', () => {
  assert.deepEqual(guideScores({ lo: 40, hi: 100 }), [50, 70, 90]);
  assert.deepEqual(guideScores({ lo: 50, hi: 80 }), [70]);
  assert.deepEqual(guideScores({ lo: 90, hi: 100 }), []);
});

test('monotonePath never overshoots the data', () => {
  assert.equal(monotonePath([]), '');
  assert.equal(monotonePath([{ x: 5, y: 5 }]), 'M5 5');
  assert.equal(monotonePath([{ x: 0, y: 0 }, { x: 10, y: 4 }]), 'M0 0 L10 4');
  const pts = [{ x: 0, y: 50 }, { x: 10, y: 20 }, { x: 20, y: 20 }, { x: 30, y: 60 }, { x: 40, y: 10 }];
  const nums = monotonePath(pts).match(/-?\d+(\.\d+)?/g).map(Number);
  const ys = nums.filter((_, i) => i % 2 === 1);
  assert.ok(Math.min(...ys) >= 10 && Math.max(...ys) <= 60);
});

test('pickLabelIndexes keeps first and last and never lets labels touch', () => {
  assert.deepEqual(pickLabelIndexes([10], 56), [0]);
  assert.deepEqual(pickLabelIndexes([10, 200], 56), [0, 1]);
  const xs = Array.from({ length: 12 }, (_, i) => 20 + i * 24);
  const picked = pickLabelIndexes(xs, 56);
  assert.equal(picked[0], 0);
  assert.equal(picked.at(-1), 11);
  for (let i = 1; i < picked.length; i++) assert.ok(xs[picked[i]] - xs[picked[i - 1]] >= 56);
});

test('layoutChart keeps every point inside the plot area, including 0, 100 and flat scores', () => {
  const box = { width: 300, height: 150, left: 24, right: 18, top: 26, bottom: 30 };
  for (const scores of [[0, 100], [100, 100, 100], [50], [0, 0], [58, 61, 66, 64, 68, 70]]) {
    const points = scores.map((s, i) => entry(`p${i}`, i, s));
    const { xs, ys, baseline } = layoutChart(points, box);
    xs.forEach((x) => assert.ok(x >= box.left - 0.001 && x <= box.width - box.right + 0.001 || scores.length === 1));
    ys.forEach((y) => assert.ok(y >= box.top - 0.001 && y <= baseline + 0.001));
  }
});

test('dropRepeatedLabels keeps one label per repeated date, preferring the latest', () => {
  const text = (i) => ['Nov 24', 'Nov 24', 'Nov 25', 'Nov 25', 'Nov 26'][i];
  assert.deepEqual(dropRepeatedLabels([0, 1, 2, 3, 4], text), [1, 3, 4]);
  assert.deepEqual(dropRepeatedLabels([0, 2, 4], text), [0, 2, 4]);
  assert.deepEqual(dropRepeatedLabels([], text), []);
});
