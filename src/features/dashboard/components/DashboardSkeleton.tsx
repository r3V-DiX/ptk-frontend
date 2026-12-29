'use client';

import { Skeleton } from '@/lib/ui/Skeleton';
import { cn } from '@/lib/cn';

function CardShell({
  className,
  hasHeader = true,
  children,
}: {
  className?: string;
  hasHeader?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        'flex flex-col rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 sm:p-[22px] shadow-xs',
        className,
      )}
    >
      {hasHeader && (
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="space-y-1.5">
            <Skeleton width={120} height={14} />
            <Skeleton width={160} height={11} />
          </div>
          <Skeleton width={68} height={24} radius={8} />
        </div>
      )}
      {children}
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-12" aria-busy="true" aria-label="Loading dashboard">
      {/* Row 1: Hero + ScanHealth / SecurityCoverage */}
      <CardShell hasHeader={false} className="justify-between gap-5 md:col-span-2 xl:col-span-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-2">
            <Skeleton width={190} height={20} />
            <Skeleton width={130} height={12} />
          </div>
          <Skeleton width={88} height={24} radius={999} />
        </div>
        <div className="flex flex-wrap items-center gap-6 py-2">
          <Skeleton width={132} height={132} radius={999} className="shrink-0" />
          <div className="min-w-0 flex-1 space-y-3">
            <Skeleton width={140} height={18} />
            <Skeleton width="85%" height={12} />
            <div className="flex flex-wrap gap-2 pt-1">
              <Skeleton width={76} height={22} radius={6} />
              <Skeleton width={76} height={22} radius={6} />
              <Skeleton width={76} height={22} radius={6} />
            </div>
          </div>
        </div>
        <Skeleton width="100%" height={44} radius={10} />
      </CardShell>

      <div className="grid gap-4 md:col-span-2 md:grid-cols-2 xl:col-span-6 xl:grid-cols-1">
        {[0, 1].map((idx) => (
          <CardShell key={`ring-${idx}`}>
            <div className="flex items-center gap-6">
              <Skeleton width={96} height={96} radius={999} className="shrink-0" />
              <div className="grid flex-1 grid-cols-3 gap-3">
                <div className="space-y-2">
                  <Skeleton width={48} height={11} />
                  <Skeleton width={36} height={20} />
                </div>
                <div className="space-y-2">
                  <Skeleton width={48} height={11} />
                  <Skeleton width={36} height={20} />
                </div>
                <div className="space-y-2">
                  <Skeleton width={48} height={11} />
                  <Skeleton width={36} height={20} />
                </div>
              </div>
            </div>
          </CardShell>
        ))}
      </div>

      {/* Row 2: SecurityKpis (6 cards matching LlmKpiCards structure) */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:col-span-2 xl:col-span-12 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={`kpi-${i}`}
            className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 shadow-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <Skeleton width={82} height={11} />
              <Skeleton width={34} height={34} radius={10} />
            </div>
            <Skeleton width={56} height={26} radius={6} />
            <Skeleton width={92} height={11} />
          </div>
        ))}
      </div>

      {/* Row 3: NeedsAttention + LiveActivity */}
      <CardShell className="md:col-span-2 xl:col-span-8">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="space-y-2.5 lg:col-span-7">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={`na-${i}`} width="100%" height={40} radius={10} />
            ))}
          </div>
          <div className="space-y-2.5 lg:col-span-5">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={`nas-${i}`} width="100%" height={54} radius={10} />
            ))}
          </div>
        </div>
      </CardShell>

      <CardShell className="md:col-span-2 xl:col-span-4">
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={`act-${i}`} className="flex items-center gap-3">
              <Skeleton width={8} height={8} radius={999} className="shrink-0" />
              <div className="flex-1 space-y-1.5">
                <Skeleton width="72%" height={13} />
                <Skeleton width="45%" height={10} />
              </div>
              <Skeleton width={48} height={18} radius={6} />
            </div>
          ))}
        </div>
      </CardShell>

      {/* Row 4: SeverityDistribution + PostureTrend | AiSummary */}
      <div className="flex flex-col gap-4 md:col-span-2 xl:col-span-6">
        <CardShell>
          <div className="space-y-2.5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={`sev-${i}`} className="flex items-center gap-3">
                <Skeleton width={56} height={11} />
                <Skeleton width="100%" height={10} radius={999} />
                <Skeleton width={28} height={11} />
              </div>
            ))}
          </div>
        </CardShell>
        <CardShell className="flex-1">
          <Skeleton width="100%" height={160} radius={10} />
        </CardShell>
      </div>

      <CardShell className="justify-between gap-4 md:col-span-2 xl:col-span-6">
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <Skeleton width={52} height={28} radius={8} />
            <Skeleton width={120} height={14} />
          </div>
          <Skeleton width="100%" height={12} />
          <Skeleton width="92%" height={12} />
          <Skeleton width="68%" height={12} />
          <div className="space-y-2 pt-2">
            <Skeleton width="100%" height={56} radius={10} />
            <Skeleton width="100%" height={56} radius={10} />
          </div>
        </div>
        <div className="flex gap-2 pt-2">
          <Skeleton width={128} height={34} radius={9} />
          <Skeleton width={112} height={34} radius={9} />
        </div>
      </CardShell>

      {/* Row 5: RecentReports + QuickActions */}
      <CardShell className="md:col-span-2 xl:col-span-8">
        <div className="space-y-2.5">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={`rep-${i}`} width="100%" height={42} radius={10} />
          ))}
        </div>
      </CardShell>

      <CardShell className="md:col-span-2 xl:col-span-4">
        <div className="space-y-2.5">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={`qa-${i}`} width="100%" height={42} radius={10} />
          ))}
        </div>
      </CardShell>

      {/* Row 6: PlanUsageCard */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] px-4 py-3 sm:px-[22px] shadow-xs md:col-span-2 xl:col-span-12">
        <div className="flex items-center gap-2.5">
          <Skeleton width={28} height={28} radius={8} />
          <Skeleton width={110} height={14} />
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Skeleton width={120} height={12} />
          <Skeleton width={120} height={12} />
          <Skeleton width={120} height={12} />
        </div>
      </div>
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

export { DashboardEmpty } from './DashboardEmpty';

