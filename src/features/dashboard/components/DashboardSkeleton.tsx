'use client';
// src/features/dashboard/components/DashboardSkeleton.tsx
// FI-3 loading skeleton + first-run empty state. Both mirror the new
// executive layout and are built purely from Tailwind utilities + FI-1
// tokens (animate-pulse is reduced-motion gated by the global block).

import { useState, useRef, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Play,
  Plus,
  Users,
  Calendar,
  CheckCircle2,
  Circle,
  Sparkles,
  Sliders,
  Crosshair,
  ScanSearch,
  FileText,
  Layers,
  ChevronRight,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { useAuth } from '@/contexts/auth-context';

function SkeletonBlock({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn('animate-pulse rounded-md bg-[var(--bg-elevated)]', className)} />;
}

export function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-5" aria-busy="true" aria-label="Loading dashboard">
      {/* 1 · Executive hero */}
      <SkeletonBlock className="h-64 rounded-2xl" />

      {/* Quick actions toolbar */}
      <SkeletonBlock className="h-12 rounded-xl" />

      {/* 2 · Needs attention (tri-column panel) */}
      <SkeletonBlock className="h-56 rounded-2xl" />

      {/* 3 · KPI strip */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <SkeletonBlock key={`kpi-${i}`} className="h-24 rounded-2xl" />
        ))}
      </div>

      {/* Scan Health & Coverage */}
      <div className="grid gap-4 md:grid-cols-2">
        <SkeletonBlock className="h-48 rounded-2xl" />
        <SkeletonBlock className="h-48 rounded-2xl" />
      </div>

      {/* 4 · Risk distribution */}
      <div className="grid gap-4 lg:grid-cols-2">
        <SkeletonBlock className="h-64 rounded-2xl" />
        <SkeletonBlock className="h-64 rounded-2xl" />
        <SkeletonBlock className="h-56 rounded-2xl lg:col-span-2" />
      </div>

      {/* 5 · Activity + Intelligence */}
      <div className="grid gap-4 lg:grid-cols-2">
        <SkeletonBlock className="h-80 rounded-2xl" />
        <SkeletonBlock className="h-80 rounded-2xl" />
      </div>

      {/* 6 · Recent Reports */}
      <SkeletonBlock className="h-44 rounded-2xl" />

      {/* 7 · Plan & Usage */}
      <SkeletonBlock className="h-36 rounded-2xl" />
    </div>
  );
}

export function DashboardNoWorkspace({ fullName }: { fullName: string }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 shadow-xs">
        <h1 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
          Welcome, <span className="text-[var(--accent-primary)]">{fullName || 'Operator'}</span>
        </h1>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          You don&apos;t have an active organization workspace yet, so there&apos;s nothing to scan against.
        </p>
      </div>

      <div className="flex flex-col gap-2 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-subtle)] p-6 shadow-xs">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">No active workspace</h2>
        <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
          Targets, scans, and findings are scoped to an organization workspace. Create or join an
          organization to start tracking assets.
        </p>
      </div>
    </div>
  );
}

import { ptkClient } from '@/lib/api/client';
import { extractApiError } from '@/lib/utils/api-error';
import { useToast } from '@/contexts/toast-context';

