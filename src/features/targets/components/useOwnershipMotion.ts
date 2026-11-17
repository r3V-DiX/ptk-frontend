'use client';
// useOwnershipMotion.ts — presentation-only helpers for the Ownership tab.
// Pointer-driven effects (spotlight, magnetic, ripple) run only on hover-capable devices and are
// skipped entirely under prefers-reduced-motion. CSS animations are collapsed in ownership-panel.css.
// Clipboard + "last checked" helpers live here too; none of them log or retain copied values.

import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import { useMediaQuery } from '@/hooks/use-media-query';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { useToast } from '@/contexts/toast-context';

/** Inline style that may carry custom properties such as `--i` / `--k`. */
export type CssVars = CSSProperties & { [key: `--${string}`]: string | number };

function useHoverEffects(): boolean {
  const canHover = useMediaQuery('(hover: hover) and (pointer: fine)');
  const reduced = useReducedMotion();
  return canHover && !reduced;
}

/** Cursor spotlight: spread the returned props onto a `.ovp-spot` element. */
export function useSpotlight<T extends HTMLElement>(): { onPointerMove?: (e: ReactPointerEvent<T>) => void } {
  const enabled = useHoverEffects();
  const onPointerMove = useCallback((e: ReactPointerEvent<T>) => {
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - r.left}px`);
    el.style.setProperty('--my', `${e.clientY - r.top}px`);
  }, []);
  return enabled ? { onPointerMove } : {};
}

interface ButtonFx<T extends HTMLElement> {
  onPointerDown: (e: ReactPointerEvent<T>) => void;
  onPointerMove?: (e: ReactPointerEvent<T>) => void;
  onPointerLeave?: (e: ReactPointerEvent<T>) => void;
}

/** Click ripple (all devices) + magnetic pull (hover-capable devices). Pair with `.ovp-rp` / `.ovp-mag`. */
export function useButtonFx<T extends HTMLElement>(magnetic = false): ButtonFx<T> {
  const reduced = useReducedMotion();
  const hoverFx = useHoverEffects();

  const onPointerDown = useCallback((e: ReactPointerEvent<T>) => {
    if (reduced) return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const d = Math.max(r.width, r.height) * 2;
    const ripple = document.createElement('span');
    ripple.className = 'ovp-ripple';
    ripple.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
    ripple.addEventListener('animationend', () => ripple.remove(), { once: true });
    el.appendChild(ripple);
  }, [reduced]);

  const onPointerMove = useCallback((e: ReactPointerEvent<T>) => {
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--tx', `${(((e.clientX - r.left - r.width / 2) / r.width) * 8).toFixed(1)}px`);
    el.style.setProperty('--ty', `${(((e.clientY - r.top - r.height / 2) / r.height) * 6).toFixed(1)}px`);
  }, []);

  const onPointerLeave = useCallback((e: ReactPointerEvent<T>) => {
    e.currentTarget.style.setProperty('--tx', '0px');
    e.currentTarget.style.setProperty('--ty', '0px');
  }, []);

  return magnetic && hoverFx ? { onPointerDown, onPointerMove, onPointerLeave } : { onPointerDown };
}

async function writeClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fall through to the legacy path (insecure context, denied permission, older browsers).
  }
  const ta = document.createElement('textarea');
  try {
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.setAttribute('aria-hidden', 'true');
    ta.style.cssText = 'position:fixed;top:0;left:-9999px;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    ta.remove();
  }
}

/**
 * Copy helper with toast feedback. `label` names what was copied ("record name") — the copied value
 * itself is never put in the toast. `copied` stays true briefly and `flashKey` bumps on every copy.
 */
export function useOwnershipCopy(label: string): { copy: (value: string) => Promise<void>; copied: boolean; flashKey: number } {
  const { success, error } = useToast();
  const [copied, setCopied] = useState(false);
  const [flashKey, setFlashKey] = useState(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

  const copy = useCallback(async (value: string) => {
    const ok = await writeClipboard(value);
    if (!ok) {
      error('Copy failed', 'Select the text and copy it manually.');
      return;
    }
    setCopied(true);
    setFlashKey(k => k + 1);
    success(`Copied ${label}`);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setCopied(false), 1500);
  }, [label, success, error]);

  return { copy, copied, flashKey };
}

/** Human label for a "last checked" timestamp; refreshes every 10 s. Empty string when never checked. */
export function useLastCheckedLabel(lastChecked?: Date | null): string {
  const [label, setLabel] = useState('');

  useEffect(() => {
    function update() {
      if (!lastChecked) { setLabel(''); return; }
      const secs = Math.floor((Date.now() - lastChecked.getTime()) / 1000);
      if (secs < 10) setLabel('just now');
      else if (secs < 60) setLabel(`${secs}s ago`);
      else setLabel(`${Math.floor(secs / 60)} min ago`);
    }
    update();
    const t = setInterval(update, 10000);
    return () => clearInterval(t);
  }, [lastChecked]);

  return label;
}
