// Path: src/features/scheduled-scans/schedule-nudge-logic.ts
// Pure rules for the one-time "Add Schedule" nudge (no I/O, no React) so they stay unit-testable.

/** Completed scans needed before the Add Schedule button is highlighted (3 or more). */
export const NUDGE_MIN_COMPLETED_SCANS = 3;

/** Highlight length: 3 iterations x 1.2s = 3.6s (~3–4 seconds). */
export const NUDGE_ANIMATION_MS = 3600;

/**
 * Mirrors the backend `_normalize_host` (scheduled_scans/read.py): lower-case, trim,
 * drop any protocol and any path. Keep the two in sync.
 */
export function normalizeHost(raw: string | null | undefined): string {
  let s = (raw ?? '').trim().toLowerCase();
  if (s.includes('://')) s = s.split('://', 2)[1] ?? '';
  return (s.split('/')[0] ?? '').trim();
}

/** The subset of a schedule needed to decide whether it suppresses the nudge. */
export interface NudgeSchedule {
  is_active: boolean;
  target: string | null;
  targets?: string[] | null;
  target_group_id: string | null;
}

export type NudgeScope =
  | { kind: 'global' }
  | { kind: 'target'; id: string; host: string }
  | { kind: 'group'; id: string; childHosts: string[] };

/** Every host a (single or bulk) schedule names, normalised. */
function scheduleHosts(s: NudgeSchedule): Set<string> {
  const hosts = new Set<string>();
  const single = normalizeHost(s.target);
  if (single) hosts.add(single);
  for (const t of Array.isArray(s.targets) ? s.targets : []) {
    const h = normalizeHost(t);
    if (h) hosts.add(h);
  }
  return hosts;
}

/**
 * True when an ACTIVE schedule already covers the scope, so the nudge is pointless.
 * Paused schedules never count.
 *
 * - global: any active schedule in the workspace.
 * - target: a schedule naming this host (single or bulk). A parent group's schedule
 *           (`target_group_id` set) never suppresses an individual target.
 * - group:  a schedule created for this group, or a bulk schedule naming EVERY child
 *           host. A partial bulk schedule does not suppress.
 */
export function hasBlockingSchedule(scope: NudgeScope, schedules: readonly NudgeSchedule[]): boolean {
  const active = schedules.filter((s) => s.is_active);

  if (scope.kind === 'global') return active.length > 0;

  if (scope.kind === 'target') {
    const host = normalizeHost(scope.host);
    if (!host) return false;
    return active.some((s) => !s.target_group_id && scheduleHosts(s).has(host));
  }

  const children = scope.childHosts.map(normalizeHost).filter(Boolean);
  return active.some((s) => {
    if (s.target_group_id) return s.target_group_id === scope.id;
    if (children.length === 0) return false;
    const covered = scheduleHosts(s);
    return children.every((h) => covered.has(h));
  });
}

/** Stable per-scope key (used to dedupe in-flight claims in a session). */
export function nudgeScopeKey(scope: NudgeScope, workspaceId = ''): string {
  return scope.kind === 'global' ? `global:${workspaceId}` : `${scope.kind}:${scope.id}`;
}
