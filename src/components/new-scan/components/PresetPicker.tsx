// src/components/new-scan/components/PresetPicker.tsx
'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { targetsAPI } from '@/features/targets/services/targets.service';
import { useActiveTools } from '@/features/scans/hooks/use-active-tools';
import {
  Lightning,
  MagnifyingGlass,
  ShieldWarning,
  Target,
  Package,
  Sparkle,
  Gear,
  CheckCircle,
  Check,
  CaretDown,
  CaretRight,
  CaretUp,
  Info,
  Clock,
  EnvelopeSimple,
  HardDrives,
  Bug,
  SlidersHorizontal,
  type Icon,
} from '@phosphor-icons/react';
import { relativeTime } from '@/lib/utils/time';
import { cn } from '@/lib/cn';

// ── Preset definitions (mirrors backend scan_presets.py) ──────────────────────

export interface Preset {
  id:                string;
  label:             string;
  icon:              Icon;
  description:       string;
  tools:             string[];
  estimated_minutes: number | null;
  tool_category:     'fast' | 'medium' | 'slow' | null;
  best_for:          string;
  max_targets:       number | null;
}

export const PRESETS: Preset[] = [
  {
    id: 'quick', label: 'Quick Check', icon: Lightning,
    description: 'Fast connectivity check, basic misconfigs, and security headers.',
    tools: ['httpx', 'headers', 'cors', 'dmarc'],
    estimated_minutes: 2, tool_category: 'fast', best_for: 'Daily monitoring & quick sanity check on new targets', max_targets: 500,
  },
  {
    id: 'email', label: 'Email Security & Spoofing', icon: EnvelopeSimple,
    description: 'Assess DMARC, SPF, DKIM, and email spoofing exposure.',
    tools: ['dmarc', 'dns'],
    estimated_minutes: 1, tool_category: 'fast', best_for: 'Email domain authentication, anti-spoofing, phishing protection audits', max_targets: 500,
  },
  {
    id: 'recon', label: 'Reconnaissance', icon: MagnifyingGlass,
    description: 'Discover subdomains, DNS records, and attack surface.',
    tools: ['subfinder', 'dns', 'httpx', 'headers', 'takeover'],
    estimated_minutes: 8, tool_category: 'medium', best_for: 'Mapping unknown scope and subdomain exposure', max_targets: 100,
  },
  {
    id: 'network', label: 'Network & Port Recon', icon: HardDrives,
    description: 'Enumerate ports, services, and network exposure.',
    tools: ['nmap', 'tlsinfo'],
    estimated_minutes: 5, tool_category: 'medium', best_for: 'Port scanning, service enumeration, and infrastructure audits', max_targets: 50,
  },
  {
    id: 'vuln', label: 'Vulnerability Scan', icon: ShieldWarning,
    description: 'Automated CVE scanning, exposed panels, and known web vulnerabilities.',
    tools: ['nuclei', 'nikto', 'wpscan', 'waf'],
    estimated_minutes: 20, tool_category: 'slow', best_for: 'Active exploit and web flaw detection', max_targets: 20,
  },
  {
    id: 'injection', label: 'Web Injection Suite', icon: Bug,
    description: 'Test common application injection weaknesses.',
    tools: ['arjun', 'sqlmap', 'dalfox', 'commix', 'cors'],
    estimated_minutes: 15, tool_category: 'slow', best_for: 'Dynamic web application security testing and input fuzzing', max_targets: 10,
  },
  {
    id: 'deep', label: 'Deep Assessment', icon: Target,
    description: 'Full assessment across open ports, services, vulns, TLS & headers.',
    tools: ['nmap', 'nuclei', 'nikto', 'tlsinfo', 'headers', 'cors', 'waf'],
    estimated_minutes: 45, tool_category: 'slow', best_for: 'Comprehensive client engagements and audits', max_targets: 10,
  },
  {
    id: 'container', label: 'Container & Repo Scan', icon: Package,
    description: 'Assess repository and dependency security issues.',
    tools: ['trivy'],
    estimated_minutes: 3, tool_category: 'fast',
    best_for: 'Docker images, CI/CD pipelines, package audits', max_targets: 50,
  },
  {
    id: 'adaptive', label: 'Adaptive AI Assessment', icon: Sparkle,
    description: 'Use AI-assisted routing to choose relevant scan paths.',
    tools: [],
    estimated_minutes: 25, tool_category: 'slow',
    best_for: 'Unknown architectures — AI picks precision tools for you',
    max_targets: 5,
  },
  {
    id: 'custom', label: 'Custom Profile', icon: Gear,
    description: 'Choose individual tools and configure execution manually.',
    tools: [], estimated_minutes: null, tool_category: null,
    best_for: 'Tailored assessments with custom parameters', max_targets: null,
  },
];

