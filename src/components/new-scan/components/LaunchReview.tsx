// Path: src/components/new-scan/components/LaunchReview.tsx
// Summary card shown on the final step of a scheduled scan before deploy.
'use client';

import React from 'react';
import { Target, Clock, Wrench, RocketLaunch, CheckCircle } from '@phosphor-icons/react';

interface LaunchReviewProps {
  target:     string;
  activeCron: string;
  toolCount:  number;
}

export default function LaunchReview({ target, activeCron, toolCount }: LaunchReviewProps) {
  const rows = [
    { label: 'Target Scope', val: target || '—', icon: Target },
    { label: 'Schedule Pattern', val: activeCron || '—', icon: Clock },
    { label: 'Security Modules', val: `${toolCount} tools selected`, icon: Wrench },
  ];

  return (
    <div className="flex-1 flex items-center justify-center p-6 md:p-12 bg-surface-1">
      <div className="max-w-lg w-full space-y-6">
        {/* Header */}
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-primary/10 text-primary border border-primary/20">
              <RocketLaunch size={12} weight="bold" />
              Final Step · Verification
            </span>
            <h2 className="text-xl font-bold text-text-primary tracking-tight">
              Ready to Deploy Scheduled Scan
            </h2>
          </div>
          <p className="text-xs text-text-muted leading-relaxed">
            Please review the target scope, frequency trigger, and assigned tool modules before scheduling.
          </p>
        </div>

        {/* Summary Table */}
        <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm divide-y divide-border">
          {rows.map((r) => {
            const Icon = r.icon;
            return (
              <div key={r.label} className="flex items-center gap-4 p-4 hover:bg-surface-2 transition-colors">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon size={18} weight="regular" />
                </span>
                <div className="min-w-0 flex-1">
                  <span className="text-[11px] font-semibold text-text-muted uppercase tracking-wider block">
                    {r.label}
                  </span>
                  <span className="text-sm font-mono font-bold text-text-primary truncate block mt-0.5">
                    {r.val}
                  </span>
                </div>
                <CheckCircle size={18} weight="fill" className="text-primary shrink-0" />
              </div>
            );
          })}
        </div>

        <div className="rounded-lg border border-primary/20 bg-primary/5 p-3.5 text-xs text-text-secondary leading-relaxed flex items-start gap-2.5">
          <RocketLaunch size={16} className="text-primary shrink-0 mt-0.5" />
          <span>
            Once deployed, the scan scheduler will automatically initialize tasks according to your cron specification and notify you upon completion.
          </span>
        </div>
      </div>
    </div>
  );
}