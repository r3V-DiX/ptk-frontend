'use client';

/**
 * src/features/dashboard/components/DashboardEmpty.tsx
 *
 * Executive Empty-State Dashboard view for fresh organizations & workspaces.
 * Proudly displays organization logo, company name, logged-in user persona,
 * tenant role badge, rapid scan launcher, and guided onboarding setup checklist.
 */

import React, { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Sparkle as Sparkles,
  Crosshair,
  Play,
  CheckCircle,
  Buildings,
  ShieldCheck,
  Crown,
  User as UserIcon,
  HardDrives as TargetIcon,
  Wrench,
  FileText,
  ArrowRight,
} from '@phosphor-icons/react';
import { ptkClient } from '@/lib/api/client';
import { useToast } from '@/contexts/toast-context';
import { extractApiError } from '@/lib/utils/api-error';
import { useAuth } from '@/contexts/auth-context';
import { useOrgs } from '@/features/orgs/hooks/useOrgs';
import { usePersonalContext } from '@/features/auth/hooks/usePersonalContext';
import { OrgAvatar } from '@/components/ui/ptk/OrgAvatar';

interface DashboardEmptyProps {
  fullName: string;
}

function RoleBadge({ role, isPersonal }: { role?: string | null; isPersonal: boolean }) {
  if (isPersonal) {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[10px] font-bold text-[var(--text-secondary)] shadow-2xs">
        <UserIcon size={11} className="text-[var(--accent-primary-text)]" />
        <span>Individual Workspace</span>
      </span>
    );
  }

  const clean = (role || 'viewer').toLowerCase().replace(/^role_/, '');
  if (clean === 'owner') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-[10px] font-bold text-amber-400 shadow-2xs">
        <Crown size={11} weight="fill" />
        <span>Owner</span>
      </span>
    );
  }
  if (clean === 'admin') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-[10px] font-bold text-indigo-400 shadow-2xs">
        <ShieldCheck size={11} weight="fill" />
        <span>Admin</span>
      </span>
    );
  }
  if (clean === 'analyst' || clean === 'member') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[10px] font-bold text-emerald-400 shadow-2xs">
        <Sparkles size={11} />
        <span>Analyst</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[10px] font-bold text-[var(--text-muted)] shadow-2xs">
      <span>Viewer</span>
    </span>
  );
}

