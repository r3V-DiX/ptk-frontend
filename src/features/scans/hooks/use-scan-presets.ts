/**
 * src/features/scans/hooks/use-scan-presets.ts
 *
 * Reactive, server-authoritative scan presets hook (FE-V2-SCANS-PRESETS-1).
 * Fetches dynamic scan profiles from GET /api/v2/scans/presets and caches them
 * via TanStack Query with safe client-side fallback.
 */

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getScanPresets, ScanPreset } from '@/features/scans/services/scans.service';

export interface EnrichedPreset {
  id: string;
  label: string;
  description: string;
  tools: string[];
  estimated_minutes: number | null;
  tool_category: 'fast' | 'medium' | 'slow' | null;
  best_for: string;
  max_targets: number | null;
  icon?: string;
}

export const FALLBACK_PRESETS: EnrichedPreset[] = [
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
    id: 'api',
    label: 'API & Client Security Suite',
    description: 'Discover shadow API endpoints, unauthenticated routes, and client-side secrets.',
    tools: ['httpx', 'js_hunter', 'cors', 'headers', 'arjun'],
    estimated_minutes: 3,
    tool_category: 'fast',
    best_for: 'Single-page applications, REST APIs, and client-side secret discovery',
    max_targets: 100,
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
    description: 'Comprehensive attack surface mapping: reachability probe, WAF perimeter defense, technology stack fingerprinting, security headers audit, DNS infrastructure mapping, subdomain takeover detection, and passive subdomain enumeration.',
    tools: ['httpx', 'waf', 'headers', 'whatweb', 'dns', 'takeover', 'subfinder'],
    estimated_minutes: 1,
    tool_category: 'fast',
    best_for: 'New targets, mapping perimeter technologies and attack surface quickly',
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
    best_for: 'Comprehensive client engagements and audits',
    max_targets: 10,
  },
  {
    id: 'owasp',
    label: 'OWASP Top 10 Audit',
    description: 'Comprehensive web application audit mapped to OWASP Top 10 (2021) categories.',
    tools: ['httpx', 'whatweb', 'headers', 'cors', 'tlsinfo', 'nuclei', 'dalfox', 'nikto', 'arjun', 'js_hunter'],
    estimated_minutes: 18,
    tool_category: 'medium',
    best_for: 'OWASP compliance audits, web application security baselines',
    max_targets: 20,
  },
  {
    id: 'cloud',
    label: 'Cloud & Container Audit',
    description: 'Security audit for container images and S3 cloud storage buckets.',
    tools: ['trivy', 's3scanner'],
    estimated_minutes: 3,
    tool_category: 'fast',
    best_for: 'Docker images, AWS S3 storage buckets, cloud misconfigurations',
    max_targets: 50,
  },
  {
    id: 'container',
    label: 'Container Scan',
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

export function useScanPresets() {
  const { data: serverPresets, isLoading, isError, error, refetch } = useQuery<ScanPreset[]>({
    queryKey: ['scan-presets'],
    queryFn: getScanPresets,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  const presets: EnrichedPreset[] = useMemo(() => {
    if (serverPresets && serverPresets.length > 0) {
      return serverPresets.map((sp) => ({
        id: sp.id,
        label: sp.label || sp.name || sp.id,
        description: sp.description || '',
        tools: sp.tools || [],
        estimated_minutes: sp.estimated_minutes,
        tool_category: sp.tool_category ?? null,
        best_for: sp.best_for || sp.recommended_for || '',
        max_targets: sp.max_targets ?? null,
        icon: sp.icon,
      }));
    }
    return FALLBACK_PRESETS;
  }, [serverPresets]);

  const presetMap = useMemo(() => {
    const map = new Map<string, EnrichedPreset>();
    for (const p of presets) {
      map.set(p.id, p);
    }
    return map;
  }, [presets]);

  const getPreset = (presetId: string): EnrichedPreset | undefined => {
    return presetMap.get(presetId) || FALLBACK_PRESETS.find((p) => p.id === presetId);
  };

  const resolvePresetTools = (presetId: string, allowedToolIds?: string[]): string[] => {
    const preset = getPreset(presetId);
    if (!preset) return [];
    if (!allowedToolIds) return preset.tools;
    const allowed = new Set(allowedToolIds);
    return preset.tools.filter((t) => allowed.has(t));
  };

  return {
    presets,
    loading: isLoading,
    error: isError ? (error as Error)?.message : null,
    getPreset,
    resolvePresetTools,
    refetch,
  };
}
