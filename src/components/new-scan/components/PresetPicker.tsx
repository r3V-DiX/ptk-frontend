// Path: src/components/new-scan/components/PresetPicker.tsx
// Authoritative Step 2 (Scan Profile) Redesign matching Step 1 (Target Scope) Design Language
// Features: Core Profiles, Specialized Presets, and Integrated Custom Profile with Granular Parameter Configuration

'use client';

import React, { useState, useMemo, useCallback } from 'react';
import {
  Zap,
  Shield,
  Target,
  Sliders,
  ChevronDown,
  ChevronUp,
  Check,
  Lock,
  Mail,
  Search,
  Code2,
  Server,
  Bug,
  ShieldCheck,
  Cloud,
  Box,
  Sparkles,
  Settings2,
  Clock,
  Wrench,
  RotateCcw,
  CheckCircle2,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import {
  TOOLS,
  getTool,
  getToolDefaults,
  getToolDisplayName,
  type ToolDefinition,
  type ToolOptionField,
} from '@/lib/config/tools';
import { FieldView } from '../shared';
import { type EnrichedPreset } from '@/features/scans/hooks/use-scan-presets';
import { ProfileMap, type ProfileMapModule } from './ProfileMap';
import '../target-scope.css';

// ── Backward Compatible Stubs for Legacy Modals ──────────────────────────────
export function AIPresetSuggestion({
  targetId: _targetId,
  onAccept: _onAccept,
}: {
  targetId: string;
  onAccept: (preset: string) => void;
}) {
  return null;
}

export function toolLabel(toolId: string): string {
  return getToolDisplayName(toolId);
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
    description: 'Dedicated cryptographic & certificate inspection: X.509 chain of trust, expiry, SAN matching, deprecated protocols, weak ciphers, and CAA defense.',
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
    tools: ['httpx', 'waf', 'headers', 'whatweb', 'dns', 'takeover', 'subfinder'],
    estimated_minutes: 8,
    tool_category: 'medium',
    best_for: 'Mapping unknown scope and subdomain exposure',
    max_targets: 200,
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
    tools: ['nmap', 'nuclei', 'nikto', 'tlsinfo', 'headers', 'cors', 'waf', 'js_hunter'],
    estimated_minutes: 45,
    tool_category: 'slow',
    best_for: 'Comprehensive penetration tests and pre-audit readiness',
    max_targets: 10,
  },
  {
    id: 'container',
    label: 'Container Scan',
    description: 'Vulnerability scanning for container images and repositories.',
    tools: ['trivy'],
    estimated_minutes: 3,
    tool_category: 'fast',
    best_for: 'Docker images and container repositories',
    max_targets: 50,
  },
  {
    id: 'adaptive',
    label: 'Adaptive Scan (AI)',
    description: 'AI-guided scanning: probes the target, analyzes technologies, and runs targeted tools.',
    tools: ['httpx', 'headers', 'dns', 'waf'],
    estimated_minutes: null,
    tool_category: null,
    best_for: 'Automated intelligence-led scanning with dynamic tool selection',
    max_targets: 5,
  },
  {
    id: 'custom',
    label: 'Custom Tools',
    description: 'Select individual security tools manually. Tailored parameters.',
    tools: [],
    estimated_minutes: null,
    tool_category: null,
    best_for: 'Specific security assessments requiring exact tool selection',
    max_targets: null,
  },
];

// ── Tool Category Mapping ────────────────────────────────────────────────────
export const TOOL_CATEGORY_MAP: Record<
  string,
  { category: 'Recon' | 'Web App' | 'Network' | 'Crypto & Email'; code: string; color: string }
> = {
  httpx: { category: 'Recon', code: 'R', color: '#4f46e5' },
  subfinder: { category: 'Recon', code: 'R', color: '#4f46e5' },
  theharvester: { category: 'Recon', code: 'R', color: '#4f46e5' },
  whatweb: { category: 'Recon', code: 'R', color: '#4f46e5' },
  dns: { category: 'Recon', code: 'R', color: '#4f46e5' },
  takeover: { category: 'Recon', code: 'R', color: '#4f46e5' },
  gau: { category: 'Recon', code: 'R', color: '#4f46e5' },
  s3scanner: { category: 'Recon', code: 'R', color: '#4f46e5' },

  headers: { category: 'Web App', code: 'W', color: '#0284c7' },
  waf: { category: 'Web App', code: 'W', color: '#0284c7' },
  cors: { category: 'Web App', code: 'W', color: '#0284c7' },
  nuclei: { category: 'Web App', code: 'W', color: '#0284c7' },
  nikto: { category: 'Web App', code: 'W', color: '#0284c7' },
  wpscan: { category: 'Web App', code: 'W', color: '#0284c7' },
  arjun: { category: 'Web App', code: 'W', color: '#0284c7' },
  sqlmap: { category: 'Web App', code: 'W', color: '#0284c7' },
  dalfox: { category: 'Web App', code: 'W', color: '#0284c7' },
  commix: { category: 'Web App', code: 'W', color: '#0284c7' },
  ffuf: { category: 'Web App', code: 'W', color: '#0284c7' },
  js_hunter: { category: 'Web App', code: 'W', color: '#0284c7' },
  trivy: { category: 'Web App', code: 'W', color: '#0284c7' },

  nmap: { category: 'Network', code: 'N', color: '#7c3aed' },

  tlsinfo: { category: 'Crypto & Email', code: 'C', color: '#0f9d6b' },
  dmarc: { category: 'Crypto & Email', code: 'C', color: '#0f9d6b' },
};

export interface ModuleItem {
  id: string;
  name: string;
  desc: string;
  category: 'Recon' | 'Web App' | 'Network' | 'Crypto & Email';
  code: string;
  color: string;
}

export const ALL_MODULES: ModuleItem[] = TOOLS.map((t) => {
  const catInfo = TOOL_CATEGORY_MAP[t.id] ?? {
    category: 'Web App',
    code: 'W',
    color: '#0284c7',
  };
  return {
    id: t.id,
    name: t.displayName || t.label,
    desc: t.desc,
    category: catInfo.category,
    code: catInfo.code,
    color: catInfo.color,
  };
});

