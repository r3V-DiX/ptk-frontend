// Path: src/components/new-scan/components/ReviewPanel.tsx
// Authoritative Pentoolkit V2 Compact Review & Launch Step (Single-Screen No-Scroll Design)

'use client';

import React from 'react';
import Link from 'next/link';
import type { ScanMode } from './ModeSwitcher';
import {
  Globe,
  Shield,
  Zap,
  Target,
  Package,
  Sliders,
  Rocket,
  Info,
  Pencil,
  Clock,
  Layers,
  CheckCircle2,
  ShieldCheck,
  Lock,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';
import { isOwnershipVerificationError, getBillingRecoveryAction, isTargetNotRegisteredError } from '@/lib/utils/api-error';

interface ReviewPanelProps {
  mode: ScanMode;
  target: string;
  targetId?: string;
  targets: string;
  scanPreset: string;
  activeCron: string;
  selectedTools: string[];
  scheduleLabel?: string;
  recipientEmails?: string;
  setRecipientEmails?: (v: string) => void;
  notifyComplete: boolean;
  setNotifyComplete: (v: boolean) => void;
  notifyFail: boolean;
  setNotifyFail: (v: boolean) => void;
  submitError: string | null;
  submitErrorRaw?: unknown;
  saveAsTargets?: boolean;
  setSaveAsTargets?: (v: boolean) => void;
  targetTag?: string;
  setTargetTag?: (v: string) => void;
  onEditTarget: () => void;
  onEditProfile: () => void;
  onEditSchedule?: () => void;
}

const PRESET_DISPLAY_MAP: Record<string, {
  name: string;
  tagline: string;
  timeEstimate: string;
  moduleCount: string;
  modules: string[];
  icon: React.ElementType;
}> = {
  quick: {
    name: 'Quick',
    tagline: 'Fast surface & perimeter assessment',
    timeEstimate: '~1–2 sec',
    moduleCount: '6 capabilities',
    modules: ['Target Reachability', 'Web Defense Headers', 'WAF Detection', 'CORS Security', 'Email Anti-Spoofing', 'DNS & CAA Defense'],
    icon: Zap,
  },
  ssl_cert: {
    name: 'SSL/TLS & Certificate',
    tagline: 'Deep cryptographic & certificate inspection',
    timeEstimate: '~15–30 sec',
    moduleCount: '5 capabilities',
    modules: ['TLS Handshake & ALPN', 'X.509 Certificate Chain', 'Protocol & Cipher Strength', 'HSTS & Transport Security', 'DNS CAA Verification'],
    icon: Lock,
  },
  vuln: {
    name: 'Standard',
    tagline: 'Balanced security assessment',
    timeEstimate: '~15–25 min',
    moduleCount: '4 modules',
    modules: ['Vulnerability Scanner', 'Web Scanner', 'WordPress Scanner', 'WAF Detector'],
    icon: Shield,
  },
  deep: {
    name: 'Deep',
    tagline: 'Comprehensive assessment',
    timeEstimate: '~45–60 min',
    moduleCount: '7 modules',
    modules: ['Port Scanner', 'Vulnerability Scanner', 'Web Scanner', 'SSL/TLS Scanner', 'Security Headers', 'CORS Scanner', 'WAF Detector'],
    icon: Target,
  },
  email: {
    name: 'Email Security & Spoofing',
    tagline: 'Assess DMARC, SPF, DKIM, and email spoofing exposure.',
    timeEstimate: '~1 min',
    moduleCount: '2 tools',
    modules: ['Email Security', 'DNS Scanner'],
    icon: Globe,
  },
  recon: {
    name: 'Reconnaissance',
    tagline: 'Discover subdomains, DNS records, and attack surface.',
    timeEstimate: '~8 min',
    moduleCount: '5 tools',
    modules: ['Subdomain Scanner', 'DNS Scanner', 'HTTP Prober', 'Security Headers', 'Subdomain Takeover'],
    icon: Globe,
  },
  network: {
    name: 'Network & Port Recon',
    tagline: 'Enumerate ports, services, and network exposure.',
    timeEstimate: '~5 min',
    moduleCount: '2 tools',
    modules: ['Port Scanner', 'SSL/TLS Scanner'],
    icon: Shield,
  },
  injection: {
    name: 'Web Injection Suite',
    tagline: 'Test common application injection weaknesses.',
    timeEstimate: '~15 min',
    moduleCount: '5 tools',
    modules: ['Parameter Discovery', 'SQL Injection Scanner', 'XSS Scanner', 'Command Injection Scanner', 'CORS Scanner'],
    icon: Shield,
  },
  container: {
    name: 'Container & Repo Scan',
    tagline: 'Assess repository and dependency security issues.',
    timeEstimate: '~3 min',
    moduleCount: '1 tool',
    modules: ['Container & Repo Scanner'],
    icon: Package,
  },
  adaptive: {
    name: 'Adaptive AI Assessment',
    tagline: 'Use AI-assisted routing to choose relevant scan paths.',
    timeEstimate: '~25 min',
    moduleCount: '3 phases',
    modules: ['AI Surface Recon', 'Intelligent Flaw Routing', 'Targeted Exploitation Check'],
    icon: Zap,
  },
  custom: {
    name: 'Custom Profile',
    tagline: 'Choose individual tools and configure execution manually.',
    timeEstimate: 'Custom',
    moduleCount: 'Custom',
    modules: ['Custom Configured Tools'],
    icon: Sliders,
  },
};

export function ReviewPanel({
  mode,
  target,
  targetId,
  targets,
  scanPreset,
  activeCron,
  selectedTools,
  scheduleLabel,
  recipientEmails,
  setRecipientEmails,
  notifyComplete,
  setNotifyComplete,
  notifyFail,
  setNotifyFail,
  submitError,
  submitErrorRaw,
  onEditTarget,
  onEditProfile,
  onEditSchedule,
}: ReviewPanelProps) {
  const targetList = targets.split('\n').map((t) => t.trim()).filter(Boolean);
  const isMulti = mode === 'bulk' || targetList.length > 1;
  const targetCount = isMulti ? targetList.length : 1;

  const profileMeta = PRESET_DISPLAY_MAP[scanPreset] || PRESET_DISPLAY_MAP.quick;
  const isCustom = scanPreset === 'custom';
  const resolvedModules = isCustom && selectedTools.length > 0
    ? selectedTools.map((t) => t.toUpperCase())
    : profileMeta.modules;

  const isIp = /^(\d{1,3}\.){3}\d{1,3}(\/\d{1,2})?$/.test(target.trim());
  const isUrl = target.startsWith('http://') || target.startsWith('https://');
  const targetTypeLabel = isMulti
    ? `${targetCount} target${targetCount !== 1 ? 's' : ''}`
    : isUrl
    ? 'URL'
    : isIp
    ? target.includes('/') ? 'CIDR Range' : 'IP Address'
    : 'Domain';

  const targetOrigin = targetId ? 'Workspace asset' : isMulti ? 'Multi-target scope' : 'Manual target';
  const displayTarget = isMulti
    ? `${targetCount} targets (${targetList.slice(0, 3).join(', ')}${targetList.length > 3 ? ` +${targetList.length - 3} more` : ''})`
    : target.trim() || 'No target provided';

  const isBulk = mode === 'bulk' || (mode !== 'schedule' && isMulti);
  const executionModeLabel = isBulk
    ? 'Bulk Manifest'
    : mode === 'schedule'
    ? (isMulti ? 'Scheduled Bulk Scan' : 'Scheduled Recurring')
    : 'Single Target';

  const timingLabel = mode === 'schedule' && activeCron
    ? `Cron: ${activeCron}`
    : 'Immediate on launch';

  const resolvedScheduleName = scheduleLabel?.trim() || `${profileMeta.name} Scan - ${isMulti ? `${targetCount} Targets` : target.trim() || 'Scope'}`;

  const parsedRecipients = (recipientEmails || '')
    .split(/[\n,;]+/)
    .map((e: string) => e.trim())
    .filter((e: string) => e.includes('@') && e.includes('.'));

  const ProfileIconComponent = profileMeta.icon;

  const singleTargetLabel = !isMulti && target.trim()
    ? target.trim().length > 30 ? `${target.trim().slice(0, 28)}…` : target.trim()
    : null;

  const showOwnershipButton = Boolean(
    submitErrorRaw && isOwnershipVerificationError(submitErrorRaw),
  );
  const ownershipHref = targetId
    ? `/dashboard/targets/${targetId}?tab=verification`
    : '/dashboard/targets';
  const ownershipAction = showOwnershipButton ? (
    <Link
      href={ownershipHref}
      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--accent-primary)]/40 bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-xs font-bold text-[var(--text-inverse)] transition-all duration-150 shrink-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] disabled:opacity-50 disabled:cursor-not-allowed"
    >
      <ShieldCheck size={12} />
      <span>{singleTargetLabel ? `Verify ${singleTargetLabel}` : 'Verify Ownership'}</span>
    </Link>
  ) : undefined;

  // "not registered" — target exists nowhere in the org, must be added first
  const showNotRegisteredButton = Boolean(
    submitErrorRaw && !showOwnershipButton && isTargetNotRegisteredError(submitErrorRaw),
  );
  const addTargetAction = showNotRegisteredButton ? (
    <Link
      href={`/dashboard/targets?add=${encodeURIComponent(target.trim())}`}
      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--accent-primary)]/40 bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-xs font-bold text-[var(--text-inverse)] transition-all duration-150 shrink-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] disabled:opacity-50 disabled:cursor-not-allowed"
    >
      <Target size={12} />
      <span>{singleTargetLabel ? `Register ${singleTargetLabel}` : 'Add Target'}</span>
    </Link>
  ) : undefined;

  const billingRecovery = submitErrorRaw ? getBillingRecoveryAction(submitErrorRaw) : null;
  const billingAction = billingRecovery ? (
    <Link
      href={billingRecovery.href}
      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--accent-primary)]/40 bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-xs font-bold text-[var(--text-inverse)] transition-all duration-150 shrink-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] disabled:opacity-50 disabled:cursor-not-allowed"
    >
      <span>{billingRecovery.label}</span>
    </Link>
  ) : undefined;

  const showEditTargetButton = Boolean(
    submitError &&
    (submitError.includes('return to the Target step') || submitError.includes('fix or remove')),
  );
  const editTargetAction = showEditTargetButton ? (
    <button
      type="button"
      onClick={onEditTarget}
      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-xs font-bold text-[var(--text-secondary)] transition-all duration-150 shrink-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
    >
      <Pencil size={12} />
      <span>Review Targets</span>
    </button>
  ) : undefined;

  const errorBannerTitle = showOwnershipButton
    ? 'Ownership Verification Required'
    : showNotRegisteredButton
    ? 'Target Not in Organization'
    : billingRecovery
    ? 'Scan Quota Exceeded'
    : showEditTargetButton
    ? 'Invalid Targets'
    : 'Scan Launch Failed';

  return (
    <div className="w-full space-y-3">
      {/* ── Section Header ── */}
      <div>
        <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)] m-0">
          Review &amp; Launch
        </h2>
        <p className="text-xs text-[var(--text-muted)] mt-0.5 m-0">
          Review your scan configuration and launch the assessment.
        </p>
      </div>

      {submitError && (
        <ErrorRetryBanner
          error={submitError}
          title={errorBannerTitle}
          showRequestId={false}
          actions={ownershipAction ?? addTargetAction ?? billingAction ?? editTargetAction}
        />
      )}

      {/* ── 2-Column Grid (Left: Breakdown, Right: Launch Summary) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* ── LEFT COLUMN: Configuration Breakdown Cards (8 Cols) ────── */}
        <div className="lg:col-span-8 space-y-3">
          {/* 1. Target Scope Card */}
          <div className="p-3.5 sm:p-4 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs space-y-2.5 transition-all hover:border-[var(--border-strong)]">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="size-7 rounded-lg bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-default)] flex items-center justify-center shrink-0 shadow-2xs">
                  <Globe size={15} strokeWidth={2.2} />
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] m-0">
                    Target Scope
                  </h3>
                  <p className="text-[10px] text-[var(--text-muted)] mt-0.2 m-0">
                    {targetOrigin} &bull; {targetTypeLabel}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onEditTarget}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[11px] font-bold text-[var(--text-secondary)] transition cursor-pointer"
              >
                <Pencil size={11} className="text-indigo-400" />
                <span>Edit</span>
              </button>
            </div>

            <div className="p-2.5 sm:p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] shadow-2xs flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <span className="size-2 rounded-full bg-emerald-500 shrink-0" />
                <span className="text-xs sm:text-sm font-mono font-bold text-[var(--text-primary)] truncate" title={isMulti ? targetList.join('\n') : target}>
                  {displayTarget}
                </span>
              </div>
              <span className="hidden sm:inline-flex items-center text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-muted)] shrink-0 uppercase">
                {targetTypeLabel}
              </span>
            </div>
          </div>

          {/* 2. Scan Profile Card */}
          <div className="p-3.5 sm:p-4 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs space-y-2.5 transition-all hover:border-[var(--border-strong)]">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="size-7 rounded-lg bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-default)] flex items-center justify-center shrink-0 shadow-2xs">
                  <ProfileIconComponent size={15} strokeWidth={2.2} />
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] m-0">
                    Scan Profile
                  </h3>
                  <div className="flex items-center gap-1.5 mt-0.2">
                    <span className="text-xs font-bold text-indigo-400">{profileMeta.name}</span>
                    <span className="text-[10px] text-[var(--text-muted)]">&bull; {profileMeta.tagline}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-mono text-[11px] font-bold text-[var(--text-secondary)]">
                  {profileMeta.timeEstimate}
                </span>
                <button
                  type="button"
                  onClick={onEditProfile}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[11px] font-bold text-[var(--text-secondary)] transition cursor-pointer"
                >
                  <Pencil size={11} className="text-indigo-400" />
                  <span>Edit</span>
                </button>
              </div>
            </div>
          </div>

          {/* 3. Included Modules Card */}
          <div className="p-3.5 sm:p-4 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs space-y-2 transition-all hover:border-[var(--border-strong)]">
            <div className="flex items-center gap-2">
              <div className="size-7 rounded-lg bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-default)] flex items-center justify-center shrink-0 shadow-2xs">
                <Package size={15} strokeWidth={2.2} />
              </div>
              <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] m-0">
                Included Modules ({resolvedModules.length})
              </h3>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
              {resolvedModules.map((mod) => (
                <span
                  key={mod}
                  className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] text-[11px] font-bold font-mono tracking-tight"
                >
                  {mod}
                </span>
              ))}
            </div>
          </div>

          {/* 4. Scan Options / Schedule Card */}
          <div className="p-3.5 sm:p-4 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs space-y-2 transition-all hover:border-[var(--border-strong)]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="size-7 rounded-lg bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-default)] flex items-center justify-center shrink-0 shadow-2xs">
                  <Sliders size={15} strokeWidth={2.2} />
                </div>
                <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] m-0">
                  {mode === 'schedule' ? 'Schedule & Recurrence Options' : 'Scan Options'}
                </h3>
              </div>
              {mode === 'schedule' && onEditSchedule && (
                <button
                  type="button"
                  onClick={onEditSchedule}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[11px] font-bold text-[var(--text-secondary)] transition cursor-pointer"
                >
                  <Pencil size={11} className="text-indigo-400" />
                  <span>Edit Schedule</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-0.5">
              <div className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-between text-[11px]">
                <span className="text-[var(--text-muted)] font-medium">Execution Mode</span>
                <span className="font-bold text-indigo-400">{executionModeLabel}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-between text-[11px]">
                <span className="text-[var(--text-muted)] font-medium">Timing / Cron</span>
                <span className="font-bold text-[var(--text-primary)] font-mono">{timingLabel}</span>
              </div>
              {mode === 'schedule' && (
                <>
                  <div className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-between text-[11px] sm:col-span-2">
                    <span className="text-[var(--text-muted)] font-medium">Schedule Name</span>
                    <span className="font-bold text-[var(--text-primary)] truncate max-w-[280px]">
                      {resolvedScheduleName}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-between text-[11px] sm:col-span-2">
                    <span className="text-[var(--text-muted)] font-medium">Report Delivery</span>
                    <span className="font-bold text-[var(--text-primary)] truncate max-w-[280px] font-mono">
                      {parsedRecipients.length > 0
                        ? `${parsedRecipients.length} Recipient${parsedRecipients.length !== 1 ? 's' : ''} (${parsedRecipients.join(', ')})`
                        : 'Owner email (default)'}
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* ── RIGHT COLUMN: Launch Summary Card (4 Cols) ────────────── */}
        <div className="lg:col-span-4 space-y-3">
          <div className="p-4 sm:p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs space-y-3 sticky top-2">
            <div className="flex items-center gap-2">
              <div className="size-7 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center shrink-0 shadow-2xs">
                <Rocket size={15} strokeWidth={2.4} />
              </div>
              <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] m-0">
                {mode === 'schedule' ? 'Schedule Summary' : 'Launch Summary'}
              </h3>
            </div>

            <div className="space-y-2 text-xs">
              {mode === 'schedule' && (
                <div className="flex items-center justify-between py-1 border-b border-[var(--border-subtle)]">
                  <span className="text-[var(--text-muted)] font-medium">Schedule Title</span>
                  <span className="font-bold text-[var(--text-primary)] truncate max-w-[140px]" title={resolvedScheduleName}>
                    {resolvedScheduleName}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between py-1 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)] font-medium">Target Scope</span>
                <span className="font-mono font-bold text-[var(--text-primary)] truncate max-w-[140px]" title={isMulti ? targetList.join(', ') : target}>
                  {isMulti ? `${targetCount} Targets` : target.trim() || '—'}
                </span>
              </div>

              <div className="flex items-center justify-between py-1 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)] font-medium">Profile</span>
                <span className="font-bold text-[var(--text-primary)]">
                  {profileMeta.name}
                </span>
              </div>

              <div className="flex items-center justify-between py-1 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)] font-medium">Est. Duration</span>
                <span className="font-mono text-[var(--text-secondary)]">
                  {profileMeta.timeEstimate}
                </span>
              </div>

              <div className="flex items-center justify-between py-1 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)] font-medium">Modules</span>
                <span className="font-mono text-[var(--text-secondary)]">
                  {resolvedModules.length} modules
                </span>
              </div>

              <div className="flex items-center justify-between py-1">
                <span className="text-[var(--text-muted)] font-medium">Execution</span>
                <span className="font-bold text-emerald-500 flex items-center gap-1 text-[11px]">
                  <CheckCircle2 size={12} strokeWidth={2.5} />
                  <span>{mode === 'schedule' ? 'Recurring automation' : 'Starts immediately'}</span>
                </span>
              </div>
            </div>

            {/* Info Alert Box */}
            <div className="p-3 rounded-xl border border-indigo-500/20 bg-indigo-500/[0.04] flex items-start gap-2 text-xs text-[var(--text-secondary)]">
              <Info size={14} className="text-indigo-400 shrink-0 mt-0.5" />
              <p className="leading-relaxed m-0 text-[11px]">
                {mode === 'schedule' ? (
                  <>
                    The scheduler will automatically trigger recurring security assessments across {isMulti ? `${targetCount} targets` : 'this target'} matching <strong>{activeCron || 'your cron schedule'}</strong>.
                  </>
                ) : (
                  <>
                    The scan will start immediately after you click <strong>Launch Scan</strong>.
                  </>
                )}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ReviewPanel;

