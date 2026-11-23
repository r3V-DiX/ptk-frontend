// Path: src/components/new-scan/components/ReviewPanel.tsx
// Authoritative Pentoolkit V2 Review & Launch Step matching Reference Design with Strict Theme & Icon Consistency

'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  Target,
  Zap,
  Layers,
  SlidersHorizontal,
  Rocket,
  Check,
  Pencil,
  Info,
  Wifi,
  Lock,
  Mail,
  Globe,
  Flame,
  Bug,
  Search,
  Code2,
  Server,
  Terminal,
  Cloud,
  Box,
  Sparkles,
  Wrench,
  Clock,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  X,
  FileCheck,
  ShieldAlert,
} from 'lucide-react';
import type { ScanMode } from './ModeSwitcher';
import { cn } from '@/lib/cn';
import {
  isOwnershipVerificationError,
  getBillingRecoveryAction,
  isTargetNotRegisteredError,
} from '@/lib/utils/api-error';
import { describeLocal } from '@/components/scheduled-scans/CronPreview';
import '../target-scope.css';

export interface ReviewPanelProps {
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
  // Enhanced props for Step 3 interactions & state
  loading?: boolean;
  isQuotaExceeded?: boolean;
  isDailyExceeded?: boolean;
  isMonthlyExceeded?: boolean;
  dailyQuota?: { used: number; limit: number | null; remaining: number | null; unlimited?: boolean } | null;
  monthlyQuota?: { used: number; limit: number | null; remaining: number | null; unlimited?: boolean } | null;
  onLaunch?: () => void;
  onUpgradePlan?: () => void;
}

const PRESET_DISPLAY_MAP: Record<
  string,
  {
    name: string;
    tagline: string;
    timeEstimate: string;
    moduleCount: string;
    modules: string[];
  }
> = {
  quick: {
    name: 'Quick',
    tagline: 'Fast surface & perimeter assessment',
    timeEstimate: '~1 min',
    moduleCount: '6 capabilities',
    modules: [
      'Target Reachability',
      'Web Defense Headers',
      'WAF Detection',
      'CORS Security',
      'Email Anti-Spoofing',
      'DNS & CAA Defense',
    ],
  },
  ssl_cert: {
    name: 'SSL/TLS & Certificate',
    tagline: 'Deep cryptographic & certificate inspection',
    timeEstimate: '~15–30 sec',
    moduleCount: '5 capabilities',
    modules: [
      'TLS Handshake & ALPN',
      'X.509 Certificate Chain',
      'Protocol & Cipher Strength',
      'HSTS & Transport Security',
      'DNS CAA Verification',
    ],
  },
  vuln: {
    name: 'Standard',
    tagline: 'Balanced security assessment',
    timeEstimate: '~20 min each',
    moduleCount: '4 modules',
    modules: ['Vulnerability Scanner', 'Web Scanner', 'WordPress Scanner', 'WAF Detector'],
  },
  deep: {
    name: 'Deep',
    tagline: 'Comprehensive assessment',
    timeEstimate: '~45–60 min',
    moduleCount: '7 modules',
    modules: [
      'Port Scanner',
      'Vulnerability Scanner',
      'Web Scanner',
      'SSL/TLS Scanner',
      'Security Headers',
      'CORS Scanner',
      'WAF Detector',
    ],
  },
  email: {
    name: 'Email Security & Spoofing',
    tagline: 'Assess DMARC, SPF, DKIM, and email spoofing exposure.',
    timeEstimate: '~1 min',
    moduleCount: '2 tools',
    modules: ['Email Security', 'DNS Scanner'],
  },
  recon: {
    name: 'Reconnaissance',
    tagline: 'Discover subdomains, DNS records, and attack surface.',
    timeEstimate: '~8 min',
    moduleCount: '5 tools',
    modules: ['Subdomain Scanner', 'DNS Scanner', 'HTTP Prober', 'Security Headers', 'Subdomain Takeover'],
  },
  network: {
    name: 'Network & Port Recon',
    tagline: 'Enumerate ports, services, and network exposure.',
    timeEstimate: '~5 min',
    moduleCount: '2 tools',
    modules: ['Port Scanner', 'SSL/TLS Scanner'],
  },
  injection: {
    name: 'Web Injection Suite',
    tagline: 'Test common application injection weaknesses.',
    timeEstimate: '~15 min',
    moduleCount: '5 tools',
    modules: ['Parameter Discovery', 'SQL Injection Scanner', 'XSS Scanner', 'Command Injection Scanner', 'CORS Scanner'],
  },
  api: {
    name: 'API & Client Security Suite',
    tagline: 'Discover shadow APIs, exposed secrets, and CORS flaws.',
    timeEstimate: '~3 min',
    moduleCount: '5 tools',
    modules: ['HTTP Prober', 'JS & Shadow API Hunter', 'CORS Scanner', 'Security Headers', 'Parameter Discovery'],
  },
  recon_v2: {
    name: 'Recon (Beta · Native)',
    tagline: 'Experimental native-pipeline reconnaissance.',
    timeEstimate: '~2 min',
    moduleCount: '5 tools',
    modules: ['HTTP Prober', 'DNS Scanner', 'Subdomain Takeover', 'Security Headers', 'Subdomain Scanner'],
  },
  owasp: {
    name: 'OWASP Top 10 Audit',
    tagline: 'Comprehensive web application audit mapped to OWASP Top 10 categories.',
    timeEstimate: '~18 min',
    moduleCount: '10 tools',
    modules: [
      'HTTP Prober',
      'Tech Detector',
      'Security Headers',
      'CORS Scanner',
      'SSL/TLS Scanner',
      'Vulnerability Scanner',
      'XSS Scanner',
      'Web Scanner',
      'Parameter Discovery',
      'JS & Shadow API Hunter',
    ],
  },
  cloud: {
    name: 'Cloud & Container Audit',
    tagline: 'Security audit for container images and S3 storage buckets.',
    timeEstimate: '~3 min',
    moduleCount: '2 tools',
    modules: ['Container & Repo Scanner', 'S3 Bucket Scanner'],
  },
  container: {
    name: 'Container & Repo Scan',
    tagline: 'Assess repository and dependency security issues.',
    timeEstimate: '~3 min',
    moduleCount: '1 tool',
    modules: ['Container & Repo Scanner'],
  },
  adaptive: {
    name: 'Adaptive AI Assessment',
    tagline: 'Use AI-assisted routing to choose relevant scan paths.',
    timeEstimate: '~25 min',
    moduleCount: '3 phases',
    modules: ['AI Surface Recon', 'Intelligent Flaw Routing', 'Targeted Exploitation Check'],
  },
  custom: {
    name: 'Custom',
    tagline: 'Admin-selected tools',
    timeEstimate: 'Varies',
    moduleCount: 'Custom',
    modules: ['Custom Configured Tools'],
  },
};

