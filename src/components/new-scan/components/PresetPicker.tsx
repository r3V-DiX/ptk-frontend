// Path: src/components/new-scan/components/PresetPicker.tsx
// Authoritative Pentoolkit V2 Scan Profile Step with 2-Column Architecture

'use client';

import React, { useState } from 'react';
import {
  Zap,
  Shield,
  Target,
  Sliders,
  ChevronDown,
  ChevronUp,
  Check,
} from 'lucide-react';
import { PresetSummaryCard } from './PresetSummaryCard';
import { SpecializedPresetGrid } from './SpecializedPresetGrid';
import { cn } from '@/lib/cn';
import { getToolDisplayName } from '@/lib/config/tools';
import { useScanPresets, FALLBACK_PRESETS, type EnrichedPreset } from '@/features/scans/hooks/use-scan-presets';

export function AIPresetSuggestion({
  targetId,
  onAccept,
}: {
  targetId: string;
  onAccept: (preset: string) => void;
}) {
  return null;
}

export interface Preset {
  id: string;
  label: string;
  description: string;
  icon?: any;
  tools: string[];
  estimated_minutes: number | null;
  tool_category: 'fast' | 'medium' | 'slow' | null;
  best_for: string;
  max_targets: number | null;
}

export const PRESETS: Preset[] = [
  {
    id: 'quick',
    label: 'Quick Check',
    description: 'Rapid surface assessment: web reachability, defense headers, WAF perimeter, CORS, email spoofing, and DNS defense.',
    tools: ['httpx', 'headers', 'waf', 'cors', 'dmarc', 'dns'],
    estimated_minutes: 1,
    tool_category: 'fast',
    best_for: 'Daily monitoring & instant sanity check on any target',
    max_targets: 500,
  },
  {
    id: 'ssl_cert',
    label: 'SSL/TLS & Certificate',
    description: 'Dedicated cryptographic & certificate inspection: X.509 chain of trust, expiry, SAN matching, deprecated protocols (TLS 1.0/1.1), weak ciphers, HSTS, and CAA defense.',
    tools: ['tlsinfo'],
    estimated_minutes: 1,
    tool_category: 'fast',
    best_for: 'Certificate lifecycle tracking, cryptographic compliance, and transport security audits',
    max_targets: 500,
  },
  {
    id: 'email',
    label: 'Email Security & Spoofing',
    description: 'Assess DMARC, SPF, DKIM, MTA-STS, TLS-RPT, and email headers security.',
    tools: ['dmarc', 'email_headers', 'dns'],
    estimated_minutes: 1,
    tool_category: 'fast',
    best_for: 'Email domain authentication, anti-spoofing audits',
    max_targets: 500,
  },
  {
    id: 'recon',
    label: 'Reconnaissance',
    description: 'Discover subdomains, DNS records, and attack surface.',
    tools: ['subfinder', 'dns', 'httpx', 'headers', 'takeover'],
    estimated_minutes: 8,
    tool_category: 'medium',
    best_for: 'Mapping unknown scope and subdomain exposure',
    max_targets: 100,
  },
  {
    id: 'network',
    label: 'Network & Port Recon',
    description: 'Enumerate ports, services, and network exposure.',
    tools: ['nmap', 'tlsinfo'],
    estimated_minutes: 5,
    tool_category: 'medium',
    best_for: 'Port scanning, service enumeration, and infrastructure audits',
    max_targets: 50,
  },
  {
    id: 'vuln',
    label: 'Vulnerability Scan',
    description: 'Automated CVE scanning, exposed panels, and known web vulnerabilities.',
    tools: ['nuclei', 'nikto', 'wpscan', 'waf'],
    estimated_minutes: 20,
    tool_category: 'slow',
    best_for: 'Active exploit and web flaw detection',
    max_targets: 20,
  },
  {
    id: 'injection',
    label: 'Web Injection Suite',
    description: 'Test common application injection weaknesses.',
    tools: ['arjun', 'sqlmap', 'dalfox', 'commix', 'cors'],
    estimated_minutes: 15,
    tool_category: 'slow',
    best_for: 'Dynamic web application security testing and input fuzzing',
    max_targets: 10,
  },
  {
    id: 'deep',
    label: 'Deep Assessment',
    description: 'Full assessment across open ports, services, vulns, TLS & headers.',
    tools: ['nmap', 'nuclei', 'nikto', 'tlsinfo', 'headers', 'cors', 'waf'],
    estimated_minutes: 45,
    tool_category: 'slow',
    best_for: 'Comprehensive client engagements and audits',
    max_targets: 10,
  },
  {
    id: 'container',
    label: 'Container & Repo Scan',
    description: 'Assess repository and dependency security issues.',
    tools: ['trivy'],
    estimated_minutes: 3,
    tool_category: 'fast',
    best_for: 'Docker images, CI/CD pipelines, package audits',
    max_targets: 50,
  },
  {
    id: 'adaptive',
    label: 'Adaptive AI Assessment',
    description: 'Use AI-assisted routing to choose relevant scan paths.',
    tools: [],
    estimated_minutes: 25,
    tool_category: 'slow',
    best_for: 'Unknown architectures — AI picks precision tools for you',
    max_targets: 5,
  },
  {
    id: 'custom',
    label: 'Custom Profile',
    description: 'Choose individual tools and configure execution manually.',
    tools: [],
    estimated_minutes: null,
    tool_category: null,
    best_for: 'Tailored assessments with custom parameters',
    max_targets: null,
  },
];

