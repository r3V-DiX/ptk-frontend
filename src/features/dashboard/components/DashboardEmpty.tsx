'use client';

/**
 * src/features/dashboard/components/DashboardEmpty.tsx
 *
 * First-run guided onboarding for fresh organizations & workspaces.
 */

import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { ptkClient } from '@/lib/api/client';
import { useToast } from '@/contexts/toast-context';
import { extractApiError } from '@/lib/utils/api-error';
import { useAuth } from '@/contexts/auth-context';
import { useOrgs } from '@/features/orgs/hooks/useOrgs';
import { usePersonalContext } from '@/features/auth/hooks/usePersonalContext';
import { CreateOrgModal } from '@/components/shell/CreateOrgModal';
import { timeAgo } from '@/lib/utils/time';

export interface DashboardEmptyProps {
  fullName: string;
  totalTargets?: number;
  totalScans?: number;
  criticalFindings?: number;
  securityScore?: number;
}

// ── Animation / pseudo-element styles that can't be expressed in Tailwind ──
const STYLES = `
  .de-rise{opacity:0;transform:translateY(10px);animation:de-rise .5s cubic-bezier(.16,1,.3,1) forwards}
  @keyframes de-rise{to{opacity:1;transform:translateY(0)}}
  .de-live-dot{position:relative}
  .de-live-dot::after{content:"";position:absolute;inset:-4px;border-radius:50%;border:1.5px solid #16A34A;animation:de-ring 2s cubic-bezier(.16,1,.3,1) infinite}
  @keyframes de-ring{0%{transform:scale(.5);opacity:.8}100%{transform:scale(1.6);opacity:0}}
  .de-pp-line{position:relative;overflow:hidden}
  .de-pp-line::after{content:"";position:absolute;inset:0;width:50%;background:linear-gradient(90deg,transparent,#4F46E5,transparent);animation:de-ppFlow 2.6s linear infinite}
  @keyframes de-ppFlow{0%{transform:translateX(-100%)}100%{transform:translateX(200%)}}
  .de-check{position:relative;overflow:hidden;transition:transform .2s cubic-bezier(.16,1,.3,1),box-shadow .2s ease,border-color .2s ease}
  .de-check::before{content:"";position:absolute;top:0;left:0;right:0;height:3px;transform:scaleX(0);transform-origin:left;transition:transform .3s cubic-bezier(.16,1,.3,1)}
  .de-check:hover::before{transform:scaleX(1)}
  .de-check:hover{transform:translateY(-4px);box-shadow:0 14px 30px rgba(16,18,43,.09)}
  .de-indigo::before{background:linear-gradient(90deg,#5B5FEF,#7C3AED)}
  .de-indigo:hover{border-color:rgba(91,95,239,.3)!important}
  .de-violet::before{background:linear-gradient(90deg,#8B5CF6,#A855F7)}
  .de-violet:hover{border-color:rgba(139,92,246,.3)!important}
  .de-teal::before{background:linear-gradient(90deg,#16A34A,#14B8A6)}
  .de-teal:hover{border-color:rgba(22,163,74,.3)!important}
  .de-marker{transition:transform .25s cubic-bezier(.16,1,.3,1)}
  .de-check:hover .de-marker{transform:scale(1.08) rotate(-4deg)}
  .de-act svg{transition:transform .2s cubic-bezier(.16,1,.3,1)}
  .de-act:hover svg{transform:translateX(3px)}
  .de-act:hover{filter:brightness(1.06);transform:translateY(-1px);box-shadow:0 6px 18px rgba(79,70,229,.36)}
  .de-sb-wrap{position:relative;border-radius:15px;padding:1.5px;background:linear-gradient(135deg,rgba(91,95,239,.35),rgba(124,58,237,.35));transition:transform .22s cubic-bezier(.16,1,.3,1),box-shadow .22s ease,background .22s ease}
  .de-sb-wrap:hover{transform:translateY(-3px);background:linear-gradient(135deg,#5B5FEF,#7C3AED);box-shadow:0 14px 34px rgba(79,70,229,.24)}
  .de-sb-wrap:focus-within{background:linear-gradient(135deg,#5B5FEF,#7C3AED);box-shadow:0 0 0 4px rgba(91,95,239,.16),0 14px 34px rgba(79,70,229,.2)}
  .de-sb{position:relative;overflow:hidden}
  .de-sb::after{content:"";position:absolute;top:0;bottom:0;left:-30%;width:30%;background:linear-gradient(90deg,transparent,rgba(91,95,239,.1),transparent);animation:de-sweep 4s ease-in-out infinite;pointer-events:none}
  @keyframes de-sweep{0%{left:-30%}55%,100%{left:120%}}
  .de-sb-ic{animation:de-pulse 2.4s ease-in-out infinite;transition:transform .2s cubic-bezier(.16,1,.3,1)}
  .de-sb-wrap:hover .de-sb-ic,.de-sb-wrap:focus-within .de-sb-ic{transform:scale(1.15) rotate(-6deg);animation-play-state:paused}
  @keyframes de-pulse{0%,100%{opacity:1}50%{opacity:.55}}
  .de-sb-btn{transition:filter .14s ease,transform .14s cubic-bezier(.16,1,.3,1),box-shadow .14s ease}
  .de-sb-btn:hover{filter:brightness(1.08);transform:translateY(-1px);box-shadow:0 6px 20px rgba(139,92,246,.45)}
  .de-btn-p{background:#4F46E5;color:#fff;box-shadow:0 4px 12px rgba(79,70,229,.24);transition:background .14s ease,transform .14s,box-shadow .14s}
  .de-btn-p:hover{background:#3730C4;transform:translateY(-1px);box-shadow:0 6px 16px rgba(79,70,229,.3)}
  .de-btn-o{background:#fff;color:#30323F;border:1px solid #E9E9EF;transition:border-color .14s ease}
  .de-btn-o:hover{border-color:#A6A8B5}
  @media(prefers-reduced-motion:reduce){
    .de-rise,.de-live-dot::after,.de-pp-line::after,.de-sb::after,.de-sb-ic{animation-duration:.001ms!important}
  }
`;

