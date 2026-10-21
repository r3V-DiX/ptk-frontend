'use client';

/**
 * src/features/dashboard/components/DashboardEmpty.tsx
 *
 * First-run guided onboarding for fresh organizations & workspaces:
 * - Gradient welcome card (org identity, workspace-ready pulse, no badges/pills/shield)
 * - Three-step guided track (Add a Target → Launch a Scan → Review Findings)
 * - Quick-scan input
 * - "What you can do" hint tiles
 * - Compact Tips strip (static content)
 * - In-context "Create Organization" modal for personal users
 */

import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Crosshair,
  ScanSearch,
  ShieldCheck,
  ShieldAlert,
  Check,
  Plus,
  Rocket,
  Zap,
  Lightbulb,
  TrendingUp,
  Target,
  FileText,
  Search,
  BarChart2,
  Compass,
} from 'lucide-react';
import { ptkClient } from '@/lib/api/client';
import { useToast } from '@/contexts/toast-context';
import { extractApiError } from '@/lib/utils/api-error';
import { useAuth } from '@/contexts/auth-context';
import { useOrgs } from '@/features/orgs/hooks/useOrgs';
import { usePersonalContext } from '@/features/auth/hooks/usePersonalContext';
import { OrgAvatar } from '@/components/ui/ptk/OrgAvatar';
import { CreateOrgModal } from '@/components/shell/CreateOrgModal';

export interface DashboardEmptyProps {
  fullName: string;
  totalTargets?: number;
  totalScans?: number;
  criticalFindings?: number;
  securityScore?: number;
}

type StepStatus = 'active' | 'complete' | 'future';

interface StepDef {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  title: string;
  description: string;
  ctaLabel: string;
  href: string;
}

const STEPS: StepDef[] = [
  {
    icon: Crosshair,
    title: 'Add a Target',
    description: 'Define the domains, IPs or hosts you want to assess.',
    ctaLabel: 'Add Target',
    href: '/dashboard/targets/new',
  },
  {
    icon: ScanSearch,
    title: 'Launch a Scan',
    description: 'Run a quick or deep vulnerability assessment.',
    ctaLabel: 'New Scan',
    href: '/dashboard/scans/new',
  },
  {
    icon: ShieldCheck,
    title: 'Review Findings',
    description: 'Triage CVEs, CVSS scores and remediation steps.',
    ctaLabel: 'View Findings',
    href: '/dashboard/findings',
  },
];

const STEP_STATUS_LABEL: Record<StepStatus, string> = {
  active: 'Active',
  complete: 'Complete',
  future: 'Upcoming',
};

const HINT_TILES = [
  {
    icon: Search, iconBg: 'bg-indigo-100', iconColor: 'text-indigo-600',
    borderClasses: 'border-t-2 border-indigo-500/40 hover:border-indigo-500',
    title: 'Scan any target', desc: 'Domains, IPs, CIDR ranges, APIs',
  },
  {
    icon: BarChart2, iconBg: 'bg-purple-100', iconColor: 'text-purple-600',
    borderClasses: 'border-t-2 border-purple-500/40 hover:border-purple-500',
    title: 'Track vulnerabilities', desc: 'CVEs, CVSS scores, severity trends',
  },
  {
    icon: FileText, iconBg: 'bg-green-100', iconColor: 'text-green-600',
    borderClasses: 'border-t-2 border-green-500/40 hover:border-green-500',
    title: 'Export reports', desc: 'PDF, CSV compliance exports',
  },
];

const TIPS = [
  { icon: Target, color: 'bg-indigo-500/10 text-indigo-500', text: 'Add a target to start mapping your attack surface' },
  { icon: ScanSearch, color: 'bg-purple-500/10 text-purple-500', text: 'Launch a scan to uncover vulnerabilities fast' },
  { icon: ShieldCheck, color: 'bg-green-500/10 text-green-500', text: 'Review findings and triage by severity' },
];

function getStepStatuses(totalTargets: number, totalScans: number): [StepStatus, StepStatus, StepStatus] {
  if (totalScans > 0) return ['complete', 'complete', 'active'];
  if (totalTargets > 0) return ['complete', 'active', 'future'];
  return ['active', 'future', 'future'];
}