const MODULE_CATALOG: Record<string, { icon: string; title: string; desc: string }> = {
  // Quick profile modules
  'Target Reachability': { icon: 'wifi', title: 'Target Reachability', desc: 'Confirms the domain responds' },
  'Web Defense Headers': { icon: 'shield', title: 'Web Defense Headers', desc: 'HSTS, CSP and frame rules' },
  'WAF Detection': { icon: 'waf', title: 'WAF Detection', desc: 'Finds a firewall in front of the site' },
  'CORS Security': { icon: 'lock', title: 'CORS Security', desc: 'Flags overly open cross-origin rules' },
  'Email Anti-Spoofing': { icon: 'mail', title: 'Email Anti-Spoofing', desc: 'SPF, DKIM and DMARC records' },
  'DNS & CAA Defense': { icon: 'globe', title: 'DNS & CAA Defense', desc: 'Certificate authority restrictions' },

  // SSL profile modules
  'TLS Handshake & ALPN': { icon: 'lock', title: 'TLS Handshake & ALPN', desc: 'Negotiates modern cipher suites' },
  'X.509 Certificate Chain': { icon: 'cert', title: 'X.509 Certificate Chain', desc: 'Validates trust chain and expiry' },
  'Protocol & Cipher Strength': { icon: 'sliders-h', title: 'Protocol & Cipher Strength', desc: 'Audits deprecated SSL/TLS protocols' },
  'HSTS & Transport Security': { icon: 'shield', title: 'HSTS & Transport Security', desc: 'Strict transport security rules' },
  'DNS CAA Verification': { icon: 'globe', title: 'DNS CAA Verification', desc: 'DNS CAA issuance restrictions' },

  // Standard (vuln) & Deep tools
  'Vulnerability Scanner': { icon: 'bug', title: 'Vulnerability Scanner', desc: 'Automated vulnerability & CVE detection' },
  'Web Scanner': { icon: 'search', title: 'Web Scanner', desc: 'Application crawling & flaw discovery' },
  'WordPress Scanner': { icon: 'code', title: 'WordPress Scanner', desc: 'WP core, plugin, and theme checks' },
  'WAF Detector': { icon: 'waf', title: 'WAF Detector', desc: 'Detects active web application firewalls' },
  'Port Scanner': { icon: 'server', title: 'Port Scanner', desc: 'Fast TCP port scanning & services' },
  'SSL/TLS Scanner': { icon: 'lock', title: 'SSL/TLS Scanner', desc: 'Cryptographic protocol & cert audit' },
  'Security Headers': { icon: 'shield', title: 'Security Headers', desc: 'Evaluates HTTP response headers' },
  'CORS Scanner': { icon: 'lock', title: 'CORS Scanner', desc: 'Cross-origin resource sharing audit' },

  // Email & Recon
  'Email Security': { icon: 'mail', title: 'Email Security', desc: 'Inspects SPF, DKIM, and DMARC records' },
  'DNS Scanner': { icon: 'globe', title: 'DNS Scanner', desc: 'Comprehensive DNS record enumeration' },
  'Subdomain Scanner': { icon: 'globe', title: 'Subdomain Scanner', desc: 'Discovers subdomains & attack surface' },
  'HTTP Prober': { icon: 'wifi', title: 'HTTP Prober', desc: 'Probes live web servers and endpoints' },
  'Subdomain Takeover': { icon: 'globe', title: 'Subdomain Takeover', desc: 'Checks dangling CNAME & DNS pointers' },

  // Injection & API & OWASP
  'Parameter Discovery': { icon: 'search', title: 'Parameter Discovery', desc: 'Discovers hidden HTTP parameters' },
  'SQL Injection Scanner': { icon: 'bug', title: 'SQL Injection Scanner', desc: 'Tests SQL injection vulnerabilities' },
  'XSS Scanner': { icon: 'code', title: 'XSS Scanner', desc: 'Tests reflected & stored XSS flaws' },
  'Command Injection Scanner': { icon: 'terminal', title: 'Command Injection Scanner', desc: 'Tests OS command execution flaws' },
  'JS & Shadow API Hunter': { icon: 'code', title: 'JS & Shadow API Hunter', desc: 'Uncovers hidden endpoints in scripts' },
  'Tech Detector': { icon: 'layers', title: 'Tech Detector', desc: 'Fingerprints backend stack & frameworks' },

  // Cloud & Container
  'Container & Repo Scanner': { icon: 'box', title: 'Container & Repo Scanner', desc: 'Scans repository and container images' },
  'S3 Bucket Scanner': { icon: 'cloud', title: 'S3 Bucket Scanner', desc: 'Detects public cloud storage buckets' },

  // Adaptive
  'AI Surface Recon': { icon: 'sparkles', title: 'AI Surface Recon', desc: 'Autonomous reconnaissance phase' },
  'Intelligent Flaw Routing': { icon: 'sliders-h', title: 'Intelligent Flaw Routing', desc: 'Adaptive heuristic attack selection' },
  'Targeted Exploitation Check': { icon: 'zap', title: 'Targeted Exploitation Check', desc: 'Targeted proof-of-concept verification' },
};

