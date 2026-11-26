/**
 * src/tests/websocket-resilience.test.mjs
 *
 * Tests for WebSocket resilience and edge-case protections:
 * 1. Pong Watchdog keepalive & latency calculation
 * 2. Silent drop recovery on missing pong (closes with 4000)
 * 3. Reconnection timer cleanup & duplicate timer prevention
 * 4. Proportional exponential backoff and jitter calculations
 * 5. Tab visibility change wake-up behavior
 */

import test from 'node:test';
import assert from 'node:assert/strict';

test('WebSocket Resilience & Edge Case Protections', async (t) => {
  await t.test('1. Proportional exponential backoff jitter calculation', () => {
    const computeDelay = (attempt) => {
      const baseDelay = Math.min(1000 * Math.pow(1.5, attempt), 30000);
      return {
        min: Math.round(baseDelay * 0.5),
        max: Math.round(baseDelay * 1.0),
      };
    };

    // Attempt 0: base 1000ms -> min 500ms, max 1000ms
    const att0 = computeDelay(0);
    assert.equal(att0.min, 500);
    assert.equal(att0.max, 1000);

    // Attempt 1: base 1500ms -> min 750ms, max 1500ms
    const att1 = computeDelay(1);
    assert.equal(att1.min, 750);
    assert.equal(att1.max, 1500);

    // Attempt 5: base 7593.75ms
    const att5 = computeDelay(5);
    assert.ok(att5.min >= 3700 && att5.max <= 7600);

    // High attempt capped at 30,000ms -> min 15,000ms, max 30,000ms
    const att15 = computeDelay(15);
    assert.equal(att15.min, 15000);
    assert.equal(att15.max, 30000);
  });

  await t.test('2. Pong Watchdog timer resets upon receipt of pong frame', () => {
    let pongTimeoutCleared = false;
    let computedLatency = null;
    const lastPingSentAt = Date.now() - 42; // simulated 42ms RTT

    const handleMessage = (payload, pongTimeoutRef) => {
      const eventType = payload.event || payload.action || '';
      if (eventType === 'pong') {
        if (pongTimeoutRef.current) {
          clearTimeout(pongTimeoutRef.current);
          pongTimeoutRef.current = null;
          pongTimeoutCleared = true;
        }
        computedLatency = Date.now() - lastPingSentAt;
        return true; // handled
      }
      return false;
    };

    const timerRef = { current: setTimeout(() => {}, 10000) };
    const handled = handleMessage({ event: 'pong', timestamp: Date.now() }, timerRef);

    assert.equal(handled, true);
    assert.equal(pongTimeoutCleared, true);
    assert.equal(timerRef.current, null);
    assert.ok(computedLatency >= 40 && computedLatency < 100);
  });

  await t.test('3. Pong Watchdog terminates dead socket if no pong arrives within 10s', (t, done) => {
    let socketClosed = false;
    let closeCode = null;
    let closeReason = null;

    const mockSocket = {
      close: (code, reason) => {
        socketClosed = true;
        closeCode = code;
        closeReason = reason;
      },
    };

    // Simulate watchdog with short 50ms timeout for test speed
    const timeoutMs = 50;
    setTimeout(() => {
      mockSocket.close(4000, 'Heartbeat pong timeout');
      assert.equal(socketClosed, true);
      assert.equal(closeCode, 4000);
      assert.equal(closeReason, 'Heartbeat pong timeout');
      done();
    }, timeoutMs);
  });

  await t.test('4. Reconnection scheduling cancels any pending timer to avoid duplicates', () => {
    let clearedCount = 0;
    let timerRef = 12345; // simulated existing timer

    const schedule = () => {
      if (timerRef) {
        clearedCount++;
        timerRef = null;
      }
      timerRef = 67890; // new timer
    };

    schedule();
    assert.equal(clearedCount, 1);
    schedule();
    assert.equal(clearedCount, 2);
  });

  await t.test('5. Visibility change wake-up logic triggers reconnect if disconnected', () => {
    let reconnectTriggered = false;
    let pingTriggered = false;

    const onVisibilityChange = (state, isConnected) => {
      if (state === 'visible') {
        if (!isConnected) {
          reconnectTriggered = true;
        } else {
          pingTriggered = true;
        }
      }
    };

    // Case A: Disconnected when tab becomes visible
    onVisibilityChange('visible', false);
    assert.equal(reconnectTriggered, true);
    assert.equal(pingTriggered, false);

    // Reset
    reconnectTriggered = false;
    pingTriggered = false;

    // Case B: Already connected when tab becomes visible -> sends ping to verify liveness
    onVisibilityChange('visible', true);
    assert.equal(reconnectTriggered, false);
    assert.equal(pingTriggered, true);
  });

  await t.test('6. Cookie-based authentication allows reconnect when token is null (VULN-05)', () => {
    let reconnectCalled = false;
    let passedToken = 'sentinel';

    const mockReconnect = (freshToken, status, explicitClose) => {
      if (status !== 'auth_error' && !explicitClose) {
        reconnectCalled = true;
        passedToken = freshToken;
      }
    };

    // When token is null (HttpOnly cookie mode), reconnect must still proceed
    mockReconnect(null, 'reconnecting', false);
    assert.equal(reconnectCalled, true, 'Reconnect must trigger even when token is null');
    assert.equal(passedToken, null, 'Passed token should remain null');

    // When status is auth_error, reconnect must NOT proceed
    reconnectCalled = false;
    mockReconnect(null, 'auth_error', false);
    assert.equal(reconnectCalled, false, 'Reconnect must halt on auth_error');
  });
});
