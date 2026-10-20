// Path: src/app/admin/organizations/page.tsx
// Authoritative Pentoolkit V2 Platform Organizations Governance & Tenancy Telemetry (FE-V2-PLATFORM-ADMIN-3)

'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import {
  Building2,
  Search,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  CreditCard,
  Users,
  User,
  Check,
  Sparkles,
  Layers,
  Activity,
  Radio,
  TriangleAlert,
  Archive,
  ChevronDown,
  ChevronUp,
  RotateCcw,
} from 'lucide-react';
import {
  usePlatformOrganizations,
  useUpdateOrganizationStatus,
  useUpdateOrganizationPlan,
} from '@/features/platform-admin/hooks/use-platform-admin';
import type { PlatformOrganization } from '@/features/platform-admin/types';
import ActionConfirmModal from '@/components/ui/ActionConfirmModal';
import CountUp from '@/components/ui/CountUp';
import { useToast } from '@/contexts/toast-context';
import { formatOrgName } from '@/lib/utils/string';

function StatusIndicator({
  status,
}: {
  status: 'healthy' | 'warning' | 'critical' | 'offline' | 'unknown' | string;
}) {
  const s = status.toLowerCase();

  if (s === 'healthy' || s === 'active') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#D1FAE5] text-[#065F46] border border-[#A7F3D0] shadow-2xs">
        <span className="size-2 rounded-full bg-[#047857]" />
        Healthy
      </span>
    );
  }

  if (s === 'warning' || s === 'degraded' || s === 'suspended') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A] shadow-2xs">
        <span className="size-2 rounded-full bg-[#D97706]" />
        Warning
      </span>
    );
  }

  if (s === 'critical' || s === 'failed') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#FEE2E2] text-[#991B1B] border border-[#FECACA] shadow-2xs animate-pulse">
        <span className="size-2 rounded-full bg-[#DC2626]" />
        Critical
      </span>
    );
  }

  if (s === 'offline' || s === 'unavailable' || s === 'archived') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#F1F5F9] text-[#475569] border border-[#CBD5E1]">
        <span className="size-2 rounded-full bg-[#64748B]" />
        Offline
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#F1F5F9] text-[#475569] border border-[#CBD5E1]">
      <span className="size-2 rounded-full bg-[#64748B]" />
      Unknown
    </span>
  );
}