export function getPreset(id: string): Preset | undefined {
  return PRESETS.find(p => p.id === id);
}

// ── Primary 3 Scan Profiles ──────────────────────────────────────────────────

export interface PrimaryProfile {
  id:            string;
  name:          string;
  badge?:        string;
  tagline:       string;
  timeEstimate:  string;
  relativeDepth: string;
  icon:          Icon;
  capabilities:  string[];
  moduleCount:   number;
  moduleLabel:   string;
}

export const PRIMARY_PROFILES: PrimaryProfile[] = [
  {
    id: 'quick',
    name: 'Quick',
    tagline: 'Fast surface assessment',
    timeEstimate: '~2–5 min',
    relativeDepth: 'Fastest',
    icon: Lightning,
    capabilities: [
      'Connectivity & web probing',
      'Headers & CORS checks',
      'DNS & DMARC validation',
    ],
    moduleCount: 4,
    moduleLabel: '4 modules',
  },
  {
    id: 'vuln',
    name: 'Standard',
    badge: 'Recommended',
    tagline: 'Balanced security assessment',
    timeEstimate: '~15–25 min',
    relativeDepth: 'Balanced',
    icon: ShieldWarning,
    capabilities: [
      'CVE & vulnerability scanning',
      'Web misconfiguration checks',
      'CMS & WAF detection',
    ],
    moduleCount: 4,
    moduleLabel: '4 modules',
  },
  {
    id: 'deep',
    name: 'Deep',
    tagline: 'Comprehensive assessment',
    timeEstimate: '~45–60 min',
    relativeDepth: 'Deep',
    icon: Target,
    capabilities: [
      'Full port & service discovery',
      'Extended vulnerability checks',
      'TLS/SSL & application analysis',
    ],
    moduleCount: 7,
    moduleLabel: '7 modules',
  },
];

// ── Preset Color and Icon Styling ─────────────────────────────────────────────

export interface PresetStyle {
  iconColor:  string;
  iconBg:     string;
  iconBorder: string;
  activeBg:   string;
  weight:     'regular' | 'bold' | 'fill' | 'duotone';
}

export const PRESET_STYLES: Record<string, PresetStyle> = {
  quick: {
    iconColor:  'text-amber-500 dark:text-amber-400',
    iconBg:     'bg-amber-500/10 dark:bg-amber-500/15',
    iconBorder: 'border-amber-500/25',
    activeBg:   'bg-amber-500 text-white border-amber-500',
    weight:     'fill',
  },
  vuln: {
    iconColor:  'text-blue-500 dark:text-blue-400',
    iconBg:     'bg-blue-500/10 dark:bg-blue-500/15',
    iconBorder: 'border-blue-500/25',
    activeBg:   'bg-blue-600 text-white border-blue-600',
    weight:     'fill',
  },
  deep: {
    iconColor:  'text-rose-500 dark:text-rose-400',
    iconBg:     'bg-rose-500/10 dark:bg-rose-500/15',
    iconBorder: 'border-rose-500/25',
    activeBg:   'bg-rose-600 text-white border-rose-600',
    weight:     'bold',
  },
  email: {
    iconColor:  'text-sky-500 dark:text-sky-400',
    iconBg:     'bg-sky-500/10 dark:bg-sky-500/15',
    iconBorder: 'border-sky-500/25',
    activeBg:   'bg-sky-500 text-white border-sky-500',
    weight:     'fill',
  },
  recon: {
    iconColor:  'text-emerald-500 dark:text-emerald-400',
    iconBg:     'bg-emerald-500/10 dark:bg-emerald-500/15',
    iconBorder: 'border-emerald-500/25',
    activeBg:   'bg-emerald-600 text-white border-emerald-600',
    weight:     'bold',
  },
  network: {
    iconColor:  'text-indigo-500 dark:text-indigo-400',
    iconBg:     'bg-indigo-500/10 dark:bg-indigo-500/15',
    iconBorder: 'border-indigo-500/25',
    activeBg:   'bg-indigo-600 text-white border-indigo-600',
    weight:     'fill',
  },
  injection: {
    iconColor:  'text-orange-500 dark:text-orange-400',
    iconBg:     'bg-orange-500/10 dark:bg-orange-500/15',
    iconBorder: 'border-orange-500/25',
    activeBg:   'bg-orange-500 text-white border-orange-500',
    weight:     'fill',
  },
  container: {
    iconColor:  'text-cyan-500 dark:text-cyan-400',
    iconBg:     'bg-cyan-500/10 dark:bg-cyan-500/15',
    iconBorder: 'border-cyan-500/25',
    activeBg:   'bg-cyan-600 text-white border-cyan-600',
    weight:     'fill',
  },
  adaptive: {
    iconColor:  'text-purple-500 dark:text-purple-400',
    iconBg:     'bg-purple-500/10 dark:bg-purple-500/15',
    iconBorder: 'border-purple-500/25',
    activeBg:   'bg-purple-600 text-white border-purple-600',
    weight:     'fill',
  },
  custom: {
    iconColor:  'text-slate-400',
    iconBg:     'bg-slate-500/10',
    iconBorder: 'border-slate-500/25',
    activeBg:   'bg-slate-600 text-white border-slate-600',
    weight:     'fill',
  },
};

