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
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Operation failed.';
      showError(msg);
    }
  };

  const orgs = orgsData?.items ?? [];
  const total = orgsData?.total ?? 0;
  const totalPages = Math.ceil(total / limit) || 1;

  const activeOrgs = orgs.filter((o) => o.is_active).length;
  const suspendedOrgs = orgs.filter((o) => !o.is_active).length;
  const enterpriseOrgs = orgs.filter((o) => o.plan?.toUpperCase() === 'ENTERPRISE').length;

  return (
    <div className="space-y-6 p-6 max-w-7xl mx-auto pb-16">
      {/* ── 1. Header ────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/80 pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-text-primary">
              Platform Organizations Governance
            </h1>
            <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-surface-2 text-text-secondary border border-border shadow-sm">
              {total} Tenant Organizations
            </span>
            <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
              Tenant Realm
            </span>
          </div>
          <p className="text-sm text-text-muted mt-1.5">
            Tenant lifecycle administration, subscription tier provisioning, and tenant status enforcement across Pentoolkit.
          </p>
        </div>

        <button
          onClick={() => refetch()}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border border-border bg-card hover:bg-surface-2 hover:border-border-strong transition-all text-text-primary shadow-sm active:scale-95 self-start sm:self-auto"
        >
          <RefreshCw size={13} className={isLoading ? 'animate-spin text-primary' : 'text-text-muted'} />
          <span>Refresh Organizations</span>
        </button>
      </div>

      {/* ── 2. Quick KPI Chips ──────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl border border-border bg-card shadow-sm flex items-center justify-between">
          <div>
            <div className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">Total Tenants</div>
            <div className="text-xl font-bold font-mono text-text-primary mt-0.5">{total}</div>
          </div>
          <div className="size-8 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center">
            <Building size={16} />
          </div>
        </div>

        <div className="p-3.5 rounded-xl border border-border bg-card shadow-sm flex items-center justify-between">
          <div>
            <div className="text-[11px] font-semibold text-emerald-400 uppercase tracking-wider">Active Status</div>
            <div className="text-xl font-bold font-mono text-emerald-400 mt-0.5">{activeOrgs}</div>
          </div>
          <div className="size-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
            <CheckCircle2 size={16} />
          </div>
        </div>

        <div className="p-3.5 rounded-xl border border-border bg-card shadow-sm flex items-center justify-between">
          <div>
            <div className="text-[11px] font-semibold text-rose-400 uppercase tracking-wider">Suspended</div>
            <div className="text-xl font-bold font-mono text-rose-400 mt-0.5">{suspendedOrgs}</div>
          </div>
          <div className="size-8 rounded-lg bg-rose-500/10 text-rose-400 flex items-center justify-center">
            <XCircle size={16} />
          </div>
        </div>

        <div className="p-3.5 rounded-xl border border-border bg-card shadow-sm flex items-center justify-between">
          <div>
            <div className="text-[11px] font-semibold text-purple-400 uppercase tracking-wider">Enterprise Tiers</div>
            <div className="text-xl font-bold font-mono text-purple-400 mt-0.5">{enterpriseOrgs}</div>
          </div>
          <div className="size-8 rounded-lg bg-purple-500/10 text-purple-400 flex items-center justify-center">
            <Sparkles size={16} />
          </div>
        </div>
      </div>

      {/* ── 3. Filters & Search Bar ─────────────────────────── */}
      <div className="p-4 rounded-xl border border-border bg-card shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-88">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            id="admin-orgs-search"
            name="search"
            type="text"
            placeholder="Search by organization name or slug..."
            value={search}
            onChange={(e) => {
              const val = e.target.value;
              setSearch(val);
              setPage(0);
              updateUrlParams(val, statusFilter);
            }}
            className="w-full pl-10 pr-4 py-2 text-xs bg-surface-1 border border-border/80 rounded-lg text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          <select
            id="admin-orgs-status"
            name="status"
            value={statusFilter}
            onChange={(e) => {
              const val = e.target.value;
              setStatusFilter(val);
              setPage(0);
              updateUrlParams(search, val);
            }}
            aria-label="Filter by tenant status"
            className="px-3 py-2 text-xs bg-surface-1 border border-border/80 rounded-lg text-text-secondary focus:outline-none focus:border-primary transition font-medium"
          >
            <option value="all">All Tenant Statuses</option>
            <option value="active">Active Only</option>
            <option value="suspended">Suspended Only</option>
          </select>
        </div>
      </div>

      {/* ── 4. Enhanced Organization Table ──────────────────── */}
      <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-1/90 border-b border-border text-text-secondary uppercase text-[10px] tracking-wider font-bold">
              <tr>
                <th className="py-3.5 px-5">Organization</th>
                <th className="py-3.5 px-4">Tenant Status</th>
                <th className="py-3.5 px-4">Subscription Tier</th>
                <th className="py-3.5 px-4">Members</th>
                <th className="py-3.5 px-4">Provisioned Date</th>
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
                    Failed to load organizations: {(error as any)?.message}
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
