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

export function DashboardEmpty({ fullName }: { fullName: string }) {
  return (
    <div className="flex flex-col gap-4">
      {/* Welcome header */}
      <div className="rounded-lg border border-border bg-card p-6 shadow-card">
        <h1 className="text-xl font-bold tracking-[-0.01em] text-foreground">
          Welcome, <span className="text-[var(--accent-primary)]">{fullName || 'operator'}</span>
        </h1>
        <p className="mt-1 text-xs text-muted-foreground">
          Your security score will appear here once you run your first scan.
        </p>
      </div>

      {/* Primary CTA */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-subtle)] p-6 shadow-card">
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold text-foreground">Add your first target</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            A target is a domain, IP, or CIDR range you want to monitor. Once added, run a scan to see your security score.
          </p>
        </div>
        <Link
          href="/dashboard/targets"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-semibold text-[var(--text-inverse)] no-underline transition-[background-color] hover:bg-[color-mix(in_srgb,var(--accent-primary)_88%,white)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
        >
          Add target →
        </Link>
      </div>

      {/* Secondary options */}
      <div className="grid gap-3 sm:grid-cols-2">
        <Link
          href="/dashboard/scans/new"
          className="rounded-lg border border-border bg-card p-5 shadow-card no-underline transition-[transform,box-shadow,border-color] duration-200 ease-out motion-safe:hover:-translate-y-0.5 motion-safe:hover:border-[var(--border-strong)] motion-safe:hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
        >
          <div className="text-xs font-semibold text-[var(--accent-primary)]">Run a quick scan</div>
          <div className="mt-1 text-xs text-muted-foreground">Scan without saving a target first</div>
        </Link>
        <Link
          href="/dashboard/scheduled-scans/new"
          className="rounded-lg border border-border bg-card p-5 shadow-card no-underline transition-[transform,box-shadow,border-color] duration-200 ease-out motion-safe:hover:-translate-y-0.5 motion-safe:hover:border-[var(--border-strong)] motion-safe:hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
        >
          <div className="text-xs font-semibold text-secondary-foreground">Schedule a scan</div>
          <div className="mt-1 text-xs text-muted-foreground">Set up recurring automated scans</div>
        </Link>
      </div>
    </div>
  );
}
