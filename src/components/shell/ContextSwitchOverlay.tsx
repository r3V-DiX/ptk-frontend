'use client';

// Premium transition shown while switching between Personal Workspace and
// organizations.
//
// Switching context ends in a full page reload (every store / query cache is
// scoped to the active org). To keep that from feeling like a hard flash, the
// transition is split in two halves that bridge the reload:
//
//   1. LEAVING  — before the reload: a blurred scrim fades over the app and a
//                 card with the target avatar + progress shimmer rises in.
//   2. ARRIVING — after the reload: the overlay is re-mounted from a
//                 sessionStorage hint, flips to a "ready" state, then
//                 dissolves to reveal the new context.
//
// Mount <ContextSwitchOverlay /> once, OUTSIDE auth/onboarding gates so it is
// present on the very first client render after the reload.

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { Check, Home } from 'lucide-react';
import './context-switch.css';

const STORAGE_KEY = 'ptk_ctx_switch';
const EVENT_NAME = 'ptk:context-switch';
/** Hint older than this is ignored (e.g. the reload never happened). */
const HINT_TTL_MS = 15_000;
/** Time the enter animation needs before we are allowed to reload. */
const ENTER_MS = 800;
/** How long the "ready" state is held after reload before dissolving. */
const ARRIVE_HOLD_MS = 800;
const EXIT_MS = 600;

interface ContextIdentity {
  /** Display name of the context. */
  name: string;
  /** Org logo (orgs) or profile photo (personal). */
  logoUrl?: string | null;
  /** 'personal' falls back to the home glyph unless `avatarName` is given. */
  kind: 'personal' | 'org';
  /** Personal only: the user's full name, used for the initial. */
  avatarName?: string;
}

export interface ContextSwitchTarget extends ContextIdentity {
  /** The context being left — rendered as the dimmed start of the handoff. */
  from?: ContextIdentity | null;
}

type Phase = 'idle' | 'leaving' | 'arriving' | 'exiting';

const LEAVING_STEPS = ['Securing session', 'Loading workspace', 'Syncing your data'];

/** Wait this long for a logo before showing the initial instead. */
const LOGO_PATIENCE_MS = 1200;

/** Logo / photo with a graceful initial fallback. The initial and the image
 *  cross-fade (opacity only) inside a fixed circle, so nothing shifts or
 *  flashes. While a logo is still loading nothing is drawn, avoiding an
 *  initial → logo flicker; a slow or failed load settles on the initial. */
function IdentityMark({ name, logoUrl, size, photo }: { name: string; logoUrl?: string | null; size: number; photo: boolean }) {
  const src = logoUrl?.trim() || '';
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [waited, setWaited] = useState(false);

  useEffect(() => {
    if (!src) return;
    const t = setTimeout(() => setWaited(true), LOGO_PATIENCE_MS);
    return () => clearTimeout(t);
  }, [src]);

  const showImg = Boolean(src) && !failed;
  const showInitial = !showImg || (!loaded && waited);
  const initial = (name.trim()[0] || '?').toUpperCase();

  return (
    <span className="ctxsw__mark" style={{ width: size, height: size }}>
      <span
        className={`ctxsw__initial${showInitial ? ' is-on' : ''}`}
        style={{ fontSize: Math.round(size * 0.44) }}
        aria-hidden="true"
      >
        {initial}
      </span>
      {showImg && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          decoding="async"
          draggable={false}
          className={`ctxsw__logo${photo ? ' ctxsw__logo--photo' : ''}${loaded ? ' is-on' : ''}`}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
        />
      )}
    </span>
  );
}

function Glyph({ ctx, size }: { ctx: ContextIdentity; size: number }) {
  if (ctx.kind === 'personal' && !ctx.avatarName) {
    return <Home size={Math.round(size * 0.46)} strokeWidth={1.5} />;
  }
  return (
    <IdentityMark
      key={`${ctx.kind}|${ctx.logoUrl ?? ''}|${ctx.avatarName ?? ctx.name}`}
      name={ctx.avatarName ?? ctx.name}
      logoUrl={ctx.logoUrl}
      size={size}
      photo={ctx.kind === 'personal'}
    />
  );
}

const subscribeNoop = () => () => {};

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function prefersReducedMotion() {
  return typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Begin the transition. Resolves once the overlay is fully visible, so the
 * caller can safely reload / navigate afterwards without a visible jump.
 */
export async function startContextSwitch(target: ContextSwitchTarget): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ ...target, ts: Date.now() }));
  } catch { /* storage unavailable — transition still plays before reload */ }
  window.dispatchEvent(new CustomEvent<ContextSwitchTarget>(EVENT_NAME, { detail: target }));
  await sleep(prefersReducedMotion() ? 0 : ENTER_MS);
}