type StepStatus = 'active' | 'complete' | 'future';

function getStepStatuses(totalTargets: number, totalScans: number): [StepStatus, StepStatus, StepStatus] {
  if (totalScans > 0) return ['complete', 'complete', 'active'];
  if (totalTargets > 0) return ['complete', 'active', 'future'];
  return ['active', 'future', 'future'];
}

// ── Icons (inline SVG helpers) ──────────────────────────────────────────────
function IconTarget({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" aria-hidden>
      <circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>
    </svg>
  );
}
function IconScan({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" aria-hidden>
      <circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>
    </svg>
  );
}
function IconShield({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" aria-hidden>
      <path d="M12 2 2 7v6c0 5 4 8 10 9 6-1 10-4 10-9V7l-10-5Z"/><path d="m9 12 2 2 4-4"/>
    </svg>
  );
}
function IconArrow() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
      <path d="M5 12h14M13 6l6 6-6 6"/>
    </svg>
  );
}
function IconCheck({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" aria-hidden>
      <path d="m3 13 5 5L21 6"/>
    </svg>
  );
}
function IconLightbulb({ size = 13 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
      <path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2.3h6c0-1.1.4-1.8 1-2.3A7 7 0 0 0 12 2Z"/>
    </svg>
  );
}
function IconZap({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" aria-hidden>
      <path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z"/>
    </svg>
  );
}
function IconRocket({ size = 13 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
      <path d="M4.5 16.5 3 21l4.5-1.5M15 3c3 0 6 3 6 6-3 0-6-3-6-6Zm0 0c-3 3-5 6-6 10l6-6c4-1 7-3 10-6-3 0-6 2-10 6Z"/>
    </svg>
  );
}
function IconTrend({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
      <path d="m3 17 6-6 4 4 8-8"/>
    </svg>
  );
}
function IconBarChart({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
      <path d="M3 20h18M6 20V10M12 20V4M18 20v-7"/>
    </svg>
  );
}
function IconFile({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
      <path d="M14 2v6h6"/>
    </svg>
  );
}
function IconClock({ size = 13 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
      <circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>
    </svg>
  );
}
function IconCompass({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" aria-hidden>
      <circle cx="12" cy="12" r="10"/><path d="m16.24 7.76-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12z"/>
    </svg>
  );
}

// ── Step card ───────────────────────────────────────────────────────────────
interface StepCardProps {
  index: number;
  title: string;
  description: string;
  ctaLabel: string;
  href: string;
  status: StepStatus;
  accentClass: string;
  markerContent: React.ReactNode;
  tagLabel: string;
  tagStyle: React.CSSProperties;
  cardRef?: React.Ref<HTMLAnchorElement>;
  animDelay: string;
}

