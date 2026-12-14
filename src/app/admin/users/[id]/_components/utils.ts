// Path: src/app/admin/users/[id]/_components/utils.ts
// Formatters and helper functions for User Detail Console

import { normalizeAuthProvider, type AuthProvider } from '../../_components/AuthProviderIcon';

export const LOGS_PER_PAGE = 20;
export const SCANS_PER_PAGE = 10;

export function formatAuthEvent(event?: string): string {
  if (!event) return 'Unknown Event';
  const MAP: Record<string, string> = {
    LOGIN_SUCCESS: 'Login Success',
    LOGIN_FAILED: 'Login Failed',
    OAUTH_SUCCESS: 'OAuth Login Success',
    OAUTH_FAILED: 'OAuth Login Failed',
    OAUTH_INITIATED: 'OAuth Initiated',
    SESSION_CREATED: 'Session Created',
    SESSION_EXPIRED: 'Session Expired',
    SESSION_INVALID: 'Session Invalid',
    SESSION_FINGERPRINT_MISMATCH: 'Session Fingerprint Mismatch',
    LOGOUT: 'Logout',
    LOGOUT_ALL: 'All Sessions Revoked',
    ACCOUNT_LOCKED: 'Account Locked',
    ACCOUNT_SUSPENDED: 'Account Suspended',
    REGISTER_SUCCESS: 'Registration Success',
    REGISTER_FAILED: 'Registration Failed',
    OTP_REQUESTED: 'OTP Requested',
    OTP_VERIFIED: 'OTP Verified',
    OTP_FAILED: 'OTP Failed',
    OTP_EXPIRED: 'OTP Expired',
    OTP_MAX_ATTEMPTS: 'OTP Max Attempts',
    OTP_RATE_LIMITED: 'OTP Rate Limited',
    PASSWORD_CHANGED: 'Password Changed',
    PASSWORD_RESET_REQUESTED: 'Password Reset Requested',
  };
  if (MAP[event]) return MAP[event];
  return event
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

const PROVIDER_EVENTS = new Set(['OAUTH_SUCCESS', 'LOGIN_SUCCESS', 'REGISTER_SUCCESS']);

/**
 * Sign-in provider to show for an auth-log event, or null when the event has no
 * provider concept. Uses the backend's inferred_provider; anything missing or
 * unrecognised on a sign-in event is "unknown" - never guessed.
 */
export function getLogProvider(event?: string, inferredProvider?: string | null): AuthProvider | null {
  if (inferredProvider != null) return normalizeAuthProvider(inferredProvider);
  return event && PROVIDER_EVENTS.has(event) ? 'unknown' : null;
}

export function formatAuthMetadata(
  metadata?: Record<string, any> | string | null,
  omitKeys: string[] = []
): string | null {
  if (!metadata) return null;
  let parsed: Record<string, any> = {};
  if (typeof metadata === 'string') {
    try {
      parsed = JSON.parse(metadata);
    } catch {
      return metadata;
    }
  } else if (typeof metadata === 'object') {
    parsed = metadata;
  }
  const entries = Object.entries(parsed).filter(
    ([k, v]) => v !== null && v !== undefined && v !== '' && k !== 'ip_address' && k !== 'user_agent' && !omitKeys.includes(k)
  );
  if (entries.length === 0) return null;

  return entries
    .map(([k, v]) => {
      const keyLabel = k.replace(/_/g, ' ');
      return `${keyLabel}: ${typeof v === 'object' ? JSON.stringify(v) : v}`;
    })
    .join(' • ');
}

export function formatDate(isoString?: string | null): string {
  if (!isoString) return '—';
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '—';
  }
}

export function formatDateTime(isoString?: string | null): string {
  if (!isoString) return '—';
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

export function formatLogTimestamp(isoString?: string | null): { formatted: string; full: string } {
  if (!isoString) return { formatted: '—', full: 'No timestamp' };
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return { formatted: '—', full: isoString };

    const datePart = d.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    const timePart = d.toLocaleTimeString(undefined, {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
    return {
      formatted: `${datePart} · ${timePart}`,
      full: `${d.toLocaleString()} (${isoString})`,
    };
  } catch {
    return { formatted: '—', full: isoString };
  }
}

export function formatScanStatus(status?: string): { label: string; badgeClass: string; dotClass: string } {
  const s = (status || '').toUpperCase();
  if (s === 'COMPLETED') {
    return {
      label: 'Completed',
      badgeClass: 'bg-[#D1FAE5] text-[#065F46] border-[#A7F3D0]',
      dotClass: 'bg-[#047857]',
    };
  }
  if (s === 'RUNNING') {
    return {
      label: 'Running',
      badgeClass: 'bg-[#DBEAFE] text-[#1E40AF] border-[#BFDBFE] animate-pulse',
      dotClass: 'bg-[#2563EB] animate-ping',
    };
  }
  if (s === 'QUEUED' || s === 'INITIALIZING') {
    return {
      label: s === 'INITIALIZING' ? 'Initializing' : 'Queued',
      badgeClass: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
      dotClass: 'bg-[#D97706]',
    };
  }
  if (s === 'FAILED' || s === 'TIMEOUT') {
    return {
      label: s === 'TIMEOUT' ? 'Timed Out' : 'Failed',
      badgeClass: 'bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]',
      dotClass: 'bg-[#DC2626]',
    };
  }
  if (s === 'CANCELLED' || s === 'CANCELLING' || s === 'ABORTED') {
    return {
      label: 'Cancelled',
      badgeClass: 'bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]',
      dotClass: 'bg-[#64748B]',
    };
  }
  return {
    label: s || 'Unknown',
    badgeClass: 'bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]',
    dotClass: 'bg-[#64748B]',
  };
}

export function getUserStatusBadge(status?: string): {
  label: string;
  badgeClass: string;
  dotClass: string;
} {
  const s = (status || '').toUpperCase();
  if (s === 'SUSPENDED') {
    return {
      label: 'Suspended',
      badgeClass: 'bg-[#FEE2E2] text-[#991B1B] border border-[#FECACA]',
      dotClass: 'bg-[#DC2626] animate-pulse',
    };
  }
  if (s === 'PENDING') {
    return {
      label: 'Pending',
      badgeClass: 'bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A]',
      dotClass: 'bg-[#D97706]',
    };
  }
  if (s === 'INACTIVE') {
    return {
      label: 'Inactive',
      badgeClass: 'bg-[#F1F5F9] text-[#475569] border border-[#CBD5E1]',
      dotClass: 'bg-[#64748B]',
    };
  }
  return {
    label: 'Active',
    badgeClass: 'bg-[#D1FAE5] text-[#065F46] border border-[#A7F3D0]',
    dotClass: 'bg-[#047857]',
  };
}
