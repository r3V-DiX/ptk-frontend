'use client';
// src/features/scans/hooks/use-scan-handoff.ts
// Decides whether the running view or the completed view is shown, and runs the hand-off:
// a watched scan that completes opens the results after a short, visible countdown.

import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useReducedMotion } from '@/hooks/use-reduced-motion';

/** Countdown shown on the "View full results" button. Keep in sync with --sr-handoff-ms in scan-live.css. */
export const AUTO_OPEN_MS = 1000;
/** Leave animation of the running view. Keep in sync with .sr-live-leave in scan-live.css. */
const LEAVE_MS = 650;

interface Options {
    scanId: string;
    isLive: boolean;
    isCompleted: boolean;
    /** Final score is on screen, so the countdown may start. */
    resultsReady: boolean;
    /** Something else has the user's attention (e.g. a finding modal), so never auto-open. */
    paused: boolean;
}

interface State {
    id: string;
    /** The user has seen this scan running in this session. */
    watching: boolean;
    opened: boolean;
    leaving: boolean;
    interacted: boolean;
}

const initial = (id: string): State => ({ id, watching: false, opened: false, leaving: false, interacted: false });

export function useScanHandoff({ scanId, isLive, isCompleted, resultsReady, paused }: Options) {
    const reduceMotion = useReducedMotion();
    const [state, setState] = useState<State>(() => initial(scanId));
    const leaveTimer = useRef(0);

    // Derive state from props during render (no effect round-trip): reset per scan, latch "watching".
    let current = state;
    if (current.id !== scanId) current = initial(scanId);
    if (isLive && !current.watching) current = { ...current, watching: true };
    if (current !== state) setState(current);

    const showLive = isLive || (current.watching && !current.opened);
    const autoOpening = showLive && isCompleted && resultsReady && !current.interacted && !current.leaving && !paused;

    const openResults = useCallback(() => {
        window.clearTimeout(leaveTimer.current);
        // Preferred path: the browser snapshots the running view and the results view and morphs between
        // them on the compositor (no layout work, no height jump). See "Scan view hand-off" in scan-report.css.
        const startViewTransition = (document as Document & { startViewTransition?: (update: () => void) => { finished: Promise<unknown> } })
            .startViewTransition;
        if (!reduceMotion && typeof startViewTransition === 'function') {
            const root = document.documentElement;
            root.dataset.srVt = '';
            root.dataset.srFlat = '';
            const transition = startViewTransition.call(document, () => {
                flushSync(() => setState(prev => ({ ...prev, opened: true, leaving: false })));
            });
            // The transition name must go as soon as it ends (it makes a containing block for fixed children);
            // the flattened entrances stay until the longest one (0.7s + stagger) has finished.
            const clearVt = () => { delete root.dataset.srVt; };
            const clearFlat = () => { window.setTimeout(() => { delete root.dataset.srFlat; }, 1600); };
            transition.finished.then(clearVt, clearVt).then(clearFlat);
            return;
        }
        if (reduceMotion) {
            setState(prev => ({ ...prev, opened: true, leaving: false }));
            return;
        }
        setState(prev => ({ ...prev, leaving: true }));
        leaveTimer.current = window.setTimeout(() => setState(prev => ({ ...prev, opened: true, leaving: false })), LEAVE_MS);
    }, [reduceMotion]);

    const markInteracted = useCallback(() => setState(prev => (prev.interacted ? prev : { ...prev, interacted: true })), []);

    useEffect(() => {
        if (!autoOpening) return;
        const timer = window.setTimeout(openResults, AUTO_OPEN_MS);
        return () => window.clearTimeout(timer);
    }, [autoOpening, openResults]);

    useEffect(() => () => window.clearTimeout(leaveTimer.current), []);

    return { showLive, leaving: current.leaving, autoOpening, openResults, markInteracted };
}
