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
    description: 'DMARC policy enforcement, SPF records, DKIM alignment, and spoofing risk.',
    tools: ['dmarc', 'dns'],
    estimated_minutes: 1, tool_category: 'fast', best_for: 'Email domain authentication, anti-spoofing, phishing protection audits', max_targets: 500,
  },
  {
    id: 'recon', label: 'Reconnaissance', icon: MagnifyingGlass,
    description: 'Discover subdomains, DNS records, takeovers, and attack surface.',
    tools: ['subfinder', 'dns', 'httpx', 'headers', 'takeover'],
    estimated_minutes: 8, tool_category: 'medium', best_for: 'Mapping unknown scope and subdomain exposure', max_targets: 100,
  },
  {
    id: 'network', label: 'Network & Port Recon', icon: HardDrives,
    description: 'Port discovery, running service daemons, and TLS/SSL certificate encryption.',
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
    description: 'Automated parameter discovery and injection testing (SQLi, XSS, Command Injection).',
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
    description: 'Software dependency vulnerabilities and Docker container image scan.',
    tools: ['trivy'],
    estimated_minutes: 3, tool_category: 'fast',
    best_for: 'Docker images, CI/CD pipelines, package audits', max_targets: 50,
  },
  {
    id: 'adaptive', label: 'Adaptive AI Assessment', icon: Sparkle,
    description: 'AI-guided scan. Runs reconnaissance first, then targets verified technologies.',
    tools: [],
    estimated_minutes: 25, tool_category: 'slow',
    best_for: 'Unknown architectures — AI picks precision tools for you',
    max_targets: 5,
  },
  {
    id: 'custom', label: 'Custom Profile', icon: Gear,
    description: 'Hand-pick specific tools and configure individual execution options.',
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
    tagline: 'Fast surface assessment for rapid discovery and exposure checks.',
    timeEstimate: '~2–5 min',
    relativeDepth: 'Fastest',
    icon: Lightning,
    capabilities: [
      'Fast connectivity & web probing',
      'Security headers & CORS misconfigs',
      'DMARC & DNS record validation',
      'Rapid exposure detection',
    ],
    moduleCount: 4,
    moduleLabel: '4 modules · Fast surface',
  },
  {
    id: 'vuln',
    name: 'Standard',
    badge: 'Recommended',
    tagline: 'Balanced security assessment for web applications and infrastructure.',
    timeEstimate: '~15–25 min',
    relativeDepth: 'Balanced',
    icon: ShieldWarning,
    capabilities: [
      'Automated CVE & vulnerability scan',
      'Web server misconfigurations (Nikto)',
      'CMS & technology fingerprinting',
      'WAF firewall & protection checks',
    ],
    moduleCount: 4,
    moduleLabel: '4 modules · Balanced',
  },
  {
    id: 'deep',
    name: 'Deep',
    tagline: 'Comprehensive assessment across ports, services, TLS, and vulnerabilities.',
    timeEstimate: '~45–60 min',
    relativeDepth: 'Deep',
    icon: Target,
    capabilities: [
      'Full port scanning & services (Nmap)',
      'Deep vulnerability & exploit checks',
      'TLS/SSL cipher suite & cert audits',
      'Extended application surface scan',
    ],
    moduleCount: 7,
    moduleLabel: '7 modules · Comprehensive',
  },
];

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

// ── Preset detail panel ───────────────────────────────────────────────────────

