'use client';
// src/features/dashboard/components/DashboardSkeleton.tsx
// FI-3 loading skeleton + first-run empty state. Both mirror the new
// executive layout and are built purely from Tailwind utilities + FI-1
// tokens (animate-pulse is reduced-motion gated by the global block).

import Link from 'next/link';
import { cn } from '@/lib/cn';

function SkeletonBlock({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn('animate-pulse rounded-md bg-[var(--bg-elevated)]', className)} />;
}

export function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading dashboard">
      {/* Executive hero — one cohesive surface */}
      <SkeletonBlock className="h-64 rounded-lg" />

      {/* Quick actions */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <SkeletonBlock key={`qa-${i}`} className="h-28 rounded-lg" />
        ))}
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <SkeletonBlock key={`kpi-${i}`} className="h-24 rounded-lg" />
        ))}
      </div>

      {/* Risk distribution */}
      <div className="grid gap-4 lg:grid-cols-2">
        <SkeletonBlock className="h-64 rounded-lg" />
        <SkeletonBlock className="h-64 rounded-lg" />
        <SkeletonBlock className="h-56 rounded-lg lg:col-span-2" />
      </div>

      {/* Lower grid — live activity + needs attention */}
      <div className="grid gap-4 lg:grid-cols-3">
        <SkeletonBlock className="h-80 rounded-lg lg:col-span-2" />
        <SkeletonBlock className="h-80 rounded-lg" />
      </div>
    </div>
  );
}

/**
 * V2-CONTEXT-BOOTSTRAP — shown instead of the normal dashboard when the
 * identity has no active V2 organization/workspace context (GET /auth/session
 * resolved organization/workspace to null — e.g. a personal user who hasn't
 * created or joined an organization). Distinct from DashboardEmpty (which
 * means "you have a workspace, just no scans yet") — this means workspace-
 * scoped data (targets, scans, findings) isn't reachable at all until an
 * organization exists, so GET /api/v2/targets is never fired for this state
 * (see DashboardShell) rather than being allowed to 404 WORKSPACE_NOT_FOUND.
 */
export function DashboardNoWorkspace({ fullName }: { fullName: string }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-lg border border-border bg-card p-6 shadow-card">
        <h1 className="text-xl font-bold tracking-[-0.01em] text-foreground">
          Welcome, <span className="text-[var(--accent-primary)]">{fullName || 'operator'}</span>
        </h1>
        <p className="mt-1 text-xs text-muted-foreground">
          You don&apos;t have an active organization workspace yet, so there&apos;s nothing to scan against.
        </p>
      </div>

      <div className="flex flex-col gap-2 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-subtle)] p-6 shadow-card">
        <h2 className="text-sm font-semibold text-foreground">No active workspace</h2>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Targets, scans, and findings are scoped to an organization workspace. Create or join an
          organization to start tracking assets.
        </p>
      </div>
    </div>
  );
}

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/auth-context';
import { Shield, Play, Plus, Users, Calendar, ArrowRight, CheckCircle2, Circle, Sparkles, Sliders } from 'lucide-react';

