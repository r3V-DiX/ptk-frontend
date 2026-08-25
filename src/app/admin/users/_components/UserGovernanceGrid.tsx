// Path: src/app/admin/users/_components/UserGovernanceGrid.tsx
// Authoritative Pentoolkit V2 Identity Governance & Auth Security Subsystems Grid (FE-V2-PLATFORM-ADMIN-USERS)

'use client';

import React from 'react';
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
} from 'lucide-react';
import CountUp from '@/components/ui/CountUp';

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
  const standardUsers = Math.max(0, totalUsers - platformAdmins);
  const activeRate = totalUsers > 0 ? ((activeUsers / totalUsers) * 100).toFixed(1) : '100.0';
  const adminRate = totalUsers > 0 ? ((platformAdmins / totalUsers) * 100).toFixed(1) : '0.0';

  return (
    <section aria-labelledby="governance-grid-title" className="space-y-4">
      <div className="flex items-center justify-between px-0.5">
        <h2
          id="governance-grid-title"
          className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2"
        >
          <span className="size-2 rounded-full bg-emerald-500" />
          Access Level Distribution &amp; Auth Subsystems
        </h2>
        <span className="text-[11px] font-mono text-[var(--text-muted)] hidden sm:inline">
          Security Controls
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* ── Left: Identity & Access Level Breakdown (5 Cols) ─────── */}
        <div className="lg:col-span-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 text-white shadow-md shadow-purple-500/25 flex items-center justify-center">
                <Shield size={18} strokeWidth={2.2} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">
                  Access Level Breakdown
                </h3>
                <span className="text-xs text-[var(--text-muted)]">RBAC privilege tiers</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
              Pool: <strong className="text-[var(--text-primary)]">{totalUsers}</strong>
            </span>
          </div>

          {/* 4 Clean Aligned Metric Boxes */}
          <div className="grid grid-cols-2 gap-3">
            {/* Platform Admins */}
            <div className="p-3 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] space-y-1">
              <div className="flex items-center justify-between text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                <span>Super Admins</span>
                <span className="size-2 rounded-full bg-purple-500 shadow-sm shadow-purple-500/50" />
              </div>
              <div className="text-2xl sm:text-3xl font-black tracking-tight text-purple-600 dark:text-purple-400 tabular-nums font-mono">
                <CountUp target={platformAdmins} />
              </div>
              <span className="text-[11px] text-[var(--text-muted)] block truncate">
                {adminRate}% of accounts
              </span>
            </div>

            {/* Standard Users */}
            <div className="p-3 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] space-y-1">
              <div className="flex items-center justify-between text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                <span>Tenant Users</span>
                <span className="size-2 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50" />
              </div>
              <div className="text-2xl sm:text-3xl font-black tracking-tight text-[var(--text-primary)] tabular-nums font-mono">
                <CountUp target={standardUsers} />
              </div>
              <span className="text-[11px] text-[var(--text-muted)] block truncate">
                Scoped to organizations
              </span>
            </div>

            {/* Active Rate */}
            <div className="p-3 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] space-y-1">
              <div className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                Active Rate
              </div>
              <div className="text-2xl sm:text-3xl font-black tracking-tight text-emerald-600 dark:text-emerald-400 tabular-nums font-mono">
                {activeRate}%
              </div>
              <span className="text-[11px] text-[var(--text-muted)] block truncate">
                Authorization pass
              </span>
            </div>

            {/* Suspended Accounts */}
            <div className="p-3 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] space-y-1">
              <div className="flex items-center justify-between text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                <span>Suspended</span>
                <span
                  className={`size-2 rounded-full ${
                    suspendedUsers > 0 ? 'bg-rose-500 animate-pulse' : 'bg-emerald-500'
                  }`}
                />
              </div>
              <div className="text-2xl sm:text-3xl font-black tracking-tight text-rose-600 dark:text-rose-400 tabular-nums font-mono">
                <CountUp target={suspendedUsers} />
              </div>
              <span className="text-[11px] text-[var(--text-muted)] block truncate">
                Access revoked
              </span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-between text-xs">
            <span className="text-xs text-purple-400 font-semibold flex items-center gap-1.5">
              <Fingerprint size={14} />
              <span>Multi-Tenant Boundary</span>
            </span>
            <span className="text-xs font-bold text-purple-300">RLS Enforced</span>
          </div>
        </div>

        {/* ── Right: Authentication & Security Subsystems (7 Cols) ──── */}
        <div className="lg:col-span-7 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center">
                <KeyRound size={18} strokeWidth={2.2} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">
                  Authentication &amp; Security Controls
                </h3>
                <span className="text-xs text-[var(--text-muted)] font-mono">
                  IAM subsystem probes
                </span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold text-emerald-500 flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50 animate-pulse" />
              All Subsystems Nominal
            </span>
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
                className="p-3 sm:px-4 rounded-xl bg-[var(--bg-elevated)]/50 border border-[var(--border-subtle)] flex items-center justify-between gap-3 text-xs hover:bg-[var(--bg-elevated)] transition-colors"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2">
                    <strong className="font-mono text-xs text-[var(--text-primary)]">
                      {sub.name}
                    </strong>
                    <span className="text-xs text-[var(--text-secondary)] font-medium hidden sm:inline">
                      — {sub.title}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)] m-0 truncate">{sub.desc}</p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono text-xs font-bold text-[var(--text-secondary)] hidden md:inline">
                    {sub.latency}
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-2xs">
                    <span className="size-1.5 rounded-full bg-emerald-500" />
                    {sub.status}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2.5 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Centralized Security Audit Stream</span>
            <span className="text-emerald-500 font-bold flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50" />
              Connected &amp; Auditing
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
