'use client';

import React from 'react';
import Link from 'next/link';
import { ShieldAlert, ArrowRight, ArrowLeft, Loader2, Mail } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface AccountMismatchNotFoundCardProps {
  targetEmail: string;
  currentEmail: string;
  isSwitching?: boolean;
  onSwitchAccount: () => void;
  title?: string;
  description?: string;
  backHref?: string;
  backLabel?: string;
  className?: string;
}

export function AccountMismatchNotFoundCard({
  targetEmail,
  currentEmail,
  isSwitching = false,
  onSwitchAccount,
  title = 'Scan Not Found in Current Account',
  description,
  backHref = '/dashboard/scans',
  backLabel = 'Back to Scans',
  className,
}: AccountMismatchNotFoundCardProps) {
  return (
    <div
      role="alert"
      className={cn(
        'w-full max-w-lg mx-auto my-16 sm:my-24 p-6 sm:p-8 rounded-2xl border border-amber-500/30 bg-[var(--bg-card)] shadow-md text-center space-y-5 transition-all',
        className
      )}
    >
      <div className="size-14 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto shadow-2xs border border-amber-500/20">
        <ShieldAlert size={28} />
      </div>

      <div className="space-y-2">
        <h2 className="text-lg font-bold text-[var(--text-primary)] m-0">
          {title}
        </h2>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
          {description || (
            <>
              You are currently signed in as <span className="font-semibold text-[var(--text-primary)]">{currentEmail}</span>.
              This resource could not be found or access is restricted in this account.
            </>
          )}
        </p>
      </div>

      <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-left text-xs text-amber-900 dark:text-amber-200 space-y-1">
        <div className="flex items-center gap-2 font-semibold">
          <Mail size={14} className="shrink-0 text-amber-600 dark:text-amber-400" />
          <span>Notification Recipient</span>
        </div>
        <p className="pl-5 text-amber-800/90 dark:text-amber-300/90 m-0">
          This notification link was addressed to <strong className="text-amber-950 dark:text-amber-100">{targetEmail}</strong>.
          Switching to that account will grant access if the resource belongs to it.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
        <button
          type="button"
          onClick={onSwitchAccount}
          disabled={isSwitching}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl text-white bg-amber-600 hover:bg-amber-700 active:bg-amber-800 transition-all shadow-xs cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSwitching ? (
            <>
              <Loader2 size={14} className="animate-spin" />
              <span>Switching account...</span>
            </>
          ) : (
            <>
              <span>Sign in as {targetEmail}</span>
              <ArrowRight size={14} />
            </>
          )}
        </button>

        <Link
          href={backHref}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] transition-all no-underline"
        >
          <ArrowLeft size={14} />
          <span>{backLabel}</span>
        </Link>
      </div>
    </div>
  );
}
