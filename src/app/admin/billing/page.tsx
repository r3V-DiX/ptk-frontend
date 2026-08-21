// Path: src/app/admin/billing/page.tsx
// Platform Admin Billing & Subscription Revenue Management (FE-V2-PLATFORM-ADMIN-BILLING)

'use client';

import React, { useState } from 'react';
import {
  Receipt,
  MagnifyingGlass,
  ArrowClockwise,
  CreditCard,
  CurrencyInr,
  TrendUp,
  Buildings,
  User,
  ShieldCheck,
  DownloadSimple,
  CaretLeft,
  CaretRight,
  Eye,
  CheckCircle,
  WarningCircle,
  XCircle,
  SpinnerGap,
  X,
  Copy,
  Clock,
  Sparkle,
  Crown,
} from '@phosphor-icons/react';
import {
  usePlatformBillingMetrics,
  usePlatformBillingTransactions,
  usePlatformBillingLogs,
} from '@/features/platform-admin/hooks/use-platform-admin';
import type {
  PlatformBillingTransaction,
  PlatformBillingLog,
} from '@/features/platform-admin/types';
import { useToast } from '@/contexts/toast-context';
import { ptkClient } from '@/lib/api/client';

export default function AdminBillingPage() {
  const { success: toastSuccess, error: toastError } = useToast();

  const [activeTab, setActiveTab] = useState<'transactions' | 'logs'>('transactions');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(0);
  const limit = 25;

  const [selectedTransaction, setSelectedTransaction] = useState<PlatformBillingTransaction | null>(null);
  const [selectedLog, setSelectedLog] = useState<PlatformBillingLog | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  // Queries
  const {
    data: metrics,
    isLoading: loadingMetrics,
    refetch: refetchMetrics,
  } = usePlatformBillingMetrics();

  const {
    data: transactionData,
    isLoading: loadingTransactions,
    refetch: refetchTransactions,
  } = usePlatformBillingTransactions({
    search: search.trim() || undefined,
    status: statusFilter !== 'ALL' ? statusFilter : undefined,
    limit,
    offset: page * limit,
  });

  const {
    data: logsData,
    isLoading: loadingLogs,
    refetch: refetchLogs,
  } = usePlatformBillingLogs({
    search: search.trim() || undefined,
    limit,
    offset: page * limit,
  });

  const handleRefresh = () => {
    refetchMetrics();
    if (activeTab === 'transactions') {
      refetchTransactions();
    } else {
      refetchLogs();
    }
  };

  const handleDownloadPdf = async (paymentId: string) => {
    try {
      setDownloadingId(paymentId);
      const response = await ptkClient.get(`/api/v2/billing/invoices/${paymentId}/pdf`, {
        responseType: 'blob',
      });
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `INV-2026-${paymentId.slice(-6).toUpperCase()}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      toastSuccess('Official PDF Tax Invoice downloaded.');
    } catch {
      toastError('Unable to generate invoice PDF.');
    } finally {
      setDownloadingId(null);
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toastSuccess(`Copied ${label} to clipboard.`);
  };

  const totalPages = Math.ceil(
    (activeTab === 'transactions' ? transactionData?.total ?? 0 : logsData?.total ?? 0) / limit
  );

  return (
    <div className="w-full min-w-0 space-y-6">
      {/* ── Page Header ──────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--border-default)]">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="w-9 h-9 rounded-xl bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)] flex items-center justify-center">
              <Receipt size={22} weight="bold" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] m-0">
              Platform Billing & Revenue
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] m-0">
            Global revenue telemetry, checkout audit trails, and payment logs across all tenants.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleRefresh}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-xs font-semibold transition-colors cursor-pointer shadow-xs"
          >
            <ArrowClockwise
              size={14}
              className={loadingMetrics || loadingTransactions || loadingLogs ? 'animate-spin text-[var(--accent-primary)]' : ''}
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* ── Telemetry Metrics Grid ───────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Volume */}
        <div className="p-5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Total Volume
            </span>
            <div className="text-2xl font-extrabold text-[var(--text-primary)] font-mono">
              ₹{(metrics?.total_volume_inr ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </div>
            <span className="text-[11px] text-[var(--text-secondary)] block">
              Captured transaction volume
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 flex items-center justify-center shrink-0">
            <CurrencyInr size={22} weight="bold" />
          </div>
        </div>

        {/* Estimated MRR */}
        <div className="p-5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Estimated MRR
            </span>
            <div className="text-2xl font-extrabold text-[var(--accent-primary)] font-mono">
              ₹{(metrics?.estimated_mrr_inr ?? 0).toLocaleString('en-IN')}
            </div>
            <span className="text-[11px] text-[var(--text-secondary)] block">
              Recurring subscription run-rate
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)] flex items-center justify-center shrink-0">
            <TrendUp size={22} weight="bold" />
          </div>
        </div>

        {/* Total Transactions */}
        <div className="p-5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Total Payments
            </span>
            <div className="text-2xl font-extrabold text-[var(--text-primary)] font-mono">
              {metrics?.total_transactions ?? 0}
            </div>
            <span className="text-[11px] text-[var(--text-secondary)] block">
              Processed Gateway checkouts
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-500 border border-blue-500/20 flex items-center justify-center shrink-0">
            <CreditCard size={22} weight="bold" />
          </div>
        </div>

        {/* Active Paid Tenants */}
        <div className="p-5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Paid Subscriptions
            </span>
            <div className="text-2xl font-extrabold text-[var(--text-primary)] font-mono">
              {metrics?.active_paying_organizations ?? 0}
            </div>
            <span className="text-[11px] text-[var(--text-secondary)] block">
              {metrics?.pro_tier_subscribers ?? 0} Pro · {metrics?.enterprise_tier_subscribers ?? 0} Enterprise
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 border border-amber-500/20 flex items-center justify-center shrink-0">
            <Crown size={22} weight="bold" />
          </div>
        </div>
      </div>

      {/* ── Tabs & Filter Controls ───────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] w-fit">
          <button
            type="button"
            onClick={() => {
              setActiveTab('transactions');
              setPage(0);
            }}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'transactions'
                ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <CreditCard size={15} />
            <span>Payments & Invoices</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-[var(--bg-elevated)] text-[var(--text-muted)] font-mono">
              {transactionData?.total ?? 0}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('logs');
              setPage(0);
            }}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'logs'
                ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Receipt size={15} />
            <span>Billing Audit Stream</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-[var(--bg-elevated)] text-[var(--text-muted)] font-mono">
              {logsData?.total ?? 0}
            </span>
          </button>
        </div>

        {/* Search & Status Filter */}
        <div className="flex items-center gap-2.5 flex-1 max-w-md">
          <div className="relative flex-1">
            <MagnifyingGlass size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              placeholder={activeTab === 'transactions' ? 'Search payment ID, email, org...' : 'Search billing audit logs...'}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              className="w-full pl-9 pr-3.5 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X size={13} />
              </button>
            )}
          </div>

          {activeTab === 'transactions' && (
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(0);
              }}
              aria-label="Filter transactions by payment status"
              className="px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)] cursor-pointer"
            >
              <option value="ALL">All Statuses</option>
              <option value="captured">Captured</option>
              <option value="failed">Failed</option>
              <option value="refunded">Refunded</option>
            </select>
          )}
        </div>
      </div>

      {/* ── Tab Content: Transactions Table ─────────────────────────────────── */}
      {activeTab === 'transactions' && (
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
          {loadingTransactions ? (
            <div className="p-16 flex flex-col items-center justify-center gap-3 text-[var(--text-muted)]">
              <SpinnerGap size={28} className="animate-spin text-[var(--accent-primary)]" />
              <span className="text-xs">Loading billing transactions...</span>
            </div>
          ) : (transactionData?.items ?? []).length === 0 ? (
            <div className="p-16 text-center">
              <CreditCard size={40} className="mx-auto text-[var(--text-muted)] opacity-50 mb-3" />
              <h3 className="text-sm font-semibold text-[var(--text-primary)] m-0">No Transactions Found</h3>
              <p className="text-xs text-[var(--text-muted)] mt-1 mb-0">
                {search ? 'Try adjusting your search query or status filter.' : 'When users purchase subscriptions, transactions will appear here.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead className="bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                  <tr>
                    <th className="px-5 py-3.5">Date (UTC)</th>
                    <th className="px-5 py-3.5">Customer & Account</th>
                    <th className="px-5 py-3.5">Workspace / Scope</th>
                    <th className="px-5 py-3.5">Plan Tier</th>
                    <th className="px-5 py-3.5">Amount</th>
                    <th className="px-5 py-3.5">Payment ID</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {transactionData?.items.map((tx) => (
                    <tr key={tx.id} className="hover:bg-[var(--bg-elevated)]/50 transition-colors">
                      <td className="px-5 py-3.5 font-mono text-xs text-[var(--text-secondary)] whitespace-nowrap">
                        {tx.created_at ? new Date(tx.created_at).toLocaleString() : '—'}
                      </td>

                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-[var(--accent-subtle)] text-[var(--accent-primary)] flex items-center justify-center text-[10px] font-bold shrink-0">
                            {tx.user_email?.[0]?.toUpperCase() || 'U'}
                          </div>
                          <div className="min-w-0">
                            <span className="font-semibold text-[var(--text-primary)] block truncate text-xs">
                              {tx.user_email}
                            </span>
                            <span className="text-[11px] text-[var(--text-muted)] block truncate">
                              {tx.user_name}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)] truncate">
                          {tx.org_id && !tx.org_id.startsWith('org_personal_') ? (
                            <Buildings size={14} className="text-[var(--accent-primary)] shrink-0" />
                          ) : (
                            <User size={14} className="text-[var(--text-muted)] shrink-0" />
                          )}
                          <span className="truncate">{tx.org_name}</span>
                        </div>
                      </td>

                      <td className="px-5 py-3.5">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold uppercase font-mono bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)]">
                          {tx.plan_id.includes('pro') ? (
                            <Sparkle size={11} className="text-amber-400" weight="fill" />
                          ) : tx.plan_id.includes('enterprise') ? (
                            <Crown size={11} className="text-purple-400" weight="fill" />
                          ) : (
                            <ShieldCheck size={11} />
                          )}
                          <span>{tx.plan_id}</span>
                        </span>
                      </td>

                      <td className="px-5 py-3.5 font-mono font-bold text-[var(--text-primary)] whitespace-nowrap">
                        ₹{tx.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>

                      <td className="px-5 py-3.5 font-mono text-xs text-[var(--text-muted)] whitespace-nowrap">
                        {tx.payment_id}
                      </td>

                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${
                            tx.status === 'captured'
                              ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/30'
                              : tx.status === 'refunded'
                              ? 'bg-amber-500/10 text-amber-500 border border-amber-500/30'
                              : 'bg-rose-500/10 text-rose-500 border border-rose-500/30'
                          }`}
                        >
                          {tx.status === 'captured' ? (
                            <CheckCircle size={12} weight="fill" />
                          ) : (
                            <WarningCircle size={12} weight="fill" />
                          )}
                          <span className="capitalize">{tx.status}</span>
                        </span>
                      </td>

                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedTransaction(tx)}
                            className="p-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                            title="Inspect details"
                          >
                            <Eye size={14} />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDownloadPdf(tx.payment_id)}
                            disabled={downloadingId === tx.payment_id}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-primary)] text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
                            title="Download official PDF invoice"
                          >
                            {downloadingId === tx.payment_id ? (
                              <SpinnerGap size={13} className="animate-spin text-[var(--accent-primary)]" />
                            ) : (
                              <DownloadSimple size={13} className="text-[var(--accent-primary)]" />
                            )}
                            <span>PDF</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {(transactionData?.total ?? 0) > limit && (
            <div className="px-5 py-3 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 flex items-center justify-between text-xs">
              <span className="text-[var(--text-muted)]">
                Showing page <strong>{page + 1}</strong> of <strong>{totalPages || 1}</strong> ({transactionData?.total ?? 0} total)
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  disabled={page === 0}
                  className="px-2.5 py-1.5 rounded border border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
                >
                  <CaretLeft size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                  disabled={page >= totalPages - 1}
                  className="px-2.5 py-1.5 rounded border border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
                >
                  <CaretRight size={13} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Tab Content: Billing Audit Stream ─────────────────────────────────── */}
      {activeTab === 'logs' && (
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
          {loadingLogs ? (
            <div className="p-16 flex flex-col items-center justify-center gap-3 text-[var(--text-muted)]">
              <SpinnerGap size={28} className="animate-spin text-[var(--accent-primary)]" />
              <span className="text-xs">Loading billing audit stream...</span>
            </div>
          ) : (logsData?.items ?? []).length === 0 ? (
            <div className="p-16 text-center">
              <Receipt size={40} className="mx-auto text-[var(--text-muted)] opacity-50 mb-3" />
              <h3 className="text-sm font-semibold text-[var(--text-primary)] m-0">No Billing Logs Found</h3>
              <p className="text-xs text-[var(--text-muted)] mt-1 mb-0">
                Billing activations, upgrades, and cancellations will be recorded here in real-time.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead className="bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                  <tr>
                    <th className="px-5 py-3.5">Timestamp</th>
                    <th className="px-5 py-3.5">Action</th>
                    <th className="px-5 py-3.5">Actor / User</th>
                    <th className="px-5 py-3.5">Message / Details</th>
                    <th className="px-5 py-3.5">Target Org</th>
                    <th className="px-5 py-3.5 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {logsData?.items.map((log) => (
                    <tr key={log.id} className="hover:bg-[var(--bg-elevated)]/50 transition-colors">
                      <td className="px-5 py-3.5 font-mono text-xs text-[var(--text-secondary)] whitespace-nowrap">
                        {log.created_at ? new Date(log.created_at).toLocaleString() : '—'}
                      </td>

                      <td className="px-5 py-3.5">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-xs font-mono font-semibold bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)]">
                          {log.action}
                        </span>
                      </td>

                      <td className="px-5 py-3.5 text-xs font-medium text-[var(--text-primary)]">
                        {log.user_email || log.user_id || 'System'}
                      </td>

                      <td className="px-5 py-3.5 text-xs text-[var(--text-secondary)] max-w-md truncate">
                        {log.message}
                      </td>

                      <td className="px-5 py-3.5 font-mono text-xs text-[var(--text-muted)]">
                        {log.org_id || '—'}
                      </td>

                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedLog(log)}
                          className="p-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                          title="Inspect raw audit payload"
                        >
                          <Eye size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Logs Pagination */}
          {(logsData?.total ?? 0) > limit && (
            <div className="px-5 py-3 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 flex items-center justify-between text-xs">
              <span className="text-[var(--text-muted)]">
                Showing page <strong>{page + 1}</strong> of <strong>{totalPages || 1}</strong> ({logsData?.total ?? 0} total)
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  disabled={page === 0}
                  className="px-2.5 py-1.5 rounded border border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
                >
                  <CaretLeft size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                  disabled={page >= totalPages - 1}
                  className="px-2.5 py-1.5 rounded border border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
                >
                  <CaretRight size={13} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Modal: Transaction Detail Inspector ─────────────────────────────── */}
      {selectedTransaction && (
        <div
          className="fixed inset-0 z-[var(--z-gate,950)] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-fadeUp"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedTransaction(null);
          }}
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xl rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-2xl overflow-hidden text-left relative z-10">
            <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between bg-[var(--bg-elevated)]">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary)] flex items-center justify-center">
                  <CreditCard size={18} weight="bold" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">
                    Transaction: {selectedTransaction.payment_id}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] m-0 mt-0.5 font-mono">
                    Order ID: {selectedTransaction.order_id || 'N/A'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTransaction(null)}
                className="w-7 h-7 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors flex items-center justify-center cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs sm:text-sm">
              <div className="grid grid-cols-2 gap-3.5 p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)]">
                <div>
                  <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] block">Customer Email</span>
                  <strong className="text-[var(--text-primary)] text-xs block truncate">{selectedTransaction.user_email}</strong>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] block">Workspace</span>
                  <strong className="text-[var(--text-primary)] text-xs block truncate">{selectedTransaction.org_name}</strong>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] block">Plan Tier</span>
                  <strong className="text-[var(--accent-primary)] text-xs font-mono">{selectedTransaction.plan_id}</strong>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] block">Amount (INR)</span>
                  <strong className="text-emerald-500 text-xs font-mono font-bold">
                    ₹{selectedTransaction.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </strong>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Raw Gateway Record
                  </span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(JSON.stringify(selectedTransaction, null, 2), 'Transaction JSON')}
                    className="inline-flex items-center gap-1 text-[11px] text-[var(--accent-primary)] hover:underline cursor-pointer"
                  >
                    <Copy size={12} />
                    <span>Copy JSON</span>
                  </button>
                </div>
                <pre className="p-3.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-mono text-[11px] text-[var(--text-secondary)] overflow-x-auto max-h-48 leading-relaxed">
                  {JSON.stringify(selectedTransaction, null, 2)}
                </pre>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-between">
              <button
                type="button"
                onClick={() => setSelectedTransaction(null)}
                className="py-2 px-3.5 rounded-lg text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                Close
              </button>

              <button
                type="button"
                onClick={() => handleDownloadPdf(selectedTransaction.payment_id)}
                disabled={downloadingId === selectedTransaction.payment_id}
                className="py-2 px-4 rounded-lg text-xs font-bold text-white bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <DownloadSimple size={14} weight="bold" />
                <span>Download Tax Invoice PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal: Audit Log Payload Inspector ───────────────────────────────── */}
      {selectedLog && (
        <div
          className="fixed inset-0 z-[var(--z-gate,950)] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-fadeUp"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedLog(null);
          }}
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xl rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-2xl overflow-hidden text-left relative z-10">
            <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between bg-[var(--bg-elevated)]">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary)] flex items-center justify-center">
                  <Receipt size={18} weight="bold" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[var(--text-primary)] m-0 font-mono">
                    {selectedLog.action}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] m-0 mt-0.5">
                    Log Entry #{selectedLog.id}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="w-7 h-7 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors flex items-center justify-center cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs sm:text-sm">
              <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-1">
                <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] block">Summary</span>
                <p className="text-xs text-[var(--text-primary)] m-0 leading-relaxed font-medium">
                  {selectedLog.message}
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Audit Log Payload
                  </span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(JSON.stringify(selectedLog, null, 2), 'Audit Log JSON')}
                    className="inline-flex items-center gap-1 text-[11px] text-[var(--accent-primary)] hover:underline cursor-pointer"
                  >
                    <Copy size={12} />
                    <span>Copy JSON</span>
                  </button>
                </div>
                <pre className="p-3.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-mono text-[11px] text-[var(--text-secondary)] overflow-x-auto max-h-56 leading-relaxed">
                  {JSON.stringify(selectedLog, null, 2)}
                </pre>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-end">
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="py-2 px-4 rounded-lg text-xs font-semibold text-white bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] transition-colors cursor-pointer shadow-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