/** Drop the arrival hint (used if the switch fails and no reload follows). */
export function cancelContextSwitch() {
  if (typeof window === 'undefined') return;
  try { sessionStorage.removeItem(STORAGE_KEY); } catch { /* noop */ }
  window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: null }));
}

/** Remove the pre-hydration cover (see app/layout.tsx + globals.css). */
function clearCover() {
  document.documentElement.removeAttribute('data-ctxsw');
}

function readHint(): ContextSwitchTarget | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) { clearCover(); return null; }
    const parsed = JSON.parse(raw) as ContextSwitchTarget & { ts?: number };
    if (!parsed.ts || Date.now() - parsed.ts > HINT_TTL_MS) {
      sessionStorage.removeItem(STORAGE_KEY);
      clearCover();
      return null;
    }
    return { name: parsed.name, logoUrl: parsed.logoUrl, kind: parsed.kind, avatarName: parsed.avatarName, from: parsed.from ?? null };
  } catch {
    clearCover();
    return null;
  }
}

export function ContextSwitchOverlay() {
  const [phase, setPhase] = useState<Phase>('idle');
  const [target, setTarget] = useState<ContextSwitchTarget | null>(null);
  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const [step, setStep] = useState(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const later = (fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  };

  useEffect(() => {
    // Returning from the reload: show the "ready" state, then dissolve.
    later(() => {
      const hint = readHint();
      if (!hint) return;
      try { sessionStorage.removeItem(STORAGE_KEY); } catch { /* noop */ }
      setTarget(hint);
      setPhase('arriving');
      const hold = prefersReducedMotion() ? 0 : ARRIVE_HOLD_MS;
      later(() => setPhase('exiting'), hold);
      later(() => { setPhase('idle'); setTarget(null); }, hold + EXIT_MS);
    }, 0);

    const onStart = (e: Event) => {
      const detail = (e as CustomEvent<ContextSwitchTarget | null>).detail;
      timers.current.forEach(clearTimeout);
      timers.current = [];
      if (!detail) { setPhase('idle'); setTarget(null); return; }
      setTarget(detail);
      setStep(0);
      setPhase('leaving');
    };
    window.addEventListener(EVENT_NAME, onStart);
    return () => {
      window.removeEventListener(EVENT_NAME, onStart);
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, []);

  // Once the arrival overlay has painted, hand over from the bare cover.
  useEffect(() => {
    if (phase !== 'arriving') return;
    let r2 = 0;
    const r1 = requestAnimationFrame(() => { r2 = requestAnimationFrame(clearCover); });
    return () => { cancelAnimationFrame(r1); cancelAnimationFrame(r2); };
  }, [phase]);

  // Staged status copy while leaving (purely presentational).
  useEffect(() => {
    if (phase !== 'leaving') return;
    const id = setInterval(() => setStep((n) => Math.min(n + 1, LEAVING_STEPS.length - 1)), 700);
    return () => clearInterval(id);
  }, [phase]);

  // Lock scroll while the overlay owns the screen.
  useEffect(() => {
    if (phase === 'idle') return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [phase]);

  if (!mounted || phase === 'idle' || !target) return null;

  const ready = phase === 'arriving' || phase === 'exiting';

  return createPortal(
    <div
      className={`ctxsw ctxsw--${phase}`}
      role="status"
      aria-live="polite"
      aria-busy={!ready}
    >
      <div className="ctxsw__scrim" />
      <div className="ctxsw__glow" aria-hidden="true" />

      <div className="ctxsw__card">
        <div className="ctxsw__grid" aria-hidden="true" />
        <div className="ctxsw__sheen" aria-hidden="true" />

        <div className="ctxsw__stage">
          {target.from && (
            <>
              <div className="ctxsw__from" title={target.from.name}>
                <div className="ctxsw__tile ctxsw__tile--sm"><Glyph ctx={target.from} size={44} /></div>
              </div>
              <div className="ctxsw__track" aria-hidden="true"><i /></div>
            </>
          )}

          <div className={`ctxsw__avatar${ready ? ' ctxsw__avatar--ready' : ''}`}>
            <svg className="ctxsw__ring" viewBox="0 0 80 80" aria-hidden="true">
              <circle className="ctxsw__ring-track" cx="40" cy="40" r="37" />
              <circle className="ctxsw__ring-arc" cx="40" cy="40" r="37" />
            </svg>
            <div className="ctxsw__tile"><Glyph ctx={target} size={58} /></div>
            <span className="ctxsw__check" aria-hidden="true"><Check size={12} strokeWidth={3} /></span>
          </div>
        </div>

        <p className="ctxsw__eyebrow" key={ready ? 'ready' : step}>
          {ready ? 'Workspace ready' : LEAVING_STEPS[step]}
        </p>
        <p className="ctxsw__name" title={target.name}>{target.name}</p>

        <div className="ctxsw__bar" aria-hidden="true"><span /></div>
      </div>
    </div>,
    document.body,
  );
}

export default ContextSwitchOverlay;
