'use client';

import React from 'react';
import Link from 'next/link';
import {
  Sparkle as Sparkles,
  Crosshair,
  CheckCircle,
  HardDrives as TargetIcon,
  Wrench,
  FileText,
  ArrowRight,
  ArrowUpRight,
  ArrowDownRight,
} from '@phosphor-icons/react';

export function DashboardSetupChecklist({
  isPersonalContext,
  orgName,
}: {
  isPersonalContext: boolean;
  orgName: string;
}) {
  return (
    <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-xs">
      <div className="flex items-center justify-between gap-4 mb-4">
        <div className="flex items-center gap-2">
          <Sparkles size={16} className="text-indigo-400" />
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
            Security Setup Checklist
          </span>
        </div>
        <span className="text-[11px] font-mono text-[var(--text-muted)]">Step 2 of 3</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {/* Step 1: Configured (Completed) */}
        <div className="flex items-start gap-3 p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/5">
          <CheckCircle size={22} weight="fill" className="text-emerald-500 shrink-0 mt-0.5" />
          <div className="flex flex-col min-w-0">
            <span className="text-xs font-bold text-[var(--text-primary)]">1. Workspace Configured</span>
            <span className="text-[11px] text-[var(--text-muted)] mt-0.5">
              {!isPersonalContext ? `${orgName} tenancy authenticated.` : 'Personal workspace authenticated.'}
            </span>
          </div>
        </div>

        {/* Step 2: Launch First Scan (Active) */}
        <div className="flex items-start gap-3 p-4 rounded-xl border border-indigo-500/40 bg-indigo-500/5 ring-1 ring-indigo-500/30">
          <Crosshair size={22} weight="bold" className="text-indigo-400 shrink-0 mt-0.5" />
          <div className="flex flex-col min-w-0">
            <span className="text-xs font-bold text-[var(--text-primary)]">2. Launch First Scan</span>
            <span className="text-[11px] text-[var(--text-secondary)] mt-0.5">
              Input your target domain or IP above to start vulnerability probing.
            </span>
          </div>
        </div>

        {/* Step 3: Review Score (Pending) */}
        <div className="flex items-start gap-3 p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] opacity-70">
          <div className="w-5 h-5 rounded-full border-2 border-[var(--border-strong)] shrink-0 mt-0.5" />
          <div className="flex flex-col min-w-0">
            <span className="text-xs font-bold text-[var(--text-secondary)]">3. Review Security Score</span>
            <span className="text-[11px] text-[var(--text-muted)] mt-0.5">
              Triage detected CVEs, CVSS metrics, and remediation playbooks.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function DashboardEmptyOperations() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <Link
        href="/dashboard/targets"
        className="flex flex-col justify-between p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)] transition-all group no-underline shadow-xs"
      >
        <div>
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center mb-3">
            <TargetIcon size={20} weight="bold" />
          </div>
          <h3 className="text-sm font-bold text-[var(--text-primary)] group-hover:text-indigo-400 transition-colors m-0">
            Scope Inventory
          </h3>
          <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed m-0">
            Catalog domains, CIDR subnets, web applications, and network host assets.
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-400 mt-4">
          <span>Manage Targets</span>
          <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
        </div>
      </Link>

      <Link
        href="/dashboard/tools"
        className="flex flex-col justify-between p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)] transition-all group no-underline shadow-xs"
      >
        <div>
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center mb-3">
            <Wrench size={20} weight="bold" />
          </div>
          <h3 className="text-sm font-bold text-[var(--text-primary)] group-hover:text-indigo-400 transition-colors m-0">
            Scanner Engines
          </h3>
          <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed m-0">
            Inspect supported scanning engines (Port Scanner, Vuln Scanner, Web Scanner, SSL/TLS).
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-400 mt-4">
          <span>Explore Tools</span>
          <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
        </div>
      </Link>

      <Link
        href="/dashboard/reports"
        className="flex flex-col justify-between p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)] transition-all group no-underline shadow-xs"
      >
        <div>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center mb-3">
            <FileText size={20} weight="bold" />
          </div>
          <h3 className="text-sm font-bold text-[var(--text-primary)] group-hover:text-indigo-400 transition-colors m-0">
            Executive Reports
          </h3>
          <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed m-0">
            Generate executive summaries, technical CVSS breakdowns, and PDF/CSV compliance exports.
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-400 mt-4">
          <span>View Reports</span>
          <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
        </div>
      </Link>
    </div>
  );
}

