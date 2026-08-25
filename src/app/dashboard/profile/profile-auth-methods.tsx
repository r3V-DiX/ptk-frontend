'use client';
// src/app/dashboard/profile/profile-auth-methods.tsx
// Authoritative Pentoolkit V2 Authentication & Linked Identity Methods

import React from 'react';
import { Mail, Key, ShieldCheck } from 'lucide-react';
import { GoogleIcon, MicrosoftIcon } from './_components';
import type { useAuth } from '@/contexts/auth-context';

interface ProfileAuthMethodsProps {
  user: NonNullable<ReturnType<typeof useAuth>['user']>;
}

export function ProfileAuthMethods({ user }: ProfileAuthMethodsProps) {
  const methods = [
    {
      id: 'email',
      name: 'Email OTP / Passwordless',
      detail: user.email,
      icon: <Mail size={16} className="text-indigo-400" />,
      linked: true,
      badge: 'Primary',
    },
    {
      id: 'google',
      name: 'Google Workspace',
      detail: user.isGoogleLinked ? 'Connected via OAuth 2.0' : 'Not linked to this account',
      icon: <GoogleIcon />,
      linked: Boolean(user.isGoogleLinked),
      badge: user.isGoogleLinked ? 'Linked' : 'Not Linked',
    },
    {
      id: 'microsoft',
      name: 'Microsoft Entra ID',
      detail: user.isMicrosoftLinked ? 'Connected via OAuth 2.0' : 'Not linked to this account',
      icon: <MicrosoftIcon />,
      linked: Boolean(user.isMicrosoftLinked),
      badge: user.isMicrosoftLinked ? 'Linked' : 'Not Linked',
    },
  ];

  return (
    <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-6 sm:p-7 shadow-xs space-y-5">
      <div className="border-b border-[var(--border-subtle)] pb-4">
        <h2 className="text-base font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
          <Key size={16} className="text-indigo-400" />
          <span>Authentication &amp; Linked Providers</span>
        </h2>
        <p className="text-xs text-[var(--text-muted)] mt-1 m-0">
          Federated login methods and single sign-on connections
        </p>
      </div>

      <div className="space-y-3">
        {methods.map((m) => (
          <div
            key={m.id}
            className={`p-4 rounded-xl border flex items-center justify-between gap-4 transition-colors ${
              m.linked
                ? 'bg-indigo-500/5 border-indigo-500/20'
                : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] opacity-70'
            }`}
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="size-9 rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] flex items-center justify-center shrink-0">
                {m.icon}
              </div>
              <div className="min-w-0 space-y-0.5">
                <div className="text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate">
                  {m.name}
                </div>
                <div className="text-[11px] font-mono text-[var(--text-muted)] truncate">
                  {m.detail}
                </div>
              </div>
            </div>

            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold shrink-0 border ${
                m.linked
                  ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
                  : 'bg-[var(--bg-card)] text-[var(--text-muted)] border-[var(--border-default)]'
              }`}
            >
              {m.badge}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
