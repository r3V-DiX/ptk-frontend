'use client';

/**
 * src/features/dashboard/components/DashboardEmpty.tsx
 *
 * Executive Empty-State Dashboard view for fresh organizations & workspaces.
 * Features:
 * - Company branding with logo + live status dot
 * - Role badges (👑 Owner, ⚡ FREE PLAN, Operations Center)
 * - Glowing 3D Security Shield vector graphic
 * - Interactive Fast-Launch input with Quick Check Profile
 * - Guided Security Setup Checklist
 * - Quick Action Operations Cards
 * - Mini Trend KPI Stats with inline SVG sparklines
 * - In-context "Create Organization" modal for personal users
 */

import React, { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  Sparkle as Sparkles,
  Crosshair,
  RocketLaunch as Rocket,
  ShieldCheck,
  Crown,
  Lightning,
  Plus,
} from '@phosphor-icons/react';
import { ptkClient } from '@/lib/api/client';
import { useToast } from '@/contexts/toast-context';
import { extractApiError } from '@/lib/utils/api-error';
import { useAuth } from '@/contexts/auth-context';
import { useOrgs } from '@/features/orgs/hooks/useOrgs';
import { usePersonalContext } from '@/features/auth/hooks/usePersonalContext';
import { OrgAvatar } from '@/components/ui/ptk/OrgAvatar';
import { CreateOrgModal } from '@/components/shell/CreateOrgModal';
import {
  DashboardSetupChecklist,
  DashboardEmptyOperations,
  DashboardEmptyKpiRow,
} from './DashboardEmptySections';

export interface DashboardEmptyProps {
  fullName: string;
  totalTargets?: number;
  totalScans?: number;
  criticalFindings?: number;
  securityScore?: number;
}

