// Path: src/components/new-scan/components/PresetSummaryCard.tsx
// Authoritative Pentoolkit V2 Live Selected Configuration Sidebar Card with Active Target Scope

'use client';

import React from 'react';
import {
  Shield,
  Zap,
  Target,
  Mail,
  Search,
  Server,
  Bug,
  Box,
  Sparkles,
  Settings2,
  Cloud,
  CheckCircle2,
  Clock,
  Layers,
  Crosshair,
  Code2,
  Lock,
} from 'lucide-react';

interface PresetSummaryCardProps {
  selectedPreset: string;
  target?: string;
  onEditTarget?: () => void;
}

const PRESET_MODULE_MAP: Record<string, {
  name: string;
  tagline: string;
  time: string;
  moduleCount: string;
  modules: string[];
  bestFor: string;
  icon: React.ElementType;
}> = {
  quick: {
    name: 'Quick',
    tagline: 'Fast surface assessment',
    time: '~2–5 min',
    moduleCount: '4 modules',
    modules: ['HTTP Prober', 'Security Headers', 'CORS Scanner', 'Email Security'],
    bestFor: 'Daily monitoring & quick sanity check on new targets',
    icon: Zap,
  },
  ssl_cert: {
    name: 'SSL/TLS & Certificate',
    tagline: 'Deep cryptographic & certificate inspection',
    time: '~15–30 sec',
    moduleCount: '5 capabilities',
    modules: ['TLS Handshake & ALPN', 'X.509 Certificate Chain', 'Protocol & Cipher Strength', 'HSTS & Transport Security', 'DNS CAA Verification'],
    bestFor: 'Certificate lifecycle tracking, cryptographic compliance, and transport security audits',
    icon: Lock,
  },
  vuln: {
    name: 'Standard',
    tagline: 'Balanced security assessment',
    time: '~15–25 min',
    moduleCount: '4 modules',
    modules: ['Vulnerability Scanner', 'Web Scanner', 'WordPress Scanner', 'WAF Detector'],
    bestFor: 'Active exploit and web flaw detection',
    icon: Shield,
  },
  deep: {
    name: 'Deep',
    tagline: 'Comprehensive assessment',
    time: '~45–60 min',
    moduleCount: '8 modules',
    modules: ['Port Scanner', 'Vulnerability Scanner', 'Web Scanner', 'SSL/TLS Scanner', 'Security Headers', 'CORS Scanner', 'WAF Detector', 'JS & Shadow API Hunter'],
    bestFor: 'Comprehensive client engagements and security audits',
    icon: Target,
  },
  api: {
    name: 'API & Client Security Suite',
    tagline: 'Discover shadow API endpoints, unauthenticated routes, and client-side secrets.',
    time: '~3 min',
    moduleCount: '5 tools',
    modules: ['HTTP Prober', 'JS & Shadow API Hunter', 'CORS Scanner', 'Security Headers', 'Parameter Discovery'],
    bestFor: 'Single-page applications, REST APIs, and modern frontend security auditing',
    icon: Code2,
  },
  email: {
    name: 'Email Security & Spoofing',
    tagline: 'Assess DMARC, SPF, DKIM, and email spoofing exposure.',
    time: '~1 min',
    moduleCount: '2 tools',
    modules: ['Email Security', 'DNS Scanner'],
    bestFor: 'Email domain authentication and phishing prevention',
    icon: Mail,
  },
  recon: {
    name: 'Reconnaissance',
    tagline: 'Discover subdomains, DNS records, and attack surface.',
    time: '~8 min',
    moduleCount: '6 tools',
    modules: ['Subdomain Scanner', 'DNS Scanner', 'HTTP Prober', 'Security Headers', 'Subdomain Takeover', 'JS & Shadow API Hunter'],
    bestFor: 'Mapping unknown scope and subdomain exposure',
    icon: Search,
  },
  network: {
    name: 'Network & Port Recon',
    tagline: 'Enumerate ports, services, and network exposure.',
    time: '~5 min',
    moduleCount: '2 tools',
    modules: ['Port Scanner', 'SSL/TLS Scanner'],
    bestFor: 'Port scanning, service enumeration, and infrastructure audits',
    icon: Server,
  },
  injection: {
    name: 'Web Injection Suite',
    tagline: 'Test common application injection weaknesses.',
    time: '~15 min',
    moduleCount: '5 tools',
    modules: ['Parameter Discovery', 'SQL Injection Scanner', 'XSS Scanner', 'Command Injection Scanner', 'CORS Scanner'],
    bestFor: 'Dynamic web application security testing and input fuzzing',
    icon: Bug,
  },
  owasp: {
    name: 'OWASP Top 10 Audit',
    tagline: 'Comprehensive web application audit mapped to OWASP Top 10 (2021) categories.',
    time: '~18 min',
    moduleCount: '10 tools',
    modules: ['HTTP Prober', 'Tech Detector', 'Security Headers', 'CORS Scanner', 'SSL/TLS Scanner', 'Vulnerability Scanner', 'XSS Scanner', 'Web Scanner', 'Parameter Discovery', 'JS & Shadow API Hunter'],
    bestFor: 'OWASP compliance audits and web application security baselines',
    icon: Shield,
  },
  container: {
    name: 'Container & Repo Scan',
    tagline: 'Assess repository and dependency security issues.',
    time: '~3 min',
    moduleCount: '1 tool',
    modules: ['Container & Repo Scanner'],
    bestFor: 'Docker images, CI/CD pipelines, package audits',
    icon: Box,
  },
  cloud: {
    name: 'Cloud & Container Audit',
    tagline: 'Security audit for container images and S3 cloud storage buckets.',
    time: '~3 min',
    moduleCount: '2 tools',
    modules: ['Container & Repo Scanner', 'S3 Bucket Scanner'],
    bestFor: 'Docker images, AWS S3 storage buckets, cloud misconfigurations',
    icon: Cloud,
  },
  adaptive: {
    name: 'Adaptive AI Assessment',
    tagline: 'Use AI-assisted routing to choose relevant scan paths.',
    time: '~25 min',
    moduleCount: '3 phases',
    modules: ['AI Surface Recon', 'Intelligent Flaw Routing', 'Targeted Exploitation Check'],
    bestFor: 'Unknown architectures — AI picks precision tools for you',
    icon: Sparkles,
  },
  custom: {
    name: 'Custom Profile',
    tagline: 'Choose individual tools and configure execution manually.',
    time: 'Custom setup',
    moduleCount: 'Custom',
    modules: ['User-selected tools and custom flags'],
    bestFor: 'Tailored assessments with custom parameters',
    icon: Settings2,
  },
};

