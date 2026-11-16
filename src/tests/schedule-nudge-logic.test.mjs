// Path: src/tests/schedule-nudge-logic.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeHost, hasBlockingSchedule } from '../features/scheduled-scans/schedule-nudge-logic.ts';

const sched = (o) => ({ is_active: true, target: null, targets: null, target_group_id: null, ...o });

test('normalizeHost mirrors backend _normalize_host', () => {
  assert.equal(normalizeHost('  HTTPS://Example.COM/path/x '), 'example.com');
  assert.equal(normalizeHost('http://a.b'), 'a.b');
  assert.equal(normalizeHost('example.com/'), 'example.com');
  assert.equal(normalizeHost(null), '');
  assert.equal(normalizeHost(undefined), '');
  assert.equal(normalizeHost('   '), '');
});

test('global scope', () => {
  assert.equal(hasBlockingSchedule({ kind: 'global' }, []), false);
  assert.equal(hasBlockingSchedule({ kind: 'global' }, [sched({ is_active: false, target: 'a.com' })]), false);
  assert.equal(hasBlockingSchedule({ kind: 'global' }, [sched({ targets: ['a.com', 'b.com'] })]), true);
  assert.equal(hasBlockingSchedule({ kind: 'global' }, [sched({ target_group_id: 'g1' })]), true);
});

test('individual target scope', () => {
  const scope = { kind: 'target', id: 't1', host: 'Example.com' };
  assert.equal(hasBlockingSchedule(scope, [sched({ target: 'https://EXAMPLE.com/login' })]), true);
  assert.equal(hasBlockingSchedule(scope, [sched({ targets: ['x.com', 'example.com'] })]), true);   // bulk containing host
  assert.equal(hasBlockingSchedule(scope, [sched({ target_group_id: 'parent' })]), false);          // parent group never suppresses
  assert.equal(hasBlockingSchedule(scope, [sched({ target: 'example.com', is_active: false })]), false); // paused
  assert.equal(hasBlockingSchedule(scope, [sched({ target: 'other.com' })]), false);
  assert.equal(hasBlockingSchedule(scope, [sched({ target: 'notexample.com' })]), false);             // no substring match
  assert.equal(hasBlockingSchedule({ kind: 'target', id: 't', host: '' }, [sched({ target: 'a.com' })]), false);
});

test('group scope', () => {
  const scope = { kind: 'group', id: 'g1', childHosts: ['a.com', 'b.com', 'c.com'] };
  assert.equal(hasBlockingSchedule(scope, [sched({ target_group_id: 'g1' })]), true);                       // own group schedule
  assert.equal(hasBlockingSchedule(scope, [sched({ target_group_id: 'g1', is_active: false })]), false);    // paused
  assert.equal(hasBlockingSchedule(scope, [sched({ target_group_id: 'other' })]), false);                   // someone else's group
  assert.equal(hasBlockingSchedule(scope, [sched({ targets: ['A.com', 'b.com', 'https://c.com/x', 'd.com'] })]), true); // full cover
  assert.equal(hasBlockingSchedule(scope, [sched({ targets: ['a.com', 'b.com'] })]), false);                // partial cover
  assert.equal(hasBlockingSchedule(scope, [sched({ targets: ['a.com', 'b.com', 'c.com'], is_active: false })]), false);
  assert.equal(hasBlockingSchedule({ kind: 'group', id: 'g1', childHosts: [] }, [sched({ targets: ['a.com'] })]), false); // empty group never "covered"
  assert.equal(hasBlockingSchedule({ kind: 'group', id: 'g1', childHosts: ['a.com'] }, [sched({ target: 'a.com' })]), true);
});

import { readFileSync } from 'node:fs';
const src = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

test('create-schedule entry points keep the target/group context', () => {
  const list = src('../components/scheduled-scans/ScheduledScansList.tsx');
  // Schedules-tab "New Schedule" / "Create First Schedule" must use the shared context-preserving builder.
  assert.ok(list.includes('buildAddScheduleHref('));
  assert.ok(!/scheduled-scans\/new\?target=/.test(list));
  const btn = src('../features/scheduled-scans/components/AddScheduleButton.tsx');
  assert.ok(btn.includes('?target=${encodeURIComponent(scope.host)}&from=${encodeURIComponent(scope.id)}'));
  assert.ok(btn.includes('?group=${encodeURIComponent(scope.id)}'));
  const form = src('../components/scheduled-scans/ScheduledScanForm.tsx');
  assert.ok(form.includes('tab=scans&view=schedules'));
  assert.ok(form.includes('router.push(exitHref)'));
  assert.equal((form.match(/href=\{exitHref\}/g) ?? []).length, 3); // breadcrumb + 2 Cancel
  assert.ok(!/href="\/dashboard\/scheduled-scans"/.test(form));
});

test('nudge constants trigger at 3+ completed scans and pulse for ~3.6s', async () => {
  const { NUDGE_MIN_COMPLETED_SCANS, NUDGE_ANIMATION_MS } = await import('../features/scheduled-scans/schedule-nudge-logic.ts');
  assert.equal(NUDGE_MIN_COMPLETED_SCANS, 3);
  assert.equal(NUDGE_ANIMATION_MS, 3600);
});

test('use-schedule-nudge checks and sets localStorage state so it runs once', () => {
  const hookSrc = src('../features/scheduled-scans/hooks/use-schedule-nudge.ts');
  assert.ok(hookSrc.includes('localStorage.getItem('));
  assert.ok(hookSrc.includes('localStorage.setItem('));
  assert.ok(hookSrc.includes('ptk_schedule_nudge_seen'));
  assert.ok(hookSrc.includes('isNudgeSeen(key)'));
});

test('CSS animation runs 3 iterations (~3.6s) and stops', () => {
  const css = src('../styles/animations.css');
  assert.ok(css.includes('.ptk-add-schedule[data-nudge="true"] {'));
  assert.ok(css.includes('animation: ptk-add-schedule-pulse 1200ms ease-in-out 3;'));
});
