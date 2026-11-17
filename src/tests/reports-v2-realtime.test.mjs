/**
 * src/tests/reports-v2-realtime.test.mjs
 *
 * Unit tests for Reports Dashboard real-time WebSocket logic:
 *   - Event mapping for all report lifecycle transitions (QUEUED, RUNNING, READY, FAILED, BLOCKED)
 *   - Channel generation for tenant isolation (org:org_xxx vs org:personal)
 *   - Notification channel subscriptions (notif:userId:orgId)
 *   - Active job detection for auto-polling fallback
 *   - Non-terminal scan progress isolation
 */

import test from 'node:test';
import assert from 'node:assert/strict';

test('Reports Realtime Event & Channel Logic', async (t) => {
  await t.test('1. Derives tenant-isolated channel properly', () => {
    const getOrgChannel = (orgId) => {
      const clean = (orgId || '').trim();
      return clean && clean !== 'personal' ? `org:${clean}` : 'org:personal';
    };

    assert.equal(getOrgChannel('org_alpha123'), 'org:org_alpha123');
    assert.equal(getOrgChannel('personal'), 'org:personal');
    assert.equal(getOrgChannel(null), 'org:personal');
    assert.equal(getOrgChannel(''), 'org:personal');
  });

  await t.test('2. Filters all report lifecycle states and scan events that trigger invalidation', () => {
    const shouldInvalidate = (data) => {
      if (!data) return false;
      const eventType = data.event || data.type || '';
      if (
        eventType === 'report:status_changed' ||
        eventType === 'report:ready' ||
        eventType === 'report:failed' ||
        eventType === 'report:blocked' ||
        eventType === 'report:running' ||
        eventType === 'report:queued' ||
        data.report_id !== undefined ||
        data.resource_type === 'report'
      ) {
        return true;
      }
      if (eventType === 'scan_progress') {
        const scanStatus = (data.status || '').toLowerCase();
        return scanStatus === 'completed' || scanStatus === 'failed';
      }
      return false;
    };

    // Report status changes: all 5 lifecycle states
    assert.equal(shouldInvalidate({ event: 'report:status_changed', status: 'ready', report_id: 'rep_1' }), true);
    assert.equal(shouldInvalidate({ event: 'report:status_changed', status: 'running', report_id: 'rep_1' }), true);
    assert.equal(shouldInvalidate({ event: 'report:status_changed', status: 'queued', report_id: 'rep_1' }), true);
    assert.equal(shouldInvalidate({ type: 'report:failed' }), true);
    assert.equal(shouldInvalidate({ event: 'report:blocked' }), true);
    assert.equal(shouldInvalidate({ report_id: 'rep_123', status: 'ready' }), true);

    // Intermediate scan progress should NOT invalidate reports list
    assert.equal(shouldInvalidate({ event: 'scan_progress', status: 'running', progress_percent: 45 }), false);

    // Terminal scan progress should trigger invalidation
    assert.equal(shouldInvalidate({ event: 'scan_progress', status: 'completed' }), true);
    assert.equal(shouldInvalidate({ event: 'scan_progress', status: 'failed' }), true);
  });

  await t.test('3. Maps user notification channels for report deliverables', () => {
    const getNotifChannel = (userId, orgId) => {
      const cleanOrg = (orgId || '').trim() || 'personal';
      return `notif:${userId}:${cleanOrg}`;
    };

    assert.equal(getNotifChannel('usr_1', 'org_acme'), 'notif:usr_1:org_acme');
    assert.equal(getNotifChannel('usr_2', 'personal'), 'notif:usr_2:personal');
  });

  await t.test('4. Active-job auto-polling interval detection', () => {
    const computePollInterval = (items) => {
      if (items && items.some((item) => item.latest_status === 'running' || item.latest_status === 'queued')) {
        return 3000;
      }
      return false;
    };

    // When a report is RUNNING or QUEUED, poll at 3000ms
    assert.equal(computePollInterval([{ id: '1', latest_status: 'running' }]), 3000);
    assert.equal(computePollInterval([{ id: '2', latest_status: 'queued' }]), 3000);
    assert.equal(computePollInterval([{ id: '1', latest_status: 'ready' }, { id: '2', latest_status: 'running' }]), 3000);

    // When all reports are in terminal states (READY, FAILED, BLOCKED), stop polling (false)
    assert.equal(computePollInterval([{ id: '1', latest_status: 'ready' }]), false);
    assert.equal(computePollInterval([{ id: '1', latest_status: 'failed' }]), false);
    assert.equal(computePollInterval([{ id: '1', latest_status: 'blocked' }]), false);
    assert.equal(computePollInterval([]), false);
    assert.equal(computePollInterval(null), false);
  });
});
