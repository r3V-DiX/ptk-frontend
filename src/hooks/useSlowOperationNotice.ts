'use client';
// Path: src/hooks/useSlowOperationNotice.ts
// React hook to provide progressive feedback when an asynchronous task or query is taking longer than expected.

import { useState, useEffect } from 'react';

/**
 * Emits a boolean flag when `isLoading` remains true for longer than `thresholdMs` (default 5000ms).
 * Helps UI components present reassuring progressive feedback ("Taking longer than expected...")
 * instead of letting users wonder if an operation has frozen before a timeout triggers.
 */
export function useSlowOperationNotice(isLoading: boolean, thresholdMs = 5000): boolean {
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    if (!isLoading) {
      setIsSlow(false);
      return;
    }

    const timer = setTimeout(() => {
      setIsSlow(true);
    }, thresholdMs);

    return () => {
      clearTimeout(timer);
    };
  }, [isLoading, thresholdMs]);

  return isSlow;
}

export default useSlowOperationNotice;