function renderModuleIcon(iconName: string) {
  const iconProps = {
    className: 'w-4 h-4 text-inherit shrink-0 block m-auto transition-transform duration-200',
    strokeWidth: 1.75,
  };
  switch (iconName) {
    case 'wifi':
      return <Wifi {...iconProps} />;
    case 'shield':
      return <ShieldCheck {...iconProps} />;
    case 'waf':
    case 'flame':
      return <ShieldAlert {...iconProps} />;
    case 'cert':
    case 'file-check':
      return <FileCheck {...iconProps} />;
    case 'lock':
      return <Lock {...iconProps} />;
    case 'mail':
      return <Mail {...iconProps} />;
    case 'dns':
    case 'globe':
      return <Globe {...iconProps} />;
    case 'bug':
      return <Bug {...iconProps} />;
    case 'search':
      return <Search {...iconProps} />;
    case 'code':
      return <Code2 {...iconProps} />;
    case 'server':
      return <Server {...iconProps} />;
    case 'terminal':
      return <Terminal {...iconProps} />;
    case 'cloud':
      return <Cloud {...iconProps} />;
    case 'box':
      return <Box {...iconProps} />;
    case 'sparkles':
      return <Sparkles {...iconProps} />;
    case 'sliders':
    case 'sliders-h':
      return <SlidersHorizontal {...iconProps} />;
    case 'zap':
      return <Zap {...iconProps} />;
    default:
      return <Layers {...iconProps} />;
  }
}

function getModuleInfo(moduleName: string): { icon: string; title: string; desc: string } {
  if (MODULE_CATALOG[moduleName]) return MODULE_CATALOG[moduleName];
  const lower = moduleName.toLowerCase();
  for (const [k, v] of Object.entries(MODULE_CATALOG)) {
    if (k.toLowerCase() === lower) return v;
  }
  if (lower.includes('port') || lower.includes('nmap') || lower.includes('network') || lower.includes('ping')) {
    return { icon: 'server', title: moduleName, desc: 'Network & port discovery tool' };
  }
  if (lower.includes('dns') || lower.includes('subdomain') || lower.includes('domain')) {
    return { icon: 'globe', title: moduleName, desc: 'DNS & domain enumeration tool' };
  }
  if (lower.includes('vuln') || lower.includes('cve') || lower.includes('sql') || lower.includes('xss') || lower.includes('exploit')) {
    return { icon: 'bug', title: moduleName, desc: 'Vulnerability testing module' };
  }
  if (lower.includes('ssl') || lower.includes('tls') || lower.includes('cert') || lower.includes('crypto')) {
    return { icon: 'lock', title: moduleName, desc: 'Cryptographic & certificate check' };
  }
  if (lower.includes('mail') || lower.includes('smtp') || lower.includes('dmarc')) {
    return { icon: 'mail', title: moduleName, desc: 'Mail security verification tool' };
  }
  if (lower.includes('http') || lower.includes('web') || lower.includes('header') || lower.includes('crawl')) {
    return { icon: 'search', title: moduleName, desc: 'Web application analysis tool' };
  }
  return { icon: 'layers', title: moduleName, desc: 'Automated assessment module' };
}

const oct = (s: string) => s.split('.').every((o) => +o <= 255);

