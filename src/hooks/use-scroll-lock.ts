'use client';

import { useEffect } from 'react';

let activeLocks = 0;
let savedOverflow = '';
let savedPaddingRight = '';

function acquire(): void {
  if (activeLocks === 0) {
    const body = document.body;
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    savedOverflow = body.style.overflow;
    savedPaddingRight = body.style.paddingRight;
    if (scrollbar > 0) {
      body.style.paddingRight = `${parseFloat(getComputedStyle(body).paddingRight) + scrollbar}px`;
    }
    body.style.overflow = 'hidden';
  }
  activeLocks += 1;
}

function release(): void {
  activeLocks = Math.max(0, activeLocks - 1);
  if (activeLocks === 0) {
    document.body.style.overflow = savedOverflow;
    document.body.style.paddingRight = savedPaddingRight;
  }
}

/** Ref-counted page scroll lock that keeps the layout steady by padding for the scrollbar. */
export function useScrollLock(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    acquire();
    return release;
  }, [active]);
}
