'use client';

import React from 'react';
import Link from 'next/link';

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const PUBLIC_EMAIL_DOMAINS = new Set([
  'gmail.com', 'googlemail.com', 'yahoo.com', 'yahoo.co.uk', 'yahoo.co.in',
  'hotmail.com', 'hotmail.co.uk', 'outlook.com', 'outlook.co.uk',
  'live.com', 'icloud.com', 'me.com', 'mac.com', 'aol.com',
  'protonmail.com', 'proton.me', 'mail.com', 'gmx.com', 'zoho.com',
  'yandex.com', 'fastmail.com', 'gmx.net',
]);

export const TOP_DISPOSABLE_DOMAINS = new Set([
  'mailinator.com', '10minutemail.com', 'temp-mail.org', 'tempmail.com',
  'guerrillamail.com', 'guerrillamail.biz', 'guerrillamail.net', 'guerrillamail.org',
  'sharklasers.com', 'grr.la', 'trashmail.com', 'trashmail.net', 'trashmail.org',
  'yopmail.com', 'yopmail.fr', 'yopmail.net', 'dispostable.com', 'getairmail.com',
  'throwawaymail.com', 'mohmal.com', 'burnermail.io', 'inboxkitten.com',
  'nada.ltd', 'getnada.com', 'crazymailing.com', 'tempail.com',
  'generator.email', 'emailondeck.com', 'mytemp.email', 'tempmail.ninja',
  'fakemailgenerator.com', 'fakeinbox.com', 'meltmail.com', 'spambog.com',
  'spambox.us', 'maildrop.cc', '1secmail.com', '1secmail.net', '1secmail.org',
  'armyspy.com', 'cuvox.de', 'dayrep.com', 'fleckens.hu', 'gustr.com',
  'jourrapide.com', 'rppkn.com', 'superrito.com', 'teleworm.us',
  'bullbaby.com', 'guidemaxima.com', 'tempmail.lol',
]);

export function isDisposableDomain(domain: string): boolean {
  const d = domain.trim().toLowerCase();
  if (TOP_DISPOSABLE_DOMAINS.has(d)) return true;
  const parts = d.split('.');
  if (parts.length > 2) {
    const root = parts.slice(-2).join('.');
    if (TOP_DISPOSABLE_DOMAINS.has(root)) return true;
  }
  return false;
}

export function validateEmail(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return 'Enter your email.';
  if (!EMAIL_RE.test(trimmed)) return 'Enter a valid email address.';
  const domain = trimmed.split('@')[1]?.toLowerCase() ?? '';
  if (isDisposableDomain(domain)) {
    return 'Temporary or disposable email addresses are not permitted. Please use a permanent email.';
  }
  return null;
}

export function validateBusinessEmail(value: string): string | null {
  const basicErr = validateEmail(value);
  if (basicErr) return basicErr;
  const domain = value.trim().split('@')[1]?.toLowerCase() ?? '';
  if (PUBLIC_EMAIL_DOMAINS.has(domain)) {
    return 'Use your work email address. Personal domains are not eligible for business accounts.';
  }
  return null;
}

export function OrDivider({ label = 'or continue with' }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 my-2" aria-hidden="true">
      <div className="h-px flex-1 bg-slate-200" />
      <span className="text-xs text-slate-400 font-normal select-none">{label}</span>
      <div className="h-px flex-1 bg-slate-200" />
    </div>
  );
}

export function CenteredSpinner() {
  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-slate-50">
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-600" />
    </div>
  );
}

export const TERMS_FOOTER = (
  <p className="text-center text-xs text-slate-500 py-3">
    By creating an account you agree to our{' '}
    <Link
      href="/terms-and-conditions"
      target="_blank"
      className="text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white underline font-medium transition-colors"
    >
      Terms of Service
    </Link>{' '}
    and{' '}
    <Link
      href="/privacy-policy"
      target="_blank"
      className="text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white underline font-medium transition-colors"
    >
      Privacy Policy
    </Link>
    .
  </p>
);