export function PresetSummaryCard({
  selectedPreset,
  target,
  onEditTarget,
}: PresetSummaryCardProps) {
  const meta = PRESET_MODULE_MAP[selectedPreset] || PRESET_MODULE_MAP.quick;
  const IconComponent = meta.icon;

  return (
    <div className="p-5 rounded-3xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs space-y-4 sticky top-4">
      {/* Active Target Banner */}
      {target && (
        <div className="p-3 rounded-2xl bg-indigo-500/[0.06] border border-indigo-500/20 flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <div className="size-6 rounded-lg bg-indigo-500/15 text-indigo-400 flex items-center justify-center shrink-0">
              <Crosshair size={13} strokeWidth={2.4} />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] block">
                Active Scope
              </span>
              <span className="font-mono font-bold text-xs text-[var(--text-primary)] truncate block" title={target}>
                {target}
              </span>
            </div>
          </div>
          {onEditTarget && (
            <button
              type="button"
              onClick={onEditTarget}
              className="text-[11px] font-bold text-indigo-400 hover:text-indigo-300 hover:underline cursor-pointer shrink-0"
            >
              Change
            </button>
          )}
        </div>
      )}

      {/* Card Header: Icon + Profile Details */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="size-11 rounded-2xl bg-indigo-500/10 text-indigo-500 border border-indigo-500/20 flex items-center justify-center shrink-0 shadow-2xs">
            <IconComponent size={22} strokeWidth={2.4} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-400">Selected Profile</span>
            </div>
            <h3 className="text-base font-black text-[var(--text-primary)] m-0">
              {meta.name}
            </h3>
          </div>
        </div>

        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-500 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
          <CheckCircle2 size={12} strokeWidth={2.5} />
          <span>Ready</span>
        </span>
      </div>

      <p className="text-xs text-[var(--text-secondary)] leading-relaxed m-0">
        {meta.tagline}
      </p>

      {/* Badges: Time + Modules */}
      <div className="grid grid-cols-2 gap-2 text-xs font-mono">
        <div className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-0.5">
          <div className="flex items-center gap-1.5 text-[10px] text-[var(--text-muted)] font-sans font-medium">
            <Clock size={12} />
            <span>Est. Duration</span>
          </div>
          <span className="font-bold text-[var(--text-primary)] block text-xs">
            {meta.time}
          </span>
        </div>

        <div className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-0.5">
          <div className="flex items-center gap-1.5 text-[10px] text-[var(--text-muted)] font-sans font-medium">
            <Layers size={12} />
            <span>Modules</span>
          </div>
          <span className="font-bold text-indigo-400 block text-xs">
            {meta.moduleCount}
          </span>
        </div>
      </div>

      {/* Included Modules list */}
      <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
        <span className="text-xs font-bold text-[var(--text-primary)] block">
          Included Modules ({meta.modules.length}):
        </span>
        <div className="space-y-1.5 max-h-48 overflow-y-auto">
          {meta.modules.map((mod) => (
            <div
              key={mod}
              className="p-2 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] text-[11px] font-medium text-[var(--text-primary)] flex items-center gap-2"
            >
              <span className="size-1.5 rounded-full bg-indigo-400 shrink-0" />
              <span className="truncate">{mod}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Best for description */}
      <div className="pt-2 border-t border-[var(--border-subtle)] text-[11px] text-[var(--text-muted)] leading-relaxed">
        <span className="font-bold text-[var(--text-secondary)]">Best for:</span> {meta.bestFor}
      </div>
    </div>
  );
}