function PresetDetail({ preset, targetCount, activeToolIds, totalActiveTools }: {
  preset: Preset;
  targetCount: number;
  activeToolIds: Set<string>;
  totalActiveTools: number;
}) {
  const isCustom   = preset.id === 'custom';
  const isAdaptive = preset.id === 'adaptive';
  const PresetIcon = preset.icon;

  const availableTools = preset.tools.filter(t => activeToolIds.has(t));
  const inactiveTools  = preset.tools.filter(t => !activeToolIds.has(t));
  const hasInactive    = inactiveTools.length > 0;

  const overLimit = preset.max_targets !== null && targetCount > preset.max_targets;
  const estTotal  = preset.estimated_minutes && preset.max_targets
    ? Math.round(preset.estimated_minutes * targetCount)
    : null;

  return (
    <div className="rounded-xl border border-border bg-surface-1 p-4 sm:p-5 shadow-xs space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 pb-3 border-b border-border">
        <div className="flex items-center gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <PresetIcon size={18} weight="regular" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-text-primary">{preset.label}</h3>
            <p className="text-xs text-text-muted mt-0.5">{preset.description}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {preset.estimated_minutes && (
            <span className="text-xs font-mono font-medium text-text-secondary">
              ~{targetCount > 1 && estTotal ? `${estTotal}m total` : `${preset.estimated_minutes}m`}
            </span>
          )}
          <SpeedBadge category={preset.tool_category} />
        </div>
      </div>

      {/* Tools Roster */}
      {!isCustom && !isAdaptive && preset.tools.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-text-secondary">
            <span>Pipeline Tools ({availableTools.length}/{preset.tools.length} active)</span>
            {hasInactive && (
              <span className="rounded px-1.5 py-0.5 text-[10px] bg-amber-500/10 text-amber-400 border border-amber-500/20">
                {inactiveTools.length} unavailable
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {availableTools.map(t => <ToolChip key={t} name={t} />)}
            {inactiveTools.map(t => <ToolChip key={t} name={t} inactive />)}
          </div>
        </div>
      )}

      {/* Adaptive phases */}
      {isAdaptive && (
        <div className="space-y-2.5">
          <div className="text-xs font-semibold text-text-secondary">Execution Lifecycle</div>
          <div className="space-y-2 rounded-lg border border-border bg-card p-3 text-xs">
            {[
              { num: '1', label: 'Phase 1: Recon', desc: 'Web Prober · Headers · DNS Recon · WAF Detector (~5 min)', color: 'text-text-primary' },
              { num: '✦', label: 'Phase 2: AI Routing', desc: 'Analyzes Phase 1 fingerprints & picks vulnerability tools', color: 'text-primary' },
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
        </div>
      )}

      {/* Custom */}
      {isCustom && (
        <div className="rounded-lg border border-border bg-card p-3 text-xs text-text-secondary leading-relaxed">
          You will select and configure specific tools in the next step. <strong className="text-text-primary">{totalActiveTools} active tools</strong> are available in your workspace.
        </div>
      )}

      {/* Best for + max targets */}
      <div className="flex items-start justify-between gap-4 text-xs pt-2 border-t border-border">
        <div>
          <span className="block font-semibold text-text-muted text-[11px]">Recommended for</span>
          <span className="text-text-secondary leading-normal mt-0.5 block">{preset.best_for}</span>
        </div>
        {preset.max_targets && (
          <div className="text-right shrink-0">
            <span className="block font-semibold text-text-muted text-[11px]">Max Targets</span>
            <span className="font-mono font-semibold text-text-primary mt-0.5 block">{preset.max_targets.toLocaleString()}</span>
          </div>
        )}
      </div>

      {/* Over-limit warning */}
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
    <div className="flex-1 flex flex-col items-center pt-5 pb-6 px-4 md:pt-6 md:pb-8 md:px-6 overflow-y-auto bg-surface-1">
      <div className="w-full max-w-[1000px] space-y-6">
        {/* Step Heading */}
        <div>
          <h2 className="text-xl font-semibold text-text-primary tracking-tight">
            Scan Profile
          </h2>
          <p className="text-xs sm:text-sm text-text-secondary mt-1">
            Choose how thoroughly Pentoolkit should assess this target.
          </p>
        </div>

        {/* Primary 3 Profile Cards (3 equal columns on desktop) */}
        <div
          role="radiogroup"
          aria-label="Scan profiles"
          className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 items-stretch"
        >
          {PRIMARY_PROFILES.map((profile) => {
            const isSelected = selectedPreset === profile.id;
            const ProfileIcon = profile.icon;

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
                    ? 'border-primary/60 bg-primary/[0.04] ring-1 ring-primary/20 shadow-xs'
                    : 'border-border bg-card hover:border-border-strong hover:bg-surface-2/60'
                )}
              >
                {/* Top Block */}
                <div className="space-y-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={cn(
                          'flex size-9 shrink-0 items-center justify-center rounded-lg border transition-colors',
                          isSelected
                            ? 'bg-primary text-white border-primary'
                            : 'bg-surface-2 text-text-secondary border-border group-hover:text-text-primary'
                        )}
                      >
                        <ProfileIcon size={18} weight={isSelected ? 'bold' : 'regular'} />
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className={cn(
                              'text-base font-bold tracking-tight',
                              isSelected ? 'text-primary' : 'text-text-primary'
                            )}
                          >
                            {profile.name}
                          </span>
                          {profile.badge && (
                            <span className="inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/25">
                              {profile.badge}
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] font-mono text-text-muted">
                          {profile.timeEstimate} · {profile.relativeDepth}
                        </span>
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

                  {/* Tagline */}
                  <p className="text-xs text-text-secondary leading-relaxed min-h-[34px]">
                    {profile.tagline}
                  </p>

                  {/* Capability Checklist */}
                  <ul className="space-y-2 pt-1 text-xs text-text-secondary">
                    {profile.capabilities.map((cap, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <Check
                          size={13}
                          weight="bold"
                          className={cn('shrink-0 mt-0.5', isSelected ? 'text-primary' : 'text-text-muted')}
                        />
                        <span className="leading-tight">{cap}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Bottom Module Summary */}
                <div className="pt-4 mt-4 border-t border-border/80 flex items-center justify-between text-xs text-text-muted">
                  <span className="font-mono text-[11px]">{profile.moduleLabel}</span>
                  {isSelected && (
                    <span className="text-[11px] font-semibold text-primary">Selected</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Advanced configuration Collapsible Area */}
        <div className="space-y-3 pt-1">
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="w-full flex items-center justify-between p-4 rounded-xl border border-border bg-card hover:bg-surface-2/60 transition-colors cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <div className="flex items-center gap-3">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-text-secondary border border-border">
                <SlidersHorizontal size={15} />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-text-primary">
                  Advanced configuration
                </h3>
                <p className="text-xs text-text-muted mt-0.5">
                  Specialized scan presets (Recon, Network, Injection, Container), AI Routing, or custom tool selection.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs font-medium text-text-secondary shrink-0 ml-3">
              <span>{showAdvanced ? 'Hide' : 'Configure'}</span>
              <CaretDown size={14} className={cn('transition-transform duration-200', showAdvanced && 'rotate-180')} />
            </div>
          </button>

          {showAdvanced && (
            <div className="p-4 sm:p-5 rounded-xl border border-border bg-card space-y-5">
              {targetId && <AIPresetSuggestion targetId={targetId} onAccept={onSelect} />}

              <div className="space-y-3">
                <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                  Specialized Presets & Custom Pipelines
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {PRESETS.filter(p => !['quick', 'vuln', 'deep'].includes(p.id)).map((preset) => {
                    const isSelected = selectedPreset === preset.id;
                    const PresetIcon = preset.icon;

                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => onSelect(preset.id)}
                        className={cn(
                          'group flex items-start gap-3 rounded-lg border p-3 text-left transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                          isSelected
                            ? 'border-primary bg-primary/[0.05] ring-1 ring-primary/20'
                            : 'border-border bg-surface-1 hover:border-border-strong hover:bg-surface-2'
                        )}
                      >
                        <span className={cn(
                          'flex size-7 shrink-0 items-center justify-center rounded-md transition-colors mt-0.5',
                          isSelected ? 'bg-primary text-white' : 'bg-surface-2 text-text-secondary group-hover:text-text-primary'
                        )}>
                          <PresetIcon size={14} weight="regular" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className={cn(
                              'text-xs font-semibold',
                              isSelected ? 'text-primary' : 'text-text-primary'
                            )}>
                              {preset.label}
                            </span>
                            {preset.estimated_minutes && (
                              <span className="text-[10px] font-mono text-text-muted">
                                ~{preset.estimated_minutes}m
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-text-muted mt-0.5 line-clamp-2 leading-relaxed">
                            {preset.description}
                          </p>
                        </div>
                        {isSelected && (
                          <CheckCircle size={15} weight="fill" className="text-primary shrink-0 mt-0.5" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Selected Preset Details Panel */}
              <div className="pt-2">
                <PresetDetail
                  preset={selectedPresetObj}
                  targetCount={targetCount}
                  activeToolIds={activeToolIds}
                  totalActiveTools={activeTools.length}
                />
              </div>
            </div>
          )}
        </div>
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