export function toolLabel(toolId: string): string {
  return getToolDisplayName(toolId);
}

export function getPresetStyle(id: string) {
  return {
    iconColor: 'text-indigo-400',
    iconBg: 'bg-indigo-500/10',
    iconBorder: 'border-indigo-500/20',
    activeBg: 'bg-indigo-600 text-white',
    weight: 'bold' as const,
  };
}

export interface PrimaryProfile {
  id: string;
  name: string;
  badge?: string;
  tagline: string;
  timeEstimate: string;
  depthTag: string;
  icon: React.ElementType;
  iconColor: string;
  capabilities: string[];
  moduleCount: string;
}

export const PRIMARY_PROFILES: PrimaryProfile[] = [
  {
    id: 'quick',
    name: 'Quick',
    tagline: 'Fast surface & perimeter assessment',
    timeEstimate: '~1–2 sec',
    depthTag: 'FASTEST',
    icon: Zap,
    iconColor: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
    capabilities: [
      'Reachability & protocols',
      'Web headers & WAF defense',
      'CORS, email & DNS/CAA checks',
    ],
    moduleCount: '6 capabilities',
  },
  {
    id: 'vuln',
    name: 'Standard',
    badge: 'Recommended',
    tagline: 'Balanced security assessment',
    timeEstimate: '~15–25 min',
    depthTag: 'BALANCED',
    icon: Shield,
    iconColor: 'text-indigo-500 bg-indigo-500/10 border-indigo-500/20',
    capabilities: [
      'CVE & vulnerability scanning',
      'Web misconfiguration checks',
      'CMS & WAF detection',
    ],
    moduleCount: '4 modules',
  },
  {
    id: 'deep',
    name: 'Deep',
    tagline: 'Comprehensive assessment',
    timeEstimate: '~45–60 min',
    depthTag: 'DEEP',
    icon: Target,
    iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
    capabilities: [
      'Full port & service discovery',
      'Extended vulnerability checks',
      'TLS/SSL & application analysis',
    ],
    moduleCount: '7 modules',
  },
];

export function getPreset(id: string): Preset | undefined {
  const fb = FALLBACK_PRESETS.find((p) => p.id === id);
  if (fb) return fb as Preset;
  return PRESETS.find((p) => p.id === id);
}

interface PresetPickerProps {
  selectedPreset: string;
  onSelect: (presetId: string) => void;
  targetCount?: number;
  stepLabel?: string;
  targetId?: string;
  target?: string;
  onEditTarget?: () => void;
  presets?: EnrichedPreset[];
  isPlatformAdmin?: boolean;
}

