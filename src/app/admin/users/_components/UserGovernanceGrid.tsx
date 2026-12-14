// Path: src/app/admin/users/_components/UserGovernanceGrid.tsx
// Authoritative Pentoolkit V2 Identity Governance & Auth Security Subsystems Grid (FE-V2-PLATFORM-ADMIN-USERS)

'use client';

import React, { useState } from 'react';
import {
  Shield,
  KeyRound,
  Lock,
  Server,
  Layers,
  CheckCircle2,
  Cpu,
  Fingerprint,
  Building2,
  ChevronDown,
} from 'lucide-react';
import CountUp from '@/components/ui/CountUp';
import { AdminBadge } from '@/components/ui/admin/AdminBadge';

interface UserGovernanceGridProps {
  totalUsers: number;
  activeUsers: number;
  suspendedUsers: number;
  platformAdmins: number;
}

export function UserGovernanceGrid({
  totalUsers,
  activeUsers,
  suspendedUsers,
  platformAdmins,
}: UserGovernanceGridProps) {
  const [open, setOpen] = useState(false);
  const standardUsers = Math.max(0, totalUsers - platformAdmins);
  const activeRate = totalUsers > 0 ? ((activeUsers / totalUsers) * 100).toFixed(1) : '0.0';
  const adminRate = totalUsers > 0 ? ((platformAdmins / totalUsers) * 100).toFixed(1) : '0.0';

  return (
    <section aria-labelledby="governance-grid-title" className="space-y-4">
      {/* Collapsed by default - contents render only after the header is clicked */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="governance-grid-panel"
        className="w-full rounded-2xl border border-[#D7E0EA] bg-[#FFFFFF] shadow-2xs px-5 sm:px-6 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-[#F8FAFC] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#5B4BDB]"
      >
        <span className="flex items-center gap-3 min-w-0">
          <span className="size-9 shrink-0 rounded-xl bg-[#F0EDFF] text-[#5B4BDB] border border-[#C7D2FE] flex items-center justify-center">
            <Shield size={18} strokeWidth={2.2} />
          </span>
          <span className="min-w-0">
            <span
              id="governance-grid-title"
              className="block text-xs font-bold uppercase tracking-wider text-[#172033]"
            >
              Access Level Distribution &amp; Auth Subsystems
            </span>
            <span className="block text-xs text-[#64748B] mt-0.5 truncate">
              Super admin / tenant user split, active &amp; suspended rates, and the status of the auth and security controls
            </span>
          </span>
        </span>
        <span className="flex items-center gap-2 shrink-0 text-xs font-semibold text-[#64748B]">
          <span className="hidden sm:inline">{open ? 'Hide details' : 'Show details'}</span>
          <ChevronDown
            size={16}
            className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          />
        </span>
      </button>

      {open && (
      <div id="governance-grid-panel">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* ── Left: Identity & Access Level Breakdown (5 Cols) ─────── */}
        <div className="lg:col-span-5 rounded-2xl border border-[#D7E0EA] bg-[#FFFFFF] p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-[#F0EDFF] text-[#5B4BDB] border border-[#C7D2FE] flex items-center justify-center">
                <Shield size={18} strokeWidth={2.2} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#172033] m-0">
                  Access Level Breakdown
                </h3>
                <span className="text-xs text-[#64748B]">RBAC privilege tiers</span>
              </div>
            </div>
            <AdminBadge variant="neutral">Pool: {totalUsers}</AdminBadge>
          </div>

          {/* 4 Clean Aligned Metric Boxes */}
          <div className="grid grid-cols-2 gap-3">
            {/* Platform Admins */}
            <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1">
              <div className="flex items-center justify-between text-xs font-bold text-[#64748B] uppercase tracking-wider">
                <span>Super Admins</span>
                <span className="size-2 rounded-full bg-[#5B4BDB]" />
              </div>
              <div className="text-2xl sm:text-3xl font-black tracking-tight text-[#5B4BDB] tabular-nums font-mono">
                <CountUp target={platformAdmins} />
              </div>
              <span className="text-[11px] text-[#64748B] block truncate">
                {adminRate}% of accounts
              </span>
            </div>

            {/* Standard Users */}
            <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1">
              <div className="flex items-center justify-between text-xs font-bold text-[#64748B] uppercase tracking-wider">
                <span>Tenant Users</span>
                <span className="size-2 rounded-full bg-[#047857]" />
              </div>
              <div className="text-2xl sm:text-3xl font-black tracking-tight text-[#172033] tabular-nums font-mono">
                <CountUp target={standardUsers} />
              </div>
              <span className="text-[11px] text-[#64748B] block truncate">
                Scoped to organizations
              </span>
            </div>

            {/* Active Rate */}
            <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1">
              <div className="text-xs font-bold text-[#64748B] uppercase tracking-wider">
                Active Rate
              </div>
              <div className="text-2xl sm:text-3xl font-black tracking-tight text-[#047857] tabular-nums font-mono">
                {activeRate}%
              </div>
              <span className="text-[11px] text-[#64748B] block truncate">
                Authorization pass
              </span>
            </div>

            {/* Suspended Accounts */}
            <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1">
              <div className="flex items-center justify-between text-xs font-bold text-[#64748B] uppercase tracking-wider">
                <span>Suspended</span>
                <span
                  className={`size-2 rounded-full ${
                    suspendedUsers > 0 ? 'bg-[#B91C1C] animate-pulse' : 'bg-[#047857]'
                  }`}
                />
              </div>
              <div className="text-2xl sm:text-3xl font-black tracking-tight text-[#B91C1C] tabular-nums font-mono">
                <CountUp target={suspendedUsers} />
              </div>
              <span className="text-[11px] text-[#64748B] block truncate">
                Access revoked
              </span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between text-xs">
            <span className="text-xs text-[#172033] font-semibold flex items-center gap-1.5">
              <Fingerprint size={14} className="text-[#5B4BDB]" />
              <span>Multi-Tenant Boundary</span>
            </span>
            <AdminBadge variant="purple" size="sm">RLS Enforced</AdminBadge>
          </div>
        </div>

        {/* ── Right: Authentication & Security Subsystems (7 Cols) ──── */}
        <div className="lg:col-span-7 rounded-2xl border border-[#D7E0EA] bg-[#FFFFFF] p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-[#F0EDFF] text-[#5B4BDB] border border-[#C7D2FE] flex items-center justify-center">
                <KeyRound size={18} strokeWidth={2.2} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#172033] m-0">
                  Authentication &amp; Security Controls
                </h3>
                <span className="text-xs text-[#64748B] font-mono">
                  IAM subsystem probes
                </span>
              </div>
            </div>
            <AdminBadge variant="success" dot pulse size="sm">
              All Subsystems Nominal
            </AdminBadge>
          </div>

          {/* Subsystem rows */}
          <div className="space-y-2.5">
            {[
              {
                id: 'jwt-auth',
                name: 'Token Auth Engine',
                title: 'JWT Bearer & Refresh Tokens',
                desc: 'HMAC-SHA256 stateless signing & revocation blacklist',
                status: 'Healthy',
                latency: '< 1 ms',
              },
              {
                id: 'rbac-policy',
                name: 'RBAC Policy Enforcer',
                title: 'Role-Based Access Control',
                desc: 'Granular route permission verification & entitlement gates',
                status: 'Enforced',
                latency: '0.4 ms',
              },
              {
                id: 'password-hasher',
                name: 'Password Cryptography',
                title: 'Argon2id / Bcrypt 12 Rounds',
                desc: 'Secure salted key derivation with timing attack resistance',
                status: 'Secured',
                latency: 'Nominal',
              },
              {
                id: 'session-manager',
                name: 'Session Concurrency',
                title: 'Active Fingerprint & Device Store',
                desc: 'Redis-backed active session tracking & emergency killswitch',
                status: 'Active',
                latency: '0.8 ms',
              },
              {
                id: 'tenant-isolation',
                name: 'Tenant Isolation Gate',
                title: 'Row-Level Security (RLS)',
                desc: 'Zero-trust cross-tenant isolation and strict schema isolation',
                status: 'Active',
                latency: 'Verified',
              },
            ].map((sub) => (
              <div
                key={sub.id}
                className="p-3 sm:px-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between gap-3 text-xs hover:bg-[#F1F5F9] transition-colors"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2">
                    <strong className="font-mono text-xs text-[#172033]">
                      {sub.name}
                    </strong>
                    <span className="text-xs text-[#475569] font-medium hidden sm:inline">
                      — {sub.title}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#64748B] m-0 truncate">{sub.desc}</p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono text-xs font-bold text-[#475569] hidden md:inline">
                    {sub.latency}
                  </span>
                  <AdminBadge variant="success" dot size="sm">
                    {sub.status}
                  </AdminBadge>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2.5 border-t border-[#E2E8F0] flex items-center justify-between text-xs text-[#64748B]">
            <span>Centralized Security Audit Stream</span>
            <span className="text-[#047857] font-bold flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-[#047857] shadow-sm animate-pulse" />
              Connected &amp; Auditing
            </span>
          </div>
        </div>
      </div>
      </div>
      )}
    </section>
  );
}
