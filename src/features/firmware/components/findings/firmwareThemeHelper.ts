/**
 * Firmware UI Theme Helpers & Semantic Color Constants
 * 
 * Provides centralized, accessible, high-contrast styles and tokens
 * for both light and dark themes without hardcoded inline color overrides.
 */

export const FIRMWARE_THEME = {
  // Threat Intelligence & Exploitability container
  threatPanel: {
    container: 'rounded-xl border border-[var(--firmware-panel-threat-border)] bg-[var(--firmware-panel-threat-bg)] p-3.5 space-y-2.5 shadow-2xs',
    title: 'flex items-center gap-1.5 text-[var(--firmware-panel-threat-title)] font-mono font-bold text-xs uppercase tracking-wider',
    pocButton: 'inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 dark:bg-indigo-500/15 dark:hover:bg-indigo-500/25 dark:text-indigo-300 dark:border-indigo-500/30 transition-all cursor-pointer shadow-2xs',
    statCard: 'p-2 rounded-lg bg-[var(--firmware-panel-stat-bg)] border border-[var(--firmware-panel-stat-border)] shadow-2xs',
    statLabel: 'text-[10px] text-[var(--firmware-panel-stat-label)] font-mono font-bold block uppercase tracking-wider',
    statVal: 'font-mono font-bold text-xs truncate block text-[var(--firmware-panel-stat-val)]',
    cisaActive: 'text-[var(--firmware-cisa-active-text)] font-extrabold',
    cisaInactive: 'text-[var(--firmware-cisa-inactive-text)] font-semibold',
  },

  // Evidence Terminal
  terminal: {
    window: 'rounded-xl border border-slate-700/80 bg-[#0d1117] text-[#e6edf3] overflow-hidden shadow-md',
    header: 'px-3.5 py-2 bg-[#161b22] border-b border-slate-700/70 flex items-center justify-between text-[11px] font-mono text-slate-300',
    title: 'text-slate-200 font-semibold truncate max-w-sm',
    badge: 'px-2 py-0.5 rounded bg-slate-800 text-indigo-300 text-[10px] font-mono shrink-0 border border-slate-700',
    pre: 'p-4 font-mono text-xs leading-relaxed overflow-x-auto overflow-y-auto max-h-[380px] text-[#79c0ff] m-0 selection:bg-indigo-500/40 scrollbar-thin',
  },

  // Remediation Card
  remediation: {
    container: 'rounded-xl border border-[var(--firmware-remedy-border)] bg-[var(--firmware-remedy-bg)] overflow-hidden shadow-xs',
    header: 'px-4 py-2.5 bg-[var(--firmware-remedy-header-bg)] border-b border-[var(--firmware-remedy-header-border)] flex items-center justify-between gap-3',
    title: 'font-mono font-bold text-xs text-[var(--firmware-remedy-header-text)] tracking-wide uppercase',
    body: 'p-4 bg-[var(--firmware-remedy-body-bg)]',
    bodyText: 'text-xs sm:text-[13px] text-[var(--firmware-remedy-body-text)] font-normal leading-relaxed m-0 whitespace-pre-wrap',
  },

  // Finding Target File Path & Action
  targetPath: {
    label: 'text-[var(--text-secondary)] font-semibold',
    pill: 'px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-indigo-700 dark:text-indigo-300 font-semibold truncate max-w-lg',
    inspectButton: 'inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 dark:bg-indigo-500/10 dark:hover:bg-indigo-500/20 dark:text-indigo-300 dark:border-indigo-500/25 transition-all cursor-pointer shadow-2xs',
  },
} as const;

/**
 * Returns color classes for EPSS percentage score based on thresholds.
 */
export function getEpssTextColor(score?: number): string {
  if (score === undefined || score === null) return 'text-[var(--text-muted)]';
  if (score >= 0.5) return 'text-[var(--firmware-epss-high-text)] font-extrabold';
  if (score >= 0.2) return 'text-[var(--firmware-epss-med-text)] font-bold';
  return 'text-[var(--firmware-epss-low-text)] font-bold';
}