export function DashboardEmptyKpiRow({
  totalTargets,
  totalScans,
  criticalFindings,
  securityScore,
}: {
  totalTargets: number;
  totalScans: number;
  criticalFindings: number;
  securityScore: number;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* KPI 1: Total Targets */}
      <div className="flex items-center justify-between p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs">
        <div>
          <span className="text-xs font-medium text-[var(--text-muted)]">Total Targets</span>
          <p className="text-2xl font-black text-[var(--text-primary)] mt-1 m-0">{totalTargets}</p>
          <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-emerald-400 mt-1">
            <ArrowUpRight size={12} weight="bold" />
            <span>{totalTargets > 0 ? `${totalTargets} active` : '0 active'}</span>
            <span className="text-[var(--text-muted)] font-normal ml-0.5">tracked</span>
          </span>
        </div>
        <svg className="w-16 h-8 text-teal-400 stroke-current fill-none stroke-2" viewBox="0 0 64 32">
          <path d="M0 24 Q 16 28 32 16 T 64 8" />
        </svg>
      </div>

      {/* KPI 2: Scans Executed */}
      <div className="flex items-center justify-between p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs">
        <div>
          <span className="text-xs font-medium text-[var(--text-muted)]">Scans Executed</span>
          <p className="text-2xl font-black text-[var(--text-primary)] mt-1 m-0">{totalScans}</p>
          <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-indigo-400 mt-1">
            <ArrowUpRight size={12} weight="bold" />
            <span>{totalScans > 0 ? `${totalScans} completed` : '0 completed'}</span>
            <span className="text-[var(--text-muted)] font-normal ml-0.5">to date</span>
          </span>
        </div>
        <svg className="w-16 h-8 text-indigo-400 stroke-current fill-none stroke-2" viewBox="0 0 64 32">
          <path d="M0 26 Q 20 22 40 12 T 64 6" />
        </svg>
      </div>

      {/* KPI 3: Critical Findings */}
      <div className="flex items-center justify-between p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs">
        <div>
          <span className="text-xs font-medium text-[var(--text-muted)]">Critical Findings</span>
          <p className="text-2xl font-black text-[var(--text-primary)] mt-1 m-0">{criticalFindings}</p>
          <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-rose-400 mt-1">
            <ArrowUpRight size={12} weight="bold" />
            <span>{criticalFindings}</span>
            <span className="text-[var(--text-muted)] font-normal ml-0.5">open CVEs</span>
          </span>
        </div>
        <svg className="w-16 h-8 text-rose-400 stroke-current fill-none stroke-2" viewBox="0 0 64 32">
          <path d="M0 16 Q 16 8 32 20 T 64 12" />
        </svg>
      </div>

      {/* KPI 4: Security Posture / Score */}
      <div className="flex items-center justify-between p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs">
        <div>
          <span className="text-xs font-medium text-[var(--text-muted)]">Security Score</span>
          <p className="text-2xl font-black text-[var(--text-primary)] mt-1 m-0">
            {totalScans > 0 ? `${securityScore}` : '100'}
          </p>
          <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-emerald-400 mt-1">
            <ArrowDownRight size={12} weight="bold" />
            <span>{totalScans > 0 ? `${securityScore}/100` : 'Posture Ready'}</span>
          </span>
        </div>
        <svg className="w-16 h-8 text-amber-400 stroke-current fill-none stroke-2" viewBox="0 0 64 32">
          <path d="M0 14 Q 24 6 40 22 T 64 16" />
        </svg>
      </div>
    </div>
  );
}
