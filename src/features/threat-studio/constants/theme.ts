/**
 * src/features/threat-studio/constants/theme.ts
 *
 * Centralized Threat Studio UI Theme & Design Token Constants.
 * Strictly adheres to Pentoolkit UI Design Guidelines (CSS Custom Properties
 * from src/styles/themes.css). Zero hardcoded hex colors.
 *
 * Modifying tokens here or in themes.css updates the entire Threat Studio UI.
 */

export const TS_SURFACES = {
  pageBg: 'bg-[var(--bg-primary)]',
  card: 'rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-xs',
  elevated: 'rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]',
  modal: 'rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xl',
  input:
    'h-11 w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-input)] px-3.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none transition-colors focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-subtle)]',
  select:
    'h-[34px] min-w-[150px] cursor-pointer rounded-[9px] border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 text-[13px] text-[var(--text-primary)] outline-none transition-all focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-subtle)]',
} as const;

export const TS_BUTTONS = {
  primary:
    'inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-[var(--accent-primary)] bg-[var(--accent-primary)] px-4 text-[13px] font-semibold text-white shadow-2xs transition-[transform,box-shadow,background-color] duration-200 hover:-translate-y-px hover:bg-[var(--accent-primary-hover)] hover:shadow-md active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] focus-visible:outline-offset-2',
  secondary:
    'inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-[var(--border-default)] bg-[var(--bg-card)] px-3.5 text-[13px] font-semibold text-[var(--text-primary)] shadow-2xs transition-[transform,box-shadow,background-color] duration-200 hover:-translate-y-px hover:bg-[var(--bg-elevated)] hover:shadow-sm active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] focus-visible:outline-offset-2',
  danger:
    'inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-[10px] border border-[var(--sev-critical-border)] bg-[var(--sev-critical-bg)] px-3.5 text-xs font-bold text-[var(--sev-critical-text)] shadow-2xs transition-all duration-200 hover:bg-[var(--sev-critical)] hover:text-white active:scale-[0.98] disabled:opacity-50',
  inlineLink:
    'inline-flex items-center gap-1 px-2 py-1 rounded-[7px] bg-transparent text-[12px] font-semibold text-[var(--accent-primary-text)] cursor-pointer transition-colors duration-150 hover:bg-[var(--accent-subtle)] focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]',
} as const;

export const TS_TYPOGRAPHY = {
  pageTitle: 'text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-[22px]',
  sectionTitle: 'text-base sm:text-lg font-bold tracking-tight text-[var(--text-primary)]',
  cardHeader: 'text-sm font-semibold text-[var(--text-primary)]',
  body: 'text-[13.5px] text-[var(--text-secondary)] leading-relaxed',
  eyebrow: 'text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]',
  monoMetric: 'font-mono tabular-nums text-[var(--text-primary)]',
  monoCode: 'font-mono text-[12px] text-[var(--text-secondary)]',
} as const;

export const TS_SEVERITY_STYLES: Record<string, string> = {
  critical:
    'text-[var(--sev-critical-text)] bg-[var(--sev-critical-bg)] border border-[var(--sev-critical-border)]',
  high: 'text-[var(--sev-high-text)] bg-[var(--sev-high-bg)] border border-[var(--sev-high-border)]',
  medium:
    'text-[var(--sev-medium-text)] bg-[var(--sev-medium-bg)] border border-[var(--sev-medium-border)]',
  low: 'text-[var(--sev-low-text)] bg-[var(--sev-low-bg)] border border-[var(--sev-low-border)]',
  info: 'text-[var(--sev-info-text)] bg-[var(--sev-info-bg)] border border-[var(--sev-info-border)]',
};

export const TS_THREAT_STATE_STYLES: Record<
  string,
  { label: string; className: string }
> = {
  hypothesis: {
    label: 'Hypothesis',
    className:
      'text-[var(--text-secondary)] bg-[var(--bg-elevated)] border border-[var(--border-default)]',
  },
  needs_manual_test: {
    label: 'Needs Manual Test',
    className:
      'text-[var(--sev-medium-text)] bg-[var(--sev-medium-bg)] border border-[var(--sev-medium-border)]',
  },
  tested_exploitable: {
    label: 'Tested: Exploitable',
    className:
      'text-[var(--sev-critical-text)] bg-[var(--sev-critical-bg)] border border-[var(--sev-critical-border)]',
  },
  tested_no_finding: {
    label: 'Tested: No Finding',
    className:
      'text-[var(--status-success)] bg-[var(--status-success-bg)] border border-[var(--border-subtle)]',
  },
  inconclusive: {
    label: 'Inconclusive',
    className:
      'text-[var(--sev-info-text)] bg-[var(--sev-info-bg)] border border-[var(--sev-info-border)]',
  },
  queued: {
    label: 'Verification Queued',
    className:
      'text-[var(--accent-primary-text)] bg-[var(--accent-subtle)] border border-[var(--accent-border)] animate-pulse',
  },
  running: {
    label: 'Verifying...',
    className:
      'text-[var(--accent-primary-text)] bg-[var(--accent-subtle)] border border-[var(--accent-border)] animate-pulse',
  },
  mitigated: {
    label: 'Mitigated by Control',
    className:
      'text-[var(--status-success)] bg-[var(--status-success-bg)] border border-[var(--status-success-border)]',
  },
  accepted_risk: {
    label: 'Accepted Risk',
    className:
      'text-[var(--text-muted)] bg-[var(--bg-subtle)] border border-[var(--border-subtle)]',
  },
  retest_due: {
    label: 'Retest Due',
    className:
      'text-[var(--sev-high-text)] bg-[var(--sev-high-bg)] border border-[var(--sev-high-border)]',
  },
};

export const TS_CANVAS_NODE_STYLES = {
  process:
    'rounded-xl border border-[var(--accent-border)] bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm',
  datastore:
    'rounded-xl border-2 border-[var(--sev-medium-border)] bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-sm',
  gateway:
    'rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-sm',
  external_entity:
    'rounded-xl border border-dashed border-[var(--sev-critical-border)] bg-[var(--bg-subtle)] text-[var(--text-primary)]',
  boundary:
    'rounded-2xl border-2 border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)]/40',
} as const;
