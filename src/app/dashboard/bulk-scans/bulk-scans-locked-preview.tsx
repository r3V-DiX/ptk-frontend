'use client';
// src/app/dashboard/bulk-scans/bulk-scans-locked-preview.tsx
// Authoritative Pentoolkit V2 Bulk Scans Locked Pro Preview

import React from 'react';
import Link from 'next/link';
import {
  Layers,
  Zap,
  Sparkles,
  CheckCircle2,
  Lock,
  ArrowRight,
  ShieldCheck,
  Database,
  FileSpreadsheet,
} from 'lucide-react';

export function BulkScansLockedPreview() {
  return (
    <div className="p-4 sm:p-6 space-y-6 animate-fadeUp">
      {/* ── Top Enterprise Header Card ────────────────────────────────────────── */}
      <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-6 sm:p-7 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 shadow-2xs">
              <Layers size={24} strokeWidth={2.2} />
            </div>
            <div>
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-lg sm:text-xl font-black tracking-tight text-[var(--text-primary)] m-0">
                  Bulk &amp; Multi-Target Scans
                </h1>
                <span className="px-3 py-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-default)] font-mono text-xs font-bold text-[var(--text-secondary)] shadow-2xs">
                  PRO CAPABILITY
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1.5 m-0 leading-relaxed max-w-2xl">
                Execute distributed vulnerability assessments across entire IP subnets, CIDR ranges, and multi-domain perimeters.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <Link
              href="/dashboard/billing"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-indigo-600 hover:bg-indigo-500 text-white transition-all cursor-pointer shadow-xs no-underline"
            >
              <Zap size={14} className="fill-current" />
              <span>Unlock Bulk Engine</span>
            </Link>
          </div>
        </div>

        {/* Capability Metrics Preview */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 mt-6 border-t border-[var(--border-subtle)]">
          {[
            { label: 'Parallel Nodes', value: 'Up to 50x', sub: 'Concurrent scanning worker threads', icon: Zap },
            { label: 'Target Scope', value: 'CIDR /24', sub: 'Subnets, host batches & text lists', icon: Database },
            { label: 'Export Engine', value: 'PDF & CSV', sub: 'Executive aggregated audit reports', icon: FileSpreadsheet },
            { label: 'Vulnerability Detection', value: 'Multi-Tool', sub: 'Nuclei, Nmap, SSL, Subfinder', icon: ShieldCheck },
          ].map((m, i) => {
            const Icon = m.icon;
            return (
              <div key={i} className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] shadow-2xs">
                <div className="flex items-center gap-2 text-indigo-400 mb-1.5">
                  <Icon size={16} />
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">{m.label}</span>
                </div>
                <span className="text-lg sm:text-xl font-black text-[var(--text-primary)] block font-mono">{m.value}</span>
                <span className="text-xs text-[var(--text-muted)] block mt-1">{m.sub}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Main Upgrade Showcase Box ────────────────────────────────────────── */}
      <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-8 sm:p-12 shadow-sm text-center relative overflow-hidden flex flex-col items-center">
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-48 bg-indigo-500/10 blur-3xl pointer-events-none rounded-full" />

        <div className="relative mb-5">
          <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center shadow-xs">
            <Lock size={28} strokeWidth={2.2} />
          </div>
          <span className="absolute -bottom-1 -right-1 p-1 rounded-md bg-[var(--bg-card)] border border-[var(--border-default)] text-indigo-400 shadow-2xs">
            <Sparkles size={14} />
          </span>
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold uppercase tracking-wider bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 mb-3">
          <span>Pro Tier Subscription Required</span>
        </div>

        <h2 className="text-xl sm:text-2xl font-black tracking-tight text-[var(--text-primary)] m-0">
          Scale Vulnerability Audits Across Your Entire Perimeter
        </h2>
        <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-2 max-w-xl mx-auto leading-relaxed">
          Upgrade your subscription to launch distributed perimeter sweeps, scan hundreds of IP addresses and web applications simultaneously, and generate aggregated compliance reports.
        </p>

        {/* Feature Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full max-w-4xl mt-8 mb-8 text-left">
          <div className="p-5 sm:p-6 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] shadow-2xs">
            <div className="flex items-center gap-2.5 mb-2">
              <span className="size-6 rounded-full bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
                <CheckCircle2 size={14} />
              </span>
              <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">Batch Target Processing</h3>
            </div>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] m-0 leading-relaxed pl-8">
              Paste raw lists of up to 500 domains or upload discovery CSV/TXT files to launch unified scans with 1 click.
            </p>
          </div>

          <div className="p-5 sm:p-6 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] shadow-2xs">
            <div className="flex items-center gap-2.5 mb-2">
              <span className="size-6 rounded-full bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
                <CheckCircle2 size={14} />
              </span>
              <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">Orchestrated DAST Pipeline</h3>
            </div>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] m-0 leading-relaxed pl-8">
              Distributed worker instances execute parallel port audits, SSL posture checks, and CVE vulnerability scanners.
            </p>
          </div>

          <div className="p-5 sm:p-6 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] shadow-2xs">
            <div className="flex items-center gap-2.5 mb-2">
              <span className="size-6 rounded-full bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
                <CheckCircle2 size={14} />
              </span>
              <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">Unified Batch Analytics</h3>
            </div>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] m-0 leading-relaxed pl-8">
              Get combined severity heatmaps, deduplicated finding tallies, and exportable executive compliance reports.
            </p>
          </div>
        </div>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row items-center gap-3.5 w-full sm:w-auto">
          <Link
            href="/dashboard/billing"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold transition-all shadow-xs no-underline"
          >
            <span>Upgrade to Pro Plan</span>
            <ArrowRight size={15} />
          </Link>
          <Link
            href="/dashboard/billing"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-6 py-3 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)] text-sm font-bold transition-all no-underline shadow-2xs"
          >
            <span>View Plan Details</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
