'use client';
// src/features/dashboard/components/ScanHealth.tsx
// Pipeline reliability: a ring of completed / failed / active scans
// (scan_stats) with success rate = completed ÷ (completed + failed).

import { Activity } from 'lucide-react';
import { StatusIcon } from '@/components/ui/status/StatusBadge';
import { timeAgo } from '@/lib/utils/time';
import { DashCard } from './DashCard';
import { Donut } from './Donut';
import { EmptyState, MoreLink } from './DashBits';
import { Odometer } from './Odometer';

interface ScanHealthProps {
  completed:  number;
  failed:     number;
  active:     number;
  lastScanAt: string | null;
  className?: string;
}

export function ScanHealth({ completed, failed, active, lastScanAt, className }: ScanHealthProps) {
  const finished = completed + failed;
  const rate = finished > 0 ? Math.round((completed / finished) * 100) : null;

  const rows = [
    { key: 'completed', label: 'Success', value: completed, color: 'var(--status-done)', kind: 'completed' as const },
    { key: 'failed',    label: 'Failed',  value: failed,    color: 'var(--status-failed)', kind: 'failed' as const },
    { key: 'active',    label: 'Active',  value: active,    color: 'var(--status-info)', kind: 'running' as const },
  ];

  return (
    <DashCard
      title="Scan health"
      subtitle="Pipeline reliability"
      actions={<MoreLink href="/dashboard/scans" label="View scans" />}
      className={className}
      bodyClassName="justify-center"
    >
      {rate == null ? (
        <EmptyState
          icon={<Activity size={18} />}
          title="No finished scans yet"
          description="Success rate appears once a scan completes or fails."
          className="py-3"
        />
      ) : (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Donut segments={rows} size={104} label={`Scan success rate ${rate} percent`}>
            <b className="text-[26px] font-semibold leading-none tracking-[-0.04em] tabular-nums text-[var(--text-primary)]">
              <Odometer value={rate} />
              <span className="text-sm text-[var(--text-muted)]">%</span>
            </b>
            <small className="mt-0.5 text-[10px] text-[var(--text-muted)]">success</small>
          </Donut>

          <div className="min-w-0 flex-1 basis-44">
            <div className="grid grid-cols-3">
              {rows.map((r, i) => (
                <div key={r.key} className={i === 0 ? 'min-w-0' : 'min-w-0 border-l border-[var(--border-subtle)] pl-3.5'}>
                  <small className="flex items-center gap-1.5 text-[11.5px] text-[var(--text-muted)]">
                    <StatusIcon kind={r.kind} />
                    {r.label}
                  </small>
                  <b className="mt-0.5 block text-xl font-semibold tracking-[-0.02em] tabular-nums text-[var(--text-primary)]">
                    <Odometer value={r.value} />
                  </b>
                </div>
              ))}
            </div>
            {lastScanAt && <p className="m-0 mt-3 text-xs text-[var(--text-muted)]">Last scan {timeAgo(lastScanAt)}</p>}
          </div>
        </div>
      )}
    </DashCard>
  );
}
