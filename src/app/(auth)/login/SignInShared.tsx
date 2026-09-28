'use client';

import React from 'react';
import Link from 'next/link';
import { isDisposableDomain } from '../register/RegisterShared';

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return 'Enter your email.';
  if (!EMAIL_RE.test(trimmed)) return 'Enter a valid email address.';
  const domain = trimmed.split('@')[1]?.toLowerCase() ?? '';
  if (isDisposableDomain(domain)) {
    return 'Temporary or disposable email addresses cannot be used.';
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
    By signing in, you agree to our{' '}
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