export function PresetPicker({
  selectedPreset,
  onSelect,
  target,
  onEditTarget,
  presets: propsPresets,
  isPlatformAdmin = false,
}: PresetPickerProps) {
  const { presets: hookPresets } = useScanPresets();
  const presets = propsPresets && propsPresets.length > 0 ? propsPresets : hookPresets;
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);

  const primaryProfiles = React.useMemo(() => {
    return PRIMARY_PROFILES.map((p) => {
      const live = presets.find((sp) => sp.id === p.id);
      return {
        ...p,
        moduleCount: live ? `${live.tools.length} modules` : p.moduleCount,
        timeEstimate: live && live.estimated_minutes ? `~${live.estimated_minutes} min` : p.timeEstimate,
      };
    });
  }, [presets]);

  return (
    <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* ── LEFT COLUMN: Primary Cards + Advanced Configuration (8 Cols) ── */}
      <div className="lg:col-span-8 space-y-4">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)] m-0">
              Scan Profile
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5 m-0">
              Choose how thoroughly Pentoolkit should assess this target.
            </p>
          </div>

          {target && (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] text-xs shadow-2xs self-start sm:self-auto">
              <span className="text-[10px] font-mono font-bold text-indigo-400 bg-indigo-500/10 px-1.5 py-0.5 rounded">TARGET</span>
              <span className="font-mono font-bold text-[var(--text-primary)] truncate max-w-[200px]" title={target}>{target}</span>
              {onEditTarget && (
                <button
                  type="button"
                  onClick={onEditTarget}
                  className="text-[11px] font-bold text-indigo-400 hover:text-indigo-300 hover:underline cursor-pointer ml-1"
                >
                  Edit
                </button>
              )}
            </div>
          )}
        </div>

        {/* 3 Primary Profile Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {primaryProfiles.map((p) => {
            const isSelected = selectedPreset === p.id;
            const IconComponent = p.icon;

            return (
              <div
                key={p.id}
                onClick={() => onSelect(p.id)}
                className={cn(
                  'group p-4 sm:p-4.5 rounded-3xl border transition-all cursor-pointer select-none space-y-3.5 shadow-xs relative',
                  isSelected
                    ? 'border-indigo-500 bg-indigo-500/[0.04] ring-2 ring-indigo-500/15'
                    : 'border-[var(--border-default)] bg-[var(--bg-card)] hover:border-indigo-500/30 hover:bg-[var(--bg-card)]/80'
                )}
              >
                {/* Top Row: Icon + Title + Radio Circle */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={cn('size-9 rounded-2xl flex items-center justify-center shrink-0 border shadow-2xs', p.iconColor)}>
                      <IconComponent size={18} strokeWidth={2.4} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] m-0 truncate">
                          {p.name}
                        </h3>
                        {p.badge && (
                          <span className="px-1.5 py-0.2 rounded-full bg-indigo-500/15 text-indigo-400 font-bold text-[9px] shrink-0">
                            {p.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[var(--text-muted)] mt-0.5 m-0 truncate">
                        {p.tagline}
                      </p>
                    </div>
                  </div>

                  {/* Radio Button */}
                  <div
                    className={cn(
                      'size-4 rounded-full flex items-center justify-center shrink-0 transition-all mt-0.5',
                      isSelected
                        ? 'border-2 border-indigo-500 bg-indigo-500'
                        : 'border border-[var(--border-default)] bg-[var(--bg-elevated)] group-hover:border-[var(--border-strong)]'
                    )}
                  >
                    {isSelected && <span className="size-1.5 rounded-full bg-white" />}
                  </div>
                </div>

                {/* Time & Depth Tag Row */}
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="px-2 py-0.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] font-bold">
                    {p.timeEstimate}
                  </span>
                  <span className="font-bold text-[9px] text-[var(--text-muted)] uppercase tracking-wider">
                    {p.depthTag}
                  </span>
                </div>

                {/* Capabilities Check List */}
                <div className="space-y-1 pt-0.5 text-[11px] text-[var(--text-secondary)]">
                  {p.capabilities.map((cap) => (
                    <div key={cap} className="flex items-center gap-1.5">
                      <Check size={12} className={isSelected ? 'text-indigo-400 font-bold' : 'text-emerald-500'} strokeWidth={2.6} />
                      <span className="truncate">{cap}</span>
                    </div>
                  ))}
                </div>

                {/* Card Footer: Modules + Selected indicator */}
                <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)] text-[11px] text-[var(--text-muted)] font-medium">
                  <span>{p.moduleCount}</span>
                  {isSelected && (
                    <span className="font-bold text-indigo-400">
                      Selected
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Collapsible Advanced Configuration Section */}
        <div className="p-4 sm:p-4.5 rounded-3xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs space-y-3">
          <div
            onClick={() => setIsAdvancedOpen((prev) => !prev)}
            className="flex items-center justify-between cursor-pointer select-none"
          >
            <div className="flex items-center gap-2.5">
              <div className="size-7 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center shrink-0">
                <Sliders size={14} strokeWidth={2.2} />
              </div>
              <div>
                <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] m-0">
                  Advanced configuration
                </h3>
                <p className="text-[11px] text-[var(--text-muted)] mt-0.5 m-0">
                  Fine-tune tools, specialized presets, and scan behavior.
                </p>
              </div>
            </div>

            <button
              type="button"
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"
            >
              <span>{isAdvancedOpen ? 'Hide' : 'Show specialized presets'}</span>
              {isAdvancedOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </button>
          </div>

          {/* Specialized Presets Grid */}
          {isAdvancedOpen && (
            <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2.5 animate-in fade-in duration-150">
              <SpecializedPresetGrid
                selectedPreset={selectedPreset}
                onSelect={onSelect}
                presets={presets}
                isPlatformAdmin={isPlatformAdmin}
              />
            </div>
          )}
        </div>
      </div>

      {/* ── RIGHT COLUMN: Selected Configuration Live Inspector (4 Cols) ── */}
      <div className="lg:col-span-4">
        <PresetSummaryCard
          selectedPreset={selectedPreset}
          target={target}
          onEditTarget={onEditTarget}
        />
      </div>
    </div>
  );
}

export default PresetPicker;
