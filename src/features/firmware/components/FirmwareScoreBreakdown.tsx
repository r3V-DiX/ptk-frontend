'use client';

import React, { useState } from 'react';
import {
  Bug,
  Shield,
  Key,
  Server,
  FileCheck,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  CheckCircle2,
  Info,
  HelpCircle,
} from 'lucide-react';
import type { FirmwareScoreBreakdown as ScoreBreakdownType } from '../types';

interface FirmwareScoreBreakdownProps {
  breakdown?: ScoreBreakdownType | null;
  className?: string;
}

export function FirmwareScoreBreakdown({ breakdown, className = '' }: FirmwareScoreBreakdownProps) {
  const [expandedDim, setExpandedDim] = useState<string | null>(null);

  if (!breakdown || !breakdown.dimensions) {
    return (
      <div className="p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] text-center text-xs text-[var(--text-muted)]">
        Score breakdown is not yet available for this audit.
      </div>
    );
  }

  const { dimensions } = breakdown;
  const vulns = dimensions.vulnerabilities;
  const mitig = dimensions.binary_mitigations;
  const secrets = dimensions.secrets_and_crypto;
  const surface = dimensions.attack_surface;
  const comp = dimensions.compliance;

  const toggleExpand = (id: string) => {
    setExpandedDim((prev) => (prev === id ? null : id));
  };

  const dimCards = [
    {
      id: 'cve',
      title: 'Known CVEs & Exploitability',
      weight: '30%',
      score: vulns?.score ?? 100,
      deduction: vulns?.deduction ?? 0,
      icon: Bug,
      color: 'from-amber-500 to-red-600',
      barColor: (vulns?.score ?? 100) >= 80 ? 'bg-emerald-500' : (vulns?.score ?? 100) >= 50 ? 'bg-amber-500' : 'bg-rose-500',
      tags: [
        { label: 'Critical CVEs', value: vulns?.critical_cves ?? 0, alert: (vulns?.critical_cves ?? 0) > 0 },
        { label: 'High CVEs', value: vulns?.high_cves ?? 0, alert: (vulns?.high_cves ?? 0) > 0 },
        { label: 'Med/Low', value: `${vulns?.medium_cves ?? 0} / ${vulns?.low_cves ?? 0}` },
        ...(vulns?.cisa_kev_count ? [{ label: 'CISA KEV', value: vulns.cisa_kev_count, alert: true }] : []),
      ],
      details: (
        <div className="space-y-2 text-xs text-[var(--text-secondary)]">
          <p className="m-0">
            Uses a sub-linear logarithmic saturation model:
            <code className="ml-1 px-1.5 py-0.5 rounded bg-[var(--bg-card)] font-mono text-[11px] text-amber-400">
              35·ln(1+N_crit·1.5) + 18·ln(1+N_high·1.5) + ...
            </code>
          </p>
          <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-[11px]">
            <div className="p-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)]">
              <span className="text-[var(--text-muted)] block">Critical / High CVEs</span>
              <span className="font-bold text-[var(--text-primary)]">{vulns?.critical_cves ?? 0} Crit &middot; {vulns?.high_cves ?? 0} High</span>
            </div>
            <div className="p-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)]">
              <span className="text-[var(--text-muted)] block">EPSS / KEV Multiplier</span>
              <span className="font-bold text-indigo-400">{(vulns?.cisa_kev_count || vulns?.epss_high_count) ? '1.5x Multiplier Applied' : '1.0x (Standard)'}</span>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'bin',
      title: 'Binary Exploit Mitigations',
      weight: '25%',
      score: mitig?.score ?? 100,
      deduction: mitig?.deduction ?? 0,
      icon: Shield,
      color: 'from-blue-500 to-indigo-600',
      barColor: (mitig?.score ?? 100) >= 80 ? 'bg-emerald-500' : (mitig?.score ?? 100) >= 50 ? 'bg-amber-500' : 'bg-rose-500',
      tags: [
        { label: 'Tier 1 Daemons', value: `${mitig?.tier1_daemon_score ?? 100}%`, alert: (mitig?.tier1_daemon_score ?? 100) < 80 },
        { label: 'Tier 2 Core', value: `${mitig?.tier2_system_score ?? 100}%` },
        { label: 'Tier 3 Leaf', value: `${mitig?.tier3_utility_score ?? 100}%` },
        ...(mitig?.unhardened_daemons?.length ? [{ label: 'Unhardened Daemons', value: mitig.unhardened_daemons.length, alert: true }] : []),
      ],
      details: (
        <div className="space-y-2 text-xs text-[var(--text-secondary)]">
          <p className="m-0">
            Evaluates Stack Canaries (+30), NX (+30), PIE (+20), RELRO (+15), and Insecure RPATH (+15) weighted heavily by daemon exposure (Tier 1 weight: 4.0x, Tier 2: 2.0x, Tier 3: 1.0x).
          </p>
          {mitig?.unhardened_daemons && mitig.unhardened_daemons.length > 0 && (
            <div className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 text-[11px] font-mono">
              <span className="font-bold block mb-1">High-Risk Unhardened Network Daemons:</span>
              <div className="flex flex-wrap gap-1">
                {mitig.unhardened_daemons.map((d, i) => (
                  <span key={i} className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-200">
                    {d}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      ),
    },
    {
      id: 'sec',
      title: 'Secrets, Auth & Cryptography',
      weight: '20%',
      score: secrets?.score ?? 100,
      deduction: secrets?.deduction ?? 0,
      icon: Key,
      color: 'from-rose-500 to-pink-600',
      barColor: (secrets?.score ?? 100) >= 80 ? 'bg-emerald-500' : (secrets?.score ?? 100) >= 50 ? 'bg-amber-500' : 'bg-rose-500',
      tags: [
        { label: 'Private Keys', value: secrets?.private_keys ?? 0, alert: (secrets?.private_keys ?? 0) > 0 },
        { label: 'Crackable Shadow', value: secrets?.shadow_hashes ?? 0, alert: (secrets?.shadow_hashes ?? 0) > 0 },
        { label: 'API Tokens', value: secrets?.tokens ?? 0, alert: (secrets?.tokens ?? 0) > 0 },
        ...(secrets?.root_password_cap_applied ? [{ label: 'Root Password Cap', value: '100% Deduction', alert: true }] : []),
      ],
      details: (
        <div className="space-y-2 text-xs text-[var(--text-secondary)]">
          <p className="m-0">
            Penalties: Private Keys (+40 pts each), Weak /etc/shadow Hashes (+35 pts), API Tokens (+20 pts).
          </p>
          {secrets?.root_password_cap_applied && (
            <div className="p-2.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">
              <strong className="block font-bold">Root Password Override Triggered</strong>
              Exposed cleartext root password or unencrypted root private key forces maximum 100.0 deduction in this dimension.
            </div>
          )}
        </div>
      ),
    },
    {
      id: 'srv',
      title: 'Attack Surface & Services',
      weight: '15%',
      score: surface?.score ?? 100,
      deduction: surface?.deduction ?? 0,
      icon: Server,
      color: 'from-purple-500 to-indigo-600',
      barColor: (surface?.score ?? 100) >= 80 ? 'bg-emerald-500' : (surface?.score ?? 100) >= 50 ? 'bg-amber-500' : 'bg-rose-500',
      tags: [
        { label: 'Insecure Sinks', value: surface?.insecure_services?.length ?? 0, alert: (surface?.insecure_services?.length ?? 0) > 0 },
        { label: 'Telnet / Shells', value: (surface?.insecure_services?.some(s => s.toLowerCase().includes('telnet') || s.toLowerCase().includes('shell')) ? 'Active' : 'None'), alert: surface?.insecure_services?.some(s => s.toLowerCase().includes('telnet') || s.toLowerCase().includes('shell')) },
      ],
      details: (
        <div className="space-y-2 text-xs text-[var(--text-secondary)]">
          <p className="m-0">
            Penalties: Unauthenticated root shells (+50), Telnet / cleartext daemons (+35), CGI command injection sinks (+25), Outdated Linux kernels (+20).
          </p>
          {surface?.insecure_services && surface.insecure_services.length > 0 ? (
            <ul className="list-disc list-inside space-y-1 text-rose-300 font-mono text-[11px] p-2 rounded-lg bg-rose-500/10 border border-rose-500/20 m-0">
              {surface.insecure_services.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          ) : (
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 text-xs">
              No legacy Telnet, unauth debug hooks, or raw CGI command injection sinks identified.
            </div>
          )}
        </div>
      ),
    },
    {
      id: 'cmp',
      title: 'Regulatory Compliance & SBOM',
      weight: '10%',
      score: comp?.score ?? 100,
      deduction: comp?.deduction ?? 0,
      icon: FileCheck,
      color: 'from-emerald-500 to-teal-600',
      barColor: (comp?.score ?? 100) >= 80 ? 'bg-emerald-500' : (comp?.score ?? 100) >= 50 ? 'bg-amber-500' : 'bg-rose-500',
      tags: [
        { label: 'EU CRA', value: `${comp?.cra_score ?? 100}%`, alert: (comp?.cra_score ?? 100) < 60 },
        { label: 'NIST 8259A', value: `${comp?.nist_score ?? 100}%` },
        ...(comp?.cra_mandatory_cap_applied ? [{ label: 'CRA Mandatory Fail', value: 'Capped @ 50%', alert: true }] : []),
      ],
      details: (
        <div className="space-y-2 text-xs text-[var(--text-secondary)]">
          <p className="m-0">
            Evaluated against EU Cyber Resilience Act (CRA), NIST IR 8259A, and ETSI EN 303 645 core baselines.
          </p>
          {comp?.cra_mandatory_cap_applied && (
            <div className="p-2.5 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs">
              <strong className="block font-bold">EU CRA Mandatory Clause Failure</strong>
              Failed essential cybersecurity requirements cap maximum regulatory readiness at 50.0%.
            </div>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className={`space-y-3.5 ${className}`}>
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
          <span>5-Dimension Posture Matrix</span>
          <span className="text-xs font-mono font-normal text-[var(--text-muted)]">
            (Weighted Explainability)
          </span>
        </h3>
        <span className="text-[11px] font-mono text-[var(--text-muted)]">
          Base: 100.0 pts
        </span>
      </div>

      <div className="space-y-2.5">
        {dimCards.map((dim) => {
          const isExpanded = expandedDim === dim.id;
          const Icon = dim.icon;

          return (
            <div
              key={dim.id}
              className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden transition-all hover:border-[var(--border-hover)]"
            >
              <div
                onClick={() => toggleExpand(dim.id)}
                className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer hover:bg-[var(--bg-elevated)]/30 transition-colors"
              >
                {/* Left Title & Icon */}
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`size-8 rounded-lg bg-gradient-to-br ${dim.color} text-white flex items-center justify-center shrink-0 shadow-xs`}>
                    <Icon size={16} strokeWidth={2.4} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate">
                        {dim.title}
                      </span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)] shrink-0">
                        Weight: {dim.weight}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      {dim.tags.map((tag, idx) => (
                        <span
                          key={idx}
                          className={`text-[10px] font-mono px-2 py-0.5 rounded-md border ${
                            tag.alert
                              ? 'bg-rose-500/10 text-rose-400 border-rose-500/25 font-bold'
                              : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                          }`}
                        >
                          <span className="text-[var(--text-muted)] mr-1">{tag.label}:</span>
                          {tag.value}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right Score Progress & Deduction */}
                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pl-11 sm:pl-0">
                  <div className="w-28 sm:w-36 space-y-1 text-right">
                    <div className="flex items-baseline justify-between text-xs font-mono">
                      <span className="text-[var(--text-muted)] text-[10px]">
                        {dim.deduction > 0 ? `-${dim.deduction.toFixed(1)} pts` : 'Clean'}
                      </span>
                      <strong className="text-[var(--text-primary)] font-bold">
                        {dim.score.toFixed(1)} <span className="text-[10px] text-[var(--text-muted)]">/ 100</span>
                      </strong>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                      <div
                        className={`h-full ${dim.barColor} transition-all duration-500`}
                        style={{ width: `${Math.max(4, dim.score)}%` }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    className="size-7 rounded-lg bg-[var(--bg-elevated)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                  >
                    {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </button>
                </div>
              </div>

              {/* Expandable Details Drawer */}
              {isExpanded && (
                <div className="px-4 pb-4 pt-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/30 animate-in fade-in duration-200">
                  {dim.details}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
