'use client';

import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface UploadHeaderAlertsProps {
  error: string | null;
  warning: string | null;
  onClearError: () => void;
  onClearWarning: () => void;
}

export function UploadHeaderAlerts({
  error,
  warning,
  onClearError,
  onClearWarning,
}: UploadHeaderAlertsProps) {
  return (
    <>
      {/* Error Notification Alert */}
      {error && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-800 dark:text-rose-300 text-xs flex items-center gap-2.5 animate-in fade-in shadow-2xs">
          <AlertTriangle size={15} className="shrink-0 text-rose-600 dark:text-rose-400" />
          <span className="flex-1 font-semibold text-xs leading-relaxed">{error}</span>
          <button
            type="button"
            onClick={onClearError}
            className="text-rose-700 dark:text-rose-400 hover:text-rose-900 dark:hover:text-rose-200 p-1 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-500/20 transition-colors cursor-pointer"
          >
            <X size={13} />
          </button>
        </div>
      )}

      {/* Advisory / Non-blocking Warning Banner */}
      {warning && (
        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-amber-900 dark:text-amber-300 text-xs flex items-center gap-2.5 animate-in fade-in shadow-2xs">
          <AlertTriangle size={15} className="shrink-0 text-amber-600 dark:text-amber-400" />
          <span className="flex-1 font-semibold text-xs leading-relaxed">{warning}</span>
          <button
            type="button"
            onClick={onClearWarning}
            className="text-amber-700 dark:text-amber-400 hover:text-amber-900 dark:hover:text-amber-200 p-1 rounded-lg hover:bg-amber-100 dark:hover:bg-amber-500/20 transition-colors cursor-pointer"
          >
            <X size={13} />
          </button>
        </div>
      )}
    </>
  );
}