export const MODULE_MAP = new Map<string, ModuleItem>(ALL_MODULES.map((m) => [m.id, m]));

// ── Profile Definitions ──────────────────────────────────────────────────────
export interface ProfileDefinition {
  id: string;
  name: string;
  tagline: string;
  badge?: string;
  depthTag: string;
  timeEstimate: string;
  baseMinutes: number;
  icon: React.ElementType;
  iconBg: string;
  iconColor: string;
  capabilities: string[];
  moduleIds: string[];
  bestFor: string;
  maxTargets?: number;
}

export const CORE_PROFILES: ProfileDefinition[] = [
  {
    id: 'quick',
    name: 'Quick',
    tagline: 'Fast surface & perimeter assessment',
    depthTag: 'FASTEST',
    timeEstimate: '~1 min',
    baseMinutes: 1,
    icon: Zap,
    iconBg: 'var(--soft)',
    iconColor: 'var(--brand)',
    capabilities: [
      'Reachability & ingress protocols',
      'Web defense headers & WAF check',
      'CORS, email & DNS hygiene',
    ],
    moduleIds: ['httpx', 'headers', 'waf', 'cors', 'dmarc', 'dns'],
    bestFor: 'Daily monitoring, perimeter health checks, and instant first look at any target',
    maxTargets: 500,
  },
  {
    id: 'vuln',
    name: 'Standard',
    tagline: 'Balanced security assessment',
    badge: 'Recommended',
    depthTag: 'BALANCED',
    timeEstimate: '~20 min',
    baseMinutes: 20,
    icon: Shield,
    iconBg: 'color-mix(in srgb, var(--brand) 15%, transparent)',
    iconColor: 'var(--brand)',
    capabilities: [
      'Community CVE & vulnerability scan',
      'Web server & CMS flaw inspection',
      'Misconfigurations & exposed panels',
    ],
    moduleIds: ['nuclei', 'nikto', 'wpscan', 'waf'],
    bestFor: 'Finding exploitable vulnerabilities, unpatched CVEs, and web weaknesses',
    maxTargets: 20,
  },
  {
    id: 'deep',
    name: 'Deep',
    tagline: 'Exhaustive infrastructure audit',
    depthTag: 'DEEP',
    timeEstimate: '~45 min',
    baseMinutes: 45,
    icon: Target,
    iconBg: 'color-mix(in srgb, #e11d48 12%, transparent)',
    iconColor: '#e11d48',
    capabilities: [
      'Full port scan & daemon detection',
      'Deep vulnerability & exploit checks',
      'Client JavaScript & shadow APIs',
    ],
    moduleIds: ['nmap', 'nuclei', 'nikto', 'tlsinfo', 'headers', 'cors', 'waf', 'js_hunter'],
    bestFor: 'Comprehensive penetration tests, full client audits, and deep surface reviews',
    maxTargets: 10,
  },
];

export interface SpecializedPresetDef {
  id: string;
  name: string;
  tagline: string;
  timeEstimate: string;
  baseMinutes: number;
  icon: React.ElementType;
  iconColor: string;
  iconBg: string;
  moduleIds: string[];
  bestFor: string;
  maxTargets?: number;
}

