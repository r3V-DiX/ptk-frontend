'use client';

import React from 'react';
import { AlertTriangle, ArrowRight, Loader2, X } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface AccountMismatchBannerProps {
  targetEmail: string;
  currentEmail: string;
  isSwitching?: boolean;
  onSwitchAccount: () => void;
  onDismiss?: () => void;
  className?: string;
}

export function AccountMismatchBanner({
  targetEmail,
  currentEmail,
  isSwitching = false,
  onSwitchAccount,
  onDismiss,
  className,
}: AccountMismatchBannerProps) {
  return (
    <div
      role="region"
      aria-label="Account mismatch notification"
      className={cn(
        'relative rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-amber-900 dark:text-amber-200 transition-all shadow-sm',
        className
      )}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 rounded-full p-1 bg-amber-500/20 text-amber-600 dark:text-amber-400 shrink-0">
            <AlertTriangle className="h-4 w-4" />
          </div>
          <div className="text-sm">
            <span className="font-semibold text-amber-950 dark:text-amber-100">
              Account Mismatch Detected
            </span>
            <p className="mt-0.5 text-amber-800/90 dark:text-amber-300/90 leading-relaxed">
              You are currently signed in as <span className="font-medium underline underline-offset-2">{currentEmail}</span>,
              but this link was sent to <span className="font-semibold text-amber-950 dark:text-amber-100">{targetEmail}</span>.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 sm:self-center ml-7 sm:ml-0">
          <button
            type="button"
            onClick={onSwitchAccount}
            disabled={isSwitching}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-600 hover:bg-amber-700 active:bg-amber-800 text-white shadow-xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {isSwitching ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Switching...</span>
              </>
            ) : (
              <>
                <span>Sign in as {targetEmail}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </>
            )}
          </button>
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss banner"
              className="p-1 rounded-md text-amber-700/70 hover:text-amber-900 dark:text-amber-400/70 dark:hover:text-amber-200 hover:bg-amber-500/20 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