export function DashboardEmpty({ fullName }: { fullName: string }) {
  const router = useRouter();
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const [quickTarget, setQuickTarget] = useState('');

  const handleQuickScan = (e: FormEvent) => {
    e.preventDefault();
    const t = quickTarget.trim();
    if (!t) return;
    router.push(`/dashboard/scans/new?target=${encodeURIComponent(t)}`);
  };

  return (
    <div className="flex flex-col gap-6 max-w-5xl">
      {/* 1. Guided Hero Surface with Inline Scanner */}
      <div className="rounded-xl border border-border bg-card p-6 md:p-8 shadow-card relative overflow-hidden">
        <div className="relative z-10 flex flex-col gap-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary)] text-xs font-semibold uppercase tracking-wider mb-3">
                <Sparkles size={12} /> Guided Setup
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Welcome to Pentoolkit, <span className="text-[var(--accent-primary)]">{fullName || 'Operator'}</span>
              </h1>
              <p className="mt-1 text-sm text-muted-foreground max-w-2xl leading-relaxed">
                Start your vulnerability assessment in seconds. Enter a domain or IP below to launch your first automated security scan.
              </p>
            </div>
            <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-md bg-[var(--bg-elevated)] border border-border text-xs text-muted-foreground self-start">
              <span className="w-2 h-2 rounded-full bg-[var(--status-success)]" />
              Role: <span className="font-semibold text-foreground">{isAdmin ? 'Administrator' : 'Member'}</span>
            </div>
          </div>

          {/* Direct Inline Scanner Input */}
          <form onSubmit={handleQuickScan} className="flex flex-col sm:flex-row gap-3 pt-2">
            <div className="relative flex-1">
              <label htmlFor="dash-quick-scan-input" className="sr-only">Target host or domain to scan</label>
              <input
                id="dash-quick-scan-input"
                name="quickScanTarget"
                type="text"
                value={quickTarget}
                onChange={(e) => setQuickTarget(e.target.value)}
                placeholder="Enter domain, IP, or URL (e.g. example.com or 192.168.1.1)"
                className="w-full h-11 px-4 text-sm font-mono bg-[var(--bg-elevated)] border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:border-[var(--accent-primary)] focus:outline-none transition-colors"
              />
            </div>
            <button
              type="submit"
              disabled={!quickTarget.trim()}
              className="inline-flex items-center justify-center gap-2 h-11 px-6 text-sm font-semibold rounded-lg bg-[var(--accent-primary)] text-[var(--text-inverse)] hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity whitespace-nowrap shadow-sm"
            >
              <Play size={14} className="fill-current" />
              Launch Scan
            </button>
          </form>
        </div>
      </div>

      {/* 2. Onboarding Progress Milestone Rail */}
      <div className="rounded-xl border border-border bg-card p-6 shadow-card">
        <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-4">
          Onboarding Checklist
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {/* Step 1 */}
          <div className="flex items-start gap-3 p-3.5 rounded-lg bg-[var(--bg-elevated)] border border-border">
            <CheckCircle2 size={20} className="text-[var(--status-success)] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-foreground">1. Workspace Configured</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">Authenticated and ready for security tasks.</p>
            </div>
          </div>
          {/* Step 2 */}
          <div className="flex items-start gap-3 p-3.5 rounded-lg bg-[var(--accent-subtle)] border border-[var(--accent-border)]">
            <Circle size={20} className="text-[var(--accent-primary)] shrink-0 mt-0.5 animate-pulse" />
            <div>
              <p className="text-xs font-semibold text-foreground">2. First Scan Assessment</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">Input target above to trigger automated discovery.</p>
            </div>
          </div>
          {/* Step 3 */}
          <div className="flex items-start gap-3 p-3.5 rounded-lg bg-[var(--bg-elevated)] border border-border opacity-70">
            <Circle size={20} className="text-muted-foreground shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-foreground">3. Triage & Security Score</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">Review CVSS findings and remediation guides.</p>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Role-Aware Exploration Shortcuts */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Link
          href="/dashboard/targets"
          className="group flex flex-col justify-between p-5 rounded-xl border border-border bg-card hover:border-[var(--border-strong)] hover:shadow-md transition-all no-underline"
        >
          <div>
            <div className="w-9 h-9 rounded-lg bg-[var(--accent-subtle)] flex items-center justify-center text-[var(--accent-primary)] mb-3">
              <Plus size={18} />
            </div>
            <h3 className="text-sm font-semibold text-foreground group-hover:text-[var(--accent-primary)] transition-colors">
              Add to Inventory
            </h3>
            <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
              Track domains, CIDR subnets, and host assets in your permanent monitoring inventory.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] mt-4">
            Manage Targets <ArrowRight size={12} className="group-hover:translate-x-0.5 transition-transform" />
          </span>
        </Link>

        {isAdmin ? (
          <Link
            href="/dashboard/scheduled-scans"
            className="group flex flex-col justify-between p-5 rounded-xl border border-border bg-card hover:border-[var(--border-strong)] hover:shadow-md transition-all no-underline"
          >
            <div>
              <div className="w-9 h-9 rounded-lg bg-[var(--accent-subtle)] flex items-center justify-center text-[var(--accent-primary)] mb-3">
                <Calendar size={18} />
              </div>
              <h3 className="text-sm font-semibold text-foreground group-hover:text-[var(--accent-primary)] transition-colors">
                Scheduled Scans
              </h3>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                Set up automated recurring scans on daily, weekly, or custom cron schedules.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] mt-4">
              Configure Schedules <ArrowRight size={12} className="group-hover:translate-x-0.5 transition-transform" />
            </span>
          </Link>
        ) : (
          <Link
            href="/dashboard/tools"
            className="group flex flex-col justify-between p-5 rounded-xl border border-border bg-card hover:border-[var(--border-strong)] hover:shadow-md transition-all no-underline"
          >
            <div>
              <div className="w-9 h-9 rounded-lg bg-[var(--accent-subtle)] flex items-center justify-center text-[var(--accent-primary)] mb-3">
                <Sliders size={18} />
              </div>
              <h3 className="text-sm font-semibold text-foreground group-hover:text-[var(--accent-primary)] transition-colors">
                Security Tools
              </h3>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                Explore supported scanners (Nmap, Nuclei, Nikto, SSLyze) and active plugins.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] mt-4">
              Explore Tools <ArrowRight size={12} className="group-hover:translate-x-0.5 transition-transform" />
            </span>
          </Link>
        )}

        {isAdmin ? (
          <Link
            href="/dashboard/org-settings"
            className="group flex flex-col justify-between p-5 rounded-xl border border-border bg-card hover:border-[var(--border-strong)] hover:shadow-md transition-all no-underline"
          >
            <div>
              <div className="w-9 h-9 rounded-lg bg-[var(--accent-subtle)] flex items-center justify-center text-[var(--accent-primary)] mb-3">
                <Users size={18} />
              </div>
              <h3 className="text-sm font-semibold text-foreground group-hover:text-[var(--accent-primary)] transition-colors">
                Organization & Team
              </h3>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                Invite security analysts, configure RBAC permissions, and manage integrations.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] mt-4">
              Team Settings <ArrowRight size={12} className="group-hover:translate-x-0.5 transition-transform" />
            </span>
          </Link>
        ) : (
          <Link
            href="/dashboard/reports"
            className="group flex flex-col justify-between p-5 rounded-xl border border-border bg-card hover:border-[var(--border-strong)] hover:shadow-md transition-all no-underline"
          >
            <div>
              <div className="w-9 h-9 rounded-lg bg-[var(--accent-subtle)] flex items-center justify-center text-[var(--accent-primary)] mb-3">
                <Shield size={18} />
              </div>
              <h3 className="text-sm font-semibold text-foreground group-hover:text-[var(--accent-primary)] transition-colors">
                Audit Reports
              </h3>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                Generate and review executive summary and technical security deliverables.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] mt-4">
              View Reports <ArrowRight size={12} className="group-hover:translate-x-0.5 transition-transform" />
            </span>
          </Link>
        )}
      </div>
    </div>
  );
}