export const SPECIALIZED_PRESETS: SpecializedPresetDef[] = [
  {
    id: 'ssl_cert',
    name: 'SSL/TLS & Certificate',
    tagline: 'Dedicated cryptographic & certificate inspection',
    timeEstimate: '~1 min',
    baseMinutes: 1,
    icon: Lock,
    iconColor: 'var(--ok)',
    iconBg: 'color-mix(in srgb, var(--ok) 12%, transparent)',
    moduleIds: ['tlsinfo'],
    bestFor: 'Certificate lifecycle tracking, cryptographic compliance, and transport security audits',
    maxTargets: 500,
  },
  {
    id: 'email',
    name: 'Email Security & Spoofing',
    tagline: 'Assess DMARC, SPF, DKIM, and spoofing exposure',
    timeEstimate: '~1 min',
    baseMinutes: 1,
    icon: Mail,
    iconColor: '#0284c7',
    iconBg: 'color-mix(in srgb, #0284c7 12%, transparent)',
    moduleIds: ['dmarc', 'dns'],
    bestFor: 'Email domain authentication, anti-spoofing, phishing protection audits',
    maxTargets: 500,
  },
  {
    id: 'recon',
    name: 'Reconnaissance',
    tagline: 'Perimeter mapping, DNS, subdomains, WAF',
    timeEstimate: '~1 min',
    baseMinutes: 1,
    icon: Search,
    iconColor: 'var(--brand)',
    iconBg: 'var(--soft)',
    moduleIds: ['httpx', 'waf', 'headers', 'whatweb', 'dns', 'takeover', 'subfinder'],
    bestFor: 'New targets, mapping perimeter technologies and attack surface quickly',
    maxTargets: 200,
  },
  {
    id: 'api',
    name: 'API & Client Security',
    tagline: 'Discover shadow APIs, client secrets, and CORS flaws',
    timeEstimate: '~3 min',
    baseMinutes: 3,
    icon: Code2,
    iconColor: '#0d9488',
    iconBg: 'color-mix(in srgb, #0d9488 12%, transparent)',
    moduleIds: ['httpx', 'js_hunter', 'cors', 'headers', 'arjun'],
    bestFor: 'Single-page apps, REST/GraphQL APIs, modern frontend security auditing',
    maxTargets: 50,
  },
  {
    id: 'recon_v2',
    name: 'Recon (Beta · Native)',
    tagline: 'Experimental native-pipeline reconnaissance',
    timeEstimate: '~2 min',
    baseMinutes: 2,
    icon: Sparkles,
    iconColor: '#8b5cf6',
    iconBg: 'color-mix(in srgb, #8b5cf6 12%, transparent)',
    moduleIds: ['httpx', 'dns', 'takeover', 'headers', 'subfinder'],
    bestFor: 'Early testing of the high-speed native reconnaissance pipeline',
    maxTargets: 50,
  },
  {
    id: 'network',
    name: 'Network & Port Recon',
    tagline: 'Port discovery, running services, and TLS daemons',
    timeEstimate: '~5 min',
    baseMinutes: 5,
    icon: Server,
    iconColor: '#7c3aed',
    iconBg: 'color-mix(in srgb, #7c3aed 12%, transparent)',
    moduleIds: ['nmap', 'tlsinfo'],
    bestFor: 'Port scanning, service enumeration, and network infrastructure audits',
    maxTargets: 50,
  },
  {
    id: 'injection',
    name: 'Web Injection Suite',
    tagline: 'Automated testing for SQLi, XSS, and command injection',
    timeEstimate: '~15 min',
    baseMinutes: 15,
    icon: Bug,
    iconColor: '#d97706',
    iconBg: 'color-mix(in srgb, #d97706 12%, transparent)',
    moduleIds: ['arjun', 'sqlmap', 'dalfox', 'commix', 'cors'],
    bestFor: 'Dynamic web application security testing and input fuzzing',
    maxTargets: 10,
  },
  {
    id: 'owasp',
    name: 'OWASP Top 10 Audit',
    tagline: 'Comprehensive web app audit mapped to OWASP Top 10',
    timeEstimate: '~18 min',
    baseMinutes: 18,
    icon: ShieldCheck,
    iconColor: '#059669',
    iconBg: 'color-mix(in srgb, #059669 12%, transparent)',
    moduleIds: [
      'httpx',
      'whatweb',
      'headers',
      'cors',
      'tlsinfo',
      'nuclei',
      'dalfox',
      'nikto',
      'arjun',
      'js_hunter',
    ],
    bestFor: 'OWASP compliance audits, web application security baselines',
    maxTargets: 20,
  },
  {
    id: 'cloud',
    name: 'Cloud Storage & Container',
    tagline: 'Security audit for S3 buckets and container images',
    timeEstimate: '~3 min',
    baseMinutes: 3,
    icon: Cloud,
    iconColor: '#0284c7',
    iconBg: 'color-mix(in srgb, #0284c7 12%, transparent)',
    moduleIds: ['trivy', 's3scanner'],
    bestFor: 'Docker images, AWS S3 storage buckets, cloud misconfigurations',
    maxTargets: 50,
  },
  {
    id: 'container',
    name: 'Container Scan',
    tagline: 'CVE scan for Docker images and repo dependencies',
    timeEstimate: '~3 min',
    baseMinutes: 3,
    icon: Box,
    iconColor: '#0891b2',
    iconBg: 'color-mix(in srgb, #0891b2 12%, transparent)',
    moduleIds: ['trivy'],
    bestFor: 'Docker images, CI/CD pipelines, dependency audits',
    maxTargets: 50,
  },
  {
    id: 'adaptive',
    name: 'Adaptive AI Assessment',
    tagline: 'AI-guided two-phase scan routing precision tools',
    timeEstimate: '~25 min',
    baseMinutes: 25,
    icon: Sparkles,
    iconColor: '#9333ea',
    iconBg: 'color-mix(in srgb, #9333ea 12%, transparent)',
    moduleIds: ['httpx', 'headers', 'dns', 'waf'],
    bestFor: 'Unknown targets — AI runs reconnaissance then picks precision exploit tools',
    maxTargets: 5,
  },
];

export const PRIMARY_PROFILES = CORE_PROFILES;

export function getPreset(
  id: string
):
  | (ProfileDefinition & {
      label: string;
      max_targets?: number | null;
      tools: string[];
      estimated_minutes?: number | null;
    })
  | undefined {
  const p = PRESETS.find((preset) => preset.id === id);
  const core = CORE_PROFILES.find((c) => c.id === id);
  const spec = SPECIALIZED_PRESETS.find((s) => s.id === id);
  if (p) {
    return {
      id: p.id,
      name: p.label,
      label: p.label,
      tagline: p.description,
      depthTag: p.tool_category?.toUpperCase() || 'CUSTOM',
      timeEstimate: p.estimated_minutes ? `~${p.estimated_minutes} min` : 'Custom',
      baseMinutes: p.estimated_minutes || 1,
      icon: core?.icon || spec?.icon || Zap,
      iconBg: core?.iconBg || spec?.iconBg || 'var(--soft)',
      iconColor: core?.iconColor || spec?.iconColor || 'var(--brand)',
      capabilities: [p.description],
      moduleIds: p.tools,
      tools: p.tools,
      bestFor: p.best_for,
      maxTargets: p.max_targets ?? undefined,
      max_targets: p.max_targets,
      estimated_minutes: p.estimated_minutes,
    };
  }
  if (core) {
    return {
      ...core,
      label: core.name,
      tools: core.moduleIds,
      estimated_minutes: core.baseMinutes,
      max_targets: core.maxTargets ?? null,
    };
  }
  if (spec) {
    return {
      ...spec,
      label: spec.name,
      depthTag: 'SPECIALIZED',
      capabilities: [spec.tagline],
      tools: spec.moduleIds,
      estimated_minutes: spec.baseMinutes,
      max_targets: spec.maxTargets ?? null,
    };
  }
  return undefined;
}

export interface PresetPickerProps {
  selectedPreset: string;
  onSelect: (presetId: string) => void;
  targetCount?: number;
  stepLabel?: string;
  targetId?: string;
  target?: string;
  targets?: string;
  onEditTarget?: () => void;
  isPlatformAdmin?: boolean;
  presets?: EnrichedPreset[];
  // Tools and options state for Custom Profile
  toolsState?: {
    selectedTools: string[];
    options: Record<string, Record<string, any>>;
    activeTab?: string | null;
  };
  toolsHandlers?: {
    onCheck: (id: string) => void;
    onSelectAll?: (tools: ToolDefinition[]) => void;
    onClearAll: () => void;
    onFieldChange: (toolId: string, key: string, val: any) => void;
    getNonDefaults: (toolId: string) => number;
    onResetDefaults?: (toolId: string) => void;
    onOpen?: (id: string) => void;
  };
  activeTools?: ToolDefinition[];
  isScheduled?: boolean;
}

