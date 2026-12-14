// Path: src/app/admin/users/_components/UserKpiCards.tsx
// Authoritative Pentoolkit V2 Platform Users KPI & Telemetry Cards (FE-V2-PLATFORM-ADMIN-USERS)

'use client';

import React from 'react';
import { Users, UserCheck, UserX, ShieldCheck } from 'lucide-react';
import CountUp from '@/components/ui/CountUp';
import { AdminBadge } from '@/components/ui/admin/AdminBadge';

interface UserKpiCardsProps {
  totalUsers: number;
  activeUsers: number;
  suspendedUsers: number;
  platformAdmins: number;
}

export function UserKpiCards({
  totalUsers,
  activeUsers,
  suspendedUsers,
  platformAdmins,
}: UserKpiCardsProps) {
  const activePct = totalUsers > 0 ? Math.round((activeUsers / totalUsers) * 100) : 100;
  const suspendedPct = totalUsers > 0 ? Math.round((suspendedUsers / totalUsers) * 100) : 0;
  const adminPct = totalUsers > 0 && platformAdmins > 0 ? Math.round((platformAdmins / totalUsers) * 100) : 0;

  return (
    <section aria-labelledby="users-kpi-title" className="space-y-2.5">
      <div className="flex items-center justify-between px-0.5">
        <h2
          id="users-kpi-title"
          className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2"
        >
          <span className="size-2 rounded-full bg-indigo-500" />
          Directory &amp; Access Governance Telemetry
        </h2>
        <span className="text-[11px] font-mono text-[var(--text-muted)] hidden sm:inline">
          Identity IAM Metrics
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        {/* ── 1. Total Registered Accounts ───────────────────────── */}
        <div className="p-3.5 sm:p-4 rounded-xl border border-[#D7E0EA] bg-[#FFFFFF] shadow-xs flex flex-col justify-between space-y-2.5 hover:border-[#CBD5E1] transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="size-7 rounded-lg bg-[#F0EDFF] text-[#5B4BDB] border border-[#C7D2FE] flex items-center justify-center">
                <Users size={14} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-[13px] leading-tight font-bold text-[#334155] block">Total Directory</span>
                <span className="text-[10px] leading-tight text-[#64748B]">Registered accounts</span>
              </div>
            </div>
            <AdminBadge variant="neutral">Directory</AdminBadge>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-1.5">
              <div className="text-2xl sm:text-[26px] leading-8 font-black tracking-tight text-[#172033] tabular-nums font-mono">
                <CountUp target={totalUsers} />
              </div>
              <span className="text-[11px] font-mono text-[#64748B]">
                Active: <strong className="text-[#334155]">{activePct}%</strong>
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#F1F5F9] overflow-hidden border border-[#E2E8F0]">
              <div
                className="h-full bg-[#5B4BDB] shadow-sm transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(8, activePct))}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono text-[#64748B] pt-2 border-t border-[#E2E8F0]">
            <span>Identity Pool</span>
            <span className="text-[#4338CA] font-bold">● Managed IAM</span>
          </div>
        </div>

        {/* ── 2. Active Verified Accounts ────────────────────────── */}
        <div className="p-3.5 sm:p-4 rounded-xl border border-[#D7E0EA] bg-[#FFFFFF] shadow-xs flex flex-col justify-between space-y-2.5 hover:border-[#CBD5E1] transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="size-7 rounded-lg bg-[#D1FAE5] text-[#047857] border border-[#6EE7B7] flex items-center justify-center">
                <UserCheck size={14} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-[13px] leading-tight font-bold text-[#334155] block">Active Accounts</span>
                <span className="text-[10px] leading-tight text-[#64748B]">Full platform access</span>
              </div>
            </div>
            <AdminBadge variant="success" dot pulse>
              HEALTHY
            </AdminBadge>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-1.5">
              <div className="text-2xl sm:text-[26px] leading-8 font-black tracking-tight text-[#047857] tabular-nums font-mono">
                <CountUp target={activeUsers} />
              </div>
              <span className="text-[11px] font-mono text-[#64748B]">
                Status: <strong className="text-[#047857]">Nominal</strong>
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#D1FAE5] overflow-hidden border border-[#6EE7B7]">
              <div
                className="h-full bg-[#047857] shadow-sm transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(8, activePct))}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono text-[#64748B] pt-2 border-t border-[#E2E8F0]">
            <span>Session Authorization</span>
            <span className="text-[#047857] font-bold">● Unrestricted</span>
          </div>
        </div>

        {/* ── 3. Suspended Accounts ─────────────────────────────── */}
        <div className="p-3.5 sm:p-4 rounded-xl border border-[#D7E0EA] bg-[#FFFFFF] shadow-xs flex flex-col justify-between space-y-2.5 hover:border-[#CBD5E1] transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="size-7 rounded-lg bg-[#FEE2E2] text-[#B91C1C] border border-[#FCA5A5] flex items-center justify-center">
                <UserX size={14} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-[13px] leading-tight font-bold text-[#334155] block">Suspended</span>
                <span className="text-[10px] leading-tight text-[#64748B]">Restricted access</span>
              </div>
            </div>
            <AdminBadge
              variant={suspendedUsers > 0 ? 'warning' : 'neutral'}
              dot={suspendedUsers > 0}
            >
              {suspendedUsers > 0 ? `${suspendedUsers} Hold` : '0 Locked'}
            </AdminBadge>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-1.5">
              <div className="text-2xl sm:text-[26px] leading-8 font-black tracking-tight text-[#B91C1C] tabular-nums font-mono">
                <CountUp target={suspendedUsers} />
              </div>
              <span className="text-[11px] font-mono text-[#64748B]">
                Ratio: <strong className="text-[#334155]">{suspendedPct}%</strong>
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#F1F5F9] overflow-hidden border border-[#E2E8F0]">
              <div
                className={`h-full transition-all duration-300 ${
                  suspendedUsers > 0 ? 'bg-[#B91C1C] shadow-sm' : 'bg-transparent'
                }`}
                style={{ width: `${Math.min(100, Math.max(suspendedUsers > 0 ? 8 : 0, suspendedPct))}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono text-[#64748B] pt-2 border-t border-[#E2E8F0]">
            <span>Administrative Status</span>
            <span className={suspendedUsers > 0 ? 'text-[#B91C1C] font-bold' : 'text-[#047857] font-bold'}>
              {suspendedUsers > 0 ? '● Action Required' : '● Clean Record'}
            </span>
          </div>
        </div>

        {/* ── 4. Platform Security & Governance ─────────────────── */}
        <div className="p-3.5 sm:p-4 rounded-xl border border-[#D7E0EA] bg-[#FFFFFF] shadow-xs flex flex-col justify-between space-y-2.5 hover:border-[#CBD5E1] transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="size-7 rounded-lg bg-[#F0EDFF] text-[#5B4BDB] border border-[#C7D2FE] flex items-center justify-center">
                <ShieldCheck size={14} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-[13px] leading-tight font-bold text-[#334155] block">Platform Admins</span>
                <span className="text-[10px] leading-tight text-[#64748B]">Cluster authority</span>
              </div>
            </div>
            <AdminBadge variant="purple">Superusers</AdminBadge>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-1.5">
              <div className="text-2xl sm:text-[26px] leading-8 font-black tracking-tight text-[#5B4BDB] tabular-nums font-mono">
                <CountUp target={platformAdmins} />
              </div>
              <span className="text-[11px] font-mono text-[#64748B]">
                Privilege: <strong className="text-[#5B4BDB]">{adminPct}% of pool</strong>
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#F0EDFF] overflow-hidden border border-[#C7D2FE]">
              <div
                className="h-full bg-[#5B4BDB] shadow-sm transition-all duration-300"
                style={{ width: `${platformAdmins > 0 ? Math.min(100, Math.max(8, adminPct)) : 0}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono text-[#64748B] pt-2 border-t border-[#E2E8F0]">
            <span>Governance Level</span>
            <span className="text-[#5B4BDB] font-bold">● Root Authority</span>
          </div>
        </div>
      </div>
    </section>
  );
}
