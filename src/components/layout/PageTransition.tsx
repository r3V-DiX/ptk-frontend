'use client';

// ─── PageTransition ────────────────────────────────────────────────────────────
// Applies the FI-1 page-enter animation on route changes. Keyed by pathname so
// Next.js remounts the subtree exactly when the route changes, replaying
// .ptk-page-enter. Query-string changes (filters, search, pagination) keep the
// same key → no jarring re-animation on in-page state updates.

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  // Reset the shell scroll container on route change (the keyed remount
  // swaps the subtree but the scrollable <main> element is layout-owned).
  useEffect(() => {
    document.getElementById('main-content')?.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    <div key={pathname} className="ptk-page-enter">
      {children}
    </div>
  );
}
