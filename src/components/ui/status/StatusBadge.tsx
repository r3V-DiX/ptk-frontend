'use client';
// Path: src/components/ui/status/StatusBadge.tsx
// The one status indicator for the whole app: a 16px outline icon (colour = status) and a neutral label.
// No pill, border or background. Styling lives in status-badge.css (.ptk-status).
import React, { useState } from 'react';
import { CircleAlert, CircleCheck, CircleDashed, CircleMinus, CirclePause, CircleX, LoaderCircle, type LucideIcon } from 'lucide-react';
import { resolveStatus, type StatusKind } from './status-map';
import './status-badge.css';

export type { StatusKind } from './status-map';

const ICONS: Record<StatusKind, LucideIcon> = {
  completed: CircleCheck,
  failed: CircleX,
  running: LoaderCircle,
  cancelled: CircleMinus,
  pending: CircleDashed,
  warning: CircleAlert,
  paused: CirclePause,
};

/** Bare status icon (decorative). Colour comes from status-badge.css via data-kind. */
export function StatusIcon({ kind }: { kind: StatusKind }) {
  const Icon = ICONS[kind];
  return <Icon className="ptk-status-icon" data-kind={kind} size={16} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" />;
}

interface StatusBadgeProps {
  /** Raw status value (any case); resolved through status-map. */
  status?: string | null;
  /** Explicit visual kind, for callers that already own their status vocabulary. */
  kind?: StatusKind;
  /** Overrides the default label for the status. */
  label?: string;
}

/** The icon is decorative: the label carries the meaning, so colour is never the only signal. */
export function StatusBadge({ status, kind: kindProp, label: labelProp }: StatusBadgeProps) {
  const resolved = resolveStatus(status);
  const kind = kindProp ?? resolved.kind;
  const label = labelProp ?? resolved.label;
  // Only a change after mount plays the entrance; first render stays still.
  const [shown, setShown] = useState(kind);
  const [changed, setChanged] = useState(false);
  if (shown !== kind) {
    setShown(kind);
    setChanged(true);
  }
  return (
    <span key={kind} className="ptk-status" data-kind={kind} data-changed={changed || undefined}>
      <StatusIcon kind={kind} />
      <span className="ptk-status-label">{label}</span>
    </span>
  );
}