function StepCard({
  index, title, description, ctaLabel, href, status,
  accentClass, markerContent, tagLabel, tagStyle,
  cardRef, animDelay,
}: StepCardProps) {
  return (
    <Link
      ref={cardRef}
      href={href}
      className={`de-check ${accentClass} flex flex-col items-start bg-white border border-[#E9E9EF] rounded-[14px] p-[22px_22px_20px] no-underline de-rise`}
      style={{ animationDelay: animDelay }}
      aria-label={`${title} — ${description}`}
    >
      {/* Marker icon */}
      <div className="de-marker w-[42px] h-[42px] rounded-xl flex items-center justify-center mb-4">
        {markerContent}
      </div>

      {/* Title row + tag */}
      <div className="flex items-center gap-2 flex-wrap mb-1.5">
        <span className="text-[15px] font-bold text-[#0E1016]">{title}</span>
        <span
          className="text-[10px] font-bold tracking-[0.04em] uppercase px-[7px] py-[2px] rounded"
          style={tagStyle}
        >
          {status === 'complete' ? '✓ Done' : tagLabel}
        </span>
      </div>

      {/* Step number */}
      <span className="sr-only">Step {index + 1}</span>

      {/* Description */}
      <p className="text-[13px] text-[#6B6E7E] leading-relaxed mb-4 m-0">{description}</p>

      {/* CTA */}
      <button
        type="button"
        className="de-act w-full flex items-center justify-center gap-1.5 text-[13px] font-bold px-4 py-2.5 rounded-[9px] border-none text-white cursor-pointer"
        style={{ background: 'linear-gradient(135deg,#4F46E5,#7C3AED)', boxShadow: '0 4px 14px rgba(79,70,229,.28)' }}
        aria-label={ctaLabel}
        tabIndex={-1} // parent Link handles keyboard
      >
        {ctaLabel}
        <IconArrow />
      </button>
    </Link>
  );
}

// ── ETA ring with JS-driven animation ───────────────────────────────────────
function EtaRing({ stepsLeft }: { stepsLeft: number }) {
  const circleRef = useRef<SVGCircleElement>(null);
  const circumference = 232.5;

  // More steps remaining → less of the circle filled (ring shows "progress to go")
  const filledFraction = stepsLeft === 0 ? 0.95 : stepsLeft === 1 ? 0.77 : stepsLeft === 2 ? 0.5 : 0.23;
  const targetOffset = circumference * (1 - filledFraction);

  useEffect(() => {
    const el = circleRef.current;
    if (!el) return;
    el.style.strokeDashoffset = String(circumference);
    const raf = requestAnimationFrame(() => {
      el.style.transition = 'stroke-dashoffset 1.4s cubic-bezier(.16,1,.3,1) .5s';
      el.style.strokeDashoffset = String(targetOffset);
    });
    return () => cancelAnimationFrame(raf);
  }, [targetOffset]);

  const etaText = stepsLeft === 0 ? 'Done!' : stepsLeft === 1 ? '~2 min' : stepsLeft === 2 ? '~4 min' : '~5 min';
  const stepsText = stepsLeft === 1 ? '1 step to go' : `${stepsLeft} steps to go`;

  return (
    <div className="shrink-0 w-[156px] flex flex-col items-center text-center pl-9 border-l border-[#E9E9EF]">
      <div className="relative w-[88px] h-[88px] mb-2.5" style={{ transform: 'rotate(-90deg)' }}>
        <svg width="88" height="88" viewBox="0 0 88 88" aria-hidden>
          <circle cx="44" cy="44" r="37" fill="none" stroke="#EEEEF5" strokeWidth="7"/>
          <circle
            ref={circleRef}
            cx="44" cy="44" r="37" fill="none"
            stroke="url(#deEtaGrad)" strokeWidth="7" strokeLinecap="round"
            style={{ strokeDasharray: circumference, strokeDashoffset: circumference }}
          />
          <defs>
            <linearGradient id="deEtaGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#5B5FEF"/>
              <stop offset="100%" stopColor="#7C3AED"/>
            </linearGradient>
          </defs>
        </svg>
        <div className="absolute inset-0 flex items-center justify-center" style={{ transform: 'rotate(90deg)' }}>
          <IconClock size={20} />
        </div>
      </div>
      <div className="text-[11px] font-bold text-[#A6A8B5] uppercase tracking-[0.05em]">First Scan</div>
      <div className="text-[19px] font-extrabold text-[#0E1016] mt-0.5">{etaText}</div>
      <div className="text-[11.5px] font-semibold text-[#3730C4] mt-0.5">{stepsText}</div>
    </div>
  );
}

