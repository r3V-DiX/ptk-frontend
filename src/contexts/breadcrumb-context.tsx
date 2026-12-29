// src/contexts/breadcrumb-context.tsx
'use client';

import React, { createContext, useContext, useState, useCallback } from 'react';

interface BreadcrumbSegment {
  segment: string;   // the raw URL segment (e.g. "scan_20260306_092000_b4a3bd6c")
  label:   string;   // the human-readable label (e.g. "api.example.com")
}

/** One crumb of an explicit trail; the last crumb has no href. */
export interface BreadcrumbCrumb {
  label: string;
  href?: string;
  /** When set, TopNav renders this crumb as a target switcher (label is the target's host). */
  targetId?: string;
}

interface BreadcrumbContextValue {
  overrides: Record<string, string>;          // segment → label map
  /** When set, TopNav renders this trail instead of deriving crumbs from the URL path. */
  trail: BreadcrumbCrumb[] | null;
  setTrail: (trail: BreadcrumbCrumb[] | null) => void;
  setSegmentLabel: (segment: string, label: string) => void;
  clearSegmentLabel: (segment: string) => void;
}

const BreadcrumbContext = createContext<BreadcrumbContextValue>({
  overrides:         {},
  trail:             null,
  setTrail:          () => {},
  setSegmentLabel:   () => {},
  clearSegmentLabel: () => {},
});

export function BreadcrumbProvider({ children }: { children: React.ReactNode }) {
  const [overrides, setOverrides] = useState<Record<string, string>>({});
  const [trail, setTrail] = useState<BreadcrumbCrumb[] | null>(null);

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
    <BreadcrumbContext.Provider value={{ overrides, trail, setTrail, setSegmentLabel, clearSegmentLabel }}>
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

/**
 * Replace the URL-derived breadcrumb with an explicit trail (e.g. when a page is entered from a
 * specific target rather than from the global section). Pass null to keep the default.
 */
export function useSetBreadcrumbTrail(trail: BreadcrumbCrumb[] | null) {
  const { setTrail } = useBreadcrumb();
  const key = trail ? JSON.stringify(trail) : '';

  React.useEffect(() => {
    if (!key) return;
    setTrail(JSON.parse(key) as BreadcrumbCrumb[]);
    return () => setTrail(null);
  }, [key, setTrail]);
}