export function DashboardEmpty({ fullName }: DashboardEmptyProps) {
  const router = useRouter();
  const { user } = useAuth();
  const { activeOrg } = useOrgs();
  const { isPersonalContext } = usePersonalContext();
  const { success, error: toastError } = useToast();

  const [quickTarget, setQuickTarget] = useState('');
  const [isLaunching, setIsLaunching] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const orgName = activeOrg?.name || 'Organization Workspace';
  const orgLogo = activeOrg?.logo_url;
  const userRole = activeOrg?.my_role || (user as any)?.org_role || (user as any)?.orgRole || 'analyst';
  const planName = (activeOrg?.plan || 'Free').toUpperCase();

  const handleQuickScan = async (e: React.FormEvent) => {
    e.preventDefault();
    const t = quickTarget.trim();
    if (!t) return;

    setIsLaunching(true);
    try {
      const res = await ptkClient.post('/api/v2/scans', {
        target: t,
        preset: 'quick',
      });
      const data = res.data?.data ?? res.data;
      const scanId = data.id ?? data.scan_id;

      if (scanId) {
        success(`Quick assessment started for ${t}`);
        router.push(`/dashboard/scans/${scanId}`);
      } else {
        router.push(`/dashboard/scans/new?target=${encodeURIComponent(t)}&preset=quick`);
      }
    } catch (err: unknown) {
      const msg = extractApiError(err, 'Failed to launch quick scan.');
      toastError(msg);
      router.push(`/dashboard/scans/new?target=${encodeURIComponent(t)}&preset=quick`);
    } finally {
      setIsLaunching(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full">
      {/* ── 1. Hero Command Center Surface with Visual Branding ── */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 sm:p-7 shadow-xs relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 pb-6 border-b border-[var(--border-subtle)]">
          <div className="flex items-start gap-4">
            {/* Organization Logo / Monogram Avatar */}
            {!isPersonalContext ? (
              <div className="flex-shrink-0 mt-0.5">
                <OrgAvatar
                  name={orgName}
                  logoUrl={orgLogo}
                  size={56}
                  className="rounded-2xl shadow-md border border-[var(--border-default)]"
                />
              </div>
            ) : (
              <div className="w-14 h-14 rounded-2xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] flex items-center justify-center text-[var(--accent-primary-text)] flex-shrink-0 shadow-md">
                <UserIcon size={26} weight="bold" />
              </div>
            )}

            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary-text)] text-[10px] font-bold uppercase tracking-wider">
                  <Sparkles size={11} />
                  <span>Cybersecurity Operations Center</span>
                </div>
                <RoleBadge role={userRole} isPersonal={isPersonalContext} />
                {!isPersonalContext && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[10px] font-mono text-[var(--text-muted)] font-medium">
                    ⚡ {planName} PLAN
                  </span>
                )}
              </div>

              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[var(--text-primary)] m-0">
                {!isPersonalContext ? (
                  <>
                    Welcome to <span className="text-[var(--accent-primary-text)]">{orgName}</span>
                  </>
                ) : (
                  <>
                    Welcome to <span className="text-[var(--accent-primary-text)]">Personal Workspace</span>
                  </>
                )}
              </h1>

              <p className="mt-1 text-xs sm:text-sm text-[var(--text-secondary)] max-w-2xl leading-relaxed">
                Logged in as <strong className="font-semibold text-[var(--text-primary)]">{fullName || 'Operator'}</strong>.
                Automated penetration testing and attack surface monitoring ready. Enter a target below to launch your first vulnerability scan.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs text-[var(--text-muted)] self-start shadow-2xs flex-shrink-0">
            <span className="w-2 h-2 rounded-full bg-[var(--status-success)] animate-pulse" />
            <span className="text-[var(--text-secondary)] font-medium">Status:</span>
            <span className="font-bold text-[var(--text-primary)]">Ready for Scans</span>
          </div>
        </div>

        {/* Direct Fast-Launch Input */}
        <div className="pt-6">
          <form onSubmit={handleQuickScan} className="flex flex-col sm:flex-row gap-3 items-stretch">
            <div className="relative flex-1">
              <label htmlFor="dash-quick-scan-input" className="sr-only">
                Target host or domain to scan
              </label>
              <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none">
                <Crosshair size={19} className="text-[var(--accent-primary-text)]" />
              </div>
              <input
                ref={inputRef}
                id="dash-quick-scan-input"
                name="quickScanTarget"
                type="text"
                disabled={isLaunching}
                value={quickTarget}
                onChange={(e) => setQuickTarget(e.target.value)}
                placeholder="e.g. example.com, api.domain.com, or 192.168.1.1"
                className="w-full h-12 sm:h-13 pl-11 sm:pl-12 pr-4 sm:pr-32 text-xs sm:text-base font-mono font-medium bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] rounded-xl text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:font-mono placeholder:text-xs sm:placeholder:text-sm outline-none transition-all shadow-2xs disabled:opacity-50"
              />
              <div className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] text-xs font-mono font-bold text-[var(--accent-primary-text)] shadow-2xs pointer-events-none">
                ⚡ Quick Check
              </div>
            </div>
            <button
              type="submit"
              disabled={!quickTarget.trim() || isLaunching}
              className="inline-flex items-center justify-center gap-2 h-12 sm:h-13 px-6 sm:px-7 text-xs sm:text-sm font-bold rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--text-inverse)] disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer whitespace-nowrap shadow-md shadow-[var(--accent-primary)]/20 flex-shrink-0"
            >
              {isLaunching ? (
                <>
                  <span className="w-4 h-4 rounded-full border-2 border-transparent border-t-white animate-spin" />
                  <span>Launching Scan...</span>
                </>
              ) : (
                <>
                  <Play size={15} className="fill-current" />
                  <span>Launch Assessment</span>
                </>
              )}
            </button>
          </form>
          <div className="flex items-center gap-2 mt-2.5 pl-1 text-[11px] text-[var(--text-muted)] font-medium">
            <span>⚡ <strong>Quick Check Profile:</strong> Executes DNS reconnaissance, network port discovery, and rapid vulnerability assessment.</span>
          </div>
        </div>
      </div>

      {/* ── 2. Onboarding Setup Checklist ── */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-xs">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-2">
            <Sparkles size={16} className="text-[var(--accent-primary-text)]" />
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
              Security Setup Checklist
            </span>
          </div>
          <span className="text-[11px] font-mono text-[var(--text-muted)]">Step 2 of 3</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Step 1: Done */}
          <div className="flex items-start gap-3 p-3.5 rounded-xl border border-[var(--status-success)]/30 bg-[var(--status-success)]/5">
            <CheckCircle size={20} weight="fill" className="text-[var(--status-success)] shrink-0 mt-0.5" />
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-bold text-[var(--text-primary)]">1. Workspace Configured</span>
              <span className="text-[11px] text-[var(--text-muted)] mt-0.5">
                {!isPersonalContext ? `${orgName} tenancy authenticated.` : 'Personal workspace authenticated.'}
              </span>
            </div>
          </div>

          {/* Step 2: Active */}
          <div className="flex items-start gap-3 p-3.5 rounded-xl border border-[var(--accent-primary)]/40 bg-[var(--accent-subtle)]">
            <Crosshair size={20} weight="bold" className="text-[var(--accent-primary-text)] shrink-0 mt-0.5" />
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-bold text-[var(--text-primary)]">2. Launch First Scan</span>
              <span className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                Input your target domain or IP above to start vulnerability probing.
              </span>
            </div>
          </div>

          {/* Step 3: Pending */}
          <div className="flex items-start gap-3 p-3.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] opacity-70">
            <div className="w-5 h-5 rounded-full border-2 border-[var(--border-strong)] shrink-0 mt-0.5" />
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-bold text-[var(--text-secondary)]">3. Review Security Score</span>
              <span className="text-[11px] text-[var(--text-muted)] mt-0.5">
                Triage detected CVEs, CVSS metrics, and remediation playbooks.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── 3. Quick Navigation Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link
          href="/dashboard/targets"
          className="flex flex-col justify-between p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)] transition-all group no-underline"
        >
          <div>
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center mb-3">
              <TargetIcon size={20} weight="bold" />
            </div>
            <h3 className="text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary-text)] transition-colors">
              Scope Inventory
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
              Catalog domains, CIDR subnets, web applications, and network host assets.
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary-text)] mt-4">
            <span>Manage Targets</span>
            <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
          </div>
        </Link>

        <Link
          href="/dashboard/tools"
          className="flex flex-col justify-between p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)] transition-all group no-underline"
        >
          <div>
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center mb-3">
              <Wrench size={20} weight="bold" />
            </div>
            <h3 className="text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary-text)] transition-colors">
              Scanner Engines
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
              Inspect supported scanning engines (Port Scanner, Vuln Scanner, Web Scanner, SSL/TLS).
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary-text)] mt-4">
            <span>Explore Tools</span>
            <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
          </div>
        </Link>

        <Link
          href="/dashboard/reports"
          className="flex flex-col justify-between p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)] transition-all group no-underline"
        >
          <div>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center mb-3">
              <FileText size={20} weight="bold" />
            </div>
            <h3 className="text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary-text)] transition-colors">
              Executive Reports
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
              Generate executive summaries, technical CVSS breakdowns, and PDF/CSV compliance exports.
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary-text)] mt-4">
            <span>View Reports</span>
            <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
          </div>
        </Link>
      </div>
    </div>
  );
}