export function DashboardEmpty({
  fullName,
  totalTargets = 0,
  totalScans = 0,
  criticalFindings = 0,
  securityScore = 0,
}: DashboardEmptyProps) {
  const router = useRouter();
  const { user } = useAuth();
  const { activeOrg, switchOrg } = useOrgs();
  const { isPersonalContext } = usePersonalContext();
  const { success, error: toastError } = useToast();

  const [showCreateOrg, setShowCreateOrg] = useState(false);
  const [quickTarget, setQuickTarget] = useState('');
  const [isLaunching, setIsLaunching] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const orgName = activeOrg?.name || 'testing-org-flow';
  const orgLogo = activeOrg?.logo_url;
  const userRole = (activeOrg?.my_role || (user as any)?.orgRole || 'owner')
    .toLowerCase()
    .replace(/^role_/, '')
    .trim();
  const planName = (activeOrg?.plan || 'Free').toUpperCase();

  const isOwner = userRole === 'owner';
  const isAdmin = userRole === 'admin';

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
    <div className="flex flex-col gap-6 w-full pb-8">
      {/* ── 1. Hero Command Center Surface ── */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-8 shadow-xs relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6">
          <div className="flex items-start gap-4 sm:gap-5 flex-1">
            {/* Organization Logo / Avatar with Live Indicator Dot */}
            <div className="relative flex-shrink-0">
              <OrgAvatar
                name={isPersonalContext ? 'Personal' : orgName}
                logoUrl={isPersonalContext ? undefined : orgLogo}
                size={58}
                className="rounded-2xl shadow-md border border-[var(--border-default)]"
              />
              <span
                className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-[var(--status-success)] border-2 border-[var(--bg-card)] shadow-xs"
                title="Workspace Online & Ready"
              />
            </div>

            {/* Header Content & Badges */}
            <div className="flex flex-col min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap mb-2">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-[10px] font-bold uppercase tracking-wider">
                  <Sparkles size={11} />
                  <span>Cybersecurity Operations Center</span>
                </div>

                {!isPersonalContext && isOwner && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-[10px] font-bold text-amber-400 shadow-2xs">
                    <Crown size={11} weight="fill" />
                    <span>Owner</span>
                  </span>
                )}

                {!isPersonalContext && isAdmin && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-[10px] font-bold text-indigo-400 shadow-2xs">
                    <ShieldCheck size={11} weight="fill" />
                    <span>Admin</span>
                  </span>
                )}

                {!isPersonalContext && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[10px] font-mono text-[var(--text-muted)] font-medium">
                    <Lightning size={11} className="text-amber-400" />
                    <span>{planName} PLAN</span>
                  </span>
                )}

                {isPersonalContext && (
                  <button
                    type="button"
                    onClick={() => setShowCreateOrg(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold transition-all shadow-xs cursor-pointer"
                  >
                    <Plus size={10} weight="bold" />
                    <span>Create Organization</span>
                  </button>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[var(--text-primary)] m-0">
                {!isPersonalContext ? (
                  <>
                    Welcome to <span className="text-indigo-500 dark:text-indigo-400 font-black">{orgName}</span>
                  </>
                ) : (
                  <>
                    Welcome to <span className="text-indigo-500 dark:text-indigo-400 font-black">Personal Workspace</span>
                  </>
                )}
              </h1>

              <p className="mt-1.5 text-xs sm:text-sm text-[var(--text-secondary)] max-w-2xl leading-relaxed m-0">
                Logged in as <strong className="font-semibold text-[var(--text-primary)]">{fullName || 'Operator'}</strong>.
                Automated penetration testing and attack surface monitoring ready.
              </p>
              <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-0.5">
                Enter a target below to launch your first vulnerability scan.
              </p>
            </div>
          </div>

          {/* Right Status Badge & Floating Shield Graphic */}
          <div className="hidden lg:flex flex-col items-end gap-3 flex-shrink-0">
            <div className="flex items-center gap-2">
              {isPersonalContext && (
                <button
                  type="button"
                  onClick={() => setShowCreateOrg(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-sm cursor-pointer"
                >
                  <Plus size={13} weight="bold" />
                  <span>Create Organization</span>
                </button>
              )}
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs text-[var(--text-secondary)] shadow-2xs">
                <span className="w-2 h-2 rounded-full bg-[var(--status-success)] animate-pulse" />
                <span className="text-[var(--text-muted)]">Status:</span>
                <span className="font-bold text-[var(--text-primary)]">Ready for Scans</span>
              </div>
            </div>

            {/* Glowing 3D Vector Shield Illustration */}
            <div className="relative w-28 h-20 flex items-center justify-center">
              <div className="absolute inset-0 bg-indigo-500/10 blur-xl rounded-full" />
              <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-purple-500/10 border border-indigo-500/30 flex items-center justify-center shadow-lg text-indigo-400">
                <ShieldCheck size={36} weight="duotone" className="text-indigo-400 drop-shadow-md" />
              </div>
            </div>
          </div>
        </div>

        {/* Direct Fast-Launch Input inside Hero */}
        <div className="pt-2 border-t border-[var(--border-subtle)] mt-2">
          <form onSubmit={handleQuickScan} className="flex flex-col sm:flex-row gap-3 items-stretch mt-4">
            <div className="relative flex-1">
              <label htmlFor="dash-quick-scan-input" className="sr-only">
                Target host or domain to scan
              </label>
              <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none">
                <Crosshair size={18} className="text-indigo-400" />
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
                className="w-full h-12 sm:h-13 pl-11 sm:pl-12 pr-4 sm:pr-32 text-xs sm:text-sm font-mono font-medium bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] focus:border-indigo-500 rounded-xl text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:font-mono outline-none transition-all shadow-2xs disabled:opacity-50"
              />
              <div className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] text-xs font-mono font-bold text-indigo-400 shadow-2xs pointer-events-none">
                ⚡ Quick Check
              </div>
            </div>
            <button
              type="submit"
              disabled={!quickTarget.trim() || isLaunching}
              className="inline-flex items-center justify-center gap-2 h-12 sm:h-13 px-6 sm:px-7 text-xs sm:text-sm font-bold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer whitespace-nowrap shadow-md shadow-indigo-500/25 flex-shrink-0"
            >
              {isLaunching ? (
                <>
                  <span className="w-4 h-4 rounded-full border-2 border-transparent border-t-white animate-spin" />
                  <span>Launching Scan...</span>
                </>
              ) : (
                <>
                  <Rocket size={17} weight="bold" />
                  <span>Launch Assessment</span>
                </>
              )}
            </button>
          </form>
          <div className="flex items-center gap-1.5 mt-2.5 pl-1 text-[11px] text-[var(--text-muted)] font-medium">
            <Lightning size={13} className="text-amber-400 shrink-0" />
            <span><strong>Quick Check Profile:</strong> Executes DNS reconnaissance, network port discovery, and rapid vulnerability assessment.</span>
          </div>
        </div>
      </div>

      {/* ── 2. Security Setup Checklist ── */}
      <DashboardSetupChecklist isPersonalContext={isPersonalContext} orgName={orgName} />

      {/* ── 3. Quick Action Operations Cards ── */}
      <DashboardEmptyOperations />

      {/* ── 4. Mini Trend KPI Stats with Inline Sparklines ── */}
      <DashboardEmptyKpiRow
        totalTargets={totalTargets}
        totalScans={totalScans}
        criticalFindings={criticalFindings}
        securityScore={securityScore}
      />

      {showCreateOrg && (
        <CreateOrgModal
          onClose={() => setShowCreateOrg(false)}
          onCreated={async (newOrgId) => {
            setShowCreateOrg(false);
            await switchOrg(newOrgId);
          }}
        />
      )}
    </div>
  );
}
