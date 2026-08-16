// Path: src/app/admin/organizations/page.tsx
// Authoritative Pentoolkit V2 Platform Organizations Governance (FE-V2-PLATFORM-ADMIN-3)

'use client';

import React, { useState } from 'react';
import Link from 'next/link';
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
} from 'lucide-react';
import {
  usePlatformOrganizations,
  useUpdateOrganizationStatus,
  useUpdateOrganizationPlan,
} from '@/features/platform-admin/hooks/use-platform-admin';
import type { PlatformOrganization } from '@/features/platform-admin/types';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { useToast } from '@/contexts/toast-context';

export default function AdminOrganizationsPage() {
  const { success, error: showError, info: showInfo } = useToast();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [page, setPage] = useState(0);
  const limit = 20;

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

  return (
    <div className="space-y-6 p-6 max-w-7xl mx-auto">
      {/* ── Header ────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-text-primary">
              Platform Organizations Governance
            </h1>
            <span className="px-2.5 py-0.5 text-xs font-semibold rounded bg-surface-2 text-text-secondary border border-border">
              {total} Organizations
            </span>
          </div>
          <p className="text-sm text-text-muted mt-1">
            Tenant lifecycle administration, subscription tier provisioning, and tenant status enforcement.
          </p>
        </div>

        <button
          onClick={() => refetch()}
          className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md border border-border bg-card hover:bg-surface-2 transition text-text-secondary self-start sm:self-auto"
        >
          <RefreshCw size={13} className={isLoading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* ── Filters & Search ──────────────────────────────── */}
      <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            type="text"
            placeholder="Search by organization name or slug..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            className="w-full pl-9 pr-4 py-1.5 text-xs bg-card border border-border rounded-md text-text-primary focus:outline-none focus:border-primary"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(0);
            }}
            className="px-3 py-1.5 text-xs bg-card border border-border rounded-md text-text-secondary focus:outline-none focus:border-primary"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="suspended">Suspended Only</option>
          </select>
        </div>
      </div>

      {/* ── Table Container ───────────────────────────────── */}
      <div className="rounded-lg border border-border bg-card overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-1 border-b border-border text-text-secondary uppercase text-[10px] tracking-wider font-semibold">
              <tr>
                <th className="py-3 px-4">Organization</th>
                <th className="py-3 px-4">Tenant Status</th>
                <th className="py-3 px-4">Subscription Plan</th>
                <th className="py-3 px-4">Members</th>
                <th className="py-3 px-4">Created Date</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-text-muted">
                    <RefreshCw size={20} className="animate-spin mx-auto mb-2 text-primary" />
                    Loading organizations...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-rose-400">
                    Failed to load organizations: {(error as any)?.message}
                  </td>
                </tr>
              ) : orgs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-text-muted">
                    No organizations matching criteria found.
                  </td>
                </tr>
              ) : (
                orgs.map((org) => {
                  return (
                    <tr key={org.id} className="hover:bg-surface-1/50 transition-colors">
                      {/* Organization Info */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="size-8 rounded-lg bg-surface-2 flex items-center justify-center font-bold text-text-primary text-xs shrink-0">
                            {org.name[0]?.toUpperCase() || 'O'}
                          </div>
                          <div className="min-w-0">
                            <Link
                              href={`/admin/organizations/${org.id}`}
                              className="font-semibold text-text-primary hover:text-primary transition flex items-center gap-1"
                            >
                              <span>{org.name}</span>
                              <ExternalLink size={10} className="text-text-muted" />
                            </Link>
                            <div className="text-[11px] text-text-muted font-mono">{org.slug || org.id}</div>
                          </div>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4">
                        {org.is_active ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 uppercase tracking-wide">
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20 uppercase tracking-wide">
                            Suspended
                          </span>
                        )}
                      </td>

                      {/* Plan */}
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-semibold bg-surface-2 text-text-primary border border-border">
                          <CreditCard size={12} className="text-primary" />
                          {org.plan}
                        </span>
                      </td>

                      {/* Members */}
                      <td className="py-3 px-4 text-text-muted font-mono text-[11px]">
                        {org.members_count} members
                      </td>

                      {/* Created */}
                      <td className="py-3 px-4 text-text-muted text-[11px]">
                        {new Date(org.created_at).toLocaleDateString()}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5 justify-end">
                          <Link
                            href={`/admin/organizations/${org.id}`}
                            className="px-2.5 py-1 text-[11px] rounded bg-surface-2 hover:bg-surface-3 text-text-secondary font-medium transition"
                          >
                            Manage
                          </Link>

                          {org.is_active ? (
                            <button
                              onClick={() => setConfirmDialog({ open: true, org, action: 'suspend' })}
                              className="px-2 py-1 text-[11px] rounded bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 font-medium transition"
                            >
                              Suspend
                            </button>
                          ) : (
                            <button
                              onClick={() => setConfirmDialog({ open: true, org, action: 'activate' })}
                              className="px-2 py-1 text-[11px] rounded bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 font-medium transition"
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

        {/* ── Pagination ──────────────────────────────────── */}
        {total > limit && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-border bg-surface-1 text-xs text-text-muted">
            <div>
              Showing <span className="font-medium text-text-primary">{page * limit + 1}</span> to{' '}
              <span className="font-medium text-text-primary">{Math.min((page + 1) * limit, total)}</span> of{' '}
              <span className="font-medium text-text-primary">{total}</span> organizations
            </div>
            <div className="flex items-center gap-2">
              <button
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="p-1 rounded border border-border disabled:opacity-40 hover:bg-surface-2 transition"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="text-[11px]">
                Page {page + 1} of {totalPages}
              </span>
              <button
                disabled={page + 1 >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="p-1 rounded border border-border disabled:opacity-40 hover:bg-surface-2 transition"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Confirmation Dialog for Organization Actions ──── */}
      {confirmDialog.open && confirmDialog.org && (
        <ConfirmDialog
          open={confirmDialog.open}
          title={
            confirmDialog.action === 'suspend'
              ? `Suspend Organization: ${confirmDialog.org.name}`
              : `Reactivate Organization: ${confirmDialog.org.name}`
          }
          message={
            confirmDialog.action === 'suspend'
              ? 'Suspending this organization will immediately disable all active scans, scheduled jobs, and member access for this tenant.'
              : 'Reactivating this organization will restore access for all members.'
          }
          confirmLabel={confirmDialog.action === 'suspend' ? 'Suspend Organization' : 'Reactivate Organization'}
          danger={confirmDialog.action === 'suspend'}
          loading={updateStatusMutation.isPending}
          onConfirm={handleExecuteAction}
          onCancel={() => setConfirmDialog({ open: false })}
        />
      )}
    </div>
  );
}
