'use client';
// src/features/targets/components/OwnershipCardParts.tsx
// Shared building blocks for the two Ownership method cards (DNS TXT / HTTP File):
// card shell, setup-steps timeline, copy field, lost-token warning and the verify footer.

import React from 'react';
import { AlertCircle, Check, Copy, Lightbulb, Loader2, RefreshCw } from 'lucide-react';
import { safeText } from '../intelligence/safe-text';
import { useButtonFx, useLastCheckedLabel, useOwnershipCopy, useSpotlight } from './useOwnershipMotion';
import type { CssVars } from './useOwnershipMotion';
import './ownership-panel.css';

/* ── Card shell ─────────────────────────────────────────── */

interface CardProps {
  index: number;
  title: string;
  chip: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}

export function OwnershipCard({ index, title, chip, icon, children }: CardProps) {
  const spot = useSpotlight<HTMLElement>();
  const style: CssVars = { '--i': index };
  return (
    <section className="ovp-card ovp-spot ovp-rise" style={style} aria-label={title} {...spot}>
      <div className="ovp-card-head">
        <div className="ovp-card-title">
          <span className="ovp-card-icon" aria-hidden="true">{icon}</span>
          <h3>{title}</h3>
        </div>
        <span className="ovp-card-chip">{chip}</span>
      </div>
      {children}
    </section>
  );
}

/* ── Setup steps ────────────────────────────────────────── */

interface StepsCardProps {
  index: number;
  steps: React.ReactNode[];
  tip: React.ReactNode;
  icon: React.ReactNode;
}

export function OwnershipStepsCard({ index, steps, tip, icon }: StepsCardProps) {
  return (
    <OwnershipCard index={index} title="Setup steps" chip={`${steps.length} steps`} icon={icon}>
      <ol className="ovp-steps">
        {steps.map((content, i) => {
          const style: CssVars = { '--k': i };
          return (
            <li key={i} className="ovp-step" style={style}>
              <span className="ovp-step-n" aria-hidden="true">{i + 1}</span>
              <div className="ovp-step-body">{content}</div>
            </li>
          );
        })}
      </ol>
      <div className="ovp-tip">
        <Lightbulb aria-hidden="true" size={16} />
        <span>{tip}</span>
      </div>
    </OwnershipCard>
  );
}

export function ProviderChips({ names }: { names: string[] }) {
  return (
    <ul className="ovp-provs" aria-label="Common DNS providers">
      {names.map((name, i) => {
        const style: CssVars = { '--j': i };
        return <li key={name} className="ovp-prov" style={style}>{name}</li>;
      })}
    </ul>
  );
}

/* ── Copy field ─────────────────────────────────────────── */

interface CopyFieldProps {
  label: string;
  value: string;
  ariaLabel: string;
  /** Names what was copied in the toast, e.g. "record name". The value itself is never shown in the toast. */
  toastLabel: string;
  help?: React.ReactNode;
}

export function OwnershipCopyField({ label, value, ariaLabel, toastLabel, help }: CopyFieldProps) {
  const { copy, copied, flashKey } = useOwnershipCopy(toastLabel);
  const fx = useButtonFx<HTMLButtonElement>();
  return (
    <div className="ovp-field">
      <span className="ovp-label">{label}</span>
      <div className="ovp-copyf">
        <code>{safeText(value, 1024)}</code>
        <button
          type="button"
          className="ovp-copy-btn ovp-rp focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
          data-done={copied}
          aria-label={ariaLabel}
          onClick={() => { void copy(value); }}
          {...fx}
        >
          <Copy className="ovp-i-copy" aria-hidden="true" size={14} />
          <Check className="ovp-i-check" aria-hidden="true" size={14} />
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
        {flashKey > 0 && <span key={flashKey} className="ovp-flash" aria-hidden="true" />}
      </div>
      {help}
    </div>
  );
}