export function getTargetKind(v: string): 'Domain' | 'IP' | 'CIDR' | 'URL' {
  const trimmed = v.trim();
  if (/^https?:\/\/[^\s/$.?#][^\s]*$/i.test(trimmed)) return 'URL';
  if (/^(\d{1,3}\.){3}\d{1,3}\/(\d|[12]\d|3[0-2])$/.test(trimmed) && oct(trimmed.split('/')[0]))
    return 'CIDR';
  if (/^(\d{1,3}\.){3}\d{1,3}$/.test(trimmed) && oct(trimmed)) return 'IP';
  if (/^(?!-)([a-z0-9-]{1,63}\.)+[a-z]{2,}$/i.test(trimmed)) return 'Domain';
  return 'Domain';
}

function computeNextRuns(cron: string, count = 3): string[] {
  if (!cron || !cron.trim()) return [];
  const parts = cron.trim().split(/\s+/);
  if (parts.length !== 5) return [];

  const [minPart, hourPart, domPart, , dowPart] = parts;
  const targetMin = minPart === '*' ? null : parseInt(minPart, 10);
  const targetHour = hourPart === '*' ? null : parseInt(hourPart, 10);
  const targetDom = domPart === '*' ? null : parseInt(domPart, 10);
  const targetDow = dowPart === '*' ? null : parseInt(dowPart, 10);

  const results: string[] = [];
  const cursor = new Date();
  cursor.setSeconds(0, 0);

  // Scan up to 45 days ahead in 1-minute steps
  for (let i = 1; i <= 60 * 24 * 45 && results.length < count; i++) {
    cursor.setTime(cursor.getTime() + 60000);
    if (targetMin !== null && cursor.getMinutes() !== targetMin) continue;
    if (targetHour !== null && cursor.getHours() !== targetHour) continue;
    if (targetDom !== null && cursor.getDate() !== targetDom) continue;
    if (targetDow !== null && cursor.getDay() !== targetDow) continue;

    results.push(
      cursor.toLocaleString('en-US', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    );
  }

  if (results.length === 0) {
    const d1 = new Date(Date.now() + 86400000);
    const d2 = new Date(Date.now() + 86400000 * 2);
    const d3 = new Date(Date.now() + 86400000 * 3);
    return [d1, d2, d3].map((d) =>
      d.toLocaleString('en-US', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    );
  }

  return results;
}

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
  notifyComplete,
  notifyFail,
  submitError,
  submitErrorRaw,
  onEditTarget,
  onEditProfile,
  onEditSchedule,
  loading = false,
  isQuotaExceeded = false,
  isDailyExceeded = false,
  dailyQuota,
  onLaunch,
  onUpgradePlan,
}: ReviewPanelProps) {
  // Target parsing
  const targetList = useMemo(() => {
    return (targets || target)
      .split('\n')
      .map((t) => t.trim())
      .filter(Boolean);
  }, [targets, target]);

  const isMulti = mode === 'bulk' || targetList.length > 1;
  const targetCount = isMulti ? targetList.length : 1;
  const firstTarget = targetList[0] || target.trim() || 'No target specified';

  const targetTypes = useMemo(() => {
    const counts: Record<string, number> = {};
    targetList.forEach((t) => {
      const k = getTargetKind(t);
      counts[k] = (counts[k] || 0) + 1;
    });
    return counts;
  }, [targetList]);

  // Profile details
  const profileMeta = PRESET_DISPLAY_MAP[scanPreset] || PRESET_DISPLAY_MAP.quick;
  const isCustom = scanPreset === 'custom';
  const resolvedModules =
    isCustom && selectedTools.length > 0
      ? selectedTools.map((t) => t.toUpperCase())
      : profileMeta.modules;

  const displayDuration = isMulti
    ? `${profileMeta.timeEstimate} each`
    : profileMeta.timeEstimate;

  const isBulk = mode === 'bulk' || (mode !== 'schedule' && isMulti);
  const executionModeLabel = isBulk
    ? 'Bulk Manifest'
    : mode === 'schedule'
    ? isMulti
      ? 'Scheduled Bulk Scan'
      : 'Scheduled Recurring'
    : 'Single Target';

  const timingLabel =
    mode === 'schedule' && activeCron
      ? `Repeats ${describeLocal(activeCron)}`
      : 'Immediate on launch';

  const scheduleFrequency =
    mode === 'schedule' && activeCron
      ? describeLocal(activeCron)
      : 'Immediate on launch';

  const resolvedScheduleName =
    scheduleLabel?.trim() ||
    `${profileMeta.name} Scan - ${isMulti ? `${targetCount} Targets` : firstTarget}`;

  const parsedRecipients = useMemo(() => {
    return (recipientEmails || '')
      .split(/[\n,;]+/)
      .map((e: string) => e.trim())
      .filter((e: string) => e.includes('@') && e.includes('.'));
  }, [recipientEmails]);

  const nextRunsList = useMemo(() => {
    if (mode !== 'schedule') return [];
    return computeNextRuns(activeCron, 3);
  }, [mode, activeCron]);

  // Error banners & actions
  const showOwnershipButton = Boolean(
    submitErrorRaw && isOwnershipVerificationError(submitErrorRaw)
  );
  const ownershipHref = targetId
    ? `/dashboard/targets/${targetId}?tab=verification`
    : '/dashboard/targets';

  const showNotRegisteredButton = Boolean(
    submitErrorRaw && !showOwnershipButton && isTargetNotRegisteredError(submitErrorRaw)
  );

  const billingRecovery = submitErrorRaw ? getBillingRecoveryAction(submitErrorRaw) : null;

  const showEditTargetButton = Boolean(
    submitError &&
      (submitError.includes('return to the Target step') ||
        submitError.includes('fix or remove') ||
        submitError.includes('invalid targets'))
  );

  // Status computation matching reference HTML
  const reviewStatus = loading
    ? 'launching'
    : isQuotaExceeded
    ? 'quota'
    : submitError
    ? 'error'
    : 'ready';

  const headerStatusLabel = loading
    ? 'Launching'
    : isQuotaExceeded
    ? 'Quota reached'
    : submitError
    ? 'Needs attention'
    : 'All checks passed';

  // Animated Launch sequence progression on loading
  const [activeSeqIndex, setActiveSeqIndex] = useState<number>(-1);
  useEffect(() => {
    if (loading) {
      setActiveSeqIndex(0);
      const t1 = setTimeout(() => setActiveSeqIndex(1), 380);
      const t2 = setTimeout(() => setActiveSeqIndex(2), 760);
      const t3 = setTimeout(() => setActiveSeqIndex(3), 1140);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
        clearTimeout(t3);
      };
    } else {
      setActiveSeqIndex(-1);
    }
  }, [loading]);

  // Count-up animation for modules counter in right panel
  const [animatedCount, setAnimatedCount] = useState<number>(0);
  useEffect(() => {
    const targetVal = resolvedModules.length;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setAnimatedCount(targetVal);
      return;
    }
    const startTime = performance.now() + 350;
    let rafId: number;
    function tick(now: number) {
      const elapsed = Math.min(Math.max((now - startTime) / 800, 0), 1);
      const easeOutCubic = 1 - Math.pow(1 - elapsed, 3);
      setAnimatedCount(Math.round(targetVal * easeOutCubic));
      if (elapsed < 1) {
        rafId = requestAnimationFrame(tick);
      }
    }
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [resolvedModules.length]);

  // Typewriter effect matching reference HTML for target text
  const [typedTarget, setTypedTarget] = useState<string>(firstTarget);
  const [isTyping, setIsTyping] = useState<boolean>(false);
  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setTypedTarget(firstTarget);
      return;
    }
    setTypedTarget('');
    setIsTyping(true);
    const timeout = setTimeout(() => {
      let i = 0;
      const interval = setInterval(() => {
        i++;
        setTypedTarget(firstTarget.slice(0, i));
        if (i >= firstTarget.length) {
          clearInterval(interval);
          setTimeout(() => setIsTyping(false), 900);
        }
      }, 45);
      return () => clearInterval(interval);
    }, 400);
    return () => clearTimeout(timeout);
  }, [firstTarget]);

  // Cursor spotlight + 3D tilt from reference HTML
  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    el.style.setProperty('--mx', `${x}px`);
    el.style.setProperty('--my', `${y}px`);
    if (el.classList.contains('mod')) {
      if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      el.style.transform = `perspective(600px) rotateX(${((0.5 - y / r.height) * 9).toFixed(2)}deg) rotateY(${((x / r.width - 0.5) * 9).toFixed(2)}deg) translateY(-3px)`;
    }
  }, []);

  const handlePointerLeave = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    if (el.classList.contains('mod')) {
      el.style.transform = '';
    }
  }, []);

  // Edit click handler with ripple effect from reference HTML
  const handleEditClick = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>, callback: () => void) => {
      const btn = e.currentTarget;
      const rect = btn.getBoundingClientRect();
      const rip = document.createElement('span');
      rip.className = 'rip';
      rip.style.left = `${e.clientX - rect.left}px`;
      rip.style.top = `${e.clientY - rect.top}px`;
      btn.appendChild(rip);
      setTimeout(() => rip.remove(), 600);
      callback();
    },
    []
  );

  return (
    <div className="ptk-target-scope">
      <div className="blobs" aria-hidden="true"><i /><i /><i /></div>
      <div className="cols-host">
      <div className="cols" style={{ position: 'relative', zIndex: 1 }}>
        {/* ── LEFT COLUMN: Review & Launch Sections ── */}
        <section className="card rv in" id="L">
          {/* Card Header matching reference .hd with clean Lucide icon */}
          <div className="hd">
            <div className="ic">
              <ShieldCheck className="w-5 h-5 text-[var(--brand)]" strokeWidth={1.8} />
            </div>
            <div>
              <h2>Review &amp; Launch</h2>
              <p>Check everything before the scan starts.</p>
            </div>
            <span className={cn('pass', reviewStatus !== 'ready' && reviewStatus)} id="lp">
              <i />
              <span>{headerStatusLabel}</span>
            </span>
          </div>

          {/* Animated Error / Quota Alert Banner */}
          {Boolean(submitError || isQuotaExceeded) && (
            <div className="bn on" id="bn">
              <div>
                <div>
                  <AlertCircle className="w-5 h-5 text-[var(--bad)] shrink-0" />
                  <span id="bnT">
                    {isQuotaExceeded
                      ? isDailyExceeded
                        ? 'Your daily scan quota is used up. Upgrade your plan or try again tomorrow.'
                        : 'Your monthly scan quota is used up. Upgrade your plan for higher limits.'
                      : submitError}
                  </span>
                  <span style={{ flex: 'none', display: 'flex', gap: '8px' }} id="bnA">
                    {isQuotaExceeded && onUpgradePlan && (
                      <button type="button" className="btn" onClick={onUpgradePlan}>
                        Upgrade plan
                      </button>
                    )}
                    {submitError && !isQuotaExceeded && onLaunch && (
                      <button type="button" className="btn" onClick={onLaunch}>
                        Retry
                      </button>
                    )}
                    {showOwnershipButton && (
                      <Link href={ownershipHref} className="btn">
                        Verify ownership
                      </Link>
                    )}
                    {showNotRegisteredButton && (
                      <Link
                        href={`/dashboard/targets?add=${encodeURIComponent(target.trim())}`}
                        className="btn"
                      >
                        Add Target
                      </Link>
                    )}
                    {billingRecovery && (
                      <Link href={billingRecovery.href} className="btn">
                        {billingRecovery.label}
                      </Link>
                    )}
                    {showEditTargetButton && (
                      <button type="button" className="btn" onClick={onEditTarget}>
                        Review Targets
                      </button>
                    )}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Scrollable Review Container */}
          <div className="rev" id="rev">
            {/* Top 2-Column Pair: Target Scope + Scan Profile */}
            <div className="pair">
              {/* Card 1: Target Scope */}
              <div
                className="sec"
                style={{ '--d': '0.2s' } as React.CSSProperties}
                onPointerMove={handlePointerMove}
              >
                <div className="sh">
                  <div className="ic">
                    <Target className="w-4 h-4 text-[var(--brand)] block m-auto" strokeWidth={1.75} />
                  </div>
                  <div>
                    <h3>Target scope</h3>
                    <p>
                      {isMulti
                        ? `Bulk manifest • ${targetCount} targets`
                        : `${targetId ? 'Workspace asset' : 'Manual entry'} • ${getTargetKind(firstTarget)}`}
                    </p>
                  </div>
                  <div className="acts">
                    <span className="chk" style={{ '--d': '0.5s' } as React.CSSProperties}>
                      <Check className="w-3.5 h-3.5 text-[var(--ok)]" strokeWidth={2.2} />
                    </span>
                    <button
                      type="button"
                      className="edit"
                      onClick={(e) => handleEditClick(e, onEditTarget)}
                      title="Edit Target Scope"
                    >
                      <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
                      <span>Edit</span>
                    </button>
                  </div>
                </div>

                {isMulti ? (
                  <div>
                    <div className="bk">
                      <b>{targetCount}</b>
                      <span>targets in scope</span>
                    </div>
                    <div className="tb">
                      {Object.entries(targetTypes).map(([k, v]) => {
                        const opacity =
                          k === 'Domain' ? 1 : k === 'IP' ? 0.7 : k === 'CIDR' ? 0.45 : 0.28;
                        return (
                          <i
                            key={k}
                            style={{ flex: v, opacity }}
                            title={`${k}: ${v}`}
                          />
                        );
                      })}
                    </div>
                    <div className="chips">
                      {targetList.slice(0, 8).map((t, i) => (
                        <span
                          key={i}
                          className="chip"
                          style={{ '--d': `${300 + i * 35}ms` } as React.CSSProperties}
                        >
                          <span>{t}</span>
                          <em>{getTargetKind(t)}</em>
                        </span>
                      ))}
                      {targetCount > 8 && (
                        <span
                          className="chip more"
                          style={{ '--d': '600ms' } as React.CSSProperties}
                        >
                          +{targetCount - 8} more
                        </span>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="field">
                    <span className="dot" />
                    <b className={cn(isTyping && 'typing')}>{typedTarget || firstTarget}</b>
                    <span className="tag">{getTargetKind(firstTarget)}</span>
                  </div>
                )}
              </div>

              {/* Card 2: Scan Profile */}
              <div
                className="sec"
                style={{ '--d': '0.32s' } as React.CSSProperties}
                onPointerMove={handlePointerMove}
              >
                <div className="sh">
                  <div className="ic">
                    <Zap className="w-4 h-4 text-[var(--brand)] block m-auto" strokeWidth={1.75} />
                  </div>
                  <div>
                    <h3>Scan profile</h3>
                    <p>
                      {profileMeta.name} • {profileMeta.tagline}
                    </p>
                  </div>
                  <div className="acts">
                    <span className="chk" style={{ '--d': '0.59s' } as React.CSSProperties}>
                      <Check className="w-3.5 h-3.5 text-[var(--ok)]" strokeWidth={2.2} />
                    </span>
                    <button
                      type="button"
                      className="edit"
                      onClick={(e) => handleEditClick(e, onEditProfile)}
                      title="Edit Scan Profile"
                    >
                      <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
                      <span>Edit</span>
                    </button>
                  </div>
                </div>

                <div className="field prof">
                  <span className="bolt">
                    <Zap className="w-4 h-4 text-white" strokeWidth={1.75} />
                  </span>
                  <div>
                    <b>{profileMeta.name}</b>
                    <small>{profileMeta.tagline}</small>
                  </div>
                  <span className="pillmin" style={{ marginLeft: 'auto' }}>
                    {displayDuration}
                  </span>
                </div>
              </div>
            </div>

            {/* Bottom Stack: Included Modules + Scan Options */}
            <div className="stack">
              {/* Card 3: Included Modules */}
              <div
                className="sec"
                style={{ '--d': '0.44s' } as React.CSSProperties}
                onPointerMove={handlePointerMove}
              >
                <div className="sh">
                  <div className="ic">
                    <Layers className="w-4 h-4 text-[var(--brand)] block m-auto" strokeWidth={1.75} />
                  </div>
                  <div>
                    <h3>
                      {isCustom ? 'Selected tools' : 'Included modules'} ({resolvedModules.length})
                    </h3>
                    <p>
                      {isCustom
                        ? 'Chosen in the custom tool pipeline'
                        : 'Checks this profile will run'}
                    </p>
                  </div>
                  <div className="acts">
                    <span className="chk" style={{ '--d': '0.68s' } as React.CSSProperties}>
                      <Check className="w-3.5 h-3.5 text-[var(--ok)]" strokeWidth={2.2} />
                    </span>
                    {isCustom && (
                      <button
                        type="button"
                        className="edit"
                        onClick={(e) => handleEditClick(e, onEditProfile)}
                        title="Edit Selected Tools"
                      >
                        <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
                        <span>Edit</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="mods" id="mods">
                  {resolvedModules.map((m, i) => {
                    const info = getModuleInfo(m);
                    return (
                      <div
                        key={m}
                        className="mod rise group"
                        style={{ '--d': `${0.45 + i * 0.07}s`, animationDelay: `${0.45 + i * 0.07}s` } as React.CSSProperties}
                        onPointerMove={handlePointerMove}
                        onPointerLeave={handlePointerLeave}
                      >
                        <div className="mi">
                          {renderModuleIcon(info.icon)}
                        </div>
                        <div>
                          <b>{info.title}</b>
                          <span>{info.desc}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Card 4: Scan Options */}
              <div
                className="sec"
                style={{ '--d': '0.56s' } as React.CSSProperties}
                onPointerMove={handlePointerMove}
              >
                <div className="sh">
                  <div className="ic">
                    <SlidersHorizontal className="w-4 h-4 text-[var(--brand)] block m-auto" strokeWidth={1.75} />
                  </div>
                  <div>
                    <h3>Scan options</h3>
                    <p>How and when this scan runs</p>
                  </div>
                  <div className="acts">
                    <span className="chk" style={{ '--d': '0.77s' } as React.CSSProperties}>
                      <Check className="w-3.5 h-3.5 text-[var(--ok)]" strokeWidth={2.2} />
                    </span>
                  </div>
                </div>

                <div className="opts">
                  <div className="opt">
                    <span>Execution mode</span>
                    <b>{executionModeLabel}</b>
                  </div>
                  <div className="opt">
                    <span>Timing / Cron</span>
                    <b className="m">{timingLabel}</b>
                  </div>
                </div>
              </div>

              {/* Card 5: Schedule Settings (Only when mode === 'schedule') */}
              {mode === 'schedule' && (
                <div
                  className="sec"
                  style={{ '--d': '0.68s' } as React.CSSProperties}
                  onPointerMove={handlePointerMove}
                >
                  <div className="sh">
                    <div className="ic">
                      <Clock className="w-4 h-4 text-[var(--brand)] block m-auto" strokeWidth={1.75} />
                    </div>
                    <div>
                      <h3>Schedule settings</h3>
                      <p>{resolvedScheduleName}</p>
                    </div>
                    <div className="acts">
                      <span className="chk" style={{ '--d': '0.86s' } as React.CSSProperties}>
                        <Check className="w-3.5 h-3.5 text-[var(--ok)]" strokeWidth={2.5} />
                      </span>
                      {onEditSchedule && (
                        <button
                          type="button"
                          className="edit"
                          onClick={(e) => handleEditClick(e, onEditSchedule)}
                          title="Edit Schedule"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="g2">
                    <div className="cell">
                      <span>Frequency</span>
                      <b>{scheduleFrequency}</b>
                    </div>
                    <div className="cell">
                      <span>Cron</span>
                      <b className="mono" style={{ fontSize: '12.5px' }}>
                        {activeCron || '0 9 * * 1'}
                      </b>
                    </div>
                    <div className="cell col">
                      <span>Report recipients</span>
                      <div className="chips" style={{ maxHeight: 'none', marginTop: '6px' }}>
                        {parsedRecipients.length > 0 ? (
                          parsedRecipients.map((mail) => (
                            <span key={mail} className="chip">
                              {mail}
                            </span>
                          ))
                        ) : (
                          <span className="chip">Owner email (default)</span>
                        )}
                      </div>
                    </div>
                    <div className="cell col">
                      <span>Notifications</span>
                      <div className="space-y-1.5" style={{ marginTop: '6px' }}>
                        <div className={cn('nt', notifyComplete ? 'on' : 'off')}>
                          {notifyComplete ? (
                            <Check className="w-3.5 h-3.5 text-[var(--ok)] shrink-0" strokeWidth={2.5} />
                          ) : (
                            <X className="w-3.5 h-3.5 text-[var(--faint)] shrink-0" strokeWidth={2} />
                          )}
                          <span>When a scan finishes</span>
                        </div>
                        <div className={cn('nt', notifyFail ? 'on' : 'off')}>
                          {notifyFail ? (
                            <Check className="w-3.5 h-3.5 text-[var(--ok)] shrink-0" strokeWidth={2.5} />
                          ) : (
                            <X className="w-3.5 h-3.5 text-[var(--faint)] shrink-0" strokeWidth={2} />
                          )}
                          <span>If a scan fails</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {nextRunsList.length > 0 && (
                    <div className="nl">
                      <span style={{ fontWeight: 600, color: 'var(--text)' }}>Next runs</span>
                      {nextRunsList.map((run, idx) => (
                        <div key={idx}>
                          <Clock className="w-3.5 h-3.5 text-[var(--brand)] shrink-0" />
                          <span className="mono">{run}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ── RIGHT COLUMN: Launch Summary Card ── */}
        <aside className="card rv right in" id="R" style={{ animationDelay: '.1s' }}>
          {/* Header matching reference .hd with clean Lucide icon */}
          <div className="hd">
            <div className="ic">
              <Rocket className="w-5 h-5 text-[var(--brand)]" strokeWidth={1.8} />
            </div>
            <div>
              <h2>Launch summary</h2>
              <p>What will be started</p>
            </div>
          </div>

          {/* Key-Value Summary List */}
          <div className="kv" id="kv">
            <div style={{ '--i': 0 } as React.CSSProperties}>
              <span>Target scope</span>
              <b className={cn(isTyping && 'typing')}>{isMulti ? `${targetCount} targets` : (typedTarget || firstTarget)}</b>
            </div>
            <div style={{ '--i': 1 } as React.CSSProperties}>
              <span>Profile</span>
              <b style={{ fontFamily: 'inherit', fontWeight: 600 }}>{profileMeta.name}</b>
            </div>
            <div style={{ '--i': 2 } as React.CSSProperties}>
              <span>Est. duration</span>
              <b>{displayDuration}</b>
            </div>
            <div style={{ '--i': 3 } as React.CSSProperties}>
              <span>{isCustom ? 'Tools' : 'Modules'}</span>
              <b>
                <span>{animatedCount}</span> {isCustom ? 'tools' : 'modules'}
              </b>
            </div>
            <div style={{ '--i': 4, borderBottom: 0 } as React.CSSProperties}>
              <span>Execution</span>
              <b className="go">
                <CheckCircle2 className="w-4 h-4 text-[var(--ok)]" />
                <span>{mode === 'schedule' ? 'Scheduled' : 'Starts immediately'}</span>
              </b>
            </div>
          </div>

          {/* Launch sequence with flowing packet .pkt and decoupled .seq-steps */}
          <div className="seq" id="seq">
            <h4>Launch sequence</h4>
            <ol className="seq-steps">
              <span className="pkt" aria-hidden="true" />
              <li>
                <span className="sd">
                  <Target className="w-4 h-4 text-[var(--brand)]" strokeWidth={1.8} />
                </span>
                <div>
                  <small>Targets</small>
                  <b>{isMulti ? `${targetCount} targets` : firstTarget}</b>
                </div>
              </li>
              <li>
                <span className="sd">
                  <Zap className="w-4 h-4 text-[var(--brand)]" strokeWidth={1.8} />
                </span>
                <div>
                  <small>Profile</small>
                  <b>{profileMeta.name}</b>
                </div>
              </li>
              <li>
                <span className="sd">
                  <Layers className="w-4 h-4 text-[var(--brand)]" strokeWidth={1.8} />
                </span>
                <div>
                  <small>{isCustom ? 'Tools' : 'Modules'}</small>
                  <b>
                    {resolvedModules.length} {isCustom ? 'tools' : 'modules'}
                  </b>
                </div>
              </li>
              <li>
                <span className="sd">
                  <Rocket className="w-4 h-4 text-white" strokeWidth={1.8} />
                </span>
                <div>
                  <small>Launch</small>
                  <b>
                    {mode === 'schedule'
                      ? `Repeats ${scheduleFrequency}`
                      : 'Starts immediately'}
                  </b>
                </div>
              </li>
            </ol>
          </div>

          {/* Validation Checks with Lucide Check & Alert icons */}
          <div className="checks" id="chk">
            <div style={{ '--i': 0 } as React.CSSProperties}>
              <span className="chk">
                <Check className="w-3.5 h-3.5 text-[var(--ok)]" strokeWidth={2.5} />
              </span>
              <span>
                {targetCount} target{targetCount > 1 ? 's' : ''} validated
              </span>
            </div>
            <div style={{ '--i': 1 } as React.CSSProperties}>
              <span className="chk">
                <Check className="w-3.5 h-3.5 text-[var(--ok)]" strokeWidth={2.5} />
              </span>
              <span>{profileMeta.name} profile selected</span>
            </div>
            <div
              style={{ '--i': 2 } as React.CSSProperties}
              className={cn(isQuotaExceeded && 'bad')}
            >
              <span className="chk">
                {isQuotaExceeded ? (
                  <AlertTriangle className="w-3.5 h-3.5 text-[var(--bad)]" strokeWidth={2} />
                ) : (
                  <Check className="w-3.5 h-3.5 text-[var(--ok)]" strokeWidth={2.5} />
                )}
              </span>
              <span>
                {isQuotaExceeded
                  ? isDailyExceeded
                    ? 'Daily scan quota reached'
                    : 'Monthly scan quota reached'
                  : dailyQuota && !dailyQuota.unlimited && dailyQuota.remaining !== null && dailyQuota.limit !== null && dailyQuota.limit < 900000
                  ? `Quota available · ${dailyQuota.remaining} of ${dailyQuota.limit} scans left today`
                  : 'Quota available · Ready for execution'}
              </span>
            </div>
          </div>

          {/* Note Callout with Lucide Info */}
          <div className="note">
            <Info className="w-4 h-4 text-[var(--brand)] shrink-0 mt-0.5" strokeWidth={1.8} />
            <span id="nt">
              {mode === 'schedule' ? (
                <>
                  The schedule is created when you click <b>Create Schedule</b>. The first run is{' '}
                  <b>{nextRunsList[0] || 'soon'}</b>.
                </>
              ) : isMulti ? (
                <>
                  <b>{targetCount} scans</b> are queued as soon as you click{' '}
                  <b>Launch Scan</b>.
                </>
              ) : (
                <>
                  The scan starts immediately after you click <b>Launch Scan</b>.
                </>
              )}
            </span>
          </div>
        </aside>
      </div>
      </div>

      {/* ── Launch Successful / Submitting Modal Overlay matching .done ── */}
      <div className={cn('ptk-done-overlay', (loading || activeSeqIndex >= 3) && 'on')} id="done">
        <div>
          <div className="big">
            <Check className="w-8 h-8 text-[var(--ok)]" strokeWidth={3} />
          </div>
          <h2 id="dT">
            {mode === 'schedule'
              ? 'Schedule created'
              : isMulti
              ? 'Bulk scan started'
              : 'Scan started'}
          </h2>
          <p id="dP">Opening your scan…</p>
          <div className="pb">
            <i />
          </div>
        </div>
      </div>
    </div>
  );
}

export default ReviewPanel;
