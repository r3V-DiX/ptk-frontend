// Path: src/app/admin/organizations/page.tsx
// Authoritative Pentoolkit V2 Platform Organizations Governance (FE-V2-PLATFORM-ADMIN-3)

'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import {
  Building,
  Search,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  RefreshCw,
  CreditCard,
  Users,
  CheckCircle2,
  XCircle,
  Sparkles,
  ArrowUpRight,
  Shield,
  Archive,
  Layers,
  Activity,
} from 'lucide-react';
import {
  usePlatformOrganizations,
  useUpdateOrganizationStatus,
  useUpdateOrganizationPlan,
} from '@/features/platform-admin/hooks/use-platform-admin';
import type { PlatformOrganization } from '@/features/platform-admin/types';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import CountUp from '@/components/ui/CountUp';
import { useToast } from '@/contexts/toast-context';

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
    error,
    refetch,
  } = usePlatformOrganizations({
    search: search.trim() || undefined,
    status: statusFilter !== 'all' ? statusFilter : undefined,
    plan: planFilter !== 'all' ? planFilter : undefined,
    type: typeFilter !== 'all' ? typeFilter : undefined,
    limit,
    offset: page * limit,
  });

  const updateStatusMutation = useUpdateOrganizationStatus();
  const updatePlanMutation = useUpdateOrganizationPlan();

  // Confirmation dialog state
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
        showInfo(`Organization "${org.name}" suspended`);
      } else if (confirmDialog.action === 'activate') {
        await updateStatusMutation.mutateAsync({
          orgId: org.id,
          payload: { is_active: true, reason: 'Administrative reactivation via Platform Admin Console' },
        });
        success(`Organization "${org.name}" reactivated`);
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
  const enterpriseOrgs = orgs.filter((o) => o.plan?.toUpperCase() === 'ENTERPRISE').length;

  return (
    <div className="flex flex-col gap-6 w-full pb-16">
      {/* ── 1. Organizations Header ─────────────────────────── */}
      <div className="w-full rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
        <div className="flex items-start sm:items-center gap-4">
          <div className="size-12 rounded-xl bg-[#4F46E5] text-white flex items-center justify-center shadow-sm shrink-0">
            <Building size={24} strokeWidth={2.2} />
          </div>
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 m-0">
                Platform Organizations & Workspaces
              </h1>
              <span className="inline-flex items-center px-3 py-1 text-xs font-mono font-bold uppercase tracking-wider rounded-lg bg-[#4F46E5] text-white shadow-2xs">
                Tenancy Realm
              </span>
              <span className="admin-badge-active">
                <span className="size-2 rounded-full bg-white animate-pulse shrink-0" />
                <span className="font-mono font-black">{total}</span> Total Workspaces
              </span>
            </div>
            <p className="text-sm text-slate-700 m-0 font-medium max-w-3xl">
              Multi-tenant organization lifecycle management, personal workspace isolation, seat entitlements, tier assignment, and governance.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => refetch()}
          className="admin-btn-primary self-start sm:self-auto shrink-0"
        >
          <RefreshCw size={14} strokeWidth={2.4} className={isLoading ? 'animate-spin text-white' : 'text-white'} />
          <span>Refresh List</span>
        </button>
      </div>

      {/* ── 2. Quick KPI Strip (Divided 4-Cell with Solid Accent Numbers) ─ */}
      <section aria-labelledby="orgs-kpi-title" className="w-full admin-card overflow-hidden">
        <h2 id="orgs-kpi-title" className="sr-only">Organization Metrics</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
          {/* Total Workspaces */}
          <div className="p-6 flex flex-col justify-between hover:bg-slate-50/70 transition-colors border-l-4 border-l-[#1E293B]">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600">Total Workspaces</span>
            <div className="my-2 font-mono text-3xl sm:text-4xl font-black text-slate-900">
              <CountUp target={total} />
            </div>
            <span className="text-xs text-slate-500 font-medium">Registered tenants & personal workspaces</span>
          </div>

          {/* Active Status */}
          <div className="p-6 flex flex-col justify-between hover:bg-slate-50/70 transition-colors border-l-4 border-l-[#059669]">
            <span className="text-xs font-bold uppercase tracking-wider text-[#059669]">Active Status</span>
            <div className="my-2 font-mono text-3xl sm:text-4xl font-black text-[#059669]">
              <CountUp target={activeOrgs} />
            </div>
            <span className="text-xs text-slate-500 font-medium">Operational tenants</span>
          </div>

          {/* Suspended */}
          <div className="p-6 flex flex-col justify-between hover:bg-slate-50/70 transition-colors border-l-4 border-l-[#D97706]">
            <span className="text-xs font-bold uppercase tracking-wider text-[#D97706]">Suspended</span>
            <div className="my-2 font-mono text-3xl sm:text-4xl font-black text-[#D97706]">
              <CountUp target={suspendedOrgs} />
            </div>
            <span className="text-xs text-slate-500 font-medium">Isolated accounts</span>
          </div>

          {/* Enterprise Tiers */}
          <div className="p-6 flex flex-col justify-between hover:bg-slate-50/70 transition-colors border-l-4 border-l-[#4F46E5]">
            <span className="text-xs font-bold uppercase tracking-wider text-[#4F46E5]">Enterprise Tiers</span>
            <div className="my-2 font-mono text-3xl sm:text-4xl font-black text-[#4F46E5]">
              <CountUp target={enterpriseOrgs} />
            </div>
            <span className="text-xs text-slate-500 font-medium">Dedicated SLAs</span>
          </div>
        </div>
      </section>

      {/* ── 3. Filters & Search Bar ─────────────────────────── */}
      <div className="p-4 admin-card flex flex-col lg:flex-row gap-3.5 items-center justify-between">
        <div className="relative w-full lg:w-96">
          <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            id="admin-orgs-search"
            name="search"
            type="text"
            placeholder="Search by name, slug, or ID..."
            value={search}
            onChange={(e) => {
              const val = e.target.value;
              setSearch(val);
              updateUrlParams(val, statusFilter, planFilter, typeFilter);
              setPage(0);
            }}
            className="w-full pl-10 pr-4 py-2 text-sm font-medium rounded-xl bg-white border border-slate-200 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#4F46E5] focus:ring-1 focus:ring-[#4F46E5] transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          {/* Workspace Type Filter */}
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
            className="px-3.5 py-2 text-xs font-bold rounded-xl bg-white border border-slate-200 text-slate-800 focus:outline-none focus:border-[#4F46E5] transition cursor-pointer"
          >
            <option value="all">All Workspace Types</option>
            <option value="organization">🏢 Organizations (Teams)</option>
            <option value="personal">👤 Personal Workspaces</option>
          </select>

          {/* Status Filter */}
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
            className="px-3.5 py-2 text-xs font-bold rounded-xl bg-white border border-slate-200 text-slate-800 focus:outline-none focus:border-[#4F46E5] transition cursor-pointer"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="suspended">Suspended Only</option>
            <option value="archived">Archived Only</option>
          </select>

          {/* Plan Filter */}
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
            className="px-3.5 py-2 text-xs font-bold rounded-xl bg-white border border-slate-200 text-slate-800 focus:outline-none focus:border-[#4F46E5] transition cursor-pointer"
          >
            <option value="all">All Plans</option>
            <option value="free">FREE</option>
            <option value="pro">PRO</option>
            <option value="team">TEAM</option>
            <option value="enterprise">ENTERPRISE</option>
          </select>
        </div>
      </div>

      {/* ── 4. Organizations Data Table ─────────────────────── */}
      <div className="admin-card overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead className="bg-slate-100/70 border-b border-slate-200 text-slate-700 uppercase text-xs tracking-wider font-extrabold">
              <tr>
                <th className="py-4 px-5">Workspace / Identity</th>
                <th className="py-4 px-4">Workspace Type</th>
                <th className="py-4 px-4">Owner</th>
                <th className="py-4 px-4">Status</th>
                <th className="py-4 px-4">Plan</th>
                <th className="py-4 px-4">Members</th>
                <th className="py-4 px-4">Created Date</th>
                <th className="py-4 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-slate-600">
                    <RefreshCw size={26} className="animate-spin mx-auto mb-3 text-[#4F46E5]" />
                    <span className="font-bold text-sm text-slate-800">Loading organizations directory...</span>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-[#DC2626]">
                    <AlertTriangle size={28} className="mx-auto mb-2 text-[#DC2626]" />
                    <p className="font-bold text-sm text-[#DC2626]">Failed to load organizations</p>
                    <p className="text-xs text-slate-600 mt-1">{error instanceof Error ? error.message : 'Unknown error'}</p>
                  </td>
                </tr>
              ) : orgs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-slate-600">
                    <Building size={34} className="mx-auto mb-3 text-slate-400" />
                    <p className="font-bold text-base text-slate-900">No organizations found</p>
                    <p className="text-xs text-slate-500 mt-1">Try adjusting your search query or filter selection.</p>
                  </td>
                </tr>
              ) : (
                orgs.map((org) => {
                  const planUpper = (org.plan || 'FREE').toUpperCase();
                  const isEnterprise = planUpper === 'ENTERPRISE';
                  const isPro = planUpper === 'PRO';
                  const isTeam = planUpper === 'TEAM';
                  const initial = (org.name?.[0] || 'O').toUpperCase();
                  const isPersonal = org.is_personal || org.workspace_type === 'PERSONAL' || org.slug?.startsWith('personal_');

                  return (
                    <tr
                      key={org.id}
                      onClick={() => router.push(`/admin/organizations/${org.id}`)}
                      className="hover:bg-slate-50/80 transition-colors group cursor-pointer"
                    >
                      {/* Organization Column */}
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3.5">
                          <div
                            className={`size-10 rounded-xl flex items-center justify-center font-black text-sm shrink-0 shadow-2xs border ${
                              isPersonal
                                ? 'bg-[#EFF6FF] text-[#0284C7] border-[#BAE6FD]'
                                : isEnterprise
                                ? 'bg-[#FAF5FF] text-[#7E22CE] border-[#E9D5FF]'
                                : isPro
                                ? 'bg-[#EEF2FF] text-[#4F46E5] border-[#C7D2FE]'
                                : isTeam
                                ? 'bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]'
                                : 'bg-[#EEF2FF] text-[#4F46E5] border-[#C7D2FE]'
                            }`}
                          >
                            {initial}
                          </div>
                          <div className="min-w-0">
                            <div className="font-extrabold text-base text-slate-900 group-hover:text-[#4F46E5] transition flex items-center gap-1.5">
                              <span className="truncate max-w-[260px]">{org.name}</span>
                              <ExternalLink size={13} className="text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                            </div>
                            <div className="text-xs text-slate-600 font-mono font-medium truncate max-w-[260px] mt-0.5">
                              {org.slug || org.id}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Workspace Type Column */}
                      <td className="py-4 px-4">
                        {isPersonal ? (
                          <span className="admin-badge-personal">
                            <span className="size-1.5 rounded-full bg-[#0284C7]" />
                            Personal
                          </span>
                        ) : (
                          <span className="admin-badge-org">
                            <span className="size-1.5 rounded-full bg-[#4F46E5]" />
                            Organization
                          </span>
                        )}
                      </td>

                      {/* Owner Column */}
                      <td className="py-4 px-4">
                        {org.owner ? (
                          <div className="min-w-0 max-w-[220px]">
                            <div className="font-bold text-sm text-slate-900 truncate">
                              {org.owner.full_name}
                            </div>
                            {org.owner.email && (
                              <div className="text-xs text-slate-700 truncate font-mono font-semibold mt-0.5">
                                {org.owner.email}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400 text-sm font-medium">—</span>
                        )}
                      </td>

                      {/* Status Column */}
                      <td className="py-4 px-4">
                        {org.is_archived || org.status === 'ARCHIVED' ? (
                          <span className="admin-badge-archived">
                            <Archive size={12} className="text-white" />
                            Archived
                          </span>
                        ) : org.is_active ? (
                          <span className="admin-badge-active">
                            <span className="size-2 rounded-full bg-white animate-pulse" />
                            Active
                          </span>
                        ) : (
                          <span className="admin-badge-suspended">
                            <span className="size-2 rounded-full bg-white" />
                            Suspended
                          </span>
                        )}
                      </td>

                      {/* Plan Column */}
                      <td className="py-4 px-4">
                        {isEnterprise ? (
                          <span className="admin-badge-plan-enterprise">
                            <Sparkles size={12} className="text-[#7E22CE]" />
                            ENTERPRISE
                          </span>
                        ) : isPro ? (
                          <span className="admin-badge-plan-pro">
                            <CreditCard size={12} className="text-[#4F46E5]" />
                            PRO
                          </span>
                        ) : isTeam ? (
                          <span className="admin-badge-plan-team">
                            <Layers size={12} className="text-[#059669]" />
                            TEAM
                          </span>
                        ) : (
                          <span className="admin-badge-plan-free">
                            <CreditCard size={12} className="text-slate-600" />
                            FREE
                          </span>
                        )}
                      </td>

                      {/* Members Column */}
                      <td className="py-4 px-4">
                        <span className="inline-flex items-center gap-1.5 text-base font-bold font-mono text-slate-900">
                          <Users size={15} className="text-[#4F46E5] shrink-0" />
                          {org.members_count ?? 0}
                        </span>
                      </td>

                      {/* Created Date Column */}
                      <td className="py-4 px-4 text-xs font-semibold font-mono text-slate-700 whitespace-nowrap">
                        {org.created_at
                          ? new Date(org.created_at).toLocaleDateString(undefined, {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                            })
                          : '—'}
                      </td>

                      {/* Actions Column */}
                      <td className="py-4 px-5 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-2 justify-end">
                          <Link
                            href={`/admin/organizations/${org.id}`}
                            className="px-3.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 font-bold transition shadow-2xs cursor-pointer"
                          >
                            Details
                          </Link>

                          {!org.is_archived && (
                            org.is_active ? (
                              <button
                                onClick={() => setConfirmDialog({ open: true, org, action: 'suspend' })}
                                className="admin-btn-danger-outline"
                                title="Suspend organization tenant"
                              >
                                Suspend
                              </button>
                            ) : (
                              <button
                                onClick={() => setConfirmDialog({ open: true, org, action: 'activate' })}
                                className="admin-btn-success-solid"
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

        {/* ── 5. Pagination Bar ───────────────────────────────── */}
        {total > limit && (
          <div className="flex flex-col sm:flex-row items-center justify-between px-6 py-4 border-t border-slate-200 bg-slate-50 text-xs text-slate-700 gap-3">
            <div>
              Showing <span className="font-black text-slate-900 font-mono">{page * limit + 1}</span> to{' '}
              <span className="font-black text-slate-900 font-mono">{Math.min((page + 1) * limit, total)}</span> of{' '}
              <span className="font-black text-slate-900 font-mono">{total}</span> organizations
            </div>
            <div className="flex items-center gap-2">
              <button
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white disabled:opacity-40 hover:bg-slate-100 text-slate-800 transition flex items-center gap-1 font-bold cursor-pointer disabled:cursor-not-allowed shadow-2xs"
              >
                <ChevronLeft size={14} /> Previous
              </button>
              <span className="text-xs font-mono font-bold px-2 text-slate-900">
                Page {page + 1} of {totalPages}
              </span>
              <button
                disabled={page + 1 >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white disabled:opacity-40 hover:bg-slate-100 text-slate-800 transition flex items-center gap-1 font-bold cursor-pointer disabled:cursor-not-allowed shadow-2xs"
              >
                Next <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── 6. Confirmation Modal ────────────────────────────── */}
      <ConfirmDialog
        open={confirmDialog.open}
        title={confirmDialog.action === 'suspend' ? 'Suspend Organization' : 'Reactivate Organization'}
        message={
          confirmDialog.action === 'suspend'
            ? `Are you sure you want to suspend tenant "${confirmDialog.org?.name}"? All members of this organization will immediately lose access to scanner and reporting capabilities.`
            : `Reactivate tenant access for "${confirmDialog.org?.name}"? All members will regain normal entitlement execution access.`
        }
        confirmLabel={confirmDialog.action === 'suspend' ? 'Suspend Tenant' : 'Reactivate Tenant'}
        danger={confirmDialog.action === 'suspend'}
        onConfirm={handleExecuteAction}
        onCancel={() => setConfirmDialog({ open: false })}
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