export function PresetPicker({
  selectedPreset,
  onSelect,
  targetCount = 1,
  target,
  targets,
  onEditTarget,
  presets,
  toolsState,
  toolsHandlers,
  activeTools = TOOLS,
  isScheduled = false,
}: PresetPickerProps) {
  // ── Parse all selected targets (Step 1 support for single & multiple) ───────
  const selectedTargetsList = useMemo(() => {
    const list: string[] = [];
    if (targets && typeof targets === 'string') {
      const parsed = targets
        .split(/[\r\n,;]+/)
        .map((t) => t.trim())
        .filter(Boolean);
      list.push(...parsed);
    }
    if (list.length === 0 && target && typeof target === 'string') {
      const trimmed = target.trim();
      if (trimmed) {
        list.push(trimmed);
      }
    }
    const seen = new Set<string>();
    return list.filter((t) => {
      const lower = t.toLowerCase();
      if (seen.has(lower)) return false;
      seen.add(lower);
      return true;
    });
  }, [targets, target]);

  // ── Find selected profile definition ───────────────────────────────────────
  const activeProfileDef = useMemo(() => {
    const core = CORE_PROFILES.find((p) => p.id === selectedPreset);
    if (core) {
      const live = presets?.find((pr) => pr.id === core.id);
      return {
        ...core,
        moduleIds: live?.tools?.length ? live.tools : core.moduleIds,
        baseMinutes: live?.estimated_minutes ?? core.baseMinutes,
        timeEstimate: live?.estimated_minutes ? `~${live.estimated_minutes} min` : core.timeEstimate,
        maxTargets: live?.max_targets ?? core.maxTargets,
      };
    }
    const spec = SPECIALIZED_PRESETS.find((p) => p.id === selectedPreset);
    if (spec) {
      const live = presets?.find((pr) => pr.id === spec.id);
      return {
        ...spec,
        depthTag: 'SPECIALIZED',
        capabilities: [spec.tagline],
        moduleIds: live?.tools?.length ? live.tools : spec.moduleIds,
        baseMinutes: live?.estimated_minutes ?? spec.baseMinutes,
        timeEstimate: live?.estimated_minutes ? `~${live.estimated_minutes} min` : spec.timeEstimate,
        maxTargets: live?.max_targets ?? spec.maxTargets,
      };
    }
    if (selectedPreset === 'custom') {
      return {
        id: 'custom',
        name: 'Custom Profile',
        tagline: 'Tailored tool pipeline and custom scan parameters',
        depthTag: 'CUSTOM',
        timeEstimate: 'Custom',
        baseMinutes: 10,
        icon: Settings2,
        iconBg: 'var(--soft)',
        iconColor: 'var(--brand)',
        capabilities: ['Custom selected tools', 'Granular parameter configuration'],
        moduleIds: toolsState?.selectedTools ?? [],
        bestFor: 'Tailored security assessments and manual tool pipelines',
        maxTargets: undefined as number | undefined,
      };
    }
    return CORE_PROFILES[0];
  }, [selectedPreset, presets, toolsState?.selectedTools]);

  // ── Advanced Drawer state & sub-tab (Specialized vs Custom Profile) ─────────
  // Default to OPEN as requested
  const [isAdvOpen, setIsAdvOpen] = useState(true);
  const [advSubTab, setAdvSubTab] = useState<'presets' | 'custom'>(() =>
    selectedPreset === 'custom' ? 'custom' : 'presets'
  );

  // ── Custom Profile Category Filter & Focused Tool State ─────────────────────
  const [catFilter, setCatFilter] = useState<'all' | 'Recon' | 'Web App' | 'Network' | 'Crypto & Email'>('all');
  const [focusedToolId, setFocusedToolId] = useState<string>('nmap');
  const cfgBodyRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (cfgBodyRef.current) {
      cfgBodyRef.current.scrollTop = 0;
    }
  }, [focusedToolId]);

  // Currently selected tool IDs
  const effectiveSelectedTools = useMemo(() => {
    if (selectedPreset === 'custom') {
      return toolsState?.selectedTools ?? [];
    }
    return activeProfileDef.moduleIds;
  }, [selectedPreset, toolsState?.selectedTools, activeProfileDef.moduleIds]);

  // ── Profile Selection Handler ─────────────────────────────────────────────
  const handleSelectProfile = (presetId: string) => {
    onSelect(presetId);
    if (presetId === 'custom') {
      setAdvSubTab('custom');
    }
  };

  // ── Tool Toggle Handler in Custom Profile ──────────────────────────────────
  const handleToggleTool = (toolId: string) => {
    if (selectedPreset !== 'custom') {
      onSelect('custom');
      setAdvSubTab('custom');
    }
    if (toolsHandlers) {
      toolsHandlers.onCheck(toolId);
    }
    setFocusedToolId(toolId);
  };

  // ── Bulk Tools Selection in Custom Profile ─────────────────────────────────
  const handleSelectAllCategory = (toolsToSelect: ToolDefinition[]) => {
    if (selectedPreset !== 'custom') {
      onSelect('custom');
      setAdvSubTab('custom');
    }
    if (toolsHandlers?.onSelectAll) {
      toolsHandlers.onSelectAll(toolsToSelect);
    } else if (toolsHandlers?.onCheck) {
      toolsToSelect.forEach((t) => {
        if (!effectiveSelectedTools.includes(t.id)) {
          toolsHandlers.onCheck(t.id);
        }
      });
    }
  };

  const handleClearAllTools = () => {
    if (selectedPreset !== 'custom') {
      onSelect('custom');
      setAdvSubTab('custom');
    }
    if (toolsHandlers?.onClearAll) {
      toolsHandlers.onClearAll();
    }
  };

  // ── Filtered Tools for Custom Profile ──────────────────────────────────────
  const displayTools = useMemo(() => {
    return activeTools.map((t) => {
      const catInfo = TOOL_CATEGORY_MAP[t.id] ?? {
        category: 'Web App' as const,
        code: 'W',
        color: '#0284c7',
      };
      return {
        ...t,
        categoryName: catInfo.category,
        code: catInfo.code,
        catColor: catInfo.color,
      };
    });
  }, [activeTools]);

  const filteredTools = useMemo(() => {
    if (catFilter === 'all') return displayTools;
    return displayTools.filter((t) => t.categoryName === catFilter);
  }, [displayTools, catFilter]);

  // Focused tool definition for option inspector
  const focusedToolDef = useMemo(() => {
    return activeTools.find((t) => t.id === focusedToolId) ?? activeTools[0] ?? TOOLS[0];
  }, [activeTools, focusedToolId]);

  // Options for focused tool
  const focusedToolOptions = useMemo(() => {
    return toolsState?.options?.[focusedToolDef.id] ?? getToolDefaults(focusedToolDef.id, activeTools);
  }, [toolsState?.options, focusedToolDef.id, activeTools]);

  const focusedToolNonDefaults = useMemo(() => {
    if (!toolsHandlers?.getNonDefaults) return 0;
    return toolsHandlers.getNonDefaults(focusedToolDef.id);
  }, [toolsHandlers, focusedToolDef.id]);

  // Category counts
  const catCounts = useMemo(() => {
    const counts = { all: displayTools.length, Recon: 0, 'Web App': 0, Network: 0, 'Crypto & Email': 0 };
    displayTools.forEach((t) => {
      if (counts[t.categoryName] !== undefined) {
        counts[t.categoryName]++;
      }
    });
    return counts;
  }, [displayTools]);

  // ── Active Modules List for Profile Intelligence ───────────────────────────
  const activeModulesList = useMemo(() => {
    return effectiveSelectedTools
      .map((id) => {
        const item = MODULE_MAP.get(id);
        if (item) return item;
        const tool = getTool(id, activeTools);
        const catInfo = TOOL_CATEGORY_MAP[id] ?? { category: 'Web App' as const, code: 'W', color: '#0284c7' };
        return {
          id,
          name: tool?.displayName || tool?.label || id,
          desc: tool?.desc || 'Detection module',
          category: catInfo.category,
          code: catInfo.code,
          color: catInfo.color,
        };
      })
      .filter(Boolean);
  }, [effectiveSelectedTools, activeTools]);

  const totalActiveModules = activeModulesList.length;

  // ── ProfileMap orbiting node data ──────────────────────────────────────────
  const profileMapModules: ProfileMapModule[] = useMemo(() => {
    return activeModulesList.map((m) => ({
      id: m.id,
      label: m.name,
      code: m.code,
      cat: m.category,
      color: m.color,
    }));
  }, [activeModulesList]);

  // ── Module Coverage category counts for stacked bar ────────────────────────
  const categoryCounts = useMemo(() => {
    const counts = { Recon: 0, 'Web App': 0, Network: 0, 'Crypto & Email': 0 };
    activeModulesList.forEach((m) => {
      if (counts[m.category] !== undefined) {
        counts[m.category]++;
      }
    });
    return counts;
  }, [activeModulesList]);

  // ── Dynamic Estimated Duration ─────────────────────────────────────────────
  const targetMultiplier = targetCount > 1 ? 1 + (targetCount - 1) * 0.25 : 1;
  const estimatedMinutes = useMemo(() => {
    if (selectedPreset === 'custom') {
      const base = Math.max(1, Math.round(totalActiveModules * 1.5));
      return Math.round(base * targetMultiplier);
    }
    return Math.max(
      totalActiveModules > 0 ? 1 : 0,
      Math.round(activeProfileDef.baseMinutes * targetMultiplier)
    );
  }, [selectedPreset, totalActiveModules, activeProfileDef.baseMinutes, targetMultiplier]);

  return (
    <div className="ptk-target-scope">
      <div className="cols preset-step-cols">
        {/* ══════════════════════════════════════════════════════════════════════ */}
        {/* LEFT COLUMN: Core Profiles & Advanced Configuration Drawer          */}
        {/* ══════════════════════════════════════════════════════════════════════ */}
        <section className="card rv" id="L">
          {/* Card Header matching Unified Pentoolkit Design */}
          <div className="ch">
            <div className="ttl">
              <span className="gi">
                <Zap className="ico" />
              </span>
              <div>
                <h2>Scan profile</h2>
              </div>
            </div>
            {/* Note: Change Scope button omitted here per Change 1; onEditTarget & target props preserved and rendered in right panel */}
          </div>

          <div className="pbody">
            {/* ── Section 1 Header: Core Profiles ── */}
            <div className="sec-header-row">
              <h3 className="sec-heading">Core Assessment Profiles</h3>
              <span className="sec-badge">3 Depth Levels</span>
              {/* sec-eyebrow omitted per header layout specification */}
            </div>

          {/* ── 3 Core Assessment Profiles (3-Column Grid) ── */}
          <div className="pgrid">
            {CORE_PROFILES.map((p) => {
              const isSelected = selectedPreset === p.id;
              const IconComponent = p.icon;

              return (
                <div
                  key={p.id}
                  onClick={() => handleSelectProfile(p.id)}
                  className={cn('pcard', isSelected && 'on')}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div
                        className="pcard-ico"
                        style={{
                          width: '30px',
                          height: '30px',
                          borderRadius: '8px',
                          background: p.iconBg,
                          color: p.iconColor,
                          display: 'grid',
                          placeItems: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <IconComponent size={15} strokeWidth={2.4} />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text)' }}>
                            {p.name}
                          </span>
                          {p.badge && (
                            <span
                              style={{
                                fontSize: '9.5px',
                                fontWeight: 700,
                                padding: '1px 6px',
                                borderRadius: '99px',
                                background: 'color-mix(in srgb, var(--brand) 15%, transparent)',
                                color: 'var(--brand)',
                                border: '1px solid color-mix(in srgb, var(--brand) 30%, transparent)',
                              }}
                            >
                              {p.badge}
                            </span>
                          )}
                        </div>
                        <p style={{ margin: '1px 0 0', fontSize: '11px', color: 'var(--mute)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {p.tagline}
                        </p>
                      </div>
                    </div>

                    <div className="prad">
                      {isSelected && <i />}
                    </div>
                  </div>

                  {/* Time & Depth Tag Row */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '8px' }}>
                    <span
                      className="mono"
                      style={{
                        fontSize: '11px',
                        fontWeight: 600,
                        padding: '2px 7px',
                        borderRadius: '6px',
                        background: 'var(--surface)',
                        border: '1px solid var(--line)',
                        color: 'var(--text)',
                      }}
                    >
                      {p.timeEstimate}
                    </span>
                    <span
                      style={{
                        fontSize: '9.5px',
                        fontWeight: 700,
                        letterSpacing: '.05em',
                        color: 'var(--mute)',
                        textTransform: 'uppercase',
                      }}
                    >
                      {p.depthTag}
                    </span>
                  </div>

                  {/* Card Footer: Modules Count & Status Pill */}
                  <div className="pfooter" style={{ marginTop: 'auto', paddingTop: '6px' }}>
                    <span>{p.moduleIds.length} modules</span>
                    {isSelected && (
                      <span style={{ fontWeight: 700, color: 'var(--brand)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: 'var(--brand)' }} />
                        Selected
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* ── Section 2: Dedicated Advanced Configuration Container (DEFAULT OPEN) ── */}
          <div className="adv-section-card">
            {/* Header with Hide / Show Button & Segmented Tabs */}
            <div className="adv-header">
              <div
                onClick={() => setIsAdvOpen((prev) => !prev)}
                className="adv-header-left"
              >
                <div className="adv-icon-badge">
                  <Sliders size={16} strokeWidth={2.4} />
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <h3 className="adv-title">
                      Advanced configuration
                    </h3>
                    <span className="adv-pill-tag">EXTENDED</span>
                  </div>
                  <p className="adv-subtitle">
                    {advSubTab === 'custom'
                      ? 'Select custom tools and configure execution parameters'
                      : 'Specialized security presets and audit suites'}
                  </p>
                </div>
              </div>

              <div className="adv-header-right">
                {isAdvOpen && (
                  <div className="adv-tabs-segmented" role="tablist">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={advSubTab === 'presets'}
                      aria-pressed={advSubTab === 'presets'}
                      className={cn('adv-tab-btn', advSubTab === 'presets' && 'active')}
                      onClick={() => setAdvSubTab('presets')}
                    >
                      Specialized Presets ({SPECIALIZED_PRESETS.length})
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={advSubTab === 'custom'}
                      aria-pressed={advSubTab === 'custom'}
                      className={cn('adv-tab-btn', advSubTab === 'custom' && 'active')}
                      onClick={() => {
                        setAdvSubTab('custom');
                        handleSelectProfile('custom');
                      }}
                    >
                      Custom Profile {selectedPreset === 'custom' && `(${effectiveSelectedTools.length})`}
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setIsAdvOpen((prev) => !prev)}
                  className="adv-collapse-btn"
                  aria-expanded={isAdvOpen}
                >
                  <span>{isAdvOpen ? 'Hide' : 'Show'}</span>
                  {isAdvOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                </button>
              </div>
            </div>

            {/* Collapsible Content Drawer (Default Open) */}
            <div className={cn('adv-wrap', isAdvOpen && 'on')}>
              <div className={cn('adv-scroll', advSubTab === 'custom' && 'custom-mode')}>
                {advSubTab === 'presets' ? (
                  /* ── Sub-Tab 1: Specialized Presets Grid ── */
                  <div className="sgrid" style={{ paddingTop: '4px' }}>
                    {SPECIALIZED_PRESETS.map((sp) => {
                      const isSelected = selectedPreset === sp.id;
                      const IconComponent = sp.icon;

                      return (
                        <div
                          key={sp.id}
                          onClick={() => handleSelectProfile(sp.id)}
                          className={cn('scard', isSelected && 'on')}
                        >
                          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '6px' }}>
                            <div className="scard-ico" style={{ background: sp.iconBg, color: sp.iconColor }}>
                              <IconComponent size={14} strokeWidth={2.4} />
                            </div>

                            <div className="prad" style={{ width: '13px', height: '13px' }}>
                              {isSelected && <i style={{ width: '4.5px', height: '4.5px' }} />}
                            </div>
                          </div>

                          <div style={{ marginTop: '4px' }}>
                            <span style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text)', display: 'block', lineHeight: 1.25 }}>
                              {sp.name}
                            </span>
                            <p style={{ margin: '2px 0 0', fontSize: '10px', color: 'var(--mute)', lineHeight: '1.25', overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                              {sp.tagline}
                            </p>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto', paddingTop: '5px', borderTop: '1px solid var(--line)', fontSize: '9.5px', color: 'var(--mute)' }}>
                            <span className="mono">{sp.timeEstimate}</span>
                            <span>{sp.moduleIds.length} tools</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  /* ── Sub-Tab 2: Custom Profile (Tools Selection + Parameter Config Panel) ── */
                  <div className="cprof-wrap" style={{ paddingTop: '10px' }}>
                    {/* Toolbar: Category Filters + Actions */}
                    <div className="cprof-toolbar">
                      <div className="cprof-cats">
                        {(['all', 'Recon', 'Web App', 'Network', 'Crypto & Email'] as const).map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            className={cn('cprof-cat-btn', catFilter === cat && 'active')}
                            onClick={() => setCatFilter(cat)}
                          >
                            {cat === 'all' ? 'All' : cat} ({catCounts[cat as keyof typeof catCounts] ?? 0})
                          </button>
                        ))}
                      </div>

                      <div className="cprof-actions">
                        <span className="mono" style={{ fontSize: '11px', color: 'var(--mute)', marginRight: '4px' }}>
                          {effectiveSelectedTools.length} of {activeTools.length} enabled
                        </span>
                        <button
                          type="button"
                          className="btn"
                          style={{ height: '26px', padding: '0 8px', fontSize: '11px' }}
                          onClick={() => handleSelectAllCategory(filteredTools)}
                        >
                          Select All
                        </button>
                        <button
                          type="button"
                          className="btn"
                          style={{ height: '26px', padding: '0 8px', fontSize: '11px' }}
                          onClick={handleClearAllTools}
                        >
                          Clear
                        </button>
                      </div>
                    </div>

                    {/* Split View: Tool Cards Grid on Left, Parameter Inspector on Right */}
                    <div className="cprof-split">
                      {/* Left: Tools List */}
                      <div className="cprof-tools-col">
                        {filteredTools.map((tool) => {
                          const isChecked = effectiveSelectedTools.includes(tool.id);
                          const isFocused = focusedToolId === tool.id;
                          const hasOptions = tool.fields && tool.fields.length > 0;
                          const modCount = toolsHandlers?.getNonDefaults ? toolsHandlers.getNonDefaults(tool.id) : 0;

                          return (
                            <div
                              key={tool.id}
                              onClick={() => handleToggleTool(tool.id)}
                              className={cn(
                                'cprof-tool-card',
                                isChecked && 'selected',
                                isFocused && 'focused'
                              )}
                            >
                              {/* Checkbox */}
                              <div
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleToggleTool(tool.id);
                                }}
                                className="mcb"
                                style={{
                                  background: isChecked ? 'var(--brand)' : 'var(--surface)',
                                  borderColor: isChecked ? 'var(--brand)' : 'var(--line)',
                                }}
                              >
                                {isChecked && (
                                  <svg viewBox="0 0 24 24" style={{ strokeDashoffset: 0 }}>
                                    <path d="M20 6L9 17l-5-5" />
                                  </svg>
                                )}
                              </div>

                              {/* Tool Info */}
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: tool.catColor, flexShrink: 0 }} />
                                  <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {tool.displayName || tool.label}
                                  </span>
                                  <span className="mono" style={{ fontSize: '10px', color: 'var(--mute)' }}>
                                    {tool.id}
                                  </span>
                                </div>
                                <p style={{ margin: '1px 0 0', fontSize: '11px', color: 'var(--mute)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {tool.desc}
                                </p>
                              </div>

                              {/* Options Button / Pre-tuned Badge */}
                              {hasOptions ? (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setFocusedToolId(tool.id);
                                  }}
                                  className={cn('cprof-opt-btn', isFocused && 'active')}
                                  title={`Configure ${tool.displayName || tool.label} parameters`}
                                >
                                  <Settings2 size={11} strokeWidth={2.2} />
                                  <span>{modCount > 0 ? `${modCount} mod` : 'Options'}</span>
                                </button>
                              ) : (
                                <span
                                  className="mono"
                                  style={{
                                    fontSize: '10px',
                                    color: 'var(--mute)',
                                    background: 'var(--s2)',
                                    border: '1px solid var(--line)',
                                    padding: '2px 6px',
                                    borderRadius: '6px',
                                    fontWeight: 500,
                                    flexShrink: 0,
                                  }}
                                  title="Pre-tuned with optimal security defaults"
                                >
                                  Pre-tuned
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Right: Parameter Config Inspector */}
                      <div className="cprof-cfg-col">
                        <div className="cprof-cfg-header">
                          <div style={{ minWidth: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <h4 style={{ margin: 0, fontSize: '12.5px', fontWeight: 700, color: 'var(--text)' }}>
                                {focusedToolDef.displayName || focusedToolDef.label}
                              </h4>
                              {focusedToolNonDefaults > 0 && (
                                <span style={{ fontSize: '10px', fontWeight: 700, padding: '1px 6px', borderRadius: '99px', background: 'var(--soft)', color: 'var(--brand)', border: '1px solid var(--line)' }}>
                                  {focusedToolNonDefaults} customized
                                </span>
                              )}
                            </div>
                            <p style={{ margin: '2px 0 0', fontSize: '11px', color: 'var(--mute)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {focusedToolDef.desc}
                            </p>
                          </div>

                          {focusedToolNonDefaults > 0 && toolsHandlers?.onResetDefaults && (
                            <button
                              type="button"
                              onClick={() => toolsHandlers.onResetDefaults?.(focusedToolDef.id)}
                              className="btn"
                              style={{ height: '24px', padding: '0 6px', fontSize: '10.5px' }}
                              title="Reset tool options to defaults"
                            >
                              <RotateCcw size={10} />
                              <span>Reset Defaults</span>
                            </button>
                          )}
                        </div>

                        <div ref={cfgBodyRef} className="cprof-cfg-body">
                          {focusedToolDef.fields && focusedToolDef.fields.length > 0 ? (
                            focusedToolDef.fields.map((field: ToolOptionField) => {
                              const val =
                                focusedToolOptions[field.key] !== undefined
                                  ? focusedToolOptions[field.key]
                                  : field.default;

                              return (
                                <FieldView
                                  key={field.key}
                                  field={field}
                                  value={val}
                                  onChange={(k, v) => {
                                    if (toolsHandlers?.onFieldChange) {
                                      toolsHandlers.onFieldChange(focusedToolDef.id, k, v);
                                    }
                                  }}
                                />
                              );
                            })
                          ) : (
                            <div style={{ padding: '24px 12px', textAlign: 'center', color: 'var(--mute)' }}>
                              <CheckCircle2 size={24} style={{ color: 'var(--ok)', margin: '0 auto 8px', display: 'block' }} />
                              <b style={{ fontSize: '12px', color: 'var(--text)', display: 'block' }}>Optimal Built-in Defaults</b>
                              <span style={{ fontSize: '11px', lineHeight: '1.4', display: 'block', marginTop: '4px' }}>
                                {focusedToolDef.displayName || focusedToolDef.label} requires no manual parameters and will run with pre-tuned production flags.
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════════════════════════ */}
        {/* RIGHT COLUMN: Profile Intelligence                                  */}
        {/* ══════════════════════════════════════════════════════════════════════ */}
        <aside className="card rv" id="R" data-s={totalActiveModules > 0 ? 'ready' : 'error'}>
          <div className="ch">
            <div className="ttl">
              <span className="gi">
                <Shield className="ico" />
              </span>
              <div>
                <h2>Profile Intelligence</h2>
                <p>
                  {selectedPreset === 'custom'
                    ? 'Custom Profile'
                    : `${activeProfileDef.name} profile`}
                </p>
              </div>
            </div>
            <span className="rp" id="pill" data-s={totalActiveModules > 0 ? 'ready' : 'error'}>
              <i />
              <span>{totalActiveModules > 0 ? 'Ready' : 'No tools selected'}</span>
            </span>
          </div>

          {/* Active Scope Target Banner (Single & Multi-Target Support) */}
          {selectedTargetsList.length > 0 && (
            selectedTargetsList.length === 1 ? (
              <div className="ascope">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: 1 }}>
                  <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: 'var(--ok)', flexShrink: 0 }} />
                  <span
                    className="mono"
                    style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                    title={selectedTargetsList[0]}
                  >
                    {selectedTargetsList[0]}
                  </span>
                </div>
                {onEditTarget && (
                  <button
                    type="button"
                    onClick={onEditTarget}
                    className="lk"
                    style={{ height: '24px', padding: '0 8px', fontSize: '11.5px', textDecoration: 'underline', flexShrink: 0 }}
                  >
                    Change
                  </button>
                )}
              </div>
            ) : (
              <div className="ascope ascope-multi">
                <div className="ascope-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
                    <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: 'var(--ok)', flexShrink: 0 }} />
                    <span style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text)' }}>
                      Target Scope ({selectedTargetsList.length})
                    </span>
                  </div>
                  {onEditTarget && (
                    <button
                      type="button"
                      onClick={onEditTarget}
                      className="lk"
                      style={{ height: '22px', padding: '0 6px', fontSize: '11px', textDecoration: 'underline', flexShrink: 0 }}
                    >
                      Change Scope
                    </button>
                  )}
                </div>
                <div className="ascope-chips">
                  {selectedTargetsList.map((t) => (
                    <span key={t} className="ascope-chip" title={t}>
                      <span className="ascope-chip-dot" />
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '240px' }}>
                        {t}
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            )
          )}

          {/* Interactive SVG Module Pipeline Map */}
          <ProfileMap
            modules={profileMapModules}
            status={totalActiveModules > 0 ? 'ready' : 'empty'}
            isScheduled={isScheduled}
            isCustomized={selectedPreset === 'custom'}
            profileName={selectedPreset === 'custom' ? 'Custom' : activeProfileDef.name}
          />

          {/* Module Coverage Bar & 2x2 Legend */}
          <div className="sec">
            <h4>Module Coverage ({totalActiveModules} active)</h4>
            <div className="tb">
              <i style={{ flexGrow: categoryCounts.Recon, background: '#4f46e5' }} />
              <i style={{ flexGrow: categoryCounts['Web App'], background: '#0284c7' }} />
              <i style={{ flexGrow: categoryCounts.Network, background: '#7c3aed' }} />
              <i style={{ flexGrow: categoryCounts['Crypto & Email'], background: '#0f9d6b' }} />
            </div>

            <div className="lg">
              <div className={cn(categoryCounts.Recon === 0 && 'z')}>
                <i style={{ background: '#4f46e5' }} />
                <span>Recon</span>
                <b>{categoryCounts.Recon}</b>
              </div>
              <div className={cn(categoryCounts['Web App'] === 0 && 'z')}>
                <i style={{ background: '#0284c7' }} />
                <span>Web App</span>
                <b>{categoryCounts['Web App']}</b>
              </div>
              <div className={cn(categoryCounts.Network === 0 && 'z')}>
                <i style={{ background: '#7c3aed' }} />
                <span>Network</span>
                <b>{categoryCounts.Network}</b>
              </div>
              <div className={cn(categoryCounts['Crypto & Email'] === 0 && 'z')}>
                <i style={{ background: '#0f9d6b' }} />
                <span>Crypto & Email</span>
                <b>{categoryCounts['Crypto & Email']}</b>
              </div>
            </div>
          </div>

          {/* Included Active Modules List */}
          <div className="sec sec-included" style={{ marginTop: '8px', paddingTop: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '5px' }}>
              <h4 style={{ margin: 0 }}>Included Detection Modules</h4>
              <span className="mono" style={{ fontSize: '11px', color: 'var(--mute)' }}>
                {totalActiveModules} tools
              </span>
            </div>

            <div className="mod-list">
              {activeModulesList.length > 0 ? (
                activeModulesList.map((m) => (
                  <div key={m.id} className="mod-item">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
                      <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: m.color, flexShrink: 0 }} />
                      <span style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {m.name}
                      </span>
                    </div>
                    <span className="mono" style={{ fontSize: '10px', color: 'var(--mute)', flexShrink: 0 }}>
                      {m.id}
                    </span>
                  </div>
                ))
              ) : (
                <div style={{ padding: '12px', textAlign: 'center', color: 'var(--faint)', fontSize: '12px' }}>
                  No tools enabled. Please select at least one tool.
                </div>
              )}
            </div>
          </div>

          {/* Best For Summary Card (.sc) */}
          <div className="sc" style={{ marginTop: 'auto', flexShrink: 0, ['--c' as any]: 'var(--brand)' }}>
            <div className="gi">
              <Clock size={16} strokeWidth={2.4} />
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                <b>Est. Duration: ~{estimatedMinutes} min</b>
                {activeProfileDef.maxTargets && (
                  <span className="mono" style={{ fontSize: '10.5px', color: 'var(--brand)', fontWeight: 600 }}>
                    Max {activeProfileDef.maxTargets} targets
                  </span>
                )}
              </div>
              <span style={{ fontSize: '11px', color: 'var(--mute)', display: 'block', marginTop: '2px', lineHeight: '1.35' }}>
                <strong style={{ color: 'var(--text)' }}>Best for:</strong> {activeProfileDef.bestFor}
              </span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default PresetPicker;