// ── Main component ───────────────────────────────────────────────────────────
export function DashboardEmpty({
  fullName,
  totalTargets = 0,
  totalScans = 0,
  criticalFindings = 0,
  securityScore = 0,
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

  // ── Tour ──────────────────────────────────────────────────────────────────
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
    } catch { /* ignore storage errors */ }
    setTourActive(false);
  }, []);

  const startTour = useCallback(() => {
    setCurrentStep(0);
    setTourActive(true);
  }, []);

  const nextStep = useCallback(() => {
    setCurrentStep((s) => {
      if (s >= tourSteps.length - 1) { finishTour(); return s; }
      return s + 1;
    });
  }, [tourSteps.length, finishTour]);

  // Auto-start on first visit
  useEffect(() => {
    let seen: string | null = null;
    try {
      if (typeof localStorage !== 'undefined') seen = localStorage.getItem('ptk_tour_seen');
    } catch { /* ignore */ }
    if (seen) return;
    const t = setTimeout(() => { setCurrentStep(0); setTourActive(true); }, 800);
    return () => clearTimeout(t);
  }, []);

  // Highlight tour target
  useEffect(() => {
    if (!tourActive) return;
    const target = tourSteps[currentStep]?.getTarget();
    if (!target) return;
    target.classList.add('ring-2', 'ring-indigo-400', 'ring-offset-2', 'rounded-xl');
    return () => target.classList.remove('ring-2', 'ring-indigo-400', 'ring-offset-2', 'rounded-xl');
  }, [tourActive, currentStep, tourSteps]);

  // Compute spotlight + tooltip position
  useEffect(() => {
    if (!tourActive) { setSpotlightRect(null); setTooltipPos(null); return; }
    const tooltipW = 288; const tooltipH = 170; const margin = 12;
    const update = () => {
      const target = tourSteps[currentStep]?.getTarget();
      if (!target) return;
      const rect = target.getBoundingClientRect();
      setSpotlightRect(rect);
      const pos = tourSteps[currentStep].position;
      let top: number; let left: number;
      if (pos === 'below') { top = rect.bottom + margin; left = rect.left + rect.width / 2 - tooltipW / 2; }
      else if (pos === 'above') { top = rect.top - tooltipH - margin; left = rect.left + rect.width / 2 - tooltipW / 2; }
      else { top = rect.top + rect.height / 2 - tooltipH / 2; left = rect.right + margin; }
      left = Math.min(Math.max(left, margin), window.innerWidth - tooltipW - margin);
      top = Math.min(Math.max(top, margin), window.innerHeight - tooltipH - margin);
      setTooltipPos({ top, left });
    };
    setTooltipVisible(false);
    const raf = requestAnimationFrame(() => { update(); requestAnimationFrame(() => setTooltipVisible(true)); });
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', update); window.removeEventListener('scroll', update, true); };
  }, [tourActive, currentStep, tourSteps]);

  // Esc closes tour
  useEffect(() => {
    if (!tourActive) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') finishTour(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tourActive, finishTour]);

  // ── Derived state ─────────────────────────────────────────────────────────
  const orgName = activeOrg?.name ?? 'Personal Workspace';
  const orgLabel = isPersonalContext ? 'Personal Workspace' : orgName;
  const orgCreatedAt = activeOrg?.created_at;

  const stepStatuses = getStepStatuses(totalTargets, totalScans);
  const stepsComplete = stepStatuses.filter((s) => s === 'complete').length;
  const stepsLeft = 3 - stepsComplete;

  // ── Quick scan ────────────────────────────────────────────────────────────
  const handleQuickScan = async (e: React.FormEvent) => {
    e.preventDefault();
    const t = quickTarget.trim();
    if (!t) return;
    setIsLaunching(true);
    try {
      const res = await ptkClient.post('/api/v2/scans', { target: t, preset: 'quick' });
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

  // ── Step card definitions ─────────────────────────────────────────────────
  const STEP_DEFS = [
    {
      title: 'Add a target',
      description: 'Define the domains, IPs, or hosts you want to assess.',
      ctaLabel: 'Add Target',
      href: '/dashboard/targets/new',
      accentClass: 'de-indigo',
      markerContent: (
        <div className="de-marker w-[42px] h-[42px] rounded-xl flex items-center justify-center text-white" style={{ background: 'linear-gradient(135deg,#4F46E5,#7C3AED)', boxShadow: '0 6px 16px rgba(79,70,229,.28)' }}>
          <IconTarget size={17} />
        </div>
      ),
      activeTag: 'Start here',
      futureTag: 'Step 1',
      activeTagStyle: { background: '#EEEDFD', color: '#3730C4' } as React.CSSProperties,
      futureTagStyle: { background: '#EEEDFD', color: '#3730C4', opacity: 0.6 } as React.CSSProperties,
      completeTagStyle: { background: '#EAFBF0', color: '#16A34A' } as React.CSSProperties,
    },
    {
      title: 'Launch a scan',
      description: 'Run a quick reconnaissance or a deep vulnerability assessment.',
      ctaLabel: 'New Scan',
      href: '/dashboard/scans/new',
      accentClass: 'de-violet',
      markerContent: (
        <div className="de-marker w-[42px] h-[42px] rounded-xl flex items-center justify-center" style={{ background: '#FFFFFF', color: '#8B5CF6', border: '1.5px solid #D8CDF5' }}>
          <IconScan size={17} />
        </div>
      ),
      activeTag: 'Next up',
      futureTag: 'Anytime',
      activeTagStyle: { background: '#EEEDFD', color: '#3730C4' } as React.CSSProperties,
      futureTagStyle: { background: '#FFFFFF', color: '#7C3AED', border: '1px solid #D8CDF5' } as React.CSSProperties,
      completeTagStyle: { background: '#EAFBF0', color: '#16A34A' } as React.CSSProperties,
    },
    {
      title: 'Review findings',
      description: 'Triage CVEs, CVSS scores, and plan your remediation steps.',
      ctaLabel: 'View Findings',
      href: '/dashboard/findings',
      accentClass: 'de-teal',
      markerContent: (
        <div className="de-marker w-[42px] h-[42px] rounded-xl flex items-center justify-center" style={{ background: '#EAFBF0', color: '#16A34A', border: '1.5px solid #D2F2DF' }}>
          <IconShield size={17} />
        </div>
      ),
      activeTag: 'Review now',
      futureTag: 'After a scan',
      activeTagStyle: { background: '#EEEDFD', color: '#3730C4' } as React.CSSProperties,
      futureTagStyle: { background: '#EAFBF0', color: '#16A34A' } as React.CSSProperties,
      completeTagStyle: { background: '#EAFBF0', color: '#16A34A' } as React.CSSProperties,
    },
  ];

  const getTagStyle = (idx: number, status: StepStatus) => {
    const def = STEP_DEFS[idx];
    if (status === 'complete') return def.completeTagStyle;
    if (status === 'active') return def.activeTagStyle;
    return def.futureTagStyle;
  };

  const getTagLabel = (idx: number, status: StepStatus) => {
    if (status === 'complete') return '✓ Done';
    if (status === 'active') return STEP_DEFS[idx].activeTag;
    return STEP_DEFS[idx].futureTag;
  };

  // ── Metric strip ──────────────────────────────────────────────────────────
  const metrics = [
    {
      label: 'Targets',
      value: totalTargets,
      sub: totalTargets === 0 ? 'Nothing scoped yet' : `${totalTargets} target${totalTargets === 1 ? '' : 's'} active`,
      iconBg: '#EEEDFD', iconColor: '#4F46E5',
      icon: <IconTarget size={12} />,
      dim: false,
    },
    {
      label: 'Scans Run',
      value: totalScans,
      sub: totalScans === 0 ? 'No scans completed' : `${totalScans} scan${totalScans === 1 ? '' : 's'} total`,
      iconBg: '#FFFFFF', iconColor: '#7C3AED', iconBorder: '#D8CDF5',
      icon: <IconScan size={12} />,
      dim: false,
    },
    {
      label: 'Critical Findings',
      value: criticalFindings,
      sub: criticalFindings === 0 ? 'All clear so far' : `${criticalFindings} need${criticalFindings === 1 ? 's' : ''} attention`,
      iconBg: '#FDECEC', iconColor: '#DC2626',
      icon: (
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
          <path d="M12 2 2 7v6c0 5 4 8 10 9 6-1 10-4 10-9V7l-10-5Z"/>
        </svg>
      ),
      dim: false,
    },
    {
      label: 'Security Score',
      value: securityScore > 0 ? securityScore : null,
      sub: securityScore > 0 ? 'Based on completed scans' : 'Available after first scan',
      iconBg: '#EAFBF0', iconColor: '#16A34A',
      icon: <IconTrend size={12} />,
      dim: securityScore === 0,
    },
  ];

  return (
    <div className="flex flex-col gap-5 w-full pb-8">
      <style>{STYLES}</style>

      {/* ── 1. Status line ── */}
      <div className="de-rise flex items-center gap-2.5" style={{ animationDelay: '0s' }}>
        {/* Org tag */}
        <div className="flex items-center gap-[7px] text-[12.5px] font-semibold text-[#30323F]">
          <span className="w-4 h-4 rounded flex items-center justify-center text-[9px] font-extrabold text-[#3730C4] bg-[#EEEDFD]">
            {(isPersonalContext ? 'P' : orgName.charAt(0)).toUpperCase()}
          </span>
          {orgLabel}
        </div>

        <span className="w-[3px] h-[3px] rounded-full bg-[#A6A8B5]" aria-hidden />

        {/* Live indicator */}
        <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[#16A34A]">
          <span className="de-live-dot w-1.5 h-1.5 rounded-full bg-[#16A34A]" aria-hidden />
          Live
        </div>

        {/* Personal context — create org CTA */}
        {isPersonalContext && (
          <>
            <span className="w-[3px] h-[3px] rounded-full bg-[#A6A8B5]" aria-hidden />
            <button
              type="button"
              onClick={() => setShowCreateOrg(true)}
              className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#6B6E7E] hover:text-[#4F46E5] transition-colors duration-150 cursor-pointer bg-transparent border-none p-0"
            >
              <Plus size={12} />
              Create Organization
            </button>
          </>
        )}

        {/* Workspace created date */}
        <div className="flex items-center gap-1.5 ml-auto text-[12px] text-[#A6A8B5] font-medium">
          <IconClock size={13} />
          {orgCreatedAt ? `Workspace created ${timeAgo(orgCreatedAt)}` : 'Workspace ready'}
        </div>
      </div>

      {/* ── 2. Command header ── */}
      <div
        ref={heroRef}
        className="de-rise relative grid grid-cols-1 lg:grid-cols-[auto_1fr_auto] items-center gap-11 rounded-[18px] border border-[#E9E9EF] p-9 overflow-hidden"
        style={{
          background: 'linear-gradient(135deg,#FBFBFF 0%,#FFFFFF 55%)',
          animationDelay: '.04s',
        }}
        aria-label="Welcome panel"
      >
        {/* Background glow */}
        <div className="absolute top-[-80px] left-[-60px] w-[360px] h-[280px] pointer-events-none" style={{ background: 'radial-gradient(ellipse at center,rgba(79,70,229,.08),transparent 70%)' }} aria-hidden />

        {/* Left: welcome + CTA buttons */}
        <div className="relative z-[1]">
          <h1 className="text-[32px] font-extrabold tracking-[-0.025em] leading-[1.2] m-0 mb-2">
            Welcome back{' '}
            <span style={{ color: '#4F46E5' }}>{fullName || 'there'}</span>
          </h1>
          <p className="text-[14.5px] text-[#6B6E7E] m-0 max-w-[480px] leading-[1.55]">
            Your workspace is live but empty. Add a target below to start mapping your attack surface most teams run their first scan in under five minutes.
          </p>
          <div className="flex gap-2.5 mt-[22px] flex-wrap">
            <button
              type="button"
              onClick={startTour}
              className="de-btn-o flex items-center gap-2 text-[13.5px] font-bold rounded-[9px] px-[18px] py-[11px] cursor-pointer"
            >
              <IconCompass size={14} />
              Take a tour
            </button>
            <Link
              href="/dashboard/targets/new"
              className="de-btn-p flex items-center gap-2 text-[13.5px] font-bold rounded-[9px] px-[18px] py-[11px] no-underline"
            >
              <IconTarget size={14} />
              Add Target
            </Link>
          </div>
        </div>

        {/* Center: pipeline preview — hidden on mobile */}
        <div className="relative z-[1] hidden lg:flex items-center justify-center gap-2.5 opacity-0" style={{ animation: 'de-rise .5s cubic-bezier(.16,1,.3,1) .5s forwards' }} aria-hidden>
          {/* Step 1 */}
          <div className="flex flex-col items-center gap-2">
            <div className="w-10 h-10 rounded-[11px] flex items-center justify-center bg-white border-[1.5px] border-[rgba(79,70,229,0.22)] text-[#4F46E5]">
              <IconTarget size={16} />
            </div>
            <span className="text-[11px] font-bold text-[#A6A8B5] uppercase tracking-[0.04em]">Target</span>
          </div>
          {/* Connector */}
          <div className="de-pp-line w-[34px] h-[0.5px] mt-[-24px] bg-[repeating-linear-gradient(90deg,#D8D8E8_0_5px,transparent_5px_9px)]" />
          {/* Step 2 */}
          <div className="flex flex-col items-center gap-2">
            <div className="w-10 h-10 rounded-[11px] flex items-center justify-center bg-white border-[1.5px] border-[rgba(139,92,246,0.22)] text-[#8B5CF6]">
              <IconScan size={16} />
            </div>
            <span className="text-[11px] font-bold text-[#A6A8B5] uppercase tracking-[0.04em]">Scan</span>
          </div>
          {/* Connector */}
          <div className="de-pp-line w-[34px] h-[0.5px] mt-[-24px] bg-[repeating-linear-gradient(90deg,#D8D8E8_0_5px,transparent_5px_9px)]" />
          {/* Step 3 */}
          <div className="flex flex-col items-center gap-2">
            <div className="w-10 h-10 rounded-[11px] flex items-center justify-center bg-white border-[1.5px] border-[rgba(22,163,74,0.22)] text-[#16A34A]">
              <IconShield size={16} />
            </div>
            <span className="text-[11px] font-bold text-[#A6A8B5] uppercase tracking-[0.04em]">Findings</span>
          </div>
        </div>

        {/* Right: ETA ring — hidden on mobile */}
        <div className="hidden lg:block">
          <EtaRing stepsLeft={stepsLeft} />
        </div>
      </div>

      {/* ── 3. Metric strip ── */}
      <div
        className="de-rise grid grid-cols-2 lg:grid-cols-4 bg-white rounded-[14px] border border-[#E9E9EF] overflow-hidden"
        style={{ animationDelay: '.08s' }}
        role="list"
        aria-label="Security overview metrics"
      >
        {metrics.map((m, i) => (
          <div
            key={m.label}
            className="px-6 py-5 border-r border-[#F0F0F4] last:border-r-0"
            role="listitem"
          >
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-[12px] font-semibold text-[#6B6E7E]">{m.label}</span>
              <div
                className="w-[22px] h-[22px] rounded-[6px] flex items-center justify-center"
                style={{ background: m.iconBg, color: m.iconColor, border: (m as { iconBorder?: string }).iconBorder ? `1.5px solid ${(m as { iconBorder?: string }).iconBorder}` : undefined }}
                aria-hidden
              >
                {m.icon}
              </div>
            </div>
            {m.dim ? (
              <div className="text-[15px] font-bold text-[#A6A8B5]" aria-label={`${m.label}: Not rated`}>Not rated</div>
            ) : (
              <div className="text-[26px] font-extrabold tracking-[-0.02em] text-[#0E1016] tabular-nums" aria-label={`${m.label}: ${m.value}`}>
                {m.value}
              </div>
            )}
            <div className="text-[11.5px] text-[#A6A8B5] mt-[3px] font-medium">{m.sub}</div>
          </div>
        ))}
      </div>

      {/* ── 4. Section title ── */}
      <div className="de-rise flex items-center gap-2 text-[14px] font-bold text-[#30323F]" style={{ animationDelay: '.12s' }}>
        <IconCheck size={15} />
        Everything you can do right now
      </div>

      {/* ── 5. Step cards ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {STEP_DEFS.map((def, i) => {
          const status = stepStatuses[i];
          const animDelays = ['.16s', '.22s', '.28s'];
          return (
            <StepCard
              key={def.title}
              index={i}
              title={def.title}
              description={def.description}
              ctaLabel={def.ctaLabel}
              href={def.href}
              status={status}
              accentClass={def.accentClass}
              markerContent={def.markerContent}
              tagLabel={getTagLabel(i, status)}
              tagStyle={getTagStyle(i, status)}
              cardRef={i === 0 ? step1Ref : undefined}
              animDelay={animDelays[i]}
            />
          );
        })}
      </div>

      {/* ── 6. Quick scan bar ── */}
      <div ref={quickScanRef} className="de-sb-wrap de-rise" style={{ animationDelay: '.34s' }}>
        <form onSubmit={handleQuickScan} className="de-sb flex items-center gap-3 bg-white rounded-[14px] px-[18px] py-[6px]">
          <span className="de-sb-ic text-[#D97706] shrink-0 relative z-[2]" aria-hidden>
            <IconZap size={16} />
          </span>
          <span className="text-[#A6A8B5] font-mono text-[13.5px] shrink-0 relative z-[2]" aria-hidden>
            quick-scan ›
          </span>
          <input
            ref={inputRef}
            id="dash-quick-scan-input"
            name="quickScanTarget"
            type="text"
            disabled={isLaunching}
            value={quickTarget}
            onChange={(e) => setQuickTarget(e.target.value)}
            placeholder="example.com, api.domain.com, or 192.168.1.1"
            className="flex-1 bg-transparent border-none outline-none font-mono text-[13.5px] text-[#0E1016] py-3 relative z-[2] placeholder:text-[#A6A8B5] disabled:opacity-50"
            aria-label="Quick scan target"
          />
          <button
            type="submit"
            disabled={!quickTarget.trim() || isLaunching}
            className="de-sb-btn shrink-0 relative z-[2] flex items-center gap-2 text-[13px] font-bold text-white rounded-[10px] px-[18px] py-[11px] border-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            style={{ background: 'linear-gradient(135deg,#6366F1,#8B5CF6)', boxShadow: '0 4px 16px rgba(139,92,246,.35)' }}
          >
            {isLaunching ? (
              <>
                <span className="w-3.5 h-3.5 rounded-full border-2 border-transparent border-t-white animate-spin" aria-hidden />
                Launching…
              </>
            ) : (
              <>
                <IconRocket size={13} />
                Launch Assessment
              </>
            )}
          </button>
        </form>
      </div>

      {/* ── 7. Footer grid: capabilities + tips ── */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-5">
        {/* Capabilities */}
        <div className="de-rise bg-white border border-[#E9E9EF] rounded-[14px] p-[22px_24px]" style={{ animationDelay: '.40s' }}>
          <div className="text-[12.5px] font-bold text-[#6B6E7E] uppercase tracking-[0.05em] mb-4">What you can do here</div>
          <div className="flex flex-col gap-0.5">
            {[
              { icon: <IconScan size={15} />, bg: '#EEEDFD', color: '#4F46E5', name: 'Scan any target', sub: 'Domains, IPs, CIDR ranges, and APIs' },
              { icon: <IconBarChart size={15} />, bg: '#FFFFFF', color: '#7C3AED', border: '#D8CDF5', name: 'Track vulnerabilities', sub: 'CVEs, CVSS scores, and severity trends over time' },
              { icon: <IconFile size={15} />, bg: '#EAFBF0', color: '#16A34A', name: 'Export reports', sub: 'Polished PDF and CSV exports for compliance teams' },
            ].map((cap) => (
              <div key={cap.name} className="flex items-center gap-3 py-2.5 border-b border-[#F0F0F4] last:border-b-0">
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                  style={{ background: cap.bg, color: cap.color, border: cap.border ? `1.5px solid ${cap.border}` : undefined }}
                  aria-hidden
                >
                  {cap.icon}
                </div>
                <div>
                  <div className="text-[13.5px] font-bold text-[#0E1016]">{cap.name}</div>
                  <div className="text-[12px] text-[#A6A8B5]">{cap.sub}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Tips */}
        <div className="de-rise bg-white border border-[#E9E9EF] rounded-[14px] p-[22px_24px] flex flex-col" style={{ animationDelay: '.46s', boxShadow: '0 1px 2px rgba(16,18,43,.03),0 8px 20px rgba(16,18,43,.04)' }}>
          <div className="flex items-center gap-2 text-[12.5px] font-bold text-[#3730C4] uppercase tracking-[0.05em] mb-4">
            <IconLightbulb size={13} />
            Quick Tips
          </div>
          {[
            'Add a target to start mapping your attack surface.',
            'Launch a scan to uncover vulnerabilities fast.',
            'Review findings and triage by severity.',
          ].map((tip, i) => (
            <div key={i} className="flex items-start gap-2.5 py-2 text-[13px] text-[#30323F] leading-relaxed border-b border-[#F0F0F4] last:border-b-0">
              <span
                className="shrink-0 w-[18px] h-[18px] rounded-full flex items-center justify-center text-[11px] font-extrabold text-white mt-[1px]"
                style={{ background: 'linear-gradient(135deg,#4F46E5,#7C3AED)' }}
                aria-hidden
              >
                {i + 1}
              </span>
              {tip}
            </div>
          ))}
        </div>
      </div>

      {/* ── Create org modal ── */}
      {showCreateOrg && (
        <CreateOrgModal
          onClose={() => setShowCreateOrg(false)}
          onCreated={async (newOrgId) => {
            setShowCreateOrg(false);
            await switchOrg(newOrgId);
          }}
        />
      )}

      {/* ── Tour overlay ── */}
      {tourActive && typeof document !== 'undefined' && createPortal(
        <>
          <div className="fixed inset-0 bg-black/50 z-[200]" aria-hidden />
          {spotlightRect && (
            <div
              className="fixed z-[200] pointer-events-none"
              style={{
                top: spotlightRect.top - 6, left: spotlightRect.left - 6,
                width: spotlightRect.width + 12, height: spotlightRect.height + 12,
                borderRadius: 12, boxShadow: '0 0 0 9999px rgba(0,0,0,.55)',
              }}
              aria-hidden
            />
          )}
          {tooltipPos && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`Tour step ${currentStep + 1}: ${tourSteps[currentStep].title}`}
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
                  className="text-xs font-semibold text-gray-400 hover:text-gray-600 transition-colors cursor-pointer bg-transparent border-none p-0"
                >
                  Skip tour
                </button>
                <button
                  type="button"
                  onClick={nextStep}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 transition-colors cursor-pointer border-none"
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
