/**
 * src/lib/utils/polling.ts
 *
 * Utility functions for smart polling and real-time synchronization.
 * Follows the "Push-to-Invalidate" pattern: disables or pauses HTTP polling
 * when real-time WebSockets are connected, falling back to HTTP polling
 * only when disconnected or degraded.
 */

/**
 * Returns dynamic refetch interval based on WebSocket connection state.
 *
 * @param isConnected Whether the global WebSocket connection is currently active and healthy.
 * @param fallbackIntervalMs Milliseconds to poll when offline/disconnected (default: 15,000ms).
 * @param connectedSafetyIntervalMs Optional safety-net polling interval when connected (default: false -> zero polling).
 * @returns Refetch interval in ms or false to disable polling.
 */
export function getPollingInterval(
  isConnected: boolean,
  fallbackIntervalMs: number = 15_000,
  connectedSafetyIntervalMs: number | false = false
): number | false {
  if (isConnected) {
    return connectedSafetyIntervalMs;
  }
  return fallbackIntervalMs;
}