function AdminOrganizationsPageContent() {
  const { success, error: showError, info: showInfo } = useToast();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const getInitialStatus = () => {
    const raw = searchParams?.get('status')?.toLowerCase();
    if (raw === 'suspended' || raw === 'active' || raw === 'archived') return raw;
    return 'all';
  };

  const getInitialPlan = () => {
    const raw = searchParams?.get('plan')?.toLowerCase();
    if (raw === 'free' || raw === 'pro' || raw === 'team' || raw === 'enterprise') return raw;
    return 'all';
  };

  const getInitialType = () => {
    const raw = searchParams?.get('type')?.toLowerCase();
    if (raw === 'organization' || raw === 'personal') return raw;
    return 'all';
  };

  const [search, setSearch] = useState(searchParams?.get('search') || '');
  const [statusFilter, setStatusFilter] = useState<string>(getInitialStatus());
  const [planFilter, setPlanFilter] = useState<string>(getInitialPlan());
  const [typeFilter, setTypeFilter] = useState<string>(getInitialType());
  const [page, setPage] = useState(0);
  const [autoPoll, setAutoPoll] = useState(true);
  const [showTechDetails, setShowTechDetails] = useState(false);
  const limit = 20;

  const updateUrlParams = (newSearch: string, newStatus: string, newPlan: string, newType: string = typeFilter) => {
    const params = new URLSearchParams();
    if (newSearch.trim()) params.set('search', newSearch.trim());
    if (newStatus !== 'all') params.set('status', newStatus);
    if (newPlan !== 'all') params.set('plan', newPlan);
    if (newType !== 'all') params.set('type', newType);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname);
  };

  const {
    data: orgsData,
    isLoading,
    isFetching,
    error,
    refetch,
    dataUpdatedAt,
  } = usePlatformOrganizations({
    search: search.trim() || undefined,
    status: statusFilter !== 'all' ? statusFilter : undefined,
    plan: planFilter !== 'all' ? planFilter : undefined,
    type: typeFilter !== 'all' ? typeFilter : undefined,
    limit,
    offset: page * limit,
  });

  useEffect(() => {
    if (!autoPoll) return;
    const interval = setInterval(() => {
      refetch();
    }, 15_000);
    return () => clearInterval(interval);
  }, [autoPoll, refetch]);

  const updateStatusMutation = useUpdateOrganizationStatus();
  const updatePlanMutation = useUpdateOrganizationPlan();

  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    org?: PlatformOrganization;
    action?: 'suspend' | 'activate' | 'plan';
    newPlan?: string;
  }>({ open: false });

  const handleExecuteAction = async () => {
    if (!confirmDialog.org || !confirmDialog.action) return;
    const org = confirmDialog.org;

    try {
      if (confirmDialog.action === 'suspend') {
        await updateStatusMutation.mutateAsync({
          orgId: org.id,
          payload: { is_active: false, reason: 'Administrative suspension via Platform Admin Console' },
        });
        showInfo(`Organization "${formatOrgName(org.name)}" suspended`);
      } else if (confirmDialog.action === 'activate') {
        await updateStatusMutation.mutateAsync({
          orgId: org.id,
          payload: { is_active: true, reason: 'Administrative reactivation via Platform Admin Console' },
        });
        success(`Organization "${formatOrgName(org.name)}" reactivated`);
      } else if (confirmDialog.action === 'plan' && confirmDialog.newPlan) {
        await updatePlanMutation.mutateAsync({
          orgId: org.id,
          payload: { plan: confirmDialog.newPlan, reason: 'Plan tier updated by Platform Admin' },
        });
        success(`Organization plan changed to ${confirmDialog.newPlan}`);
      }
      setConfirmDialog({ open: false });
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      showError('Action Failed', e?.response?.data?.message || e?.message || 'Failed to update organization');
    }
  };

  const orgs = orgsData?.items ?? [];
  const total = orgsData?.total ?? 0;
  const totalPages = Math.ceil(total / limit) || 1;

  const activeOrgs = orgs.filter((o) => o.is_active && !o.is_archived).length;
  const suspendedOrgs = orgs.filter((o) => !o.is_active && !o.is_archived).length;
  const enterpriseOrgs = orgs.filter((o) => (o.plan || '').toUpperCase() === 'ENTERPRISE').length;
  const personalOrgs = orgs.filter((o) => Boolean(o.is_personal || o.workspace_type === 'PERSONAL' || o.slug?.startsWith('personal_'))).length;
  const teamOrgs = Math.max(0, orgs.length - personalOrgs);

  const sampleSize = orgs.length || 1;
  const activePct = Math.round((activeOrgs / sampleSize) * 100);
  const suspendedPct = Math.round((suspendedOrgs / sampleSize) * 100);
  const enterprisePct = Math.round((enterpriseOrgs / sampleSize) * 100);

  const secondsAgo = dataUpdatedAt ? Math.max(0, Math.floor((Date.now() - dataUpdatedAt) / 1000)) : 0;
  const updatedString = secondsAgo === 0 ? 'just now' : `${secondsAgo}s ago`;

  const hasActiveFilters = search.trim() !== '' || statusFilter !== 'all' || planFilter !== 'all' || typeFilter !== 'all';

  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setPlanFilter('all');
    setTypeFilter('all');
    setPage(0);
    router.replace(pathname);
  };

  return (
    <div className="flex flex-col gap-8 w-full pb-20">
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <div className="size-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center">
              <Building2 size={20} strokeWidth={2.4} />
            </div>
            <h1 className="text-2xl sm:text-[28px] font-black tracking-tight text-[var(--text-primary)] m-0">
              Platform Organizations &amp; Workspaces
            </h1>

            <div className="flex items-center pl-1">
              <StatusIndicator status={suspendedOrgs > 0 ? 'warning' : 'healthy'} />
            </div>
          </div>

          <p className="text-xs sm:text-[13px] text-[var(--text-muted)] font-mono m-0 flex flex-wrap items-center gap-x-2.5 pt-0.5">
            <span>Platform Governance</span>
            <span>·</span>
            <span>Tenancy Realm</span>
            <span>·</span>
            <span>Total: <strong className="text-[var(--text-primary)] font-semibold">{total}</strong></span>
            <span>·</span>
            <span>Active: <strong className="text-emerald-500 font-semibold">{activeOrgs}</strong></span>
            <span>·</span>
            <span>Updated {updatedString}</span>
          </p>
        </div>

        <div className="flex items-center gap-3 self-start lg:self-auto shrink-0 pt-1 lg:pt-0">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)] cursor-pointer bg-[var(--bg-elevated)] px-3 py-2.5 border border-[var(--border-default)] rounded-xl shadow-2xs hover:bg-[var(--bg-hover)] transition-colors">
            <input
              id="admin-orgs-autopoll"
              name="autopoll"
              type="checkbox"
              checked={autoPoll}
              onChange={(e) => setAutoPoll(e.target.checked)}
              className="rounded border-[var(--border-default)] text-indigo-600 focus:ring-0 cursor-pointer"
            />
            <span className="flex items-center gap-1.5">
              <Radio size={13} className={autoPoll ? 'text-emerald-500 animate-pulse' : 'text-[var(--text-muted)]'} />
              <span>Auto-poll (15s)</span>
            </span>
          </label>

          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching || isLoading}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] transition-all text-[var(--text-primary)] shadow-2xs cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              size={14}
              strokeWidth={2.4}
              className={isFetching || isLoading ? 'animate-spin text-indigo-500' : 'text-[var(--text-muted)]'}
            />
            <span>Poll Now</span>
          </button>
        </div>
      </div>

      {suspendedOrgs > 0 ? (
        <div className="p-4 sm:p-5 rounded-2xl border border-[#FDE68A] bg-[#FEF3C7] flex items-start justify-between gap-4 text-xs shadow-xs text-[#92400E]">
          <div className="flex items-start gap-3">
            <TriangleAlert size={20} className="text-[#D97706] shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-sm tracking-tight text-[#92400E] flex items-center gap-2.5">
                <span>{suspendedOrgs} Suspended Workspace{suspendedOrgs > 1 ? 's' : ''} Detected</span>
                <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-md border bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]">
                  ATTENTION
                </span>
              </div>
              <p className="mt-1 m-0 text-xs text-[#B45309] leading-relaxed">
                Some organization tenants or personal workspaces are currently suspended from platform scanner dispatch and reporting.
              </p>
            </div>
          </div>
          {statusFilter !== 'suspended' && (
            <button
              type="button"
              onClick={() => {
                setStatusFilter('suspended');
                updateUrlParams(search, 'suspended', planFilter, typeFilter);
                setPage(0);
              }}
              className="px-3.5 py-1.5 rounded-xl border border-[#FDE68A] bg-[#FFFFFF] hover:bg-[#FEF3C7] text-[#92400E] text-xs font-bold transition shrink-0 cursor-pointer shadow-2xs"
            >
              Filter Suspended
            </button>
          )}
        </div>
      ) : (
        <div className="p-4 sm:p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] flex items-center gap-3 shadow-2xs">
          <div className="size-7 rounded-lg bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
            <Check size={16} strokeWidth={2.5} />
          </div>
          <div>
            <div className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
              All Workspace Tenancy Operating Nominally
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-0.5 m-0">
              Multi-tenant workspace isolation active, entitlement quotas strictly enforced, zero suspended organizations.
            </p>
          </div>
        </div>
      )}

      <section aria-labelledby="org-telemetry-title" className="space-y-4">
        <div className="flex items-center justify-between px-0.5">
          <h2 id="org-telemetry-title" className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2">
            <span className="size-2 rounded-full bg-indigo-500" />
            Tenancy Telemetry &amp; Workspace Capacity
          </h2>
          <span className="text-[11px] font-mono text-[var(--text-muted)] hidden sm:inline">Multi-Tenant Governance</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
          <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-500/40 transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center">
                  <Building2 size={18} strokeWidth={2.2} />
                </div>
                <div>
                  <span className="text-sm font-bold text-[var(--text-primary)] block">Total Workspaces</span>
                  <span className="text-[11px] text-[var(--text-muted)]">Registered tenants</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                Global Scope
              </span>
            </div>

            <div>
              <div className="flex items-baseline justify-between mb-2">
                <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums font-mono">
                  <CountUp target={total} />
                </div>
                <span className="text-xs font-mono text-[var(--text-muted)]">
                  Active Page: <strong className="text-[var(--text-secondary)]">{orgs.length}</strong>
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 shadow-sm shadow-indigo-500/50 transition-all duration-300 w-full"
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
              <span>{personalOrgs} Personal · {teamOrgs} Team</span>
              <span className="text-emerald-500 font-bold">● Operational</span>
            </div>
          </div>

          <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-emerald-500/40 transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/25 flex items-center justify-center">
                  <Activity size={18} strokeWidth={2.2} />
                </div>
                <div>
                  <span className="text-sm font-bold text-[var(--text-primary)] block">Active Status</span>
                  <span className="text-[11px] text-[var(--text-muted)]">Operational tenants</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                ONLINE
              </span>
            </div>

            <div>
              <div className="flex items-baseline justify-between mb-2">
                <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums font-mono">
                  <CountUp target={activeOrgs} />
                </div>
                <span className="text-xs font-mono text-[var(--text-muted)]">
                  Rate: <strong className="text-emerald-400">{activePct}%</strong>
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 shadow-sm shadow-emerald-500/50 transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.max(8, activePct))}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
              <span>Operational Nodes</span>
              <span className="text-emerald-500 font-bold">{activeOrgs} / {orgs.length || 1} Loaded</span>
            </div>
          </div>

          <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-amber-500/40 transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/25 flex items-center justify-center">
                  <TriangleAlert size={18} strokeWidth={2.2} />
                </div>
                <div>
                  <span className="text-sm font-bold text-[var(--text-primary)] block">Suspended</span>
                  <span className="text-[11px] text-[var(--text-muted)]">Isolated accounts</span>
                </div>
              </div>
              <span className={`text-xs font-mono font-bold px-2.5 py-1 rounded-md border ${
                suspendedOrgs > 0
                  ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border-[var(--border-subtle)]'
              }`}>
                {suspendedOrgs > 0 ? `${suspendedOrgs} Flagged` : '0 Flagged'}
              </span>
            </div>

            <div>
              <div className="flex items-baseline justify-between mb-2">
                <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums font-mono">
                  <CountUp target={suspendedOrgs} />
                </div>
                <span className="text-xs font-mono text-[var(--text-muted)]">
                  Isolation: <strong className={suspendedOrgs > 0 ? 'text-amber-400' : 'text-[var(--text-muted)]'}>{suspendedPct}%</strong>
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                <div
                  className={`h-full transition-all duration-300 ${
                    suspendedOrgs > 0
                      ? 'bg-gradient-to-r from-amber-500 to-orange-500 shadow-sm shadow-amber-500/50'
                      : 'bg-emerald-500/30'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(3, suspendedPct))}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
              <span>Security Policy</span>
              <span className={suspendedOrgs > 0 ? 'text-amber-400 font-bold' : 'text-emerald-500 font-bold'}>
                {suspendedOrgs > 0 ? 'Action Required' : '● Compliant'}
              </span>
            </div>
          </div>

          <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-blue-500/40 transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 text-white shadow-md shadow-blue-500/25 flex items-center justify-center">
                  <Sparkles size={18} strokeWidth={2.2} />
                </div>
                <div>
                  <span className="text-sm font-bold text-[var(--text-primary)] block">Enterprise Tiers</span>
                  <span className="text-[11px] text-[var(--text-muted)]">Dedicated SLAs</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-blue-500/10 text-blue-400 border border-blue-500/20">
                Tier SLAs
              </span>
            </div>

            <div>
              <div className="flex items-baseline justify-between mb-2">
                <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums font-mono">
                  <CountUp target={enterpriseOrgs} />
                </div>
                <span className="text-xs font-mono text-[var(--text-muted)]">
                  Enterprise Share: <strong className="text-blue-400">{enterprisePct}%</strong>
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 shadow-sm shadow-blue-500/50 transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.max(5, enterprisePct))}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
              <span>Subscription Engine</span>
              <span className="text-blue-400 font-bold font-mono">{enterpriseOrgs} Enterprise</span>
            </div>
          </div>
        </div>
      </section>

      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 sm:p-5 shadow-xs flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
          <input
            id="admin-orgs-search"
            name="search"
            type="text"
            placeholder="Search workspaces by name, slug, or ID..."
            value={search}
            onChange={(e) => {
              const val = e.target.value;
              setSearch(val);
              updateUrlParams(val, statusFilter, planFilter, typeFilter);
              setPage(0);
            }}
            className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm font-medium rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-indigo-500 transition-colors shadow-2xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            id="admin-orgs-type-filter"
            name="typeFilter"
            value={typeFilter}
            onChange={(e) => {
              const val = e.target.value;
              setTypeFilter(val);
              updateUrlParams(search, statusFilter, planFilter, val);
              setPage(0);
            }}
            aria-label="Filter by workspace type"
            className="px-3.5 py-2.5 text-xs font-bold rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] focus:outline-none focus:border-indigo-500 transition cursor-pointer shadow-2xs"
          >
            <option value="all">All Workspace Types</option>
            <option value="organization">🏢 Organizations (Teams)</option>
            <option value="personal">👤 Personal Workspaces</option>
          </select>

          <select
            id="admin-orgs-status-filter"
            name="statusFilter"
            value={statusFilter}
            onChange={(e) => {
              const val = e.target.value;
              setStatusFilter(val);
              updateUrlParams(search, val, planFilter, typeFilter);
              setPage(0);
            }}
            aria-label="Filter by organization status"
            className="px-3.5 py-2.5 text-xs font-bold rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] focus:outline-none focus:border-indigo-500 transition cursor-pointer shadow-2xs"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="suspended">Suspended Only</option>
            <option value="archived">Archived Only</option>
          </select>

          <select
            id="admin-orgs-plan-filter"
            name="planFilter"
            value={planFilter}
            onChange={(e) => {
              const val = e.target.value;
              setPlanFilter(val);
              updateUrlParams(search, statusFilter, val, typeFilter);
              setPage(0);
            }}
            aria-label="Filter by subscription plan"
            className="px-3.5 py-2.5 text-xs font-bold rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] focus:outline-none focus:border-indigo-500 transition cursor-pointer shadow-2xs"
          >
            <option value="all">All Plans</option>
            <option value="free">FREE</option>
            <option value="pro">PRO</option>
            <option value="team">TEAM</option>
            <option value="enterprise">ENTERPRISE</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-3 py-2.5 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition shadow-2xs flex items-center gap-1.5 cursor-pointer"
              title="Reset all filters"
            >
              <RotateCcw size={12} />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      <div className="w-full rounded-2xl border border-[#D7E0EA] bg-[#FFFFFF] shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-bold uppercase tracking-wider text-[#475569]">
                <th className="py-3.5 px-4 sm:px-5 w-[28%] min-w-[200px]">Workspace / Identity</th>
                <th className="py-3.5 px-3 sm:px-4 hidden sm:table-cell w-[14%] min-w-[110px]">Type</th>
                <th className="py-3.5 px-3 sm:px-4 w-[20%] min-w-[140px]">Owner</th>
                <th className="py-3.5 px-3 sm:px-4 w-[12%] min-w-[95px]">Status</th>
                <th className="py-3.5 px-3 sm:px-4 hidden md:table-cell w-[10%] min-w-[85px]">Plan</th>
                <th className="py-3.5 px-3 hidden lg:table-cell w-[6%] min-w-[55px] text-center">Members</th>
                <th className="py-3.5 px-3 hidden xl:table-cell w-[10%] min-w-[95px]">Created Date</th>
                <th className="py-3.5 px-4 sm:px-5 text-right w-[10%] min-w-[80px]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-xs">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="py-20 text-center text-[#64748B]">
                    <RefreshCw size={28} className="animate-spin mx-auto mb-3 text-[#5B4BDB]" />
                    <span className="font-bold text-sm text-[#172033] block">Loading organizations directory...</span>
                    <span className="text-xs text-[#64748B] mt-1 block">Retrieving tenancy telemetry from authoritative backend</span>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-[#991B1B]">
                    <TriangleAlert size={32} className="mx-auto mb-2 text-[#DC2626]" />
                    <p className="font-bold text-sm text-[#991B1B] m-0">Failed to load organizations</p>
                    <p className="text-xs text-[#64748B] mt-1">{error instanceof Error ? error.message : 'Unknown error'}</p>
                  </td>
                </tr>
              ) : orgs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-20 text-center text-[#64748B]">
                    <Building2 size={36} className="mx-auto mb-3 text-[#94A3B8]" />
                    <p className="font-bold text-base text-[#172033] m-0">No organizations found</p>
                    <p className="text-xs text-[#64748B] mt-1">Try adjusting your search query or filter selection.</p>
                  </td>
                </tr>
              ) : (
                orgs.map((org) => {
                  const planUpper = (org.plan || 'FREE').toUpperCase();
                  const isEnterprise = planUpper === 'ENTERPRISE';
                  const isPro = planUpper === 'PRO';
                  const isTeam = planUpper === 'TEAM';
                  const cleanName = formatOrgName(org.name);
                  const initial = (cleanName?.[0] || 'O').toUpperCase();
                  const isPersonal = Boolean(org.is_personal || org.workspace_type === 'PERSONAL' || org.slug?.startsWith('personal_'));

                  return (
                    <tr
                      key={org.id}
                      onClick={() => router.push(`/admin/organizations/${org.id}`)}
                      className="hover:bg-[#F8FAFC] transition-colors group cursor-pointer"
                    >
                      <td className="py-3.5 px-4 sm:px-5">
                        <div className="flex items-center gap-3">
                          <div
                            className={`size-9 rounded-xl flex items-center justify-center font-black text-xs shrink-0 shadow-2xs border ${
                              isPersonal
                                ? 'bg-[#DBEAFE] text-[#1E40AF] border-[#BFDBFE]'
                                : isEnterprise
                                ? 'bg-[#F0EDFF] text-[#5B4BDB] border-[#C7D2FE]'
                                : isPro
                                ? 'bg-[#EEF2FF] text-[#4338CA] border-[#C7D2FE]'
                                : isTeam
                                ? 'bg-[#D1FAE5] text-[#065F46] border-[#A7F3D0]'
                                : 'bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]'
                            }`}
                          >
                            {initial}
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-xs sm:text-[13px] text-[#172033] group-hover:text-[#5B4BDB] transition flex items-center gap-1.5">
                              <span className="truncate max-w-[200px] sm:max-w-[240px] xl:max-w-[280px]">{cleanName}</span>
                              <ExternalLink size={12} className="text-[#64748B] opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                            </div>
                            <div className="text-[11px] text-[#64748B] font-mono font-medium truncate max-w-[200px] sm:max-w-[240px] xl:max-w-[280px] mt-0.5">
                              {org.slug || org.id}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-3 sm:px-4 hidden sm:table-cell">
                        {isPersonal ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#DBEAFE] text-[#1E40AF] border border-[#BFDBFE] shadow-2xs">
                            <User size={12} className="text-[#1E40AF] shrink-0" />
                            Personal
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#F0EDFF] text-[#5B4BDB] border border-[#C7D2FE] shadow-2xs">
                            <Building2 size={12} className="text-[#5B4BDB] shrink-0" />
                            Organization
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-3 sm:px-4">
                        {org.owner && org.owner.full_name && org.owner.full_name !== 'Unknown Owner' ? (
                          <div className="min-w-0 max-w-[180px] sm:max-w-[200px]">
                            <div className="font-bold text-xs text-[#172033] truncate">
                              {org.owner.full_name}
                            </div>
                            {org.owner.email && (
                              <div className="text-[11px] text-[#64748B] truncate font-mono mt-0.5">
                                {org.owner.email}
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="min-w-0 max-w-[180px] sm:max-w-[200px]">
                            <div className="font-semibold text-xs text-[#334155] truncate">
                              {cleanName.includes("'s Workspace") ? cleanName.replace("'s Workspace", "").trim() : (org.owner?.email ? org.owner.email.split('@')[0] : 'Platform Tenant')}
                            </div>
                            {org.owner?.email && (
                              <div className="text-[11px] text-[#64748B] truncate font-mono mt-0.5">
                                {org.owner.email}
                              </div>
                            )}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-3 sm:px-4">
                        {org.is_archived || org.status === 'ARCHIVED' ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#F1F5F9] text-[#475569] border border-[#CBD5E1] shadow-2xs">
                            <Archive size={12} className="text-[#64748B] shrink-0" />
                            Archived
                          </span>
                        ) : org.is_active ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#D1FAE5] text-[#065F46] border border-[#A7F3D0] shadow-2xs">
                            <span className="size-1.5 rounded-full bg-[#047857]" />
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A] shadow-2xs">
                            <span className="size-1.5 rounded-full bg-[#D97706]" />
                            Suspended
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-3 sm:px-4 hidden md:table-cell">
                        {isEnterprise ? (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg text-xs font-mono font-bold bg-[#F0EDFF] text-[#5B4BDB] border border-[#C7D2FE] shadow-2xs">
                            <Sparkles size={11} className="text-[#5B4BDB] shrink-0" />
                            ENTERPRISE
                          </span>
                        ) : isPro ? (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg text-xs font-mono font-bold bg-[#EEF2FF] text-[#4338CA] border border-[#C7D2FE] shadow-2xs">
                            <CreditCard size={11} className="text-[#4338CA] shrink-0" />
                            PRO
                          </span>
                        ) : isTeam ? (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg text-xs font-mono font-bold bg-[#D1FAE5] text-[#065F46] border border-[#A7F3D0] shadow-2xs">
                            <Layers size={11} className="text-[#065F46] shrink-0" />
                            TEAM
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg text-xs font-mono font-bold bg-[#F1F5F9] text-[#475569] border border-[#CBD5E1] shadow-2xs">
                            <CreditCard size={11} className="text-[#64748B] shrink-0" />
                            FREE
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-3 hidden lg:table-cell text-center">
                        <span className="inline-flex items-center gap-1 text-xs font-bold font-mono text-[#334155]">
                          <Users size={12} className="text-[#64748B] shrink-0" />
                          {Math.max(org.members_count ?? 1, 1)}
                        </span>
                      </td>

                      <td className="py-3.5 px-3 hidden xl:table-cell text-xs font-mono text-[#64748B] whitespace-nowrap">
                        {org.created_at
                          ? new Date(org.created_at).toLocaleDateString(undefined, {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                            })
                          : '—'}
                      </td>

                      <td className="py-3.5 px-4 sm:px-5 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-2 justify-end">
                          <Link
                            href={`/admin/organizations/${org.id}`}
                            className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] hover:bg-[#F1F5F9] text-[#172033] transition shadow-2xs cursor-pointer"
                          >
                            Details
                          </Link>

                          {!org.is_archived && (
                            org.is_active ? (
                              <button
                                type="button"
                                onClick={() => setConfirmDialog({ open: true, org, action: 'suspend' })}
                                className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-[#FECACA] bg-[#FEE2E2] hover:bg-[#FCA5A5] text-[#991B1B] transition shadow-2xs cursor-pointer"
                                title="Suspend organization tenant"
                              >
                                Suspend
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDialog({ open: true, org, action: 'activate' })}
                                className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-[#A7F3D0] bg-[#D1FAE5] hover:bg-[#6EE7B7] text-[#065F46] transition shadow-2xs cursor-pointer"
                                title="Reactivate organization tenant"
                              >
                                Reactivate
                              </button>
                            )
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {total > limit && (
          <div className="flex flex-col sm:flex-row items-center justify-between px-6 py-4 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/30 text-xs text-[var(--text-muted)] gap-3">
            <div>
              Showing <span className="font-bold text-[var(--text-primary)] font-mono">{page * limit + 1}</span> to{' '}
              <span className="font-bold text-[var(--text-primary)] font-mono">{Math.min((page + 1) * limit, total)}</span> of{' '}
              <span className="font-bold text-[var(--text-primary)] font-mono">{total}</span> organizations
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="px-3 py-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] disabled:opacity-40 hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition flex items-center gap-1 font-bold cursor-pointer disabled:cursor-not-allowed shadow-2xs"
              >
                <ChevronLeft size={14} /> Previous
              </button>
              <span className="text-xs font-mono font-bold px-2 text-[var(--text-primary)]">
                Page {page + 1} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page + 1 >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] disabled:opacity-40 hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition flex items-center gap-1 font-bold cursor-pointer disabled:cursor-not-allowed shadow-2xs"
              >
                Next <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden shadow-2xs">
        <button
          type="button"
          onClick={() => setShowTechDetails(!showTechDetails)}
          className="w-full px-6 py-3 flex items-center justify-between text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/50 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <Building2 size={14} className="text-indigo-400" />
            <span>Tenancy Isolation &amp; Multi-Tenant Architecture</span>
          </span>
          {showTechDetails ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        </button>

        {showTechDetails && (
          <div className="px-6 py-4 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/30 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs font-mono">
            <div>
              <span className="text-[10px] uppercase text-[var(--text-muted)] block font-bold">Data Isolation Mode</span>
              <span className="text-[var(--text-primary)] font-semibold">Row-Level Security (RLS)</span>
            </div>
            <div>
              <span className="text-[10px] uppercase text-[var(--text-muted)] block font-bold">Storage Partition</span>
              <span className="text-[var(--text-primary)] font-semibold">S3 Encrypted Org Prefixes</span>
            </div>
            <div>
              <span className="text-[10px] uppercase text-[var(--text-muted)] block font-bold">Rate / Quota Engine</span>
              <span className="text-[var(--text-primary)] font-semibold">Redis DB 2 Token Buckets</span>
            </div>
            <div>
              <span className="text-[10px] uppercase text-[var(--text-muted)] block font-bold">Audit &amp; Compliance</span>
              <span className="text-[var(--text-primary)] font-semibold">Immutable Event Streams</span>
            </div>
          </div>
        )}
      </div>

      <ActionConfirmModal
        open={confirmDialog.open}
        intent={confirmDialog.action === 'suspend' ? 'warning' : 'success'}
        animation={confirmDialog.action === 'suspend' ? undefined : 'power'}
        title={confirmDialog.action === 'suspend' ? 'Suspend Organization' : 'Reactivate Organization'}
        description={
          confirmDialog.action === 'suspend'
            ? `All members of "${formatOrgName(confirmDialog.org?.name)}" will lose immediate access to scanning and reporting.`
            : `Restore full access for all members of "${formatOrgName(confirmDialog.org?.name)}" to scanning and reporting capabilities.`
        }
        consequences={
          (confirmDialog.action === 'suspend'
            ? [
                { icon: 'lose' as const, text: 'Organization access will be suspended' },
                { icon: 'lose' as const, text: 'Members cannot run scans or access data' },
                { icon: 'lose' as const, text: 'Scheduled scans will pause' },
                { icon: 'neutral' as const, text: 'All data remains accessible after reactivation' },
                { icon: 'neutral' as const, text: 'This action can be undone' },
              ]
            : [
                { icon: 'gain' as const, text: 'Organization access will be restored' },
                { icon: 'gain' as const, text: 'Members regain full scanning capabilities' },
                { icon: 'gain' as const, text: 'Scheduled scans will resume' },
                { icon: 'neutral' as const, text: 'All historical data is preserved' },
              ]
          )
        }
        confirmLabel={confirmDialog.action === 'suspend' ? 'Suspend Tenant' : 'Reactivate Tenant'}
        cancelLabel="Cancel"
        onConfirm={handleExecuteAction}
        onCancel={() => setConfirmDialog({ open: false })}
        onOpenChange={(open) => !open && setConfirmDialog({ open: false })}
      />
    </div>
  );
}

export default function AdminOrganizationsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-[var(--text-muted)]">Loading platform organizations…</div>}>
      <AdminOrganizationsPageContent />
    </Suspense>
  );
}
