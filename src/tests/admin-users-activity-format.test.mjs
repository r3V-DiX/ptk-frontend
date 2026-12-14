import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatAbsoluteDate,
  formatLastActive,
  RELATIVE_ACTIVITY_CUTOFF_DAYS,
} from '../app/admin/users/_components/activity-format.ts';

describe('admin users activity & joined formatting', () => {
  const nowMs = new Date(2026, 11, 14, 15, 30, 0).getTime(); // Dec 14, 2026 15:30 local

  it('returns Never when last_login_at is null, undefined, or invalid', () => {
    assert.deepEqual(formatLastActive(null, nowMs), {
      label: 'Never',
      relativeHint: null,
      full: null,
      isNever: true,
    });
    assert.deepEqual(formatLastActive(undefined, nowMs), {
      label: 'Never',
      relativeHint: null,
      full: null,
      isNever: true,
    });
    assert.deepEqual(formatLastActive('not-a-date', nowMs), {
      label: 'Never',
      relativeHint: null,
      full: null,
      isNever: true,
    });
  });

  it('always shows exact date + time as primary label with optional relative hint up to 7 days', () => {
    assert.equal(RELATIVE_ACTIVITY_CUTOFF_DAYS, 7);

    const today = new Date(2026, 11, 14, 9, 5, 0);
    const todayRes = formatLastActive(today.toISOString(), nowMs);
    assert.equal(todayRes.isNever, false);
    assert.notEqual(todayRes.label, 'Today');
    assert.match(todayRes.label, /2026/);
    assert.match(todayRes.label, /9:05/);
    assert.equal(todayRes.relativeHint, 'Today');

    const yesterday = new Date(2026, 11, 13, 22, 15, 0);
    const yesterdayRes = formatLastActive(yesterday.toISOString(), nowMs);
    assert.notEqual(yesterdayRes.label, 'Yesterday');
    assert.match(yesterdayRes.label, /2026/);
    assert.equal(yesterdayRes.relativeHint, 'Yesterday');

    const threeDaysAgo = new Date(2026, 11, 11, 12, 0, 0);
    const threeRes = formatLastActive(threeDaysAgo.toISOString(), nowMs);
    assert.notEqual(threeRes.label, '3 days ago');
    assert.match(threeRes.label, /2026/);
    assert.equal(threeRes.relativeHint, '3 days ago');

    const sevenDaysAgo = new Date(2026, 11, 7, 12, 0, 0);
    assert.equal(formatLastActive(sevenDaysAgo.toISOString(), nowMs).relativeHint, '7 days ago');

    const eightDaysAgo = new Date(2026, 11, 6, 12, 0, 0);
    const eightRes = formatLastActive(eightDaysAgo.toISOString(), nowMs);
    assert.match(eightRes.label, /2026/);
    assert.equal(eightRes.relativeHint, null);
  });

  it('formats joined dates as consistent absolute dates and never relative', () => {
    const today = new Date(2026, 11, 14, 9, 0, 0).toISOString();
    const abs = formatAbsoluteDate(today);
    assert.notEqual(abs, 'Today');
    assert.notEqual(abs, '—');
    assert.match(abs, /2026/);
    assert.equal(formatAbsoluteDate(null), '—');
  });
});
