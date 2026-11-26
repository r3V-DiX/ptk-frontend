// Path: src/app/admin/users/[id]/_components/UserDetailMetrics.tsx
// Usage & Telemetry Metrics Cards for User Detail Console

'use client';

import React from 'react';
import { Building2, Activity, Calendar, Laptop } from 'lucide-react';
import CountUp from '@/components/ui/CountUp';

interface UserDetailMetricsProps {
  membershipsCount: number;
  totalScans: number;
  totalScheduledScans: number;
  activeSessionsCount: number;
}

export function UserDetailMetrics({
  membershipsCount,
  totalScans,
  totalScheduledScans,
  activeSessionsCount,
}: UserDetailMetricsProps) {
  return (
    <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Metric 1: Organizations */}
      <div className="relative overflow-hidden rounded-2xl border border-[#D7E0EA] bg-[#FFFFFF] p-5 shadow-xs transition hover:shadow-md">
        <div className="flex flex-col">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
              Organizations
            </span>
            <div className="size-9 rounded-xl bg-[#DBEAFE] border border-[#BFDBFE] text-[#1E40AF] flex items-center justify-center shadow-2xs">
              <Building2 size={16} />
            </div>
          </div>
          <div className="mt-3 text-3xl sm:text-[34px] font-black tracking-tight text-[#1E40AF] tabular-nums font-mono">
            <CountUp target={membershipsCount} />
          </div>
          <span className="mt-1.5 text-[11px] font-semibold text-[#64748B]">
            Tenant memberships
          </span>
        </div>
      </div>

      {/* Metric 2: Total Scans */}
      <div className="relative overflow-hidden rounded-2xl border border-[#D7E0EA] bg-[#FFFFFF] p-5 shadow-xs transition hover:shadow-md">
        <div className="flex flex-col">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
              Total Scans
            </span>
            <div className="size-9 rounded-xl bg-[#D1FAE5] border border-[#A7F3D0] text-[#065F46] flex items-center justify-center shadow-2xs">
              <Activity size={16} />
            </div>
          </div>
          <div className="mt-3 text-3xl sm:text-[34px] font-black tracking-tight text-[#065F46] tabular-nums font-mono">
            <CountUp target={totalScans} />
          </div>
          <span className="mt-1.5 text-[11px] font-semibold text-[#64748B]">
            Security scans launched
          </span>
        </div>
      </div>

      {/* Metric 3: Scheduled Scans */}
      <div className="relative overflow-hidden rounded-2xl border border-[#D7E0EA] bg-[#FFFFFF] p-5 shadow-xs transition hover:shadow-md">
        <div className="flex flex-col">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
              Scheduled Scans
            </span>
            <div className="size-9 rounded-xl bg-[#FEF3C7] border border-[#FDE68A] text-[#92400E] flex items-center justify-center shadow-2xs">
              <Calendar size={16} />
            </div>
          </div>
          <div className="mt-3 text-3xl sm:text-[34px] font-black tracking-tight text-[#92400E] tabular-nums font-mono">
            <CountUp target={totalScheduledScans} />
          </div>
          <span className="mt-1.5 text-[11px] font-semibold text-[#64748B]">
            Automated cron jobs
          </span>
        </div>
      </div>

      {/* Metric 4: Active Sessions */}
      <div className="relative overflow-hidden rounded-2xl border border-[#D7E0EA] bg-[#FFFFFF] p-5 shadow-xs transition hover:shadow-md">
        <div className="flex flex-col">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
              Active Sessions
            </span>
            <div className="size-9 rounded-xl bg-[#F0EDFF] border border-[#C7D2FE] text-[#5B4BDB] flex items-center justify-center shadow-2xs">
              <Laptop size={16} />
            </div>
          </div>
          <div className="mt-3 text-3xl sm:text-[34px] font-black tracking-tight text-[#5B4BDB] tabular-nums font-mono">
            <CountUp target={activeSessionsCount} />
          </div>
          <span className="mt-1.5 text-[11px] font-semibold text-[#64748B]">
            Connected devices &amp; tokens
          </span>
        </div>
      </div>
    </section>
  );
}
