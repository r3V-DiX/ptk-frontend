'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Lock, Loader2 } from 'lucide-react';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';
import './action-confirm-modal.css';

// Longest-running element inside the hero is the third ripple ring (see
// .acm-ring / acm-ripple in action-confirm-modal.css) — every per-icon
// animation finishes at or before 0.95s, the ring finishes at 0.15s delay +
// 1.1s duration. Keep these two numbers in sync with that CSS rule; the
// backup timeout is derived from them, never hard-coded separately.
const RIPPLE_DURATION_MS = 1100;
const RIPPLE_LAST_RING_DELAY_MS = 150;
const HERO_ANIMATION_MS = RIPPLE_DURATION_MS + RIPPLE_LAST_RING_DELAY_MS;
const CLOSE_BACKUP_MS = HERO_ANIMATION_MS + 200;
// Short fade-out once the hero animation has played, so the card eases away instead of vanishing.
// Keep in sync with .acm-modal-exit / .acm-backdrop-exit in action-confirm-modal.css.
const EXIT_FADE_MS = 160;

export type ActionConfirmIntent = 'danger' | 'warning' | 'success' | 'info';

export type ActionConfirmAnimation =
  | 'trash'
  | 'key-revoke'
  | 'person-out'
  | 'shield-break'
  | 'pause'
  | 'archive-box'
  | 'power'
  | 'stop-scan'
  | 'toggle-on'
  | 'toggle-off'
  | 'handoff'
  | 'door'
  | 'unlock'
  | 'play-run';

interface Consequence {
  icon: 'lose' | 'gain' | 'neutral';
  text: string;
}

interface Props {
  open: boolean;
  intent?: ActionConfirmIntent;
  animation?: ActionConfirmAnimation;
  title: string;
  description: React.ReactNode;
  consequences: Consequence[];
  footnote?: React.ReactNode;
  confirmLabel: string;
  cancelLabel: string;
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
  onOpenChange?: (open: boolean) => void;
  badge?: React.ReactNode;
  subtitle?: React.ReactNode;
  infoCard?: React.ReactNode;
  children?: React.ReactNode;
  error?: React.ReactNode;
  /** Disables the confirm button for a reason other than `loading` (e.g. an
   * unmet validation gate like "select a replacement plan first"). */
  confirmDisabled?: boolean;
  /**
   * Fires once, after a successful confirm has finished playing its close
   * animation (or immediately, under reduced motion). Move anything that
   * would unmount this modal out from under itself here — removing a row
   * from a list, invalidating a query that drops the item, or navigating
   * away. Never fires on cancel, backdrop/Escape close, or a failed confirm.
   */
  onAfterClose?: () => void;
}

const INTENT_DEFAULT_ANIMATION: Record<ActionConfirmIntent, ActionConfirmAnimation> = {
  danger: 'trash',
  warning: 'pause',
  success: 'toggle-on',
  info: 'door',
};

interface IntentTokens {
  heroFrom: string;
  ripple: string;
  stroke: string;
  tint: string;
  soft: string;
  confirmBg: string;
  confirmText: string;
  confirmShadow: string;
}