function getConnectorSegments(totalTargets: number, totalScans: number): ['muted' | 'indigo' | 'green', 'muted' | 'indigo' | 'green'] {
  if (totalScans > 0) return ['green', 'indigo'];
  if (totalTargets > 0) return ['indigo', 'muted'];
  return ['muted', 'muted'];
}

const SEGMENT_CLASS: Record<'muted' | 'indigo' | 'green', string> = {
  muted: 'bg-[var(--border-default)]',
  indigo: 'bg-indigo-500',
  green: 'bg-green-500',
};

function StepCard({
  step, status, index, cardRef,
}: {
  step: StepDef; status: StepStatus; index: number; cardRef?: React.Ref<HTMLAnchorElement>;
}) {
  const Icon = step.icon;

  const cardClasses = 'bg-[var(--bg-card)] border-indigo-300 border-t-4 border-t-indigo-500 shadow-md shadow-indigo-100';

  const glowStyle = { background: 'radial-gradient(circle at 20% 15%, rgba(99,102,241,0.10), transparent 65%)' };

  const iconWrapClasses = 'bg-indigo-100 ring-2 ring-indigo-200 text-indigo-600';

  const statusPillClasses = 'bg-indigo-100 text-indigo-600';

  return (
    <Link
      ref={cardRef}
      href={step.href}
      className={`group relative flex flex-col gap-3 p-5 rounded-2xl border shadow-xs hover:shadow-md transition-all duration-200 ease-out no-underline overflow-hidden ${cardClasses}`}
    >
      {glowStyle && <div className="absolute inset-0 pointer-events-none" style={glowStyle} />}

      <span className="absolute top-4 right-4 text-[10px] font-mono font-bold text-[var(--text-muted)] bg-[var(--bg-elevated)] px-1.5 py-0.5 rounded-md">
        {String(index + 1).padStart(2, '0')}
      </span>

      <div className="relative w-11 h-11">
        <div className="absolute -inset-2.5 w-16 h-16 bg-indigo-400/10 blur-xl rounded-full pointer-events-none" />
        <div className={`relative w-11 h-11 rounded-xl flex items-center justify-center transition-transform duration-200 ease-out group-hover:scale-105 ${iconWrapClasses}`}>
          <Icon size={20} />
          {status === 'complete' && (
            <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-green-500 text-white flex items-center justify-center border-2 border-[var(--bg-card)]">
              <Check size={11} strokeWidth={3} />
            </span>
          )}
        </div>
      </div>

      <span className={`relative inline-flex w-fit items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${statusPillClasses}`}>
        {STEP_STATUS_LABEL[status]}
      </span>

      <div className="relative flex flex-col gap-1">
        <h3 className="text-sm font-bold m-0 text-[var(--text-primary)]">{step.title}</h3>
        <p className="text-xs leading-relaxed m-0 text-[var(--text-secondary)]">{step.description}</p>
      </div>

      <div className="relative w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm py-2.5 rounded-xl transition-all hover:scale-[1.01] shadow-sm mt-1 text-center cursor-pointer">
        {step.ctaLabel}
      </div>
    </Link>
  );
}

