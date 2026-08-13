'use client';
// src/components/foundation/accessibility/SkipLink.tsx
// F1 Accessibility Foundation — skip navigation link. Visually hidden
// until keyboard-focused (see .ptk-skip-link in foundation-utilities.css),
// then jumps the user to the app's main content region.
//
// Place once at the top of each shell/layout, before navigation chrome.

import React from 'react';

interface SkipLinkProps {
  /** id of the main content element to jump to. */
  targetId?: string;
  children?: React.ReactNode;
  className?: string;
}

export function SkipLink({
  targetId = 'main-content',
  children = 'Skip to content',
  className = '',
}: SkipLinkProps) {
  return (
    <a
      href={`#${targetId}`}
      className={['ptk-skip-link', className].filter(Boolean).join(' ')}
    >
      {children}
    </a>
  );
}