export function getPresetStyle(id: string): PresetStyle {
  return PRESET_STYLES[id] ?? {
    iconColor:  'text-primary',
    iconBg:     'bg-primary/10',
    iconBorder: 'border-primary/25',
    activeBg:   'bg-primary text-white border-primary',
    weight:     'fill',
  };
}

// ── Speed badge ───────────────────────────────────────────────────────────────

function SpeedBadge({ category }: { category: Preset['tool_category'] }) {
  if (!category) return null;
  return (
    <span
      className={cn(
        'rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide border',
        category === 'fast'
          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
          : category === 'medium'
            ? 'border-amber-500/30 bg-amber-500/10 text-amber-400'
            : 'border-red-500/30 bg-red-500/10 text-red-400'
      )}
    >
      {category.toUpperCase()}
    </span>
  );
}

// ── Tool display names ────────────────────────────────────────────────────────

const TOOL_DISPLAY_NAMES: Record<string, string> = {
  httpx:      'Web Prober',
  headers:    'Headers Analyzer',
  cors:       'CORS Checker',
  dmarc:      'DMARC Checker',
  subfinder:  'Subdomain Mapper',
  dns:        'DNS Recon',
  takeover:   'Subdomain Takeover',
  nmap:       'Port Scanner',
  nuclei:     'Vulnerability Scanner',
  nikto:      'Web Auditor',
  wpscan:     'CMS Scanner',
  waf:        'WAF Detector',
  tlsinfo:    'TLS Analyzer',
  trivy:      'Container Scanner',
};

export function toolLabel(key: string): string {
  return TOOL_DISPLAY_NAMES[key] ?? key;
}

// ── Tool chip ─────────────────────────────────────────────────────────────────

function ToolChip({ name, inactive }: { name: string; inactive?: boolean }) {
  return (
    <span
      className={cn(
        'rounded-md px-2.5 py-1 text-xs font-mono border transition-colors',
        inactive
          ? 'border-border bg-surface-1 text-text-muted line-through opacity-50'
          : 'border-border bg-surface-2 text-text-secondary'
      )}
    >
      {toolLabel(name)}
    </span>
  );
}

// ── AI Preset Suggestion ──────────────────────────────────────────────────────

interface PresetSuggestion {
  preset:     string;
  reason:     string;
  confidence: 'high' | 'medium' | 'low';
}

const PRESET_LABELS: Record<string, string> = {
  quick: 'Quick Check', recon: 'Reconnaissance', vuln: 'Vulnerability Scan', deep: 'Deep Assessment',
};

export function AIPresetSuggestion({ targetId, onAccept }: { targetId: string; onAccept: (preset: string) => void }) {
  const [suggestion, setSuggestion] = useState<PresetSuggestion | null>(null);
  const [dismissed,  setDismissed]  = useState(false);
  const fetchedRef = useRef(false);

  const fetchSuggestion = useCallback(async () => {
    if (fetchedRef.current) return;
    fetchedRef.current = true;
    try {
      const data = await targetsAPI.suggestPreset(targetId);
      if (data?.status === 'ready' && data.suggestion) {
        const s = data.suggestion as Record<string, unknown>;
        const rawConf = s.confidence;
        const conf: 'high' | 'medium' | 'low' =
          rawConf === 'high' || rawConf === 'low' ? rawConf : 'medium';
        setSuggestion({
          preset: (s.preset as string) || 'quick',
          reason: (s.reason as string) || '',
          confidence: conf,
        });
      }
    } catch { /* silent */ }
  }, [targetId]);

  useEffect(() => {
    fetchedRef.current = false;
    setSuggestion(null);
    fetchSuggestion();
  }, [targetId, fetchSuggestion]);

  if (!suggestion || dismissed) return null;

  const presetLabel = PRESET_LABELS[suggestion.preset] ?? suggestion.preset;

  return (
    <div className="overflow-hidden rounded-xl border border-primary/30 bg-primary/5 shadow-xs">
      <div className="flex items-center justify-between border-b border-primary/20 bg-primary/10 px-4 py-2">
        <div className="flex items-center gap-2">
          <Sparkle size={14} weight="fill" className="text-primary" />
          <span className="text-xs font-bold text-primary">AI Recommendation</span>
          <span className="rounded-full border border-border bg-card px-2 py-0.5 text-[10px] font-semibold text-text-secondary">
            {suggestion.confidence} confidence
          </span>
        </div>
        <button
          onClick={() => setDismissed(true)}
          className="rounded p-1 text-text-muted hover:text-text-primary text-xs cursor-pointer"
        >
          ✕
        </button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5">
        <div className="min-w-0 flex-1">
          <div className="text-xs font-bold text-text-primary mb-0.5">{presetLabel}</div>
          {suggestion.reason && (
            <div className="text-xs text-text-secondary leading-relaxed">{suggestion.reason}</div>
          )}
        </div>
        <button
          type="button"
          onClick={() => { onAccept(suggestion.preset); setDismissed(true); }}
          className="shrink-0 rounded-lg border border-primary/40 bg-card px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary/10 shadow-xs transition-colors cursor-pointer"
        >
          Use Suggestion →
        </button>
      </div>
    </div>
  );
}