// Single colour map driving the hero gradient, ripple rings, icon strokes
// and the confirm button for every intent. Status tokens come from
// src/styles/themes.css; the confirm button gradient is the one
// documented exception — derived from the status token with color-mix()
// since no gradient token exists in the design system.
const INTENT_TOKENS: Record<ActionConfirmIntent, IntentTokens> = {
  danger: {
    heroFrom: 'var(--status-error-bg)',
    ripple: 'color-mix(in srgb, var(--status-error) 30%, transparent)',
    stroke: 'var(--status-error)',
    tint: 'var(--status-error-bg)',
    soft: 'var(--status-failed-border)',
    confirmBg: 'linear-gradient(180deg, var(--status-error), color-mix(in srgb, var(--status-error) 80%, black))',
    confirmText: '#fff',
    confirmShadow: '0 5px 16px color-mix(in srgb, var(--status-error) 34%, transparent)',
  },
  warning: {
    heroFrom: 'var(--status-warning-bg)',
    ripple: 'color-mix(in srgb, var(--status-warning) 30%, transparent)',
    stroke: 'var(--status-warning)',
    tint: 'var(--status-warning-bg)',
    soft: 'var(--warning-border)',
    confirmBg: 'linear-gradient(180deg, var(--status-warning), color-mix(in srgb, var(--status-warning) 80%, black))',
    confirmText: '#fff',
    confirmShadow: '0 5px 16px color-mix(in srgb, var(--status-warning) 34%, transparent)',
  },
  success: {
    heroFrom: 'var(--status-success-bg)',
    ripple: 'color-mix(in srgb, var(--status-success) 30%, transparent)',
    stroke: 'var(--status-success)',
    tint: 'var(--status-success-bg)',
    soft: 'var(--success-border)',
    confirmBg: 'linear-gradient(180deg, var(--status-success), color-mix(in srgb, var(--status-success) 80%, black))',
    confirmText: '#fff',
    confirmShadow: '0 5px 16px color-mix(in srgb, var(--status-success) 34%, transparent)',
  },
  info: {
    heroFrom: 'var(--status-info-bg)',
    ripple: 'color-mix(in srgb, var(--status-info) 28%, transparent)',
    stroke: 'var(--status-info)',
    tint: 'var(--status-info-bg)',
    soft: 'color-mix(in srgb, var(--status-info) 30%, transparent)',
    // Info is a neutral action, not a status colour — reuse the existing
    // "inverse" button idiom (text-primary bg / bg-card text) so it stays
    // theme-correct instead of inventing a dark gradient.
    confirmBg: 'var(--text-primary)',
    confirmText: 'var(--bg-card)',
    confirmShadow: '0 5px 16px color-mix(in srgb, var(--text-primary) 24%, transparent)',
  },
};

const ROW_ICON_STYLE: Record<Consequence['icon'], { bg: string; border: string }> = {
  lose: { bg: 'var(--status-error-bg)', border: 'var(--status-failed-border)' },
  gain: { bg: 'var(--status-success-bg)', border: 'var(--success-border)' },
  neutral: { bg: 'var(--bg-subtle)', border: 'var(--border-default)' },
};

