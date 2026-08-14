'use client';
// src/features/auth/components/feedback/InlineMessage.tsx
// Shared base for the inline one-line feedback messages (Task 7). One
// layout, three tones — error (assertive role="alert"), success and
// warning (polite role="status"). Pure presentation: tokens only, no
// logic. The InlineError / InlineSuccess / InlineWarning presets are thin
// wrappers over this, so every inline message shares one visual language.

import React from 'react';
import { WarningCircle as CircleAlert, CheckCircle as CircleCheck, Warning as TriangleAlert } from '@phosphor-icons/react';
import { cn } from '@/lib/cn';

export type InlineTone = 'error' | 'success' | 'warning';

const INLINE_TONES: Record<InlineTone, { text: string; icon: React.ComponentType<{ size?: number | string; className?: string }>; role: 'alert' | 'status' }> = {
  error: { text: 'text-[var(--sev-critical-text)]', icon: CircleAlert, role: 'alert' },
  success: { text: 'text-[var(--success-text)]', icon: CircleCheck, role: 'status' },
  warning: { text: 'text-[var(--warning-text)]', icon: TriangleAlert, role: 'status' },
};

export interface InlineMessageProps {
  /** Error = assertive alert, success/warning = polite status. */
  tone?: InlineTone;
  /** Drives the aria-describedby wiring from the field aggregate. */
  id?: string;
  className?: string;
  children?: React.ReactNode;
}

export function InlineMessage({ tone = 'error', id, className, children }: InlineMessageProps) {
  const t = INLINE_TONES[tone];
  const Icon = t.icon;
  if (!children) return null;
  return (
    <p id={id} role={t.role} className={cn('flex items-start gap-1.5 text-xs leading-5', t.text, className)}>
      <Icon aria-hidden="true" size={13} className="mt-[3px] shrink-0" />
      <span>{children}</span>
    </p>
  );
}

export default InlineMessage;
