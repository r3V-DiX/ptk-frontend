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
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2.5 animate-in fade-in">
          <AlertTriangle size={15} className="shrink-0 text-rose-400" />
          <span className="flex-1 font-medium text-xs">{error}</span>
          <button
            type="button"
            onClick={onClearError}
            className="text-rose-400 hover:text-rose-300 p-1 rounded hover:bg-rose-500/20 transition-colors cursor-pointer"
          >
            <X size={13} />
          </button>
        </div>
      )}

      {/* Advisory / Non-blocking Warning Banner */}
      {warning && (
        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-center gap-2.5 animate-in fade-in">
          <AlertTriangle size={15} className="shrink-0 text-amber-400" />
          <span className="flex-1 font-medium text-xs">{warning}</span>
          <button
            type="button"
            onClick={onClearWarning}
            className="text-amber-400 hover:text-amber-300 p-1 rounded hover:bg-amber-500/20 transition-colors cursor-pointer"
          >
            <X size={13} />
          </button>
        </div>
      )}
    </>
  );
}
