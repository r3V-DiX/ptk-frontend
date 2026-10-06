'use client';

import { useState, useCallback, useMemo, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/auth-context';

export interface UseAccountMismatchReturn {
  hasAccountMismatch: boolean;
  targetEmail: string | null;
  currentEmail: string | null;
  isSwitching: boolean;
  isDismissed: boolean;
  dismiss: () => void;
  handleSwitchAccount: () => Promise<void>;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Normalizes email address and recovers '+' if space was introduced by mail client / URL decoder.
 * Validates format against RFC-compliant standard email syntax.
 */
function sanitizeAndValidateEmail(raw: string | null): string | null {
  if (!raw) return null;
  let cleaned = raw.trim();
  if (!cleaned) return null;

  // Handle URL-decode quirk where '+' in email local-part was turned into ' ' (space)
  // e.g. "alice security@company.com" -> "alice+security@company.com"
  const atIndex = cleaned.indexOf('@');
  if (atIndex > 0) {
    const localPart = cleaned.slice(0, atIndex).replace(/\s+/g, '+');
    const domainPart = cleaned.slice(atIndex);
    cleaned = `${localPart}${domainPart}`;
  }

  if (!EMAIL_REGEX.test(cleaned)) {
    return null;
  }
  return cleaned;
}

/**
 * useAccountMismatch
 * Detects if the current logged-in user email differs from the email query parameter
 * passed via notification email deep links (?email=...).
 * Automatically scrubs the ?email= query parameter from browser address bar once matched
 * or dismissed to prevent false-alarm propagation when sharing URLs in Slack or Jira.
 */
export function useAccountMismatch(): UseAccountMismatchReturn {
  const searchParams = useSearchParams();
  const { user, logout } = useAuth();
  const [isDismissed, setIsDismissed] = useState(false);
  const [isSwitching, setIsSwitching] = useState(false);

  const rawEmailParam = searchParams.get('email');
  const targetEmail = useMemo(() => {
    return sanitizeAndValidateEmail(rawEmailParam);
  }, [rawEmailParam]);

  const currentEmail = user?.email || null;

  const hasAccountMismatch = useMemo(() => {
    if (!targetEmail || !currentEmail) return false;
    return targetEmail.toLowerCase() !== currentEmail.toLowerCase();
  }, [targetEmail, currentEmail]);

  // Silently remove ?email= from the address bar without page reload
  const scrubEmailFromUrl = useCallback(() => {
    if (typeof window === 'undefined') return;
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('email')) {
        url.searchParams.delete('email');
        const newUrl = url.pathname + (url.search ? url.search : '') + url.hash;
        window.history.replaceState(window.history.state, '', newUrl);
      }
    } catch {
      // Best-effort URL scrubbing
    }
  }, []);

  // When current user matches target email, scrub parameter so copied links are clean
  useEffect(() => {
    if (targetEmail && currentEmail && targetEmail.toLowerCase() === currentEmail.toLowerCase()) {
      scrubEmailFromUrl();
    }
  }, [targetEmail, currentEmail, scrubEmailFromUrl]);

  const dismiss = useCallback(() => {
    setIsDismissed(true);
    scrubEmailFromUrl();
  }, [scrubEmailFromUrl]);

  const handleSwitchAccount = useCallback(async () => {
    if (!targetEmail) return;
    try {
      setIsSwitching(true);
      const currentPath = typeof window !== 'undefined'
        ? `${window.location.pathname}${window.location.search}`
        : '';
      const loginUrl = `/login?email=${encodeURIComponent(targetEmail)}&redirect=${encodeURIComponent(currentPath)}`;
      await logout(loginUrl);
    } catch {
      setIsSwitching(false);
    }
  }, [targetEmail, logout]);

  return {
    hasAccountMismatch,
    targetEmail,
    currentEmail,
    isSwitching,
    isDismissed,
    dismiss,
    handleSwitchAccount,
  };
}
