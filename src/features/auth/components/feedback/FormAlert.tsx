'use client';
// src/features/auth/components/feedback/FormAlert.tsx
// Block-level form alert (Task 7) — icon + optional title + message in a
// token-toned container. The home for server / global errors above a form
// (e.g. "Invalid credentials" from the auth API), and for success /
// warning / info notices. Maps 1:1 to the design-system Alert tokens:
//   error   → --sev-critical-text/bg/border
//   warning → --warning-text/--warning-dim/--warning-border
//   success → --success-text/--success-dim/--success-border
//   info    → --accent-primary-text/--accent-subtle/--accent-border

import React from 'react';
import { WarningCircle as CircleAlert, CheckCircle as CircleCheck, Info, Warning as TriangleAlert } from '@phosphor-icons/react';
import { cn } from '@/lib/cn';

export type FormAlertVariant = 'error' | 'success' | 'warning' | 'info';

const FORM_ALERT_TONES: Record<FormAlertVariant, { container: string; icon: React.ComponentType<{ size?: number | string; className?: string }>; role: 'alert' | 'status' }> = {
  error: {
    container: 'border-[var(--sev-critical-border)] bg-[var(--sev-critical-bg)] text-[var(--sev-critical-text)]',
    icon: CircleAlert,
    role: 'alert',
  },
  warning: {
    container: 'border-[var(--warning-border)] bg-[var(--warning-dim)] text-[var(--warning-text)]',
    icon: TriangleAlert,
    role: 'alert',
  },
  success: {
    container: 'border-[var(--success-border)] bg-[var(--success-dim)] text-[var(--success-text)]',
    icon: CircleCheck,
    role: 'status',
  },
  info: {
    container: 'border-[var(--accent-border)] bg-accent text-[var(--accent-primary-text)]',
    icon: Info,
    role: 'status',
  },
};

export interface FormAlertProps {
  /** error/warning alert assertively; success/info announce politely. */
  variant?: FormAlertVariant;
  /** Optional bolded title line above the message. */
  title?: React.ReactNode;
  id?: string;
  className?: string;
  children?: React.ReactNode;
}

export function FormAlert({ variant = 'error', title, id, className, children }: FormAlertProps) {
  const t = FORM_ALERT_TONES[variant];
  const Icon = t.icon;
  return (
    <div id={id} role={t.role} className={cn('ptk-modal-in flex items-start gap-2.5 rounded-xl border p-3.5 text-sm', t.container, className)}>
      <Icon aria-hidden="true" size={16} className="mt-0.5 shrink-0" />
      <div className="flex min-w-0 flex-col gap-0.5">
        {title ? <span className="font-semibold tracking-tight">{title}</span> : null}
        {children ? <span className="leading-relaxed">{children}</span> : null}
      </div>
    </div>
  );
}

export default FormAlert;
