// src/contexts/breadcrumb-context.tsx
'use client';

import React, { createContext, useContext, useState, useCallback } from 'react';

interface BreadcrumbSegment {
  segment: string;   // the raw URL segment (e.g. "scan_20260306_092000_b4a3bd6c")
  label:   string;   // the human-readable label (e.g. "api.example.com")
}

interface BreadcrumbContextValue {
  overrides: Record<string, string>;          // segment → label map
  setSegmentLabel: (segment: string, label: string) => void;
  clearSegmentLabel: (segment: string) => void;
}

const BreadcrumbContext = createContext<BreadcrumbContextValue>({
  overrides:         {},
  setSegmentLabel:   () => {},
  clearSegmentLabel: () => {},
});

export function BreadcrumbProvider({ children }: { children: React.ReactNode }) {
  const [overrides, setOverrides] = useState<Record<string, string>>({});

  const setSegmentLabel = useCallback((segment: string, label: string) => {
    setOverrides(prev => ({ ...prev, [segment]: label }));
  }, []);

  const clearSegmentLabel = useCallback((segment: string) => {
    setOverrides(prev => {
      const next = { ...prev };
      delete next[segment];
      return next;
    });
  }, []);

  return (
    <BreadcrumbContext.Provider value={{ overrides, setSegmentLabel, clearSegmentLabel }}>
      {children}
    </BreadcrumbContext.Provider>
  );
}

export function useBreadcrumb() {
  return useContext(BreadcrumbContext);
}

/**
 * Hook for pages to register their dynamic breadcrumb label.
 *
 * Usage in a page component:
 *   useSetBreadcrumb(scanId, scan?.target ?? scanId);
 *
 * This registers the raw URL segment (e.g. the scan ID) → friendly label (e.g. target hostname).
 * TopNav reads this and replaces the raw ID in the breadcrumb trail automatically.
 */
export function useSetBreadcrumb(segment: string | undefined, label: string | undefined) {
  const { setSegmentLabel, clearSegmentLabel } = useBreadcrumb();

  React.useEffect(() => {
    if (!segment || !label || label === segment) return;
    setSegmentLabel(segment, label);
    return () => clearSegmentLabel(segment);
  }, [segment, label, setSegmentLabel, clearSegmentLabel]);
}