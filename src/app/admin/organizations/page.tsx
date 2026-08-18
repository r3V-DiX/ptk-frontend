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
    if (raw === 'suspended' || raw === 'active') return raw;
    return 'all';
  };

  const [search, setSearch] = useState(searchParams?.get('search') || '');
  const [statusFilter, setStatusFilter] = useState<string>(getInitialStatus());
  const [page, setPage] = useState(0);
  const limit = 20;

  const updateUrlParams = (newSearch: string, newStatus: string) => {
    const params = new URLSearchParams();
    if (newSearch.trim()) params.set('search', newSearch.trim());
    if (newStatus !== 'all') params.set('status', newStatus);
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

  const activeOrgs = orgs.filter((o) => o.is_active).length;
  const suspendedOrgs = orgs.filter((o) => !o.is_active).length;
  const enterpriseOrgs = orgs.filter((o) => o.plan?.toUpperCase() === 'ENTERPRISE').length;

  return (
    <div className="flex flex-col gap-6 w-full pb-16">
      {/* ── 1. Organizations Header ─────────────────────────── */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="size-8 rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] flex items-center justify-center text-[var(--accent-primary)] shadow-2xs">
              <Building size={18} strokeWidth={2.2} />
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[var(--text-primary)] m-0">
              Platform Organizations Matrix
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider rounded-md bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)] shadow-2xs">
              Tenancy Realm
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              {total} Total Tenants
            </span>
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-1.5 m-0 leading-relaxed max-w-2xl">
            Multi-tenant organization lifecycle management, seat entitlements, tier assignment, and administrative tenant isolation controls.
          </p>
        </div>

        <button
          type="button"
          onClick={() => refetch()}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] transition-all text-[var(--text-primary)] shadow-2xs cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw size={13} strokeWidth={2.2} className={isLoading ? 'animate-spin text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'} />
          <span>Refresh Organizations</span>
        </button>
      </div>

      {/* ── 2. Quick KPI Strip (Divided 4-Cell) ─────────────── */}
      <section aria-labelledby="orgs-kpi-title" className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
        <h2 id="orgs-kpi-title" className="sr-only">Organization Metrics</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)]">
          <div className="p-5 flex flex-col justify-between hover:bg-[var(--bg-elevated)]/40 transition-colors">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Total Tenants</span>
            <div className="mt-3 font-mono text-3xl font-black text-[var(--text-primary)]">
              <CountUp target={total} />
            </div>
            <span className="mt-1 text-[10px] text-[var(--text-muted)]">Registered organizations</span>
          </div>

          <div className="p-5 flex flex-col justify-between hover:bg-[var(--bg-elevated)]/40 transition-colors">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">Active Status</span>
            <div className="mt-3 font-mono text-3xl font-black text-emerald-400">
              <CountUp target={activeOrgs} />
            </div>
            <span className="mt-1 text-[10px] text-[var(--text-muted)]">Operational tenants</span>
          </div>

          <div className="p-5 flex flex-col justify-between hover:bg-[var(--bg-elevated)]/40 transition-colors">
            <span className="text-[11px] font-bold uppercase tracking-wider text-rose-400">Suspended</span>
            <div className="mt-3 font-mono text-3xl font-black text-rose-400">
              <CountUp target={suspendedOrgs} />
            </div>
            <span className="mt-1 text-[10px] text-[var(--text-muted)]">Isolated accounts</span>
          </div>

          <div className="p-5 flex flex-col justify-between hover:bg-[var(--bg-elevated)]/40 transition-colors">
            <span className="text-[11px] font-bold uppercase tracking-wider text-purple-400">Enterprise Tiers</span>
            <div className="mt-3 font-mono text-3xl font-black text-purple-400">
              <CountUp target={enterpriseOrgs} />
            </div>
            <span className="mt-1 text-[10px] text-[var(--text-muted)]">Dedicated SLAs</span>
          </div>
        </div>
      </section>

      {/* ── 3. Filters & Search Bar ─────────────────────────── */}
      <div className="p-4 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-88">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            id="admin-orgs-search"
            name="search"
            type="text"
            placeholder="Search by organization name or slug..."
            value={search}
            onChange={(e) => {
              const val = e.target.value;
              setSearch(val);
              updateUrlParams(val, statusFilter);
              setPage(0);
            }}
            className="w-full pl-10 pr-4 py-2 text-xs rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
          />
        </div>

        <div className="flex items-center gap-2.5 w-full md:w-auto">
          <select
            id="admin-orgs-status-filter"
            name="statusFilter"
            value={statusFilter}
            onChange={(e) => {
              const val = e.target.value;
              setStatusFilter(val);
              updateUrlParams(search, val);
              setPage(0);
            }}
            aria-label="Filter by organization status"
            className="px-3 py-2 text-xs rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)] focus:outline-none focus:border-[var(--accent-primary)] transition font-bold"
          >
            <option value="all">All Organization Statuses</option>
            <option value="active">Active Only</option>
            <option value="suspended">Suspended Only</option>
          </select>
        </div>
      </div>

      {/* ── 4. Organizations Data Table ─────────────────────── */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-[var(--bg-elevated)]/50 border-b border-[var(--border-subtle)] text-[var(--text-muted)] uppercase text-[10px] tracking-wider font-bold">
              <tr>
                <th className="py-3.5 px-5">Organization & Identity</th>
                <th className="py-3.5 px-4">Tenancy Status</th>
                <th className="py-3.5 px-4">Subscription Plan</th>
                <th className="py-3.5 px-4">Members</th>
                <th className="py-3.5 px-4">Created Date</th>
                <th className="py-3.5 px-5 text-right">Governance Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-text-muted">
                    <RefreshCw size={24} className="animate-spin mx-auto mb-3 text-primary" />
                    <span className="font-medium text-xs">Loading organizations directory...</span>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-rose-400">
                    <AlertTriangle size={24} className="mx-auto mb-2 text-rose-400" />
                    Failed to load organizations: {error instanceof Error ? error.message : 'Unknown error'}
                  </td>
                </tr>
              ) : orgs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-text-muted">
                    <Building size={28} className="mx-auto mb-2 text-text-muted/60" />
                    <p className="font-semibold text-xs text-text-primary">No organizations found</p>
                    <p className="text-[11px] text-text-muted mt-0.5">Try adjusting your search criteria.</p>
                  </td>
                </tr>
              ) : (
                orgs.map((org) => {
                  const isEnterprise = org.plan?.toUpperCase() === 'ENTERPRISE';
                  const isPro = org.plan?.toUpperCase() === 'PRO';
                  const initial = (org.name?.[0] || 'O').toUpperCase();

                  return (
                    <tr key={org.id} className="hover:bg-surface-1/60 transition-colors group">
                      {/* Organization Column */}
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3.5">
                          <div
                            className={`size-9 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 shadow-sm border ${
                              isEnterprise
                                ? 'bg-gradient-to-br from-purple-600 to-indigo-600 text-white border-purple-400/40 ring-2 ring-purple-500/20'
                                : 'bg-surface-2 text-text-primary border-border/80'
                            }`}
                          >
                            {initial}
                          </div>
                          <div className="min-w-0">
                            <Link
                              href={`/admin/organizations/${org.id}`}
                              className="font-semibold text-text-primary hover:text-primary transition flex items-center gap-1 group-hover:underline"
                            >
                              <span className="truncate max-w-[220px]">{org.name}</span>
                              <ExternalLink size={10} className="text-text-muted" />
                            </Link>
                            <div className="text-[11px] text-text-muted font-mono truncate max-w-[240px]">
                              {org.slug || org.id}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Status Column */}
                      <td className="py-3.5 px-4">
                        {org.is_active ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 uppercase tracking-wide">
                            <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/25 uppercase tracking-wide">
                            <span className="size-1.5 rounded-full bg-rose-400" />
                            Suspended
                          </span>
                        )}
                      </td>

                      {/* Plan Column */}
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider border shadow-sm ${
                            isEnterprise
                              ? 'bg-purple-500/15 text-purple-300 border-purple-500/30'
                              : isPro
                              ? 'bg-blue-500/15 text-blue-300 border-blue-500/30'
                              : 'bg-surface-2 text-text-muted border-border'
                          }`}
                        >
                          <CreditCard size={12} className={isEnterprise ? 'text-purple-400' : isPro ? 'text-blue-400' : 'text-text-muted'} />
                          {org.plan || 'FREE'}
                        </span>
                      </td>

                      {/* Members Column */}
                      <td className="py-3.5 px-4 text-text-secondary font-mono text-[11px]">
                        <span className="inline-flex items-center gap-1">
                          <Users size={12} className="text-text-muted" />
                          {org.members_count ?? 1} members
                        </span>
                      </td>

                      {/* Provisioned Date Column */}
                      <td className="py-3.5 px-4 text-text-muted text-[11px] font-mono">
                        {new Date(org.created_at).toLocaleDateString(undefined, {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </td>

                      {/* Actions Column */}
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-2 justify-end">
                          <Link
                            href={`/admin/organizations/${org.id}`}
                            className="px-2.5 py-1 text-xs rounded-md bg-surface-2 hover:bg-surface-3 text-text-secondary border border-border font-medium transition shadow-sm"
                          >
                            Details
                          </Link>

                          {org.is_active ? (
                            <button
                              onClick={() => setConfirmDialog({ open: true, org, action: 'suspend' })}
                              className="px-2.5 py-1 text-xs rounded-md bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 font-semibold transition shadow-sm active:scale-95"
                              title="Suspend organization tenant"
                            >
                              Suspend
                            </button>
                          ) : (
                            <button
                              onClick={() => setConfirmDialog({ open: true, org, action: 'activate' })}
                              className="px-2.5 py-1 text-xs rounded-md bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 font-semibold transition shadow-sm active:scale-95"
                              title="Reactivate organization tenant"
                            >
                              Reactivate
                            </button>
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
          <div className="flex flex-col sm:flex-row items-center justify-between px-5 py-3.5 border-t border-border bg-surface-1/80 text-xs text-text-muted gap-3">
            <div>
              Showing <span className="font-semibold text-text-primary font-mono">{page * limit + 1}</span> to{' '}
              <span className="font-semibold text-text-primary font-mono">{Math.min((page + 1) * limit, total)}</span> of{' '}
              <span className="font-semibold text-text-primary font-mono">{total}</span> organizations
            </div>
            <div className="flex items-center gap-2">
              <button
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="px-2.5 py-1.5 rounded-md border border-border bg-card disabled:opacity-40 hover:bg-surface-2 transition flex items-center gap-1 font-medium"
              >
                <ChevronLeft size={14} /> Previous
              </button>
              <span className="text-[11px] font-mono px-2">
                Page {page + 1} of {totalPages}
              </span>
              <button
                disabled={page + 1 >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-2.5 py-1.5 rounded-md border border-border bg-card disabled:opacity-40 hover:bg-surface-2 transition flex items-center gap-1 font-medium"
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
