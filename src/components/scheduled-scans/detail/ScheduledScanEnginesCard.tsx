'use client';

import React from 'react';
import { Wrench, Shield } from 'lucide-react';

interface ScheduledScanEnginesCardProps {
  tools: string[];
}

function getToolDescriptor(tool: string): { label: string; tag: string } {
  const t = tool.toLowerCase();
  switch (t) {
    case 'nmap':
      return { label: 'Nmap Port & Host Recon', tag: 'Network & Port Auditor' };
    case 'subfinder':
      return { label: 'Subfinder Discovery', tag: 'Subdomain Recon' };
    case 'nuclei':
      return { label: 'Nuclei Security Engine', tag: 'Vulnerability Scanner' };
    case 'wpscan':
      return { label: 'WPScan WordPress Engine', tag: 'CMS Security Audit' };
    case 'nikto':
      return { label: 'Nikto Web Scanner', tag: 'Web Server Auditor' };
    case 'sqlmap':
      return { label: 'SQLMap Exploitation', tag: 'SQL Injection Engine' };
    case 'zap':
      return { label: 'OWASP ZAP Dynamic Engine', tag: 'DAST Security Scanner' };
    case 'ffuf':
      return { label: 'FFUF High-Speed Fuzzer', tag: 'Endpoint & Directory Recon' };
    case 'dirsearch':
      return { label: 'Dirsearch Discovery', tag: 'Content Discovery' };
    case 'testssl':
      return { label: 'TestSSL Cryptographic Audit', tag: 'TLS / SSL Auditor' };
    case 'trivy':
      return { label: 'Trivy Software Engine', tag: 'Container & CVE Scanner' };
    default:
      return { label: `${tool.toUpperCase()} Scanner`, tag: 'Automated Module' };
  }
}

export function ScheduledScanEnginesCard({ tools }: ScheduledScanEnginesCardProps) {
  return (
    <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
      <div className="p-4 sm:p-4.5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="size-8 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 flex items-center justify-center shrink-0">
            <Wrench size={15} strokeWidth={2.2} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] m-0">
                Configured Security Fleet
              </h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)]">
                {tools.length} {tools.length === 1 ? 'module' : 'modules'}
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-secondary)] m-0 mt-0.5">
              Automated security scanners and recon engines executed on schedule
            </p>
          </div>
        </div>
      </div>

      <div className="p-4 sm:p-4.5 grid grid-cols-1 sm:grid-cols-2 gap-3">
        {tools.map((tool) => {
          const { tag } = getToolDescriptor(tool);
          return (
            <div
              key={tool}
              className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center gap-3 group transition"
            >
              <div className="size-8 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 flex items-center justify-center shrink-0">
                <Shield size={14} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold uppercase text-[var(--text-primary)] truncate">
                    {tool}
                  </span>
                  <span className="text-[9px] font-mono font-medium px-1.5 py-0.2 rounded bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-muted)] shrink-0">
                    Active
                  </span>
                </div>
                <p className="text-[11px] text-[var(--text-secondary)] m-0 truncate">
                  {tag}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
