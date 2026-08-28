'use client';

import React from 'react';

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return 'Enter your business email.';
  if (!EMAIL_RE.test(trimmed)) return 'Enter a valid email address.';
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
    <a
      href="https://www.rivedix.com/privacy-policy"
      target="_blank"
      rel="noopener noreferrer"
      className="text-slate-700 hover:text-slate-900 underline font-medium transition-colors"
    >
      Terms of Service
    </a>{' '}
    and{' '}
    <a
      href="https://www.rivedix.com/terms-and-conditions"
      target="_blank"
      rel="noopener noreferrer"
      className="text-slate-700 hover:text-slate-900 underline font-medium transition-colors"
    >
      Privacy Policy
    </a>
    .
  </p>
);