export function DashboardEmpty({ fullName }: { fullName: string }) {
  const router = useRouter();
  const { user } = useAuth();
  const { success, error: toastError } = useToast();
  const isAdmin = user?.role === 'ADMIN';
  const [quickTarget, setQuickTarget] = useState('');
  const [isLaunching, setIsLaunching] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleQuickScan = async (e: FormEvent) => {
    e.preventDefault();
    const t = quickTarget.trim();
    if (!t || isLaunching) return;

    setIsLaunching(true);
    try {
      // Directly trigger scan creation with the quick profile
      const res = await ptkClient.post('/api/v2/scans', {
        target: t,
        preset: 'quick',
      });
      const data = res.data?.data ?? res.data;
      const scanId = data.id ?? data.scan_id;

      if (scanId) {
        success(`Quick assessment started for ${t}`);
        router.push(`/dashboard/scans/${scanId}`);
      } else {
        router.push(`/dashboard/scans/new?target=${encodeURIComponent(t)}&preset=quick`);
      }
    } catch (err: unknown) {
      const msg = extractApiError(err, 'Failed to launch quick scan.');
      toastError(msg);
      // Fallback: If direct dispatch fails, forward user to new scan configurator
      router.push(`/dashboard/scans/new?target=${encodeURIComponent(t)}&preset=quick`);
    } finally {
      setIsLaunching(false);
    }
  };

  const focusScanInput = () => {
    inputRef.current?.focus();
    inputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <div className="flex flex-col gap-6 w-full">
      {/* ── 1. Hero Command Center Surface ── */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 sm:p-8 shadow-xs relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[var(--border-subtle)]">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary-text)] text-[11px] font-bold uppercase tracking-wider mb-2.5">
              <Sparkles size={12} />
              <span>Cybersecurity Operations Center</span>
            </div>
            <h1 className="text-xl sm:text-3xl font-black tracking-tight text-[var(--text-primary)] m-0">
              Welcome to Pentoolkit, <span className="text-[var(--accent-primary)]">{fullName || 'Operator'}</span>
            </h1>
            <p className="mt-1.5 text-xs sm:text-sm text-[var(--text-secondary)] max-w-2xl leading-relaxed">
              Automated penetration testing and attack surface monitoring. Enter a domain, hostname, or IP address to launch your first vulnerability scan.
            </p>
          </div>

          <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs text-[var(--text-muted)] self-start shadow-2xs">
            <span className="w-2 h-2 rounded-full bg-[var(--status-success)] animate-pulse" />
            <span className="text-[var(--text-secondary)] font-medium">RBAC Role:</span>
            <span className="font-bold text-[var(--text-primary)]">{isAdmin ? 'Administrator' : 'Security Analyst'}</span>
          </div>
        </div>

        {/* Direct Fast-Launch Input */}
        <div className="pt-6">
          <form onSubmit={handleQuickScan} className="flex flex-col sm:flex-row gap-3 items-stretch">
            <div className="relative flex-1">
              <label htmlFor="dash-quick-scan-input" className="sr-only">
                Target host or domain to scan
              </label>
              <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none">
                <Crosshair size={19} className="text-[var(--accent-primary-text)]" />
              </div>
              <input
                ref={inputRef}
                id="dash-quick-scan-input"
                name="quickScanTarget"
                type="text"
                disabled={isLaunching}
                value={quickTarget}
                onChange={(e) => setQuickTarget(e.target.value)}
                placeholder="e.g. example.com, api.domain.com, or 192.168.1.1"
                className="w-full h-12 sm:h-13 pl-11 sm:pl-12 pr-4 sm:pr-32 text-xs sm:text-base font-mono font-medium bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] rounded-xl text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:font-mono placeholder:text-xs sm:placeholder:text-sm outline-none transition-all shadow-2xs disabled:opacity-50"
              />
              <div className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] text-xs font-mono font-bold text-[var(--accent-primary-text)] shadow-2xs pointer-events-none">
                ⚡ Quick Check
              </div>
            </div>
            <button
              type="submit"
              disabled={!quickTarget.trim() || isLaunching}
              className="inline-flex items-center justify-center gap-2 h-12 sm:h-13 px-6 sm:px-7 text-xs sm:text-sm font-bold rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--text-inverse)] disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer whitespace-nowrap shadow-md shadow-[var(--accent-primary)]/20 flex-shrink-0"
            >
              {isLaunching ? (
                <>
                  <span className="w-4 h-4 rounded-full border-2 border-transparent border-t-white animate-spin" />
                  <span>Launching Scan...</span>
                </>
              ) : (
                <>
                  <Play size={15} className="fill-current" />
                  <span>Launch Assessment</span>
                </>
              )}
            </button>
          </form>
          <div className="flex items-center gap-2 mt-2.5 pl-1 text-[11px] text-[var(--text-muted)] font-medium">
            <span>⚡ <strong>Quick Check Profile:</strong> Executes DNS reconnaissance, network port discovery, and rapid vulnerability assessment.</span>
          </div>
        </div>
      </div>

      {/* ── 2. Onboarding Workflow Milestones ── */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2">
            <Layers size={15} className="text-[var(--accent-primary-text)]" />
            <h2 className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider m-0">
              Security Setup Checklist
            </h2>
          </div>
          <span className="text-[11px] font-mono text-[var(--text-muted)]">Step 2 of 3</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
          {/* Step 1: Configured */}
          <Link
            href={isAdmin ? '/dashboard/org-settings' : '/dashboard/profile'}
            className="flex items-start gap-3 p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] hover:border-[var(--border-strong)] transition-all shadow-2xs no-underline group"
          >
            <div className="p-1.5 rounded-lg bg-[var(--status-success-bg)] text-[var(--status-success)] flex-shrink-0 mt-0.5 border border-[var(--status-success)]">
              <CheckCircle2 size={16} strokeWidth={2.5} />
            </div>
            <div>
              <p className="text-xs font-bold text-[var(--text-primary)] m-0 group-hover:text-[var(--accent-primary)] transition-colors">
                1. Workspace Configured
              </p>
              <p className="text-[11px] text-[var(--text-muted)] mt-1 leading-relaxed m-0">
                Organization tenancy authenticated and ready for security workloads.
              </p>
            </div>
          </Link>

          {/* Step 2: First Scan Active */}
          <button
            type="button"
            onClick={focusScanInput}
            className="flex items-start gap-3 p-4 rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] ring-1 ring-[var(--accent-primary)] shadow-2xs text-left cursor-pointer transition-all hover:bg-[var(--accent-subtle)]/80"
          >
            <div className="p-1.5 rounded-lg bg-[var(--accent-primary)] text-[var(--text-inverse)] flex-shrink-0 mt-0.5">
              <ScanSearch size={16} strokeWidth={2.5} />
            </div>
            <div>
              <p className="text-xs font-bold text-[var(--accent-primary-text)] m-0">2. Launch First Scan</p>
              <p className="text-[11px] text-[var(--text-secondary)] mt-1 leading-relaxed m-0">
                Input your target above to run automated reconnaissance and vulnerability probing.
              </p>
            </div>
          </button>

          {/* Step 3: Triage */}
          <Link
            href="/dashboard/findings"
            className="flex items-start gap-3 p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] hover:border-[var(--border-strong)] opacity-80 hover:opacity-100 transition-all no-underline group"
          >
            <div className="p-1.5 rounded-lg bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border-default)] flex-shrink-0 mt-0.5">
              <Circle size={16} />
            </div>
            <div>
              <p className="text-xs font-bold text-[var(--text-primary)] m-0 group-hover:text-[var(--accent-primary)] transition-colors">
                3. Review Security Score
              </p>
              <p className="text-[11px] text-[var(--text-muted)] mt-1 leading-relaxed m-0">
                Triage detected CVE vulnerabilities, CVSS scores, and automated remediation playbooks.
              </p>
            </div>
          </Link>
        </div>
      </div>

      {/* ── 3. Quick Security Operations Modules ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {/* Module 1: Inventory */}
        <Link
          href="/dashboard/targets"
          className="group flex flex-col justify-between p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:border-[var(--accent-border)] hover:bg-[var(--bg-elevated)] transition-all shadow-xs no-underline"
        >
          <div>
            <div className="w-10 h-10 rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] flex items-center justify-center text-[var(--accent-primary)] mb-4 group-hover:scale-105 transition-transform">
              <Plus size={18} strokeWidth={2.5} />
            </div>
            <h3 className="text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors m-0">
              Scope Inventory
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-2 leading-relaxed m-0">
              Catalog domains, CIDR subnets, web applications, and network host assets for continuous monitoring.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-primary-text)] mt-5 group-hover:text-[var(--accent-primary)]">
            Manage Targets <ChevronRight size={13} strokeWidth={2.5} className="group-hover:translate-x-0.5 transition-transform" />
          </span>
        </Link>

        {/* Module 2: Tools / Schedules */}
        {isAdmin ? (
          <Link
            href="/dashboard/scheduled-scans"
            className="group flex flex-col justify-between p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:border-[var(--accent-border)] hover:bg-[var(--bg-elevated)] transition-all shadow-xs no-underline"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] flex items-center justify-center text-[var(--accent-primary)] mb-4 group-hover:scale-105 transition-transform">
                <Calendar size={18} strokeWidth={2.5} />
              </div>
              <h3 className="text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors m-0">
                Continuous Schedules
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-2 leading-relaxed m-0">
                Configure automated recurring security scans on daily, weekly, or cron intervals.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-primary-text)] mt-5 group-hover:text-[var(--accent-primary)]">
              Configure Schedules <ChevronRight size={13} strokeWidth={2.5} className="group-hover:translate-x-0.5 transition-transform" />
            </span>
          </Link>
        ) : (
          <Link
            href="/dashboard/tools"
            className="group flex flex-col justify-between p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:border-[var(--accent-border)] hover:bg-[var(--bg-elevated)] transition-all shadow-xs no-underline"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] flex items-center justify-center text-[var(--accent-primary)] mb-4 group-hover:scale-105 transition-transform">
                <Sliders size={18} strokeWidth={2.5} />
              </div>
              <h3 className="text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors m-0">
                Scanner Engines
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-2 leading-relaxed m-0">
                Inspect supported scanning engines (Port Scanner, Vuln Scanner, Web Scanner, SSL/TLS) and plugin configurations.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-primary-text)] mt-5 group-hover:text-[var(--accent-primary)]">
              Explore Tools <ChevronRight size={13} strokeWidth={2.5} className="group-hover:translate-x-0.5 transition-transform" />
            </span>
          </Link>
        )}

        {/* Module 3: Organization / Reports */}
        {isAdmin ? (
          <Link
            href="/dashboard/org-settings"
            className="group flex flex-col justify-between p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:border-[var(--accent-border)] hover:bg-[var(--bg-elevated)] transition-all shadow-xs no-underline"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] flex items-center justify-center text-[var(--accent-primary)] mb-4 group-hover:scale-105 transition-transform">
                <Users size={18} strokeWidth={2.5} />
              </div>
              <h3 className="text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors m-0">
                Organization &amp; Team
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-2 leading-relaxed m-0">
                Invite security analysts, configure RBAC permissions, review subscription quotas, and access audit logs.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-primary-text)] mt-5 group-hover:text-[var(--accent-primary)]">
              Workspace Settings <ChevronRight size={13} strokeWidth={2.5} className="group-hover:translate-x-0.5 transition-transform" />
            </span>
          </Link>
        ) : (
          <Link
            href="/dashboard/reports"
            className="group flex flex-col justify-between p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:border-[var(--accent-border)] hover:bg-[var(--bg-elevated)] transition-all shadow-xs no-underline"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] flex items-center justify-center text-[var(--accent-primary)] mb-4 group-hover:scale-105 transition-transform">
                <FileText size={18} strokeWidth={2.5} />
              </div>
              <h3 className="text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors m-0">
                Executive Reports
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-2 leading-relaxed m-0">
                Generate and download executive summaries, technical CVSS breakdowns, and PDF/CSV compliance exports.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-primary-text)] mt-5 group-hover:text-[var(--accent-primary)]">
              View Reports <ChevronRight size={13} strokeWidth={2.5} className="group-hover:translate-x-0.5 transition-transform" />
            </span>
          </Link>
        )}
      </div>
    </div>
  );
}