export default function ActionConfirmModal({
  open,
  intent = 'danger',
  animation,
  title,
  description,
  consequences,
  footnote,
  confirmLabel,
  cancelLabel,
  loading = false,
  onConfirm,
  onCancel,
  onOpenChange,
  badge,
  subtitle,
  infoCard,
  children,
  error,
  confirmDisabled = false,
  onAfterClose,
}: Props) {
  const trapRef = useFocusTrap(open);
  const titleId = useId();
  const descId = useId();
  const heroRef = useRef<HTMLDivElement>(null);
  const lastRingRef = useRef<HTMLDivElement>(null);
  const [visibleRows, setVisibleRows] = useState(0);
  const prefersReducedMotion = useReducedMotion();

  const resolvedAnimation = animation ?? INTENT_DEFAULT_ANIMATION[intent];

  // `visible` — not `open` — drives rendering. A confirm click can trigger
  // a close animation that must outlive whatever the caller does to `open`
  // the instant onConfirm resolves (close the dialog, remove a row from a
  // list, navigate away). `closingRef` arms that window.
  //
  // The decision to play the animation is made ONLY inside the effect
  // below, never inside handleConfirm itself: handleConfirm resumes on a
  // microtask right after onConfirm's promise settles, with no guarantee
  // React has already committed whatever state update the caller made (it
  // usually hasn't — a stale ref read here raced the commit and the
  // animation never ran). The effect's `[open]` dependency is the only
  // place React guarantees we see the fresh, committed value.
  const [visible, setVisible] = useState(open);
  const [busy, setBusy] = useState(false);
  const [animating, setAnimating] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const closingRef = useRef(false);
  const mountedRef = useRef(true);
  const animCleanupRef = useRef<(() => void) | null>(null);
  // Hero animation started at click time (not after the request resolves) so the card reacts instantly.
  const animPromiseRef = useRef<Promise<void> | null>(null);
  const onAfterCloseRef = useRef(onAfterClose);
  onAfterCloseRef.current = onAfterClose;

  // Everything the user can see must stay fixed from the moment they click
  // Confirm until the modal is actually gone. The component instance stays
  // mounted for the whole close animation (that's the point), but the
  // caller's own state update — the one that signals success by flipping
  // `open` — very often also clears the data these content props were
  // built from (e.g. clearing the item being deleted clears its info card,
  // or blanks a name out of the description). Snapshot the content at
  // click time and render from the snapshot for the whole closing window;
  // `loading` and `error` are deliberately excluded — they must keep
  // reflecting live state so a spinner/failure still shows correctly.
  type ContentSnapshot = {
    title: string;
    description: React.ReactNode;
    consequences: Consequence[];
    footnote: React.ReactNode;
    badge: React.ReactNode;
    subtitle: React.ReactNode;
    infoCard: React.ReactNode;
    children: React.ReactNode;
    intent: ActionConfirmIntent;
    resolvedAnimation: ActionConfirmAnimation;
    confirmLabel: string;
    cancelLabel: string;
  };
  const frozenRef = useRef<ContentSnapshot | null>(null);
  const liveContent: ContentSnapshot = {
    title, description, consequences, footnote, badge, subtitle, infoCard, children,
    intent, resolvedAnimation, confirmLabel, cancelLabel,
  };
  const c = closingRef.current && frozenRef.current ? frozenRef.current : liveContent;
  const tokens = INTENT_TOKENS[c.intent];
  const isWide = Boolean(c.infoCard || c.children);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      animCleanupRef.current?.();
    };
  }, []);

  useEffect(() => {
    if (open) {
      setVisible(true);
      return;
    }
    if (!closingRef.current) {
      setVisible(false);
      return;
    }
    // Confirm-triggered close: play the hero animation, then hide and notify.
    let cancelled = false;
    setAnimating(true);
    let exitTimer: number | undefined;
    const finishClose = () => {
      if (cancelled || !mountedRef.current) return;
      closingRef.current = false;
      frozenRef.current = null;
      setAnimating(false);
      setLeaving(false);
      setVisible(false);
      onAfterCloseRef.current?.();
    };
    const anim = animPromiseRef.current ?? playCloseAnimation();
    animPromiseRef.current = null;
    anim.then(() => {
      if (cancelled || !mountedRef.current) return;
      if (prefersReducedMotion) { finishClose(); return; }
      setLeaving(true);
      exitTimer = window.setTimeout(finishClose, EXIT_FADE_MS);
    });
    return () => {
      cancelled = true;
      window.clearTimeout(exitTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Plays the hero's success animation and resolves once the longest
  // animated element (the last ripple ring) fires `animationend`, or after
  // a backup timeout derived from that same duration — whichever is first.
  // Resolves immediately under prefers-reduced-motion.
  const playCloseAnimation = () =>
    new Promise<void>((resolve) => {
      const hero = heroRef.current;
      if (!hero || prefersReducedMotion) {
        resolve();
        return;
      }
      hero.classList.remove('acm-go');
      void hero.offsetWidth;
      hero.classList.add('acm-go');

      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        hero.classList.remove('acm-go');
        ring?.removeEventListener('animationend', onEnd);
        window.clearTimeout(timer);
        animCleanupRef.current = null;
        resolve();
      };
      const ring = lastRingRef.current;
      const onEnd = () => finish();
      ring?.addEventListener('animationend', onEnd);
      const timer = window.setTimeout(finish, CLOSE_BACKUP_MS);
      animCleanupRef.current = () => {
        ring?.removeEventListener('animationend', onEnd);
        window.clearTimeout(timer);
      };
    });

  const handleConfirm = async () => {
    if (busy || animating || loading || confirmDisabled) return;
    setBusy(true);
    // Arms the [open] effect above: if the caller flips `open` to false in
    // response to this confirm, that effect treats it as success and plays
    // the animation. Whether that actually happens is discovered reactively
    // by that effect, not here — see the comment on it for why. Snapshot
    // the content now, before onConfirm runs, so whatever the caller's own
    // success handling clears doesn't change what's on screen.
    frozenRef.current = liveContent;
    closingRef.current = true;
    // Play the hero animation immediately; the modal still only closes once the caller flips `open`.
    animPromiseRef.current = playCloseAnimation();

    try {
      // The caller closes the dialog on success. If onConfirm throws, the
      // dialog stays open so the caller's own error UI can be shown, and we
      // disarm immediately — this specific confirm attempt did not succeed.
      await onConfirm();
    } catch {
      closingRef.current = false;
      frozenRef.current = null;
      abortHeroAnimation();
    }

    if (!mountedRef.current) return;
    setBusy(false);
  };

  // A failed confirm must not leave a success animation playing.
  const abortHeroAnimation = () => {
    animCleanupRef.current?.();
    animPromiseRef.current = null;
    heroRef.current?.classList.remove('acm-go');
  };

  // Callers that surface failure through `error` instead of throwing also abort the animation.
  useEffect(() => {
    if (error && open && closingRef.current) {
      closingRef.current = false;
      frozenRef.current = null;
      abortHeroAnimation();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error]);

  useEffect(() => {
    if (!visible) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading && !busy && !animating) {
        closingRef.current = false;
        frozenRef.current = null;
        onCancel();
        if (onOpenChange) onOpenChange(false);
      }
    };
    window.addEventListener('keydown', handler);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handler);
    };
  }, [visible, loading, busy, animating, onCancel, onOpenChange]);

  useEffect(() => {
    // Rows must stay on screen for the whole confirm-close animation, so reset only once hidden.
    if (!visible) {
      setVisibleRows(0);
      return;
    }
    if (!open) return;
    const timers = consequences.map((_, i) =>
      window.setTimeout(() => setVisibleRows((n) => Math.max(n, i + 1)), 120 + i * 40)
    );
    return () => timers.forEach((t) => window.clearTimeout(t));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, visible, consequences.length]);

  if (!visible || typeof document === 'undefined') return null;

  const handleBackdropClick = () => {
    if (!loading && !busy && !animating) {
      closingRef.current = false;
      frozenRef.current = null;
      onCancel();
      if (onOpenChange) onOpenChange(false);
    }
  };

  const handleCloseClick = () => {
    if (!loading && !busy && !animating) {
      closingRef.current = false;
      frozenRef.current = null;
      onCancel();
      if (onOpenChange) onOpenChange(false);
    }
  };

  const heroStyle = {
    '--acm-grad-from': tokens.heroFrom,
    '--acm-ripple': tokens.ripple,
    '--acm-stroke': tokens.stroke,
    '--acm-tint': tokens.tint,
    '--acm-soft': tokens.soft,
  } as React.CSSProperties;

  return createPortal(
    <div
      role="presentation"
      onClick={handleBackdropClick}
      className={`acm-backdrop-enter fixed inset-0 z-[1100] flex items-center justify-center p-4 bg-[var(--bg-overlay)] ${leaving ? 'acm-backdrop-exit' : ''}`}
    >
      <div
        ref={trapRef as React.Ref<HTMLDivElement>}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        onClick={(e) => e.stopPropagation()}
        className={`acm-modal-enter ${leaving ? 'acm-modal-exit' : ''} relative w-full ${isWide ? 'max-w-[640px] lg:max-w-[720px]' : 'max-w-[400px]'} max-h-[90vh] bg-[var(--bg-card)] rounded-[var(--radius-xl)] border border-[var(--border-default)] shadow-2xl overflow-hidden flex flex-col`}
      >
        <button
          type="button"
          onClick={handleCloseClick}
          disabled={loading || busy || animating}
          className="absolute top-3 right-3 z-20 p-1.5 rounded-full bg-[var(--bg-card)]/70 backdrop-blur-sm text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] transition disabled:opacity-50"
          aria-label="Close"
        >
          <X size={16} strokeWidth={2} />
        </button>

        {/* Hero */}
        <div ref={heroRef} className="acm-hero" style={heroStyle}>
          <div className="acm-hero-rings">
            <div className="acm-ring" style={{ animationDelay: '0s' }} />
            <div className="acm-ring" style={{ animationDelay: '0.075s' }} />
            <div ref={lastRingRef} className="acm-ring" style={{ animationDelay: '0.15s' }} />
          </div>
          <div className="acm-hero-icon">
            <AnimatedIcon animation={c.resolvedAnimation} />
          </div>
          <div className="acm-hero-fade" />
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 pt-5 pb-6 space-y-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h2 id={titleId} className="m-0 text-[19px] font-extrabold tracking-[-0.03em] leading-tight text-[var(--text-primary)]">
                {c.title}
              </h2>
              {c.badge && <div className="flex-shrink-0">{c.badge}</div>}
            </div>
            {c.subtitle && (
              <p className="m-0 text-xs text-[var(--text-muted)] mb-1.5">{c.subtitle}</p>
            )}
            <p id={descId} className="m-0 text-[13.5px] leading-[1.6] text-[var(--text-secondary)]">
              {c.description}
            </p>
          </div>

          {c.infoCard && <div>{c.infoCard}</div>}

          {error && <ErrorRetryBanner error={error} compact showRequestId={false} />}

          {c.children && <div>{c.children}</div>}

          <div>
            <div className="mb-2 text-[10.5px] font-bold uppercase tracking-[0.07em] text-[var(--text-muted)]">
              What happens
            </div>
            <div className="flex flex-col gap-1.5">
              {c.consequences.map((item, idx) => {
                const chip = ROW_ICON_STYLE[item.icon];
                const IconSvg = item.icon === 'lose' ? XIcon : item.icon === 'gain' ? CheckIcon : MinusIcon;
                const iconColor =
                  item.icon === 'lose'
                    ? 'var(--status-error)'
                    : item.icon === 'gain'
                      ? 'var(--status-success)'
                      : 'var(--text-muted)';

                return (
                  <div
                    key={idx}
                    className={`acm-row flex items-center gap-2.5 px-3 py-2.5 rounded-[9px] border text-[13px] text-[var(--text-primary)] ${
                      idx < visibleRows ? 'acm-row-in' : ''
                    }`}
                    style={{
                      background: 'var(--bg-elevated)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <div
                      className="flex-shrink-0 w-[21px] h-[21px] rounded-[6px] border flex items-center justify-center"
                      style={{ background: chip.bg, borderColor: chip.border }}
                    >
                      <IconSvg style={{ color: iconColor }} />
                    </div>
                    <span>{item.text}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 border-t border-[var(--border-default)] bg-[var(--bg-elevated)]">
          {c.footnote && (
            <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)] px-6 py-3 border-b border-[var(--border-default)]">
              <Lock size={12} strokeWidth={2} className="flex-shrink-0" />
              <span>{c.footnote}</span>
            </div>
          )}
          <div className="flex flex-col sm:flex-row gap-2 p-6 sm:justify-end">
            <button
              type="button"
              onClick={() => {
                closingRef.current = false;
                frozenRef.current = null;
                onCancel();
              }}
              disabled={loading || busy || animating}
              className="acm-btn-cancel order-2 sm:order-1 cursor-pointer disabled:opacity-50"
              style={{
                flex: '0 0 auto',
                minWidth: 104,
                height: 46,
                padding: '0 22px',
                borderRadius: 12,
                fontSize: 14,
                fontWeight: 600,
                letterSpacing: '-0.01em',
                backgroundColor: 'var(--bg-subtle)',
                border: '1.5px solid var(--border-default)',
                color: 'var(--text-primary)',
              }}
            >
              {c.cancelLabel}
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={loading || confirmDisabled || busy || animating}
              className="acm-btn-confirm order-1 sm:order-2 inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
              style={{
                flex: 1,
                height: 46,
                padding: '0 20px',
                borderRadius: 12,
                fontSize: 14,
                fontWeight: 700,
                letterSpacing: '-0.01em',
                border: 'none',
                background: tokens.confirmBg,
                color: tokens.confirmText,
                boxShadow: tokens.confirmShadow,
              }}
            >
              {loading && <Loader2 size={13} strokeWidth={2} className="animate-spin" aria-hidden="true" />}
              {c.confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

// ─── Animated hero icon library ──────────────────────────────────────────
// One subcomponent for all 14 animations. Colour comes entirely from the
// --acm-stroke / --acm-tint / --acm-soft custom properties set on the
// ancestor .acm-hero by the active intent — never hardcoded per animation.
// Animations are inert until the ancestor .acm-hero gains .acm-go (see
// action-confirm-modal.css); static otherwise.
function AnimatedIcon({ animation }: { animation: ActionConfirmAnimation }) {
  switch (animation) {
    case 'trash':
      return (
        <svg width="68" height="68" viewBox="0 0 48 48" fill="none">
          <rect className="acm-sheet" x="18" y="4" width="12" height="15" rx="1.5" fill="var(--acm-tint)" stroke="var(--acm-stroke)" strokeWidth="1.5" />
          <g className="acm-lid">
            <rect x="11" y="12" width="26" height="4" rx="2" fill="var(--acm-stroke)" />
            <rect x="20" y="8.5" width="8" height="4" rx="1.5" fill="var(--acm-stroke)" />
          </g>
          <path d="M14 18h20l-1.8 22a3 3 0 01-3 2.8H18.8a3 3 0 01-3-2.8L14 18z" fill="var(--acm-tint)" stroke="var(--acm-stroke)" strokeWidth="2.2" strokeLinejoin="round" />
          <path className="acm-bin-line" d="M21 24v12M27 24v12" stroke="var(--acm-stroke)" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'key-revoke':
      return (
        <svg width="68" height="68" viewBox="0 0 48 48" fill="none">
          <g className="acm-key-top">
            <circle cx="16" cy="18" r="8" stroke="var(--acm-stroke)" strokeWidth="2.6" fill="var(--acm-tint)" />
            <circle cx="16" cy="18" r="3" fill="var(--acm-stroke)" />
            <path d="M21.5 23.5l3.5 3.5" stroke="var(--acm-stroke)" strokeWidth="2.6" strokeLinecap="round" />
          </g>
          <g className="acm-key-bot">
            <path d="M26 28.5l9 9" stroke="var(--acm-stroke)" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M30 32.5l-3.5 3.5M34 36.5l-3 3" stroke="var(--acm-stroke)" strokeWidth="2.6" strokeLinecap="round" />
          </g>
        </svg>
      );
    case 'person-out':
      return (
        <svg width="70" height="65" viewBox="0 0 52 48" fill="none">
          <path className="acm-bracket" d="M14 9H8a3 3 0 00-3 3v24a3 3 0 003 3h6" stroke="var(--acm-stroke)" strokeWidth="2.6" strokeLinecap="round" />
          <g className="acm-person">
            <circle cx="24" cy="18" r="6.5" fill="var(--acm-tint)" stroke="var(--acm-stroke)" strokeWidth="2.4" />
            <path d="M13.5 37c0-5.8 4.7-10.5 10.5-10.5S34.5 31.2 34.5 37" fill="var(--acm-tint)" stroke="var(--acm-stroke)" strokeWidth="2.4" strokeLinecap="round" />
          </g>
        </svg>
      );
    case 'shield-break':
      return (
        <svg width="68" height="68" viewBox="0 0 48 48" fill="none">
          <g className="acm-shield-l">
            <path d="M24 5L10 11v12c0 8.4 5.8 16.2 14 18.6V5z" fill="var(--acm-tint)" stroke="var(--acm-stroke)" strokeWidth="2.4" strokeLinejoin="round" />
          </g>
          <g className="acm-shield-r">
            <path d="M24 5l14 6v12c0 8.4-5.8 16.2-14 18.6V5z" fill="var(--acm-tint)" stroke="var(--acm-stroke)" strokeWidth="2.4" strokeLinejoin="round" />
          </g>
        </svg>
      );
    case 'pause':
      return (
        <svg width="68" height="68" viewBox="0 0 48 48" fill="none">
          <circle cx="24" cy="24" r="19" stroke="var(--acm-soft)" strokeWidth="2.5" />
          <circle className="acm-arc" cx="24" cy="24" r="19" stroke="var(--acm-stroke)" strokeWidth="2.5" strokeLinecap="round" transform="rotate(-90 24 24)" />
          <rect className="acm-pbar-l" x="17" y="16" width="5.5" height="16" rx="2.5" fill="var(--acm-stroke)" />
          <rect className="acm-pbar-r" x="25.5" y="16" width="5.5" height="16" rx="2.5" fill="var(--acm-stroke)" />
        </svg>
      );
    case 'archive-box':
      return (
        <svg width="68" height="68" viewBox="0 0 48 48" fill="none">
          <path className="acm-arch-arrow" d="M24 10v12M19 18l5 5 5-5" stroke="var(--acm-stroke)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="9" y="24" width="30" height="16" rx="2.5" fill="var(--acm-tint)" stroke="var(--acm-stroke)" strokeWidth="2.4" />
          <rect className="acm-arch-lid" x="7" y="17" width="34" height="7" rx="2" fill="var(--acm-tint)" stroke="var(--acm-stroke)" strokeWidth="2.4" />
          <path d="M20 31h8" stroke="var(--acm-stroke)" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'power':
      return (
        <svg width="68" height="68" viewBox="0 0 48 48" fill="none">
          <circle className="acm-pw-ring" cx="24" cy="25" r="15.5" stroke="var(--acm-stroke)" strokeWidth="2.8" strokeLinecap="round" transform="rotate(-80 24 25)" />
          <path className="acm-pw-stem" d="M24 9v12" stroke="var(--acm-stroke)" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );
    case 'stop-scan':
      return (
        <svg width="68" height="68" viewBox="0 0 48 48" fill="none">
          <circle cx="24" cy="24" r="18.5" stroke="var(--acm-soft)" strokeWidth="2.2" />
          <circle cx="24" cy="24" r="11" stroke="var(--acm-soft)" strokeWidth="1.8" />
          <g className="acm-sweep">
            <path d="M24 24V7" stroke="var(--acm-stroke)" strokeWidth="2.6" strokeLinecap="round" />
          </g>
          <circle className="acm-blip" cx="32" cy="18" r="2.6" fill="var(--acm-stroke)" />
          <circle className="acm-blip" cx="17" cy="31" r="2.2" fill="var(--acm-stroke)" />
          <circle cx="24" cy="24" r="2.8" fill="var(--acm-stroke)" />
        </svg>
      );
    case 'toggle-on':
      return (
        <svg width="78" height="62" viewBox="0 0 60 48" fill="none">
          <rect x="6" y="14" width="48" height="24" rx="12" fill="var(--acm-tint)" stroke="var(--acm-soft)" strokeWidth="2" />
          <rect className="acm-tog-fill" x="6" y="14" width="48" height="24" rx="12" fill="var(--acm-stroke)" />
          <g className="acm-tog-knob">
            <circle cx="18" cy="26" r="9" fill="#fff" />
            <path className="acm-tog-chk" d="M14 26l3 3 5-6" stroke="var(--acm-stroke)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </g>
        </svg>
      );
    case 'toggle-off':
      return (
        <svg width="78" height="62" viewBox="0 0 60 48" fill="none">
          <rect x="6" y="14" width="48" height="24" rx="12" fill="var(--acm-tint)" stroke="var(--acm-soft)" strokeWidth="2" />
          <rect className="acm-togf-fill" x="6" y="14" width="48" height="24" rx="12" fill="var(--acm-stroke)" />
          <g className="acm-togf-knob">
            <circle cx="18" cy="26" r="9" fill="#fff" />
            <path className="acm-togf-x" d="M15 23l6 6M21 23l-6 6" stroke="var(--acm-stroke)" strokeWidth="2.3" strokeLinecap="round" fill="none" />
          </g>
        </svg>
      );
    case 'handoff':
      return (
        <svg width="78" height="62" viewBox="0 0 60 48" fill="none">
          <circle cx="12" cy="17" r="5.5" fill="var(--acm-tint)" stroke="var(--acm-stroke)" strokeWidth="2.2" />
          <path d="M3.5 34c0-4.7 3.8-8.5 8.5-8.5s8.5 3.8 8.5 8.5" fill="var(--acm-tint)" stroke="var(--acm-stroke)" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="48" cy="17" r="5.5" fill="var(--acm-tint)" stroke="var(--acm-stroke)" strokeWidth="2.2" />
          <path d="M39.5 34c0-4.7 3.8-8.5 8.5-8.5s8.5 3.8 8.5 8.5" fill="var(--acm-tint)" stroke="var(--acm-stroke)" strokeWidth="2.2" strokeLinecap="round" />
          <path className="acm-hand-arrow" d="M24 21h12M32 17l4 4-4 4" stroke="var(--acm-stroke)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" opacity="0.3" />
          <g className="acm-hand-badge">
            <circle cx="21" cy="21" r="4.5" fill="var(--acm-stroke)" />
            <path d="M19 21l1.6 1.6L23 19.6" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </g>
        </svg>
      );
    case 'door':
      return (
        <svg width="72" height="64" viewBox="0 0 54 48" fill="none">
          <path d="M22 6H10a4 4 0 00-4 4v28a4 4 0 004 4h12" stroke="var(--acm-stroke)" strokeWidth="2.5" strokeLinecap="round" />
          <rect className="acm-door-panel" x="10" y="10" width="12" height="28" rx="1.5" fill="var(--acm-soft)" />
          <g className="acm-exit-arrow">
            <path d="M28 24h16M38 18l6 6-6 6" stroke="var(--acm-stroke)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </g>
        </svg>
      );
    case 'unlock':
      return (
        <svg width="68" height="68" viewBox="0 0 48 48" fill="none">
          <path className="acm-shackle" d="M17 22v-5a7 7 0 0114 0v2" stroke="var(--acm-stroke)" strokeWidth="2.8" strokeLinecap="round" />
          <g className="acm-lock-body">
            <rect x="12" y="22" width="24" height="18" rx="3" fill="var(--acm-tint)" stroke="var(--acm-stroke)" strokeWidth="2.4" />
            <circle cx="24" cy="30" r="2.6" fill="var(--acm-stroke)" />
            <path d="M24 32.5v3.5" stroke="var(--acm-stroke)" strokeWidth="2.2" strokeLinecap="round" />
          </g>
        </svg>
      );
    case 'play-run':
      return (
        <svg width="68" height="68" viewBox="0 0 48 48" fill="none">
          <circle cx="24" cy="24" r="18.5" stroke="var(--acm-soft)" strokeWidth="2.4" />
          <circle className="acm-play-ring" cx="24" cy="24" r="18.5" stroke="var(--acm-stroke)" strokeWidth="2.4" strokeLinecap="round" transform="rotate(-90 24 24)" />
          <path className="acm-play-tri" d="M20 16.5l11 7.5-11 7.5v-15z" fill="var(--acm-stroke)" stroke="var(--acm-stroke)" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    default:
      return null;
  }
}

// SVG Icons matching the design; color comes from the className (currentColor)
function XIcon({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg
      width="9"
      height="9"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`flex-shrink-0 ${className ?? ''}`}
      style={style}
    >
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}

function CheckIcon({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg
      width="10"
      height="10"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`flex-shrink-0 ${className ?? ''}`}
      style={style}
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function MinusIcon({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg
      width="10"
      height="10"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`flex-shrink-0 ${className ?? ''}`}
      style={style}
    >
      <path d="M5 12h14" />
    </svg>
  );
}
