// Path: src/components/ui/status/status-map.ts
// Single mapping from any backend/UI status string to a visual kind + label. Pure, no imports of UI code.
import { normalizeStatus, statusLabel } from '@/lib/utils/scan-status';

export type StatusKind = 'completed' | 'failed' | 'running' | 'cancelled' | 'pending' | 'warning' | 'paused';

export interface StatusInfo {
  kind: StatusKind;
  label: string;
}

const KIND_OF: Readonly<Record<string, StatusKind>> = {
  completed: 'completed', complete: 'completed', done: 'completed', success: 'completed', succeeded: 'completed',
  ready: 'completed', active: 'completed', verified: 'completed', granted: 'completed', healthy: 'completed', resolved: 'completed', fixed: 'completed',
  failed: 'failed', failure: 'failed', error: 'failed', rejected: 'failed', unhealthy: 'failed', critical: 'failed',
  running: 'running', in_progress: 'running', processing: 'running', initializing: 'running', merging: 'running',
  cancelling: 'running', analyzing: 'running', extracting: 'running', generating: 'running', uploading: 'running', scanning: 'running',
  queued: 'pending', pending: 'pending', waiting: 'pending', scheduled: 'pending', unverified: 'pending',
  cancelled: 'cancelled', canceled: 'cancelled', aborted: 'cancelled', skipped: 'cancelled', inactive: 'cancelled', disabled: 'cancelled',
  offline: 'cancelled', withdrawn: 'cancelled', unavailable: 'cancelled', archived: 'cancelled',
  timeout: 'warning', timed_out: 'warning', blocked: 'warning', partial: 'warning', warning: 'warning', degraded: 'warning', suspended: 'warning',
  paused: 'paused', accepted_risk: 'paused',
  open: 'warning', confirmed: 'failed', in_review: 'running', false_positive: 'cancelled',
};

const LABEL_OF: Readonly<Record<string, string>> = {
  done: 'Completed',
  complete: 'Completed',
  merging: 'Consolidating',
  canceled: 'Cancelled',
  timeout: 'Timed out',
  timed_out: 'Timed out',
};

/** Unknown values read as a neutral pending state with a humanised label, never raw UPPER_SNAKE text. */
export function resolveStatus(status: string | null | undefined): StatusInfo {
  const key = normalizeStatus(status).replace(/[\s-]+/g, '_');
  return { kind: KIND_OF[key] ?? 'pending', label: LABEL_OF[key] ?? statusLabel(key) };
}
