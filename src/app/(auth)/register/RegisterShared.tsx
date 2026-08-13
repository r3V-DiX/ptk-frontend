'use client';
// src/app/(auth)/register/RegisterShared.tsx
// FI-A3.2 Task 3 — small shared bits for the Create Account screen: the email
// validator, the "or continue with" divider, the auth-page spinner, and the
// terms footer strip. Kept apart from the content component so each file stays
// under the 350-line limit.

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return 'Enter your business email.';
  if (!EMAIL_RE.test(trimmed)) return 'Enter a valid email address.';
  return null;
}

export function OrDivider({ label = 'or continue with' }: { label?: string }) {
  return (
    <div className="flex items-center gap-3" aria-hidden="true">
      <div className="h-px flex-1 bg-[var(--border-default)]" />
      <span className="text-xs text-muted-foreground">{label}</span>
      <div className="h-px flex-1 bg-[var(--border-default)]" />
    </div>
  );
}

export function CenteredSpinner() {
  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[var(--bg-primary)]">
      <div className="h-5 w-5 animate-spin rounded-full border-2 border-[var(--border-strong)] border-t-[var(--accent-primary)]" />
    </div>
  );
}

export const TERMS_FOOTER = (
  <span className="flex flex-wrap items-center justify-center gap-1">
    By creating an account you agree to our{' '}
    <a
      href="https://www.rivedix.com/privacy-policy"
      target="_blank"
      rel="noopener noreferrer"
      className="text-secondary-foreground underline"
    >
      Terms of Service
    </a>{' '}
    and{' '}
    <a
      href="https://www.rivedix.com/terms-and-conditions"
      target="_blank"
      rel="noopener noreferrer"
      className="text-secondary-foreground underline"
    >
      Privacy Policy
    </a>
  </span>
);