/** Small clickable value (e.g. the registrar short name) that copies on click. */
export function OwnershipCopyChip({ value, toastLabel }: { value: string; toastLabel: string }) {
  const { copy, copied } = useOwnershipCopy(toastLabel);
  return (
    <button
      type="button"
      className="ovp-short focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
      data-done={copied}
      title="Click to copy"
      aria-label={`Copy ${toastLabel}`}
      onClick={() => { void copy(value); }}
    >
      {safeText(value)}
    </button>
  );
}

/* ── Lost-token warning ─────────────────────────────────── */

interface TokenLostProps {
  label: string;
  working: boolean;
  onRegenerate?: () => void;
}

export function OwnershipTokenLost({ label, working, onRegenerate }: TokenLostProps) {
  const fx = useButtonFx<HTMLButtonElement>();
  return (
    <div className="ovp-field">
      <span className="ovp-label">{label}</span>
      <div className="ovp-warn" role="alert">
        <AlertCircle aria-hidden="true" size={16} />
        <div>
          <p>The token is only shown once at creation. To get a new copyable token, regenerate the challenge.</p>
          {onRegenerate && (
            <button type="button" className="ovp-regen ovp-rp focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]" onClick={onRegenerate} disabled={working} {...fx}>
              {working ? <Loader2 className="ovp-spin" aria-hidden="true" size={14} /> : <RefreshCw aria-hidden="true" size={14} />}
              Regenerate challenge
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Status notes ───────────────────────────────────────── */

interface NotesProps {
  /** Cached challenge error (warning tone) shown above the footer. */
  lastError?: string | null;
  actionError: string | null;
  actionMessage: string | null;
  /** "Having trouble?" suggestion, rendered only when provided. */
  switchHint?: { label: string; onSwitch: () => void } | null;
}

export function OwnershipNotes({ lastError, actionError, actionMessage, switchHint }: NotesProps) {
  return (
    <>
      {lastError && (
        <div className="ovp-note" data-tone="warn" role="alert">
          <AlertCircle aria-hidden="true" size={14} />
          {safeText(lastError, 400)}
        </div>
      )}
      {actionError && (
        <div className="ovp-note" data-tone="danger" role="alert">
          <AlertCircle aria-hidden="true" size={14} />
          {safeText(actionError, 400)}
        </div>
      )}
      {actionError && switchHint && (
        <p className="ovp-switch-hint">
          Having trouble?{' '}
          <button type="button" className="ovp-link focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]" onClick={switchHint.onSwitch}>{switchHint.label}</button>
        </p>
      )}
      {actionMessage && (
        <div className="ovp-note" data-tone="success">
          <Check aria-hidden="true" size={14} />
          {safeText(actionMessage, 400)}
        </div>
      )}
    </>
  );
}

/* ── Verify footer ──────────────────────────────────────── */

interface FooterProps {
  onVerify: () => void;
  working: boolean;
  lastChecked?: Date | null;
}

export function OwnershipVerifyFooter({ onVerify, working, lastChecked }: FooterProps) {
  const fx = useButtonFx<HTMLButtonElement>(true);
  const checkedLabel = useLastCheckedLabel(lastChecked);
  return (
    <div className="ovp-cta-row">
      <button
        type="button"
        className="ovp-cta ovp-rp ovp-mag focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
        onClick={onVerify}
        disabled={working}
        aria-busy={working}
        data-loading={working}
        {...fx}
      >
        {working ? <Loader2 className="ovp-spin" aria-hidden="true" size={16} /> : <RefreshCw aria-hidden="true" size={16} />}
        <span>{working ? 'Checking…' : 'Check Verification'}</span>
      </button>
      {checkedLabel && (
        <span className="ovp-last">
          <ClockGlyph />
          <span key={lastChecked?.getTime()} className="ovp-fadein">Last checked: {checkedLabel}</span>
        </span>
      )}
    </div>
  );
}

function ClockGlyph() {
  return (
    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}
