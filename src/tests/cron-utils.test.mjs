// Path: src/tests/cron-utils.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  getNextCronOccurrences,
  formatRelativeTime,
  TIMEZONE_OPTIONS,
} from '../components/scheduled-scans/components/cron-utils.ts';

test('Cron Utilities & Next Occurrences Suite', async (t) => {
  await t.test('1. Computes next 3 occurrences for daily schedule', () => {
    const occ = getNextCronOccurrences('0 9 * * *', 'UTC', 3);
    assert.equal(occ.length, 3);
    assert.ok(occ[0].formatted.includes('9:00 AM'));
    assert.ok(occ[0].date instanceof Date);
    assert.ok(occ[1].date.getTime() > occ[0].date.getTime());
    assert.ok(occ[2].date.getTime() > occ[1].date.getTime());
  });

  await t.test('2. Computes next occurrences for weekly schedule (e.g. Mon, Wed, Fri)', () => {
    const occ = getNextCronOccurrences('30 14 * * 1,3,5', 'Asia/Kolkata', 3);
    assert.equal(occ.length, 3);
    assert.ok(occ[0].formatted.includes('2:30 PM'));
    assert.ok(occ[0].relative.length > 0);
  });

  await t.test('3. Computes next occurrences for monthly schedule (e.g. 15th of month)', () => {
    const occ = getNextCronOccurrences('0 0 15 * *', 'America/New_York', 2);
    assert.equal(occ.length, 2);
    assert.ok(occ[0].formatted.includes('15'));
  });

  await t.test('4. Computes next occurrences for interval schedule (every 15 min)', () => {
    const occ = getNextCronOccurrences('*/15 * * * *', 'UTC', 3);
    assert.equal(occ.length, 3);
    const diffMin = (occ[1].date.getTime() - occ[0].date.getTime()) / (60 * 1000);
    assert.equal(diffMin, 15);
  });

  await t.test('5. formatRelativeTime returns human friendly string', () => {
    const now = new Date('2026-10-27T10:00:00Z');
    const in10m = new Date('2026-10-27T10:10:00Z');
    const in3h = new Date('2026-10-27T13:00:00Z');
    const in2d = new Date('2026-10-29T10:00:00Z');

    assert.equal(formatRelativeTime(in10m, now), 'in 10 minutes');
    assert.equal(formatRelativeTime(in3h, now), 'in 3 hours');
    assert.equal(formatRelativeTime(in2d, now), 'in 2 days');
  });

  await t.test('6. TIMEZONE_OPTIONS contains common global timezones and Asia/Calcutta/Kolkata', () => {
    assert.ok(TIMEZONE_OPTIONS.length > 15);
    const hasIndia = TIMEZONE_OPTIONS.some((t) => t.value === 'Asia/Kolkata' || t.value === 'Asia/Calcutta');
    const hasUTC = TIMEZONE_OPTIONS.some((t) => t.value === 'UTC');
    const hasNY = TIMEZONE_OPTIONS.some((t) => t.value === 'America/New_York');
    assert.ok(hasIndia, 'Contains India timezone');
    assert.ok(hasUTC, 'Contains UTC');
    assert.ok(hasNY, 'Contains New York');
  });
});
