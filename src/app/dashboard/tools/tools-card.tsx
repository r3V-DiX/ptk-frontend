'use client';
// src/app/dashboard/tools/tools-card.tsx
// Authoritative Pentoolkit V2 Tool Card Component

import React from 'react';
import Link from 'next/link';
import {
  Globe,
  HardDrive,
  Eye,
  Mail,
  FileText,
  Wrench,
  SlidersHorizontal,
  Play,
  ExternalLink,
} from 'lucide-react';
import type { ToolEntry } from './tools-components';
import { getToolDisplayName } from '@/lib/config/tools';

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  'Web Scanner': <Globe size={16} className="text-indigo-400" />,
  'Network': <HardDrive size={16} className="text-blue-400" />,
  'Recon': <Eye size={16} className="text-amber-400" />,
  'Email Security': <Mail size={16} className="text-emerald-400" />,
  'CMS': <FileText size={16} className="text-orange-400" />,
  'Injection & Fuzzing': <Wrench size={16} className="text-rose-400" />,
  'Cloud & DevSecOps': <HardDrive size={16} className="text-sky-400" />,
  'Intel API': <Globe size={16} className="text-teal-400" />,
};

const TOOL_CAPABILITIES: Record<string, string[]> = {
  nmap: ['TCP/UDP Recon', 'Service Versioning', 'NSE Script Audits', 'OS Fingerprinting'],
  httpx: ['HTTP/HTTPS Probe', 'Tech Stack Fingerprint', 'Title Extraction', 'CDN Infrastructure'],
  subfinder: ['Passive OSINT', 'DNS Subdomains', 'Certificate Transparency'],
  tlsinfo: ['Cipher Suite Strength', 'Certificate Chain Expiry', 'Protocol Versions', 'SSL Labs Grade'],
  nuclei: ['CVE Signature Matching', 'Security Misconfigurations', 'Default Credentials', '0-Day Heuristics'],
  wpscan: ['WordPress Core Vulns', 'Plugin Exploits', 'Theme Enumeration', 'User Discovery'],
  sslyze: ['Heartbleed & ROBOT', 'OpenSSL Ciphers', 'Client Renegotiation'],
  nikto: ['Server Misconfigs', 'Dangerous Endpoints', 'Outdated Daemons', 'CGI Checks'],
  sqlmap: ['SQL Injection', 'DB Exfiltration', 'Blind Time/Boolean', 'DBMS Fingerprint'],
  dmarc: ['SPF Validation', 'DMARC Enforcement', 'DKIM Record Checks', 'Spoofing Risk'],
  email_headers: ['MTA-STS Policy', 'TLS-RPT Reports', 'BIMI Verification', 'SMTP STARTTLS'],
  whois: ['Registrar Data', 'Nameservers', 'Creation Date', 'ASN Geolocation'],
  paramspider: ['Parameter Mining', 'Hidden Endpoints', 'URL Crawl'],
  cors: ['Origin Reflection', 'Null Origin Trust', 'Wildcard Credentials', 'Subdomain Trust'],
  headers: ['HSTS Policy', 'CSP Verification', 'Clickjacking (X-Frame)', 'Permissions Policy'],
};

export function ToolCard({
  tool,
  isAdminDisabled,
  onQuickRun,
}: {
  tool: ToolEntry;
  isAdminDisabled?: boolean;
  onQuickRun?: (toolId: string) => void;
}) {
  const capabilities =
    tool.capabilities && tool.capabilities.length > 0
      ? tool.capabilities
      : TOOL_CAPABILITIES[tool.id] || ['Security Inspection', 'Automated Testing'];
  const categoryIcon = CATEGORY_ICONS[tool.category] || <Wrench size={16} className="text-[var(--text-muted)]" />;

  return (
    <div
      className={`rounded-xl border bg-[var(--bg-card)] p-4 sm:p-4.5 shadow-2xs flex flex-col justify-between transition-all hover:border-indigo-500/40 hover:shadow-xs ${
        isAdminDisabled ? 'opacity-60 border-[var(--border-default)]' : 'border-[var(--border-default)]'
      }`}
    >
      <div>
        {/* Card Header: Icon + Name + Badges */}
        <div className="flex items-start justify-between gap-3 mb-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="size-8 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
              {categoryIcon}
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-[var(--text-primary)] m-0 leading-tight truncate">
                {getToolDisplayName(tool.id) || tool.label}
              </h3>
              <span className="text-[11px] text-[var(--text-muted)]">
                {tool.category || 'Security Engine'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {tool.has_options && (
              <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                <SlidersHorizontal size={10} />
                <span>Config</span>
              </span>
            )}

            {isAdminDisabled ? (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-default)]">
                Disabled
              </span>
            ) : (
              <span
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                  tool.enabled
                    ? 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/20 shadow-2xs'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border-[var(--border-default)]'
                }`}
              >
                <span
                  className={`size-1.5 rounded-full ${
                    tool.enabled ? 'bg-indigo-600 dark:bg-indigo-400' : 'bg-[var(--text-muted)] opacity-60'
                  }`}
                />
                <span>{tool.enabled ? 'Active' : 'Inactive'}</span>
              </span>
            )}
          </div>
        </div>

        {/* Description */}
        <p className="text-xs text-[var(--text-secondary)] m-0 mb-3 line-clamp-2 leading-relaxed min-h-[32px]">
          {tool.description}
        </p>

        {/* Capability Tags */}
        <div className="flex flex-wrap gap-1 mb-3.5">
          {capabilities.slice(0, 4).map((cap) => (
            <span
              key={cap}
              className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)]"
            >
              {cap}
            </span>
          ))}
        </div>
      </div>

      {/* Card Footer: Specs + Run */}
      <div className="flex items-center justify-between pt-3 border-t border-[var(--border-subtle)]">
        <Link
          href={`/dashboard/tools/${tool.id}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-secondary)] hover:text-indigo-400 transition-colors no-underline cursor-pointer"
        >
          <span>View Specs</span>
          <ExternalLink size={12} />
        </Link>

        {onQuickRun && !isAdminDisabled && (
          <button
            type="button"
            onClick={() => onQuickRun(tool.id)}
            className="inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-lg text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 transition-all shadow-2xs cursor-pointer"
          >
            <Play size={11} className="fill-current" />
            <span>Run Scan</span>
          </button>
        )}
      </div>
    </div>
  );
}
