// Path: src/app/admin/users/_components/AuthProviderIcon.tsx
// Shared auth-provider marks for the admin users table and the auth-log tab.
// Brand marks come from the app's existing BrandLogos; email / unknown use lucide.

import React from 'react';
import { CircleHelp, Mail } from 'lucide-react';
import { GoogleLogo, MicrosoftLogo } from '@/features/auth/components/providers/BrandLogos';

export type AuthProvider = 'google' | 'microsoft' | 'email' | 'unknown';

const LABELS: Record<AuthProvider, string> = {
  google: 'Google',
  microsoft: 'Microsoft',
  email: 'Email',
  unknown: 'Unknown',
};

/** Anything the backend sends that is not a known provider is "unknown" - never guessed. */
export function normalizeAuthProvider(value: unknown): AuthProvider {
  const v = typeof value === 'string' ? value.trim().toLowerCase() : '';
  return v === 'google' || v === 'microsoft' || v === 'email' ? v : 'unknown';
}

export function authProviderLabel(provider: AuthProvider): string {
  return LABELS[provider];
}

export function AuthProviderGlyph({ provider, size = 14 }: { provider: AuthProvider; size?: number }) {
  switch (provider) {
    case 'google':
      return <GoogleLogo size={size} />;
    case 'microsoft':
      return <MicrosoftLogo size={size} />;
    case 'email':
      return <Mail size={size} className="text-[#5B4BDB]" strokeWidth={2} aria-hidden="true" />;
    default:
      return <CircleHelp size={size} className="text-[#94A3B8]" strokeWidth={2} aria-hidden="true" />;
  }
}

/** Small bordered chip with a native tooltip naming the provider. */
export function AuthProviderChip({ provider }: { provider: AuthProvider }) {
  const label = LABELS[provider];
  return (
    <span
      role="img"
      aria-label={`Sign-in method: ${label}`}
      title={provider === 'unknown' ? 'Sign-in method unknown' : `Signs in with ${label}`}
      className="inline-flex size-[22px] shrink-0 items-center justify-center rounded-md border border-[#E2E8F0] bg-white shadow-2xs"
    >
      <AuthProviderGlyph provider={provider} size={13} />
    </span>
  );
}

/** Row of chips for a user's providers (several can be linked). */
export function AuthProviderIcons({ providers }: { providers?: string[] | null }) {
  const list: AuthProvider[] = Array.from(
    new Set((providers && providers.length ? providers : ['unknown']).map(normalizeAuthProvider))
  );
  return (
    <span className="inline-flex items-center gap-1" data-testid="auth-provider-icons">
      {list.map((p) => (
        <AuthProviderChip key={p} provider={p} />
      ))}
    </span>
  );
}

/** Icon + label, used inline in the auth-log list. */
export function AuthProviderLabel({ provider }: { provider: AuthProvider }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)]">
      <AuthProviderGlyph provider={provider} size={13} />
      {LABELS[provider]}
    </span>
  );
}