// ── Selected Configuration Summary Panel ─────────────────────────────────────

function SelectedConfigSummary({
  preset,
  selectedPreset,
  targetCount,
  activeToolIds,
  totalActiveTools,
}: {
  preset: Preset;
  selectedPreset: string;
  targetCount: number;
  activeToolIds: Set<string>;
  totalActiveTools: number;
}) {
  const [showDetails, setShowDetails] = useState(false);
  const primaryProfile = PRIMARY_PROFILES.find(p => p.id === selectedPreset);

  const title = primaryProfile ? primaryProfile.name : preset.label;
  const tagline = primaryProfile ? primaryProfile.tagline : preset.description;
  const timeEstimate = primaryProfile
    ? primaryProfile.timeEstimate
    : preset.estimated_minutes
      ? `~${preset.estimated_minutes} min`
      : null;
  const moduleCount = primaryProfile ? primaryProfile.moduleCount : preset.tools.length;

  const PresetIcon = primaryProfile ? primaryProfile.icon : preset.icon;
  const isCustom = preset.id === 'custom';
  const isAdaptive = preset.id === 'adaptive';
  const summaryStyle = getPresetStyle(preset.id);

  const availableTools = preset.tools.filter(t => activeToolIds.has(t));
  const inactiveTools = preset.tools.filter(t => !activeToolIds.has(t));
  const hasInactive = inactiveTools.length > 0;

  const overLimit = preset.max_targets !== null && targetCount > preset.max_targets;
  const estTotal = preset.estimated_minutes && preset.max_targets && targetCount > 1
    ? Math.round(preset.estimated_minutes * targetCount)
    : null;

  return (
    <div className="rounded-xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4 transition-all">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border/70">
        <div className="flex items-center gap-3.5">
          <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-xl border', summaryStyle.iconBg, summaryStyle.iconColor, summaryStyle.iconBorder)}>
            <PresetIcon size={20} weight={summaryStyle.weight} />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono uppercase tracking-wider text-text-muted font-semibold">
                Selected configuration:
              </span>
              <h3 className="text-base sm:text-lg font-bold text-text-primary">{title}</h3>
            </div>
            <p className="text-xs sm:text-[13px] text-text-secondary mt-0.5">{tagline}</p>
          </div>
        </div>

        {/* Timing & Module Count Metadata */}
        <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto text-xs font-mono text-text-secondary">
          {timeEstimate && (
            <span className="px-2.5 py-1 rounded-md bg-surface-2 border border-border text-xs font-medium">
              {targetCount > 1 && estTotal ? `~${estTotal}m total` : timeEstimate}
            </span>
          )}
          {!isCustom && !isAdaptive && moduleCount > 0 && (
            <span className="px-2.5 py-1 rounded-md bg-surface-2 border border-border text-xs font-medium">
              {moduleCount} {moduleCount === 1 ? 'module' : 'modules'}
            </span>
          )}
        </div>
      </div>

      {/* Included Modules / Tools */}
      {!isCustom && !isAdaptive && preset.tools.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-text-muted">
            <span>Included modules ({availableTools.length})</span>
            {hasInactive && (
              <span className="text-[11px] text-amber-400">
                {inactiveTools.length} unavailable in workspace
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {availableTools.map(t => (
              <span
                key={t}
                className="rounded-lg px-3 py-1.5 text-xs font-mono border border-border bg-surface-2 text-text-secondary font-medium transition-colors hover:border-border-strong hover:text-text-primary"
              >
                {toolLabel(t)}
              </span>
            ))}
            {inactiveTools.map(t => (
              <span
                key={t}
                className="rounded-lg px-3 py-1.5 text-xs font-mono border border-border bg-surface-1 text-text-muted line-through opacity-60"
              >
                {toolLabel(t)}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Custom Profile Summary */}
      {isCustom && (
        <div className="rounded-lg border border-border bg-surface-1 p-3.5 text-xs sm:text-[13px] text-text-secondary leading-relaxed">
          You will configure individual modules and execution options in the pipeline step. <strong className="text-text-primary">{totalActiveTools} active tools</strong> available in workspace.
        </div>
      )}

      {/* Adaptive Summary */}
      {isAdaptive && (
        <div className="rounded-lg border border-border bg-surface-1 p-3.5 text-xs sm:text-[13px] text-text-secondary leading-relaxed space-y-1">
          <div className="font-semibold text-text-primary">Phase 1: Recon → Phase 2: AI Routing → Phase 3: Targeted Exploits</div>
          <div className="text-xs text-text-muted">Runs preliminary exposure probes, then dynamically invokes verified vulnerability engines.</div>
        </div>
      )}

      {/* Best For Row & Collapsible Execution Details Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2.5 border-t border-border/60 text-xs sm:text-[13px]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-semibold text-text-muted text-xs shrink-0">Best for:</span>
          <span className="text-text-secondary truncate text-xs sm:text-[13px]">{preset.best_for}</span>
        </div>

        {(isAdaptive || hasInactive || overLimit) && (
          <button
            type="button"
            onClick={() => setShowDetails(!showDetails)}
            aria-expanded={showDetails}
            className="text-xs font-semibold text-primary hover:underline flex items-center gap-1 cursor-pointer shrink-0 self-start sm:self-auto"
          >
            {showDetails ? 'Hide execution details' : 'View execution details'}
          </button>
        )}
      </div>

      {/* Collapsible Execution Details */}
      {showDetails && (
        <div className="pt-3 border-t border-border space-y-3">
          {isAdaptive && (
            <div className="space-y-2 rounded-lg border border-border bg-surface-1 p-3 text-xs">
              {[
                { num: '1', label: 'Phase 1: Reconnaissance', desc: 'Web Prober · Headers · DNS Recon · WAF Detector (~5 min)', color: 'text-text-primary' },
                { num: '✦', label: 'Phase 2: AI Routing Engine', desc: 'Analyzes Phase 1 fingerprints & dispatches specialized engines', color: 'text-primary' },
                { num: '2', label: 'Phase 3: Targeted Scan', desc: 'Executes high-confidence vulnerability modules', color: 'text-text-primary' },
              ].map(row => (
                <div key={row.label} className="flex items-start gap-2.5">
                  <span className={cn('font-mono font-bold shrink-0 w-4 text-center', row.color)}>{row.num}</span>
                  <div>
                    <span className={cn('font-semibold block', row.color)}>{row.label}</span>
                    <span className="text-[11px] text-text-muted">{row.desc}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {overLimit && !isCustom && (
            <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-300">
              <ShieldWarning size={16} className="shrink-0 text-amber-400 mt-0.5" />
              <div>
                <div className="font-semibold">{targetCount} targets exceeds recommended maximum of {preset.max_targets}</div>
                <div className="text-[11px] text-amber-300/80 mt-0.5">Estimated runtime: ~{estTotal}m. Consider Quick Check for bulk manifests.</div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Main PresetPicker ─────────────────────────────────────────────────────────

interface PresetPickerProps {
  selectedPreset: string;
  onSelect:       (presetId: string) => void;
  targetCount?:   number;
  stepLabel?:     string;
  targetId?:      string;
}

export function PresetPicker({ selectedPreset, onSelect, targetCount = 1, stepLabel, targetId }: PresetPickerProps) {
  const selectedPresetObj = PRESETS.find(p => p.id === selectedPreset) ?? PRESETS[0];
  const isSecondarySelected = !['quick', 'vuln', 'deep'].includes(selectedPreset);
  const [showAdvanced, setShowAdvanced] = useState<boolean>(() => isSecondarySelected);

  useEffect(() => {
    if (isSecondarySelected) {
      setShowAdvanced(true);
    }
  }, [isSecondarySelected]);

  const { tools: activeTools } = useActiveTools();
  const activeToolIds = new Set(activeTools.map(t => t.id));

  return (
    <div className="flex-1 flex flex-col items-center pt-6 pb-8 px-4 sm:px-6 md:px-8 overflow-y-auto bg-surface-1">
      <div className="w-full max-w-[1050px] space-y-7">
        {/* Step Heading */}
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-text-primary tracking-tight">
            Scan Profile
          </h2>
          <p className="text-xs sm:text-sm text-text-secondary mt-1">
            Choose how thoroughly Pentoolkit should assess this target.
          </p>
        </div>

        {/* Primary 3 Profiles Grid (Quick / Standard / Deep) */}
        <div
          role="radiogroup"
          aria-label="Scan profiles"
          className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 items-stretch"
        >
          {PRIMARY_PROFILES.map((profile) => {
            const isSelected = selectedPreset === profile.id;
            const ProfileIcon = profile.icon;
            const profileStyle = getPresetStyle(profile.id);

            return (
              <button
                key={profile.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => onSelect(profile.id)}
                className={cn(
                  'group relative flex flex-col justify-between rounded-xl border p-5 sm:p-6 text-left transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary select-none',
                  isSelected
                    ? 'border-primary/50 bg-primary/[0.03] ring-1 ring-primary/15 shadow-xs'
                    : 'border-border bg-card hover:border-border-strong hover:bg-surface-2/50'
                )}
              >
                {/* Top Block */}
                <div>
                  {/* Card Header: Icon + Title/Badge + Radio */}
                  <div className="flex items-start justify-between gap-3 pb-3.5">
                    <div className="flex items-center gap-3">
                      <span
                        className={cn(
                          'flex size-10 shrink-0 items-center justify-center rounded-xl border transition-all duration-150',
                          isSelected
                            ? cn(profileStyle.activeBg, 'shadow-xs')
                            : cn(profileStyle.iconBg, profileStyle.iconColor, profileStyle.iconBorder, 'group-hover:scale-105')
                        )}
                      >
                        <ProfileIcon size={20} weight={profileStyle.weight} />
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className={cn(
                              'text-base sm:text-[17px] font-bold tracking-tight',
                              isSelected ? 'text-primary' : 'text-text-primary'
                            )}
                          >
                            {profile.name}
                          </span>
                          {profile.badge && (
                            <span className="inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                              {profile.badge}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-text-secondary mt-0.5 leading-normal">
                          {profile.tagline}
                        </p>
                      </div>
                    </div>

                    {/* Radio Indicator */}
                    <span
                      className={cn(
                        'size-4 rounded-full flex items-center justify-center shrink-0 mt-1 transition-all duration-150',
                        isSelected
                          ? 'border-2 border-primary bg-primary text-white'
                          : 'border border-border bg-card group-hover:border-border-strong'
                      )}
                    >
                      {isSelected && <span className="size-1.5 rounded-full bg-white" />}
                    </span>
                  </div>

                  {/* Timing & Relative Depth Metadata */}
                  <div className="flex items-center justify-between py-2.5 px-0.5 border-y border-border/50 my-3 text-xs font-mono text-text-muted">
                    <span>{profile.timeEstimate}</span>
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-surface-2 border border-border/70 text-text-muted">
                      {profile.relativeDepth}
                    </span>
                  </div>

                  {/* Capability Checklist (3 concise items) */}
                  <ul className="space-y-2.5 text-xs sm:text-[13px] text-text-secondary pt-1">
                    {profile.capabilities.map((cap, i) => (
                      <li key={i} className="flex items-center gap-2.5">
                        <Check
                          size={14}
                          weight="bold"
                          className={cn('shrink-0', isSelected ? 'text-primary' : 'text-text-muted')}
                        />
                        <span className="leading-snug">{cap}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Bottom Module Summary */}
                <div className="pt-3.5 mt-5 border-t border-border/60 flex items-center justify-between text-xs text-text-muted">
                  <span className="font-mono text-xs text-text-muted">{profile.moduleLabel}</span>
                  {isSelected && (
                    <span className="text-xs font-semibold text-primary">Selected</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Advanced configuration Section */}
        <div className="rounded-xl border border-border bg-card shadow-xs overflow-hidden transition-all duration-150">
          {/* Collapsible Header Button */}
          <button
            type="button"
            aria-expanded={showAdvanced}
            aria-controls="advanced-config-panel"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="w-full flex items-center justify-between p-4 sm:p-5 text-left transition-colors hover:bg-surface-2/40 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset select-none"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-violet-500/10 text-violet-500 border border-violet-500/25">
                <SlidersHorizontal size={18} weight="bold" />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm sm:text-[15px] font-semibold text-text-primary">
                    Advanced configuration
                  </h3>
                  {isSecondarySelected && (
                    <span className="inline-flex items-center text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 shrink-0">
                      {selectedPresetObj.label} active
                    </span>
                  )}
                </div>
                <p className="text-xs text-text-secondary mt-0.5 truncate">
                  Fine-tune tools, specialized presets, and scan behavior.
                </p>
              </div>
            </div>

            {/* Right Action */}
            <div className="flex items-center gap-1.5 text-xs font-medium text-text-secondary shrink-0 ml-3">
              <span>{showAdvanced ? 'Hide' : 'Configure'}</span>
              {showAdvanced ? (
                <CaretUp size={13} weight="bold" className="text-text-muted" />
              ) : (
                <CaretRight size={13} weight="bold" className="text-text-muted" />
              )}
            </div>
          </button>

          {/* Expanded Content Panel */}
          {showAdvanced && (
            <div
              id="advanced-config-panel"
              className="border-t border-border p-5 sm:p-6 space-y-6 bg-card"
            >
              {targetId && <AIPresetSuggestion targetId={targetId} onAccept={onSelect} />}

              <div className="space-y-3.5">
                <div className="space-y-1">
                  <h4 className="text-sm font-semibold text-text-primary">
                    Specialized presets
                  </h4>
                  <p className="text-xs text-text-secondary">
                    Choose a focused workflow for a specific assessment goal.
                  </p>
                </div>

                <div
                  role="radiogroup"
                  aria-label="Specialized scan presets"
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5"
                >
                  {PRESETS.filter(p => !['quick', 'vuln', 'deep'].includes(p.id)).map((preset) => {
                    const isSelected = selectedPreset === preset.id;
                    const PresetIcon = preset.icon;
                    const isCustom = preset.id === 'custom';
                    const presetStyle = getPresetStyle(preset.id);

                    return (
                      <button
                        key={preset.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => onSelect(preset.id)}
                        className={cn(
                          'group relative flex flex-col justify-between rounded-xl border p-4 text-left transition-all duration-150 cursor-pointer min-h-[105px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary select-none',
                          isSelected
                            ? 'border-primary/50 bg-primary/[0.03] ring-1 ring-primary/20 shadow-2xs'
                            : isCustom
                              ? 'border-dashed border-border bg-surface-1 hover:border-border-strong hover:bg-surface-2/60'
                              : 'border-border bg-surface-1 hover:border-border-strong hover:bg-surface-2/60'
                        )}
                      >
                        {/* Header Row: Icon + Name + Radio */}
                        <div className="flex items-start justify-between gap-2.5 w-full">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={cn(
                                'flex size-8 shrink-0 items-center justify-center rounded-lg border transition-all duration-150',
                                isSelected
                                  ? cn(presetStyle.activeBg, 'shadow-2xs')
                                  : cn(presetStyle.iconBg, presetStyle.iconColor, presetStyle.iconBorder, 'group-hover:scale-105')
                              )}
                            >
                              <PresetIcon size={16} weight={presetStyle.weight} />
                            </span>
                            <span className={cn(
                              'text-xs sm:text-[13px] font-bold truncate',
                              isSelected ? 'text-primary' : 'text-text-primary'
                            )}>
                              {preset.label}
                            </span>
                          </div>

                          {/* Radio Indicator */}
                          <span
                            className={cn(
                              'size-3.5 rounded-full flex items-center justify-center shrink-0 mt-0.5 transition-all duration-150',
                              isSelected
                                ? 'border-2 border-primary bg-primary text-white'
                                : 'border border-border bg-card group-hover:border-border-strong'
                            )}
                          >
                            {isSelected && <span className="size-1 rounded-full bg-white" />}
                          </span>
                        </div>

                        {/* Description */}
                        <p className="text-xs text-text-muted leading-relaxed line-clamp-2 mt-2">
                          {preset.description}
                        </p>

                        {/* Timing / Footer metadata */}
                        <div className="mt-3 pt-2 border-t border-border/50 flex items-center justify-between text-[11px] font-mono text-text-muted">
                          <span>
                            {preset.estimated_minutes ? `~${preset.estimated_minutes} min` : isCustom ? 'Custom setup' : 'Adaptive'}
                          </span>
                          <span className="text-[11px] text-text-muted">{preset.tools.length > 0 ? `${preset.tools.length} tools` : isCustom ? 'Custom' : '3 phases'}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Selected Configuration Summary Panel (Always visible) */}
        <SelectedConfigSummary
          preset={selectedPresetObj}
          selectedPreset={selectedPreset}
          targetCount={targetCount}
          activeToolIds={activeToolIds}
          totalActiveTools={activeTools.length}
        />
      </div>
    </div>
  );
}

// ── Target input with dropdown ────────────────────────────────────────────────

interface SavedTarget {
  id:               string;
  host:             string;
  name?:            string;
  is_group?:        boolean;
  last_scanned_at?: string | null;
  score?:           number | null;
}

interface TargetInputWithDropdownProps {
  value:           string;
  onChange:        (v: string) => void;
  error:           string | null;
  onClear:         () => void;
  onTargetSelect?: (host: string, id: string) => void;
  placeholder?:    string;
}

export function TargetInputWithDropdown({ value, onChange, error, onClear, onTargetSelect, placeholder }: TargetInputWithDropdownProps) {
  const [targets,        setTargets]        = useState<SavedTarget[]>([]);
  const [open,           setOpen]           = useState(false);
  const [loadingTargets, setLoadingTargets] = useState(false);
  const inputRef     = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  useEffect(() => {
    setLoadingTargets(true);
    targetsAPI.list({ limit: 100 })
      .then(res => {
        const list = res.items as unknown as SavedTarget[];
        setTargets(list.filter(t => !t.is_group));
      })
      .catch(() => setTargets([]))
      .finally(() => setLoadingTargets(false));
  }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const filtered = value.trim()
    ? targets.filter(t =>
      t.host.toLowerCase().includes(value.toLowerCase()) ||
      (t.name ?? '').toLowerCase().includes(value.toLowerCase()))
    : targets;

  const typeLabel = value.includes('/')
    ? 'CIDR'
    : /^\d{1,3}(\.\d{1,3}){3}$/.test(value.trim()) ? 'IP'
    : value.trim() ? 'HOST' : null;

  const [focused, setFocused] = useState(false);

  return (
    <div ref={containerRef} className="relative w-full">
      <div className={cn(
        'flex h-11 w-full items-center rounded-xl border bg-card transition-all duration-150 px-3',
        error ? 'border-red-500/50 ring-2 ring-red-500/20' : focused ? 'border-primary ring-2 ring-primary/20' : 'border-border hover:border-border-strong'
      )}>
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={e => { onChange(e.target.value); onClear(); if (e.target.value.trim()) setOpen(true); }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={e => { if (e.key === 'Escape') { setOpen(false); inputRef.current?.blur(); } }}
          aria-label="Target host or IP address"
          placeholder={placeholder ?? "example.com"}
          className="h-full flex-1 bg-transparent font-mono text-sm text-text-primary outline-none placeholder:text-text-muted"
        />
        <div className="flex shrink-0 items-center gap-2">
          {typeLabel && (
            <span className="rounded bg-primary/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary border border-primary/20 font-mono">
              {typeLabel}
            </span>
          )}
          {targets.length > 0 && (
            <button
              type="button"
              onClick={() => setOpen(o => !o)}
              aria-label={open ? 'Hide saved targets' : 'Show saved targets'}
              aria-expanded={open}
              className="flex size-6 items-center justify-center rounded text-text-muted hover:bg-surface-2 hover:text-text-primary"
            >
              <CaretDown size={14} weight="bold" className={cn('transition-transform duration-150', open && 'rotate-180')} />
            </button>
          )}
        </div>
      </div>

      {error && <p className="mt-1.5 text-xs text-red-400">{error}</p>}

      {open && (
        <div className="absolute top-[calc(100%+6px)] left-0 right-0 z-50 rounded-xl border border-border bg-card shadow-xl max-h-72 overflow-y-auto divide-y divide-border">
          {loadingTargets ? (
            <div className="p-4 text-xs text-text-muted">Loading saved targets…</div>
          ) : filtered.length === 0 ? (
            <div className="p-4 text-xs text-text-muted">
              {value.trim() ? `No saved targets matching "${value}"` : 'No saved targets yet'}
            </div>
          ) : (
            <>
              <div className="px-4 py-2 text-[11px] font-semibold text-text-muted bg-surface-1">
                Saved targets ({filtered.length})
              </div>
              {filtered.map((t) => (
                <div
                  key={t.id}
                  onMouseDown={e => {
                    e.preventDefault();
                    if (onTargetSelect) onTargetSelect(t.host, t.id);
                    else onChange(t.host);
                    onClear();
                    setOpen(false);
                  }}
                  className="flex items-center justify-between px-4 py-2.5 cursor-pointer hover:bg-surface-2 transition-colors"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-semibold text-text-primary">{t.host}</span>
                      {t.name && <span className="text-[11px] text-text-muted">({t.name})</span>}
                    </div>
                    <span className="text-[11px] text-text-muted">Last scanned: {relativeTime(t.last_scanned_at)}</span>
                  </div>
                  {t.score != null && (
                    <span className={cn(
                      'text-xs font-bold px-2 py-0.5 rounded border',
                      t.score >= 80 ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400' : t.score >= 60 ? 'border-amber-500/30 bg-amber-500/10 text-amber-400' : 'border-red-500/30 bg-red-500/10 text-red-400'
                    )}>
                      Score {t.score}
                    </span>
                  )}
                </div>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}

