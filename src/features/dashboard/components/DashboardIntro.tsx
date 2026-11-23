'use client';
// src/features/dashboard/components/DashboardIntro.tsx
// One-time (per browser session) logo splash. It never blocks anything:
// pointer-events are off, every timer is a failsafe that removes it within
// ~2s, and reduced motion / a seen-flag skip it entirely. The only thing
// stored is a boolean in sessionStorage — no user or scan data.

import { useEffect, useState } from 'react';
import { INTRO_ATTR, useReducedMotion } from './dashboard-motion';

const SEEN_KEY = 'ptk_dash_intro_seen';
const WIPE_AT_MS = 1000;
const REMOVE_AT_MS = 2100;
/** Keeps the html flag (which delays sidebar/topbar/card entrances) until those have played. */
const FLAG_CLEAR_MS = 7000;

export function DashboardIntro() {
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState<'off' | 'in' | 'out'>('off');

  useEffect(() => {
    if (reduced) return;
    let seen = true;
    try {
      seen = sessionStorage.getItem(SEEN_KEY) === '1';
    } catch {
      /* storage unavailable: skip the splash */
    }
    if (seen) return;

    const root = document.documentElement;
    root.setAttribute(INTRO_ATTR, String(Date.now() + WIPE_AT_MS + 100));
    const timers = [
      setTimeout(() => setPhase('in'), 0),
      setTimeout(() => setPhase('out'), WIPE_AT_MS),
      setTimeout(() => {
        setPhase('off');
        try { sessionStorage.setItem(SEEN_KEY, '1'); } catch { /* non-fatal */ }
      }, REMOVE_AT_MS),
      setTimeout(() => root.removeAttribute(INTRO_ATTR), FLAG_CLEAR_MS),
    ];
    return () => {
      timers.forEach(clearTimeout);
      root.removeAttribute(INTRO_ATTR);
    };
  }, [reduced]);

  if (phase === 'off') return null;

  return (
    <div className={phase === 'out' ? 'db-intro is-out' : 'db-intro'} aria-hidden="true">
      <div className="db-intro-mark">
        <svg viewBox="0 0 64 64" width="76" height="76">
          <rect className="db-intro-box" x="2" y="2" width="60" height="60" rx="18" fill="var(--accent-primary)" />
          <path className="db-intro-stroke" pathLength={1} d="M32 14l15 5.5v10.5c0 9-6.2 15.4-15 17.5-8.8-2.1-15-8.5-15-17.5V19.5z" fill="none" stroke="white" strokeWidth="3" strokeLinejoin="round" />
          <path className="db-intro-stroke" pathLength={1} d="M25 31l5 5 9-10" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <b className="db-intro-name text-[22px] font-semibold tracking-tight">Pentoolkit</b>
        <small className="db-intro-sub text-[9px] tracking-[0.2em] opacity-60">AI-POWERED SECURITY PLATFORM</small>
        <i className="db-intro-bar" />
      </div>
    </div>
  );
}