export function DashboardEmpty({
  fullName,
  totalTargets = 0,
  totalScans = 0,
  criticalFindings = 0,
  securityScore = 100,
}: DashboardEmptyProps) {
  const router = useRouter();
  useAuth();
  const { activeOrg, switchOrg } = useOrgs();
  const { isPersonalContext } = usePersonalContext();
  const { success, error: toastError } = useToast();

  const [showCreateOrg, setShowCreateOrg] = useState(false);
  const [quickTarget, setQuickTarget] = useState('');
  const [isLaunching, setIsLaunching] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // ── Guided product tour ──
  const heroRef = useRef<HTMLDivElement>(null);
  const step1Ref = useRef<HTMLAnchorElement>(null);
  const quickScanRef = useRef<HTMLDivElement>(null);

  const [tourActive, setTourActive] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [spotlightRect, setSpotlightRect] = useState<DOMRect | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ top: number; left: number } | null>(null);
  const [tooltipVisible, setTooltipVisible] = useState(false);

  const tourSteps = useMemo(() => [
    {
      title: 'Welcome to Pentoolkit',
      body: 'This is your security command center. Everything starts here.',
      position: 'below' as const,
      getTarget: () => heroRef.current,
    },
    {
      title: 'Step 1: Add a Target',
      body: 'Define the domains, IPs, or hosts you want to scan. Start with your main domain.',
      position: 'below' as const,
      getTarget: () => step1Ref.current,
    },
    {
      title: 'Quick Scan',
      body: 'Type any domain or IP here and launch an instant vulnerability assessment in seconds.',
      position: 'above' as const,
      getTarget: () => quickScanRef.current,
    },
    {
      title: 'Your Scans',
      body: 'All your scan history, live results, and reports live here.',
      position: 'right' as const,
      getTarget: () => (typeof document !== 'undefined' ? document.querySelector<HTMLElement>('[data-tour="nav-scans"]') : null),
    },
    {
      title: 'Launch a Scan',
      body: 'Click here anytime to start a new security assessment.',
      position: 'right' as const,
      getTarget: () => (typeof document !== 'undefined' ? document.querySelector<HTMLElement>('[data-tour="nav-new-scan"]') : null),
    },
  ], []);

  const finishTour = useCallback(() => {
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem('ptk_tour_seen', '1');
    } catch {
      // ignore storage errors (private mode, etc.)
    }
    setTourActive(false);
  }, []);

  const startTour = useCallback(() => {
    setCurrentStep(0);
    setTourActive(true);
  }, []);

  const nextStep = useCallback(() => {
    setCurrentStep((s) => {
      if (s >= tourSteps.length - 1) {
        finishTour();
        return s;
      }
      return s + 1;
    });
  }, [tourSteps.length, finishTour]);

  // Auto-start on first visit
  useEffect(() => {
    let seen: string | null = null;
    try {
      if (typeof localStorage !== 'undefined') seen = localStorage.getItem('ptk_tour_seen');
    } catch {
      // ignore storage errors
    }
    if (seen) return;
    const t = setTimeout(() => {
      setCurrentStep(0);
      setTourActive(true);
    }, 800);
    return () => clearTimeout(t);
  }, []);

  // Highlight the active target with a temporary ring
  useEffect(() => {
    if (!tourActive) return;
    const target = tourSteps[currentStep]?.getTarget();
    if (!target) return;
    target.classList.add('ring-2', 'ring-indigo-400', 'ring-offset-2', 'rounded-xl');
    return () => {
      target.classList.remove('ring-2', 'ring-indigo-400', 'ring-offset-2', 'rounded-xl');
    };
  }, [tourActive, currentStep, tourSteps]);

  // Compute spotlight + tooltip position
  useEffect(() => {
    if (!tourActive) {
      setSpotlightRect(null);
      setTooltipPos(null);
      return;
    }

    const tooltipW = 288;
    const tooltipH = 170;
    const margin = 12;

    const update = () => {
      const target = tourSteps[currentStep]?.getTarget();
      if (!target) return;
      const rect = target.getBoundingClientRect();
      setSpotlightRect(rect);

      const pos = tourSteps[currentStep].position;
      let top: number;
      let left: number;
      if (pos === 'below') {
        top = rect.bottom + margin;
        left = rect.left + rect.width / 2 - tooltipW / 2;
      } else if (pos === 'above') {
        top = rect.top - tooltipH - margin;
        left = rect.left + rect.width / 2 - tooltipW / 2;
      } else {
        top = rect.top + rect.height / 2 - tooltipH / 2;
        left = rect.right + margin;
      }
      left = Math.min(Math.max(left, margin), window.innerWidth - tooltipW - margin);
      top = Math.min(Math.max(top, margin), window.innerHeight - tooltipH - margin);
      setTooltipPos({ top, left });
    };

    setTooltipVisible(false);
    const raf = requestAnimationFrame(() => {
      update();
      requestAnimationFrame(() => setTooltipVisible(true));
    });
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [tourActive, currentStep, tourSteps]);

  // Esc key closes the tour
  useEffect(() => {
    if (!tourActive) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') finishTour();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tourActive, finishTour]);

  const orgName = activeOrg?.name || 'testing-org-flow';
  const orgLogo = activeOrg?.logo_url;
  const orgLabel = isPersonalContext ? 'Personal Workspace' : orgName;

  const stepStatuses = getStepStatuses(totalTargets, totalScans);
  const [seg1, seg2] = getConnectorSegments(totalTargets, totalScans);

  const heroStatBoxes = [
    { icon: Crosshair, iconBg: 'bg-indigo-100', iconColor: 'text-indigo-600', value: totalTargets, label: 'Targets' },
    { icon: ScanSearch, iconBg: 'bg-purple-100', iconColor: 'text-purple-600', value: totalScans, label: 'Scans Run' },
    { icon: ShieldAlert, iconBg: 'bg-red-100', iconColor: 'text-red-500', value: criticalFindings, label: 'Critical Findings' },
    { icon: TrendingUp, iconBg: 'bg-green-100', iconColor: 'text-green-600', value: securityScore === 0 ? '—' : securityScore, label: 'Security Score' },
  ];

  const handleQuickScan = async (e: React.FormEvent) => {
    e.preventDefault();
    const t = quickTarget.trim();
    if (!t) return;

    setIsLaunching(true);
    try {
      const res = await ptkClient.post('/api/v2/scans', {
        target: t,
        preset: 'quick',
      });
      const data = res.data?.data ?? res.data;
      const scanId = data.id ?? data.scan_id;

      if (scanId) {
        success(`Quick assessment started for ${t}`);
        router.push(`/dashboard/scans/${scanId}`);
      } else {
        router.push(`/dashboard/scans/new?target=${encodeURIComponent(t)}&preset=quick`);
      }
    } catch (err: unknown) {
      const msg = extractApiError(err, 'Failed to launch quick scan.');
      toastError(msg);
      router.push(`/dashboard/scans/new?target=${encodeURIComponent(t)}&preset=quick`);
    } finally {
      setIsLaunching(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 w-full pb-8">
      {/* ── 1. Welcome card ── */}
      <div ref={heroRef} className="flex flex-col lg:flex-row rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-sm overflow-hidden">
        <div className="flex flex-col justify-between gap-4 border-l-4 border-indigo-500 pl-6 sm:pl-8 py-6 pr-6 shrink-0">
          <div className="flex items-center gap-3 flex-wrap">
            <OrgAvatar name={isPersonalContext ? 'Personal' : orgName} logoUrl={isPersonalContext ? undefined : orgLogo} size={36} showDot={false} className="rounded-lg border border-[var(--border-default)]" />
            <span className="text-xs font-semibold text-[var(--text-secondary)]">{orgLabel}</span>
            {isPersonalContext && (
              <button
                type="button"
                onClick={() => setShowCreateOrg(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[var(--border-default)] text-[11px] font-semibold text-[var(--text-secondary)] hover:border-indigo-400 hover:text-indigo-500 transition-all duration-200 ease-out cursor-pointer"
              >
                <Plus size={11} />
                <span>Create Organization</span>
              </button>
            )}
          </div>

          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[11px] font-bold text-emerald-600 mb-2.5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              Workspace Ready
            </span>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[var(--text-primary)] m-0">
              Welcome, <span className="text-indigo-600 font-black">{fullName || 'there'}</span>
            </h1>
            <p className="mt-2 text-sm text-[var(--text-secondary)] m-0">
              Let&apos;s get your first security scan running.
            </p>
          </div>

          <button
            type="button"
            onClick={startTour}
            className="inline-flex items-center gap-1 w-fit text-xs text-[var(--text-muted)] underline-offset-2 hover:text-indigo-500 transition-colors duration-150 ease-out cursor-pointer"
          >
            <Compass size={13} />
            <span>Take a tour →</span>
          </button>

          <div className="flex flex-row gap-2 mt-2">
            <Link
              href="/dashboard/targets/new"
              className="inline-flex items-center justify-center px-4 py-2 text-xs font-semibold rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 transition-all duration-200 ease-out cursor-pointer no-underline"
            >
              Add Target
            </Link>
            <Link
              href="/dashboard/scans/new"
              className="inline-flex items-center justify-center px-4 py-2 text-xs font-semibold rounded-xl border border-[var(--border-default)] text-[var(--text-secondary)] hover:border-indigo-300 hover:text-indigo-500 transition-all duration-200 ease-out cursor-pointer no-underline"
            >
              New Scan
            </Link>
          </div>
        </div>

        <div className="hidden lg:block w-px bg-[var(--border-default)] self-stretch" />
        <div className="block lg:hidden h-px w-full bg-[var(--border-default)]" />

        <div className="flex-1 p-6 bg-[var(--bg-elevated)]/50 flex flex-col justify-center">
          <span className="block text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-4">Security Overview</span>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {heroStatBoxes.map((stat) => {
              const StatIcon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="flex items-center gap-2.5 sm:gap-3 px-3.5 py-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:shadow-sm hover:border-indigo-200 transition-all duration-150 ease-out min-w-0"
                >
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${stat.iconBg} ${stat.iconColor}`}>
                    <StatIcon size={16} />
                  </div>
                  <div className="flex items-baseline gap-1.5 min-w-0 flex-wrap sm:flex-nowrap">
                    <span className="text-base sm:text-lg font-black text-[var(--text-primary)] leading-tight shrink-0">{stat.value}</span>
                    <span className="text-xs text-[var(--text-muted)] font-medium truncate">{stat.label}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── 2. Guided onboarding steps ── */}
      <div className="relative">
        <div
          className={`hidden lg:block absolute h-0.5 rounded-full transition-colors duration-300 ${SEGMENT_CLASS[seg1]}`}
          style={{ top: 27, left: '16.666%', width: '33.333%' }}
        />
        <div
          className={`hidden lg:block absolute h-0.5 rounded-full transition-colors duration-300 ${SEGMENT_CLASS[seg2]}`}
          style={{ top: 27, left: '50%', width: '33.333%' }}
        />
        <div className="relative grid grid-cols-1 lg:grid-cols-3 gap-4">
          {STEPS.map((step, i) => (
            <StepCard key={step.title} step={step} status={stepStatuses[i]} index={i} cardRef={i === 0 ? step1Ref : undefined} />
          ))}
        </div>
      </div>

      {/* ── 3. Quick scan input ── */}
      <div ref={quickScanRef} className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-xs">
        <div className="flex items-center gap-1.5 mb-1">
          <Zap size={14} className="text-amber-500" />
          <span className="text-xs font-bold text-amber-600">Quick Scan</span>
        </div>
        <label htmlFor="dash-quick-scan-input" className="block text-xs font-semibold text-[var(--text-secondary)] mb-3">
          Or launch a quick scan right now:
        </label>
        <form onSubmit={handleQuickScan} className="flex flex-col sm:flex-row gap-3 items-stretch">
          <div className="relative flex-1">
            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none">
              <Crosshair size={18} className="text-indigo-400" />
            </div>
            <input
              ref={inputRef}
              id="dash-quick-scan-input"
              name="quickScanTarget"
              type="text"
              disabled={isLaunching}
              value={quickTarget}
              onChange={(e) => setQuickTarget(e.target.value)}
              placeholder="e.g. example.com, api.domain.com, or 192.168.1.1"
              className="w-full h-13 pl-11 pr-4 text-xs sm:text-sm font-mono font-medium bg-[var(--bg-elevated)] border border-[var(--border-default)] hover:border-indigo-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 rounded-xl text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:font-mono outline-none transition-all duration-200 ease-out shadow-2xs disabled:opacity-50"
            />
          </div>
          <button
            type="submit"
            disabled={!quickTarget.trim() || isLaunching}
            className="inline-flex items-center justify-center gap-2 h-13 px-6 text-xs sm:text-sm font-bold rounded-xl bg-indigo-600 hover:bg-indigo-700 hover:scale-[1.02] hover:shadow-lg hover:shadow-indigo-500/30 text-white disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 transition-all duration-200 ease-out cursor-pointer whitespace-nowrap shadow-md shadow-indigo-500/25 flex-shrink-0"
          >
            {isLaunching ? (
              <>
                <span className="w-4 h-4 rounded-full border-2 border-transparent border-t-white animate-spin" />
                <span>Launching Scan...</span>
              </>
            ) : (
              <>
                <Rocket size={17} />
                <span>Launch Assessment</span>
              </>
            )}
          </button>
        </form>
        <div className="flex items-center gap-1.5 mt-2.5 text-[11px] text-[var(--text-muted)] font-medium">
          <Zap size={13} className="text-amber-400 shrink-0" />
          <span><strong>Quick Check Profile:</strong> Executes DNS reconnaissance, network port discovery and rapid vulnerability assessment.</span>
        </div>
      </div>

      {/* ── 4. What you can do ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {HINT_TILES.map((tile) => {
          const TileIcon = tile.icon;
          return (
            <div
              key={tile.title}
              className={`rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] p-4 hover:shadow-md transition-all duration-200 ease-out cursor-pointer ${tile.borderClasses}`}
            >
              <div className={`w-10 h-10 rounded-full flex items-center justify-center mb-2.5 ${tile.iconBg} ${tile.iconColor}`}>
                <TileIcon size={18} />
              </div>
              <h4 className="text-sm font-bold text-[var(--text-primary)] m-0">{tile.title}</h4>
              <p className="text-xs text-[var(--text-muted)] mt-1 m-0">{tile.desc}</p>
            </div>
          );
        })}
      </div>

      {/* ── 5. Tips ── */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 shadow-xs">
        <div className="flex items-center gap-2 mb-2.5">
          <Lightbulb size={14} className="text-amber-400" />
          <h3 className="text-xs font-bold text-[var(--text-primary)] m-0">Tips</h3>
        </div>
        <div className="flex flex-col sm:flex-row gap-1.5">
          {TIPS.map((tip) => {
            const TipIcon = tip.icon;
            return (
              <div
                key={tip.text}
                className="flex-1 flex items-center gap-2 p-2 rounded-lg hover:bg-[var(--bg-hover)] transition-colors duration-150 ease-out"
              >
                <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${tip.color}`}>
                  <TipIcon size={12} />
                </div>
                <span className="text-xs text-[var(--text-secondary)] leading-snug">{tip.text}</span>
              </div>
            );
          })}
        </div>
      </div>

      {showCreateOrg && (
        <CreateOrgModal
          onClose={() => setShowCreateOrg(false)}
          onCreated={async (newOrgId) => {
            setShowCreateOrg(false);
            await switchOrg(newOrgId);
          }}
        />
      )}

      {tourActive && typeof document !== 'undefined' && createPortal(
        <>
          <div className="fixed inset-0 bg-black/50 z-[200]" />
          {spotlightRect && (
            <div
              className="fixed z-[200] pointer-events-none transition-all duration-200 ease-out"
              style={{
                top: spotlightRect.top - 6,
                left: spotlightRect.left - 6,
                width: spotlightRect.width + 12,
                height: spotlightRect.height + 12,
                borderRadius: 12,
                boxShadow: '0 0 0 9999px rgba(0,0,0,0.55)',
              }}
            />
          )}
          {tooltipPos && (
            <div
              className={`fixed z-[201] w-72 bg-white rounded-2xl shadow-2xl p-5 transition-all duration-200 ease-out ${tooltipVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1'}`}
              style={{ top: tooltipPos.top, left: tooltipPos.left }}
            >
              <p className="text-[11px] font-semibold text-gray-400 m-0 mb-1">
                {currentStep + 1} of {tourSteps.length}
              </p>
              <h4 className="font-bold text-base text-gray-900 m-0">{tourSteps[currentStep].title}</h4>
              <p className="text-sm text-gray-600 mt-1 m-0">{tourSteps[currentStep].body}</p>
              <div className="flex items-center justify-between mt-4">
                <button
                  type="button"
                  onClick={finishTour}
                  className="text-xs font-semibold text-gray-400 hover:text-gray-600 transition-colors duration-150 ease-out cursor-pointer"
                >
                  Skip tour
                </button>
                <button
                  type="button"
                  onClick={nextStep}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 transition-colors duration-150 ease-out cursor-pointer"
                >
                  {currentStep === tourSteps.length - 1 ? 'Done ✓' : 'Next →'}
                </button>
              </div>
            </div>
          )}
        </>,
        document.body,
      )}
    </div>
  );
}
