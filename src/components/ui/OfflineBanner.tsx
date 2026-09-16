'use client';

import React from 'react';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { WifiOff } from 'lucide-react';

export function OfflineBanner() {
  const { isOnline } = useNetworkStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[99999] bg-rose-600/95 hover:bg-rose-600 text-white px-4 py-2.5 sm:px-5 sm:py-3 rounded-2xl shadow-2xl backdrop-blur-md flex items-center gap-3 text-xs sm:text-sm font-semibold border border-rose-400/30 animate-in fade-in slide-in-from-bottom-3 duration-200 pointer-events-auto max-w-[92vw]"
    >
      <div className="size-6 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
        <WifiOff size={14} className="text-white" />
      </div>
      <span className="leading-snug">
        You are currently offline. Reconnect to retry actions and resume real-time updates.
      </span>
    </div>
  );
}

export default OfflineBanner;
