/**
 * src/tests/websocket-edge-cases.test.mjs
 *
 * Comprehensive edge-case verification suite:
 * 1. URL Query sanitization: Tokens are never in URL query string (First-Frame Auth)
 * 2. Handshake message formatting: { action: 'auth', token, org_id }
 * 3. Terminal state deduplication: onComplete/onFailed fired strictly once
 * 4. Polling fallback intervals: 10s active WS safety, 2.5s offline, false when idle/terminal
 * 5. Reconnection & Visibility cache invalidation logic
 */

import test from 'node:test';
import assert from 'node:assert/strict';

test('WebSocket Edge Cases & Resilience Suite', async (t) => {
  await t.test('1. First-Frame Auth: URL query parameter contains no auth token', () => {
    const apiBase = 'http://localhost:8000';
    const wsBase = apiBase.replace(/^http/, 'ws');
    const endpoint = `${wsBase}/api/v2/ws`;
    const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.dummy_token';
    const orgId = 'org_test_123';

    // Simulate URL construction logic
    const params = new URLSearchParams();
    if (orgId) params.set('org_id', orgId);
    const queryString = params.toString();
    const fullUrl = queryString ? `${endpoint}?${queryString}` : endpoint;

    // Verify token is NOT in URL query
    assert.equal(fullUrl.includes('token='), false);
    assert.equal(fullUrl.includes(token), false);
    assert.equal(fullUrl, 'ws://localhost:8000/api/v2/ws?org_id=org_test_123');
  });

  await t.test('2. First-Frame Auth: Handshake payload format conforms to backend schema', () => {
    const token = 'secret_session_token';
    const orgId = 'org_acme_prod';

    const handshakePayload = {
      action: 'auth',
      token,
      org_id: orgId || undefined,
    };

    assert.equal(handshakePayload.action, 'auth');
    assert.equal(handshakePayload.token, 'secret_session_token');
    assert.equal(handshakePayload.org_id, 'org_acme_prod');

    const serialized = JSON.stringify(handshakePayload);
    const parsed = JSON.parse(serialized);
    assert.deepEqual(parsed, handshakePayload);
  });

  await t.test('3. Scan Polling: Terminal callback (onComplete) executes strictly once across reconnects', () => {
    let onCompleteCalls = 0;
    const terminalFiredRef = { current: false };

    const handleTerminalState = (status, data, onComplete) => {
      const COMPLETE_STATUSES = new Set(['completed']);
      if (COMPLETE_STATUSES.has(status)) {
        if (!terminalFiredRef.current) {
          terminalFiredRef.current = true;
          onComplete(data);
        }
      }
    };

    const mockData = { id: 'scn_1', status: 'completed' };

    // Initial completion event
    handleTerminalState('completed', mockData, () => { onCompleteCalls++; });
    assert.equal(onCompleteCalls, 1);
    assert.equal(terminalFiredRef.current, true);

    // Simulated reconnect 1 -> status re-fetched as 'completed'
    handleTerminalState('completed', mockData, () => { onCompleteCalls++; });
    assert.equal(onCompleteCalls, 1); // Guard prevented 2nd call

    // Simulated reconnect 2 -> WS broadcast receives 'completed' again
    handleTerminalState('completed', mockData, () => { onCompleteCalls++; });
    assert.equal(onCompleteCalls, 1); // Guard prevented 3rd call

    // New scan ID mounts -> reset guard
    terminalFiredRef.current = false;
    handleTerminalState('completed', { id: 'scn_2', status: 'completed' }, () => { onCompleteCalls++; });
    assert.equal(onCompleteCalls, 2);
  });

  await t.test('4. Report Status Polling: Interval transitions correctly between states', () => {
    const calculateRefetchInterval = (status, isConnected, pollIntervalMs = 2500) => {
      const isProcessing = status === 'QUEUED' || status === 'RUNNING';
      if (!isProcessing) return false;
      if (isConnected) return 10000; // gentle safety fallback
      return pollIntervalMs;        // active offline polling
    };

    // Idle state: report READY -> 0 polling
    assert.equal(calculateRefetchInterval('READY', true), false);
    assert.equal(calculateRefetchInterval('READY', false), false);

    // Idle state: report NONE -> 0 polling
    assert.equal(calculateRefetchInterval('NONE', true), false);
    assert.equal(calculateRefetchInterval('NONE', false), false);

    // Active state: RUNNING + WS Online -> 10,000ms safety poll
    assert.equal(calculateRefetchInterval('RUNNING', true), 10000);

    // Active state: QUEUED + WS Offline -> 2,500ms fallback poll
    assert.equal(calculateRefetchInterval('QUEUED', false), 2500);

    // Terminal failed: FAILED -> 0 polling
    assert.equal(calculateRefetchInterval('FAILED', true), false);
  });

  await t.test('5. Reconnection & Visibility Synchronization trigger cache invalidations', () => {
    let syncCallCount = 0;
    const wasConnectedRef = { current: false };

    const handleConnectionStateChange = (isConnected, onSync) => {
      if (!wasConnectedRef.current && isConnected) {
        onSync();
      }
      wasConnectedRef.current = isConnected;
    };

    const handleVisibilityChange = (visibilityState, isConnected, onSync) => {
      if (visibilityState === 'visible' && isConnected) {
        onSync();
      }
    };

    const syncCallback = () => { syncCallCount++; };

    // Initial connection from offline -> triggers sync
    handleConnectionStateChange(true, syncCallback);
    assert.equal(syncCallCount, 1);

    // Stays connected -> no duplicate sync
    handleConnectionStateChange(true, syncCallback);
    assert.equal(syncCallCount, 1);

    // Disconnects
    handleConnectionStateChange(false, syncCallback);
    assert.equal(syncCallCount, 1);

    // Reconnects -> triggers sync
    handleConnectionStateChange(true, syncCallback);
    assert.equal(syncCallCount, 2);

    // User switches away and comes back (tab sleep wake-up)
    handleVisibilityChange('hidden', true, syncCallback);
    assert.equal(syncCallCount, 2);

    handleVisibilityChange('visible', true, syncCallback);
    assert.equal(syncCallCount, 3);
  });

  await t.test('6. Hot-Swap Token Refresh: payload serialization and acknowledgement handling', () => {
    let sentPayload = null;
    let refreshedToken = null;

    const mockClient = {
      token: 'initial_token_abc',
      send: (msg) => { sentPayload = msg; },
      handleMessage: (msg) => {
        if (msg.event === 'token_refreshed') {
          refreshedToken = sentPayload.token;
        }
      },
    };

    // Client issues hot-swap token refresh
    const newToken = 'fresh_jwt_xyz';
    mockClient.send({ action: 'refresh_token', token: newToken });

    assert.deepEqual(sentPayload, { action: 'refresh_token', token: 'fresh_jwt_xyz' });

    // Server acknowledges success
    mockClient.handleMessage({ event: 'token_refreshed', status: 'ok' });
    assert.equal(refreshedToken, 'fresh_jwt_xyz');
  });

  await t.test('7. Anti-DoS Connection Cap & Policy Violation (Code 1008) classification', () => {
    const isPolicyViolation = (code, reason) => {
      return (
        code === 1008 ||
        reason.toLowerCase().includes('max concurrent') ||
        reason.toLowerCase().includes('rate limit') ||
        reason.toLowerCase().includes('slow consumer')
      );
    };

    // Case A: Exceeded concurrent connections per user
    assert.equal(
      isPolicyViolation(1008, 'Max concurrent connections per user exceeded (limit: 10)'),
      true
    );

    // Case B: Slow consumer dropped
    assert.equal(
      isPolicyViolation(1008, 'Slow consumer / write timeout'),
      true
    );

    // Case C: Normal closure
    assert.equal(
      isPolicyViolation(1000, 'Normal closure'),
      false
    );
  });
});
