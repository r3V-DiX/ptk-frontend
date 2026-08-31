// Path: src/app/admin/dashboard/_components/DashboardAlertBanner.tsx
// Authoritative Pentoolkit V2 Platform Operational Alert Banner (FE-V2-PLATFORM-ADMIN-OVERVIEW)

'use client';

import React from 'react';
import { AlertOctagon, TriangleAlert, Check } from 'lucide-react';
import type { OperationalAlert } from '@/features/platform-admin/types';

interface DashboardAlertBannerProps {
  alerts?: OperationalAlert[];
}

export function DashboardAlertBanner({ alerts = [] }: DashboardAlertBannerProps) {
  if (alerts.length > 0) {
    return (
      <div className="space-y-3">
        {alerts.map((alert) => {
          const isCritical = alert.severity === 'critical';
          return (
            <div
              key={alert.id}
              className={`p-4 sm:p-5 rounded-2xl border flex items-start justify-between gap-4 text-xs shadow-xs ${
                isCritical
                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-200'
                  : 'bg-amber-500/10 border-amber-500/30 text-amber-200'
              }`}
            >
              <div className="flex items-start gap-3">
                {isCritical ? (
                  <AlertOctagon size={20} className="text-rose-400 shrink-0 mt-0.5" />
                ) : (
                  <TriangleAlert size={20} className="text-amber-400 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="font-bold text-sm tracking-tight text-[var(--text-primary)] flex items-center gap-2.5">
                    <span>{alert.title}</span>
                    <span
                      className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-md border ${
                        isCritical
                          ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                          : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                      }`}
                    >
                      {alert.severity}
                    </span>
                    {alert.component && (
                      <span className="text-[10px] font-mono text-[var(--text-muted)]">
                        [{alert.component}]
                      </span>
                    )}
                  </div>
                  <p className="mt-1 m-0 text-xs text-[var(--text-secondary)] leading-relaxed">
                    {alert.message}
                  </p>
                </div>
              </div>
              <span className="font-mono text-xs text-[var(--text-muted)] shrink-0 pt-0.5">
                {new Date(alert.timestamp).toLocaleTimeString()}
              </span>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] flex items-center gap-3.5 shadow-2xs">
      <div className="size-8 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0 shadow-2xs">
        <Check size={18} strokeWidth={2.5} />
      </div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between w-full gap-1">
        <div>
          <div className="text-xs sm:text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
            <span>Cluster Subsystems Nominal</span>
            <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">
              <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
              0 Active Alerts
            </span>
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-0.5 m-0">
            PostgreSQL DB, Redis Cache, Celery Dispatchers, and API Gateway are performing within SLA targets.
          </p>
        </div>
        <span className="text-[11px] font-mono text-[var(--text-muted)] self-start sm:self-auto shrink-0">
          Heartbeat sync active
        </span>
      </div>
    </div>
  );
}
