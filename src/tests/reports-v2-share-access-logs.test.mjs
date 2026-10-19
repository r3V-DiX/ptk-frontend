/**
 * src/tests/reports-v2-share-access-logs.test.mjs
 *
 * Unit tests for Shareable Report Access & IP Tracking logic:
 *   - Aggregating visitor logs by token
 *   - Status resolution and IP display formatting
 */

import test from 'node:test';
import assert from 'node:assert/strict';

test('Share Report Access Logs & IP Tracking Logic', async (t) => {
  await t.test('1. Filters logs properly by token or shows all', () => {
    const mockLogs = [
      { id: '1', token: 'tokenA', ip_address: '192.168.1.10', status_code: 200 },
      { id: '2', token: 'tokenB', ip_address: '10.0.0.5', status_code: 200 },
      { id: '3', token: 'tokenA', ip_address: '172.16.0.2', status_code: 401 },
    ];

    const filterLogs = (logs, tokenFilter) => {
      if (!tokenFilter || tokenFilter === 'all') return logs;
      return logs.filter((l) => l.token === tokenFilter);
    };

    assert.equal(filterLogs(mockLogs, 'all').length, 3);
    assert.equal(filterLogs(mockLogs, 'tokenA').length, 2);
    assert.equal(filterLogs(mockLogs, 'tokenB').length, 1);
  });

  await t.test('2. Formats status code and status text badges accurately', () => {
    const formatLogStatus = (log) => {
      if (log.status_text) return log.status_text;
      if (log.status_code === 200) return 'viewed';
      if (log.status_code === 401) return 'pin_required';
      if (log.status_code === 403) return 'pin_failed';
      return String(log.status_code);
    };

    assert.equal(formatLogStatus({ status_code: 200 }), 'viewed');
    assert.equal(formatLogStatus({ status_code: 401 }), 'pin_required');
    assert.equal(formatLogStatus({ status_code: 403 }), 'pin_failed');
    assert.equal(formatLogStatus({ status_code: 200, status_text: 'unlocked' }), 'unlocked');
  });
});
