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
import { extractApiError } from '@/lib/utils/api-error';
import { formatOrgName } from '@/lib/utils/string';

export default function AdminBillingPage() {
  const { success: toastSuccess, error: toastError } = useToast();

  const [activeTab, setActiveTab] = useState<'transactions' | 'logs'>('transactions');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [logActionFilter, setLogActionFilter] = useState('ALL');
  const [logSortOrder, setLogSortOrder] = useState<'desc' | 'asc'>('desc');
  const [page, setPage] = useState(0);
  const limit = 25;

  const [selectedTransaction, setSelectedTransaction] = useState<PlatformBillingTransaction | null>(null);
  const [selectedLog, setSelectedLog] = useState<PlatformBillingLog | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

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
    action: logActionFilter !== 'ALL' ? logActionFilter : undefined,
    sort: logSortOrder,
    limit,
    offset: page * limit,
  });

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([
        refetchMetrics(),
        activeTab === 'transactions' ? refetchTransactions() : refetchLogs(),
      ]);
      toastSuccess('Revenue telemetry and audit stream synchronized.');
    } catch {
      toastError('Failed to refresh billing data.');
    } finally {
      setTimeout(() => setIsRefreshing(false), 600);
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
    } catch (err: unknown) {
      toastError('Download Failed', extractApiError(err, 'Unable to generate invoice PDF. Please try again.'));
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

  const isBusy = loadingMetrics || loadingTransactions || loadingLogs || isRefreshing;


  return (
    <div className="flex flex-col gap-8 w-full pb-20">
      {/* ── 1. Page Header ──────────────────────────────────────────────────────── */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-8 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-4">
            <div className="size-12 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center">
              <Receipt size={24} weight="bold" />
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-[32px] font-black tracking-tight text-[var(--text-primary)] m-0">
              Platform Billing &amp; Revenue
            </h1>

            {/* Catalog governance & status badge */}
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-2xs">
              <span className="size-2 rounded-full bg-indigo-500 shadow-sm shadow-indigo-500/50" />
              Revenue Telemetry
            </span>
          </div>

          <p className="text-sm sm:text-[15px] text-[var(--text-muted)] font-mono m-0 flex flex-wrap items-center gap-x-3 pt-1">
            <span>Global revenue telemetry</span>
            <span>·</span>
            <span>Checkout audit trails</span>
            <span>·</span>
            <span>
              Total Payments: <strong className="text-indigo-400 font-semibold">{metrics?.total_transactions ?? 0}</strong>
            </span>
            <span>·</span>
            <span>
              Active Paying Tenants: <strong className="text-emerald-400 font-semibold">{metrics?.active_paying_organizations ?? 0}</strong>
            </span>
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-3 self-start lg:self-auto shrink-0 pt-1 lg:pt-0">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isBusy}
            className={`group relative inline-flex items-center gap-2.5 px-5 py-2.5 text-sm font-bold rounded-xl border transition-all cursor-pointer shadow-sm active:scale-95 ${
              isRefreshing
                ? 'bg-gradient-to-r from-indigo-600 to-violet-600 border-indigo-500 text-white shadow-lg shadow-indigo-500/30 scale-[0.98]'
                : 'border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] hover:border-indigo-500/40'
            }`}
          >
            <ArrowClockwise
              size={16}
              weight="bold"
              className={`transition-transform duration-500 ${
                isBusy ? 'animate-spin text-white' : 'text-indigo-400 group-hover:rotate-180'
              }`}
            />
            <span>{isRefreshing ? 'Syncing...' : 'Refresh'}</span>

            {/* Subtle pulsing indicator ring when syncing */}
            {isRefreshing && (
              <span className="absolute -top-1 -right-1 flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-indigo-500" />
              </span>
            )}
          </button>
        </div>
      </div>

      {/* ── 2. Telemetry Metrics Grid (4 Distinct Bold Cards) ──────────────────────── */}
      <section aria-labelledby="billing-metrics-title" className="space-y-4">
        <div className="flex items-center justify-between px-0.5">
          <h2 id="billing-metrics-title" className="text-sm font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2">
            <span className="size-2.5 rounded-full bg-emerald-500" />
            Financial Run-Rate &amp; Transaction Metrics
          </h2>
          <span className="text-xs font-mono text-[var(--text-muted)] hidden sm:inline">Gateway Telemetry Stream</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
          {/* Total Volume */}
          <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-emerald-500/40 transition-all min-w-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="size-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/25 flex items-center justify-center shrink-0">
                  <CurrencyInr size={22} weight="bold" />
                </div>
                <div className="min-w-0">
                  <span className="text-sm sm:text-base font-bold text-[var(--text-primary)] block truncate">Total Volume</span>
                  <span className="text-xs text-[var(--text-muted)] block truncate">Gross transaction volume</span>
                </div>
              </div>
              <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 shrink-0">
                INR / USD
              </span>
            </div>
            <div className="min-w-0">
              <div className="text-2xl sm:text-3xl xl:text-[28px] 2xl:text-3xl font-black tracking-tight text-emerald-600 tabular-nums font-mono mb-1 truncate" title={`₹${(metrics?.total_volume_inr ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}>
                ₹{(metrics?.total_volume_inr ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </div>
              <div className="text-xs font-mono font-semibold text-emerald-700 mb-1 truncate">
                ≈ ${(metrics?.total_volume_usd ?? ((metrics?.total_volume_inr ?? 0) / 95)).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD
              </div>
              <span className="text-xs text-[var(--text-muted)] block truncate">Captured payment receipts</span>
            </div>
            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)] gap-2">
              <span>Settlement Status</span>
              <span className="text-emerald-600 font-bold text-xs shrink-0">● Captured</span>
            </div>
          </div>

          {/* Estimated MRR */}
          <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-500/40 transition-all min-w-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="size-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center shrink-0">
                  <TrendUp size={22} weight="bold" />
                </div>
                <div className="min-w-0">
                  <span className="text-sm sm:text-base font-bold text-[var(--text-primary)] block truncate">Estimated MRR</span>
                  <span className="text-xs text-[var(--text-muted)] block truncate">Monthly run-rate</span>
                </div>
              </div>
              <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-600 border border-indigo-500/20 shrink-0">
                RUN-RATE
              </span>
            </div>
            <div className="min-w-0">
              <div className="text-2xl sm:text-3xl xl:text-[28px] 2xl:text-3xl font-black tracking-tight text-indigo-600 tabular-nums font-mono mb-1 truncate" title={`₹${(metrics?.estimated_mrr_inr ?? 0).toLocaleString('en-IN')}`}>
                ₹{(metrics?.estimated_mrr_inr ?? 0).toLocaleString('en-IN')}
              </div>
              <div className="text-xs font-mono font-semibold text-indigo-700 mb-1 truncate">
                ≈ ${(metrics?.estimated_mrr_usd ?? ((metrics?.estimated_mrr_inr ?? 0) / 95)).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD/mo
              </div>
              <span className="text-xs text-[var(--text-muted)] block truncate">Recurring active subscriptions</span>
            </div>
            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)] gap-2">
              <span>Billing Cycle</span>
              <span className="text-indigo-600 font-bold text-xs shrink-0">Monthly Automated</span>
            </div>
          </div>

          {/* Total Payments */}
          <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-blue-500/40 transition-all min-w-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="size-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 text-white shadow-md shadow-blue-500/25 flex items-center justify-center shrink-0">
                  <CreditCard size={22} weight="bold" />
                </div>
                <div className="min-w-0">
                  <span className="text-sm sm:text-base font-bold text-[var(--text-primary)] block truncate">Total Payments</span>
                  <span className="text-xs text-[var(--text-muted)] block truncate">Gateway transactions</span>
                </div>
              </div>
              <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-600 border border-blue-500/20 shrink-0">
                CHECKOUTS
              </span>
            </div>
            <div className="min-w-0">
              <div className="text-2xl sm:text-3xl xl:text-[28px] 2xl:text-3xl font-black tracking-tight text-[#172033] tabular-nums font-mono mb-1">
                {metrics?.total_transactions ?? 0}
              </div>
              <span className="text-xs text-[var(--text-muted)] block truncate">Processed checkout orders</span>
            </div>
            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)] gap-2">
              <span>Integration</span>
              <span className="text-blue-600 font-bold text-xs shrink-0 truncate max-w-[150px]">Razorpay Multi-Currency</span>
            </div>
          </div>

          {/* Paid Subscriptions */}
          <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-purple-500/40 transition-all min-w-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="size-10 rounded-xl bg-gradient-to-br from-amber-500 to-purple-600 text-white shadow-md shadow-amber-500/25 flex items-center justify-center shrink-0">
                  <Crown size={22} weight="bold" />
                </div>
                <div className="min-w-0">
                  <span className="text-sm sm:text-base font-bold text-[var(--text-primary)] block truncate">Paid Subscriptions</span>
                  <span className="text-xs text-[var(--text-muted)] block truncate">Paying tenant accounts</span>
                </div>
              </div>
              <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-md bg-purple-500/10 text-purple-600 border border-purple-500/20 shrink-0">
                SUBSCRIBERS
              </span>
            </div>
            <div className="min-w-0">
              <div className="text-2xl sm:text-3xl xl:text-[28px] 2xl:text-3xl font-black tracking-tight text-purple-600 tabular-nums font-mono mb-1">
                {metrics?.active_paying_organizations ?? 0}
              </div>
              <span className="text-xs text-[var(--text-muted)] block truncate">
                {metrics?.pro_tier_subscribers ?? 0} Pro · {metrics?.enterprise_tier_subscribers ?? 0} Enterprise
              </span>
            </div>
            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)] gap-2">
              <span>Account Types</span>
              <span className="text-purple-600 font-bold text-xs shrink-0">Tier Enforced</span>
            </div>
          </div>
        </div>

        {/* Currency Breakdown Bar */}
        {metrics?.currency_breakdown && Object.keys(metrics.currency_breakdown).length > 0 && (
          <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider">Multi-Currency Inflow:</span>
              <div className="flex flex-wrap items-center gap-2">
                {Object.entries(metrics.currency_breakdown).map(([cKey, cData]) => {
                  const symbol =
                    cKey === 'USD' ? '$' :
                    cKey === 'EUR' ? '€' :
                    cKey === 'GBP' ? '£' :
                    cKey === 'AED' ? 'AED ' :
                    cKey === 'CAD' ? 'C$' :
                    cKey === 'AUD' ? 'A$' :
                    cKey === 'SGD' ? 'S$' : '₹';
                  return (
                    <span
                      key={cKey}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                    >
                      <span className="text-[var(--text-muted)]">{cKey}:</span>
                      <span className="text-emerald-400">
                        {symbol}{cData.volume.toLocaleString(cKey === 'INR' ? 'en-IN' : 'en-US', { minimumFractionDigits: cKey === 'INR' ? 0 : 2 })}
                      </span>
                      <span className="text-[10px] text-[var(--text-muted)] font-normal">({cData.count} tx)</span>
                    </span>
                  );
                })}
              </div>
            </div>
            <span className="text-[11px] font-mono text-[var(--text-muted)]">
              Auto-normalized to INR base
            </span>
          </div>
        )}
      </section>

      {/* ── 3. Tabs & Filter Controls ───────────────────────────────────────────── */}
      <section aria-labelledby="billing-list-title" className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 px-0.5">
          {/* High-Contrast Interactive Navigation Toggle Tabs */}
          <div className="inline-flex items-center p-1.5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-sm self-start lg:self-auto gap-1">
            <button
              type="button"
              onClick={() => {
                setActiveTab('transactions');
                setPage(0);
              }}
              className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer flex items-center gap-2.5 ${
                activeTab === 'transactions'
                  ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/30'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
              }`}
            >
              <CreditCard size={18} weight={activeTab === 'transactions' ? 'bold' : 'regular'} />
              <span>Payments &amp; Invoices</span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-mono font-bold transition-all ${
                  activeTab === 'transactions'
                    ? 'bg-white/20 text-white border border-white/20'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)]'
                }`}
              >
                {transactionData?.total ?? 0}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('logs');
                setPage(0);
              }}
              className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer flex items-center gap-2.5 ${
                activeTab === 'logs'
                  ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/30'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
              }`}
            >
              <Receipt size={18} weight={activeTab === 'logs' ? 'bold' : 'regular'} />
              <span>Billing Audit Stream</span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-mono font-bold transition-all ${
                  activeTab === 'logs'
                    ? 'bg-white/20 text-white border border-white/20'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)]'
                }`}
              >
                {logsData?.total ?? 0}
              </span>
            </button>
          </div>

          {/* Search, Action Filter, and Sort Controls */}
          <div className="flex flex-wrap items-center gap-2.5 flex-1 max-w-2xl justify-end">
            <div className="relative flex-1 min-w-[200px]">
              <MagnifyingGlass size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                placeholder={activeTab === 'transactions' ? 'Search payment ID, email, organization...' : 'Search billing audit events...'}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(0);
                }}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-indigo-500 transition-colors shadow-2xs font-medium"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Payments Tab Status Filter */}
            {activeTab === 'transactions' && (
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(0);
                }}
                aria-label="Filter transactions by payment status"
                className="px-3 py-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] text-sm font-semibold text-[var(--text-primary)] focus:outline-none focus:border-indigo-500 cursor-pointer shadow-2xs shrink-0"
              >
                <option value="ALL">All Statuses</option>
                <option value="captured">Captured</option>
                <option value="failed">Failed</option>
                <option value="refunded">Refunded</option>
              </select>
            )}

            {/* Audit Logs Tab Action Filter & Sort */}
            {activeTab === 'logs' && (
              <>
                <select
                  value={logActionFilter}
                  onChange={(e) => {
                    setLogActionFilter(e.target.value);
                    setPage(0);
                  }}
                  aria-label="Filter audit events by action type"
                  className="px-3 py-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] text-sm font-semibold text-[var(--text-primary)] focus:outline-none focus:border-indigo-500 cursor-pointer shadow-2xs shrink-0"
                >
                  <option value="ALL">All Event Types</option>
                  <option value="purchased">Purchases &amp; Checkouts</option>
                  <option value="activated">Plan Activations</option>
                  <option value="downgraded">Plan Downgrades</option>
                  <option value="PLAN">Plan Tier Changes</option>
                </select>

                <select
                  value={logSortOrder}
                  onChange={(e) => {
                    setLogSortOrder(e.target.value as 'desc' | 'asc');
                    setPage(0);
                  }}
                  aria-label="Sort audit logs"
                  className="px-3 py-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] text-sm font-semibold text-[var(--text-primary)] focus:outline-none focus:border-indigo-500 cursor-pointer shadow-2xs shrink-0"
                >
                  <option value="desc">Newest First</option>
                  <option value="asc">Oldest First</option>
                </select>
              </>
            )}
          </div>
        </div>


        {/* ── 4. Tab Content: Transactions Table ─────────────────────────────────── */}
        {activeTab === 'transactions' && (
          <div className="rounded-2xl border border-[#D7E0EA] bg-[#FFFFFF] shadow-xs overflow-hidden">
            {loadingTransactions ? (
              <div className="p-20 flex flex-col items-center justify-center gap-3 text-[#64748B]">
                <SpinnerGap size={32} className="animate-spin text-[#5B4BDB]" />
                <span className="text-base font-bold text-[#172033]">Loading billing transactions...</span>
              </div>
            ) : (transactionData?.items ?? []).length === 0 ? (
              <div className="p-20 text-center">
                <CreditCard size={48} className="mx-auto text-[#94A3B8] opacity-50 mb-3" />
                <h3 className="text-base font-bold text-[#172033] m-0">No Transactions Found</h3>
                <p className="text-sm text-[#64748B] mt-1.5 mb-0">
                  {search ? 'Try adjusting your search query or status filter.' : 'When users purchase subscriptions, transactions will appear here.'}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-bold text-[#475569] uppercase tracking-wider">
                    <tr>
                      <th className="py-3.5 px-4 sm:px-5 w-[22%] min-w-[170px]">Customer &amp; Account</th>
                      <th className="py-3.5 px-3 sm:px-4 hidden md:table-cell w-[16%] min-w-[130px]">Workspace / Scope</th>
                      <th className="py-3.5 px-3 sm:px-4 hidden sm:table-cell w-[13%] min-w-[100px]">Plan Tier</th>
                      <th className="py-3.5 px-3 sm:px-4 w-[14%] min-w-[110px]">Amount</th>
                      <th className="py-3.5 px-3 sm:px-4 hidden lg:table-cell w-[13%] min-w-[110px]">Date (UTC)</th>
                      <th className="py-3.5 px-3 sm:px-4 w-[11%] min-w-[90px]">Status</th>
                      <th className="py-3.5 px-4 sm:px-5 text-right w-[11%] min-w-[90px]">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {transactionData?.items.map((tx) => (
                      <tr key={tx.id} className="hover:bg-[#F8FAFC] transition-colors">
                        <td className="py-3.5 px-4 sm:px-5">
                          <div className="flex items-center gap-3">
                            <div className="size-8 rounded-full bg-[#F0EDFF] text-[#5B4BDB] border border-[#C7D2FE] flex items-center justify-center text-xs font-bold shrink-0">
                              {tx.user_email?.[0]?.toUpperCase() || 'U'}
                            </div>
                            <div className="min-w-0">
                              <span className="font-bold text-[#172033] block truncate text-xs sm:text-[13px]">
                                {tx.user_email}
                              </span>
                              <span className="text-[11px] text-[#64748B] block truncate font-mono">
                                {tx.payment_id}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-3 sm:px-4 hidden md:table-cell">
                          <div className="flex items-center gap-2 text-xs text-[#334155] truncate">
                            {tx.org_id && !tx.org_id.startsWith('org_personal_') ? (
                              <Buildings size={14} className="text-[#5B4BDB] shrink-0" />
                            ) : (
                              <User size={14} className="text-[#64748B] shrink-0" />
                            )}
                            <span className="truncate font-semibold">{formatOrgName(tx.org_name)}</span>
                          </div>
                        </td>

                        <td className="py-3.5 px-3 sm:px-4 hidden sm:table-cell">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold font-mono bg-[#F1F5F9] text-[#334155] border border-[#CBD5E1]">
                            {tx.plan_id.includes('enterprise') ? (
                              <Crown size={12} className="text-[#7C3AED]" weight="fill" />
                            ) : tx.plan_id.includes('business') ? (
                              <Buildings size={12} className="text-[#4F46E5]" weight="fill" />
                            ) : tx.plan_id.includes('pro') ? (
                              <Sparkle size={12} className="text-[#D97706]" weight="fill" />
                            ) : (
                              <ShieldCheck size={12} className="text-[#64748B]" />
                            )}
                            <span className="capitalize">
                              {tx.plan_id.replace(/^plan_/, '').replace(/_/g, ' ')}
                            </span>
                          </span>
                        </td>

                        <td className="py-3.5 px-3 sm:px-4 font-mono font-black text-xs sm:text-sm text-[#172033] whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <span>
                              {(() => {
                                const code = (tx.currency || 'INR').toUpperCase();
                                const symbol =
                                  code === 'USD' ? '$' :
                                  code === 'EUR' ? '€' :
                                  code === 'GBP' ? '£' :
                                  code === 'AED' ? 'AED ' :
                                  code === 'CAD' ? 'C$' :
                                  code === 'AUD' ? 'A$' :
                                  code === 'SGD' ? 'S$' : '₹';
                                const num = Number(tx.amount || 0);
                                const formattedNum = code === 'INR'
                                  ? num.toLocaleString('en-IN', { maximumFractionDigits: 0 })
                                  : num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                                return `${symbol}${formattedNum}`;
                              })()}
                            </span>
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#F1F5F9] border border-[#CBD5E1] text-[#64748B]">
                              {(tx.currency || 'INR').toUpperCase()}
                            </span>
                          </div>
                        </td>

                        <td className="py-3.5 px-3 sm:px-4 hidden lg:table-cell font-mono text-xs text-[#64748B] whitespace-nowrap">
                          {tx.created_at ? new Date(tx.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '—'}
                        </td>

                        <td className="py-3.5 px-3 sm:px-4">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                              tx.status === 'captured'
                                ? 'bg-[#D1FAE5] text-[#065F46] border border-[#A7F3D0]'
                                : tx.status === 'refunded'
                                ? 'bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A]'
                                : 'bg-[#FEE2E2] text-[#991B1B] border border-[#FECACA]'
                            }`}
                          >
                            {tx.status === 'captured' ? (
                              <CheckCircle size={12} weight="fill" className="text-[#047857]" />
                            ) : (
                              <WarningCircle size={12} weight="fill" className="text-[#D97706]" />
                            )}
                            <span className="capitalize">{tx.status}</span>
                          </span>
                        </td>

                        <td className="py-3.5 px-4 sm:px-5 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedTransaction(tx)}
                              className="p-1.5 rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] hover:bg-[#F1F5F9] text-[#475569] hover:text-[#172033] transition-colors cursor-pointer shadow-2xs"
                              title="Inspect details"
                            >
                              <Eye size={15} />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDownloadPdf(tx.payment_id)}
                              disabled={downloadingId === tx.payment_id}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] hover:bg-[#F1F5F9] text-[#172033] text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 shadow-2xs"
                              title="Download official PDF invoice"
                            >
                              {downloadingId === tx.payment_id ? (
                                <SpinnerGap size={13} className="animate-spin text-[#5B4BDB]" />
                              ) : (
                                <DownloadSimple size={13} className="text-[#5B4BDB]" />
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
              <div className="px-6 py-4 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 flex items-center justify-between text-xs">
                <span className="text-[var(--text-muted)] text-sm">
                  Showing page <strong className="text-[var(--text-primary)]">{page + 1}</strong> of <strong className="text-[var(--text-primary)]">{totalPages || 1}</strong> ({transactionData?.total ?? 0} total)
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                    disabled={page === 0}
                    className="px-3 py-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] disabled:opacity-40 cursor-pointer shadow-2xs font-bold text-xs"
                  >
                    <CaretLeft size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                    disabled={page >= totalPages - 1}
                    className="px-3 py-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] disabled:opacity-40 cursor-pointer shadow-2xs font-bold text-xs"
                  >
                    <CaretRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── 5. Tab Content: Billing Audit Stream ─────────────────────────────────── */}
        {activeTab === 'logs' && (
          <div className="rounded-2xl border border-[#D7E0EA] bg-[#FFFFFF] shadow-xs overflow-hidden">
            {loadingLogs ? (
              <div className="p-20 flex flex-col items-center justify-center gap-3 text-[#64748B]">
                <SpinnerGap size={32} className="animate-spin text-[#5B4BDB]" />
                <span className="text-base font-bold text-[#172033]">Loading billing audit stream...</span>
              </div>
            ) : (logsData?.items ?? []).length === 0 ? (
              <div className="p-20 text-center">
                <Receipt size={48} className="mx-auto text-[#94A3B8] opacity-50 mb-3" />
                <h3 className="text-base font-bold text-[#172033] m-0">No Billing Logs Found</h3>
                <p className="text-sm text-[#64748B] mt-1.5 mb-0">
                  Billing activations, upgrades, and cancellations will be recorded here in real-time.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-bold text-[#475569] uppercase tracking-wider">
                    <tr>
                      <th className="py-3.5 px-4 sm:px-5 w-[15%] min-w-[120px]">Timestamp</th>
                      <th className="py-3.5 px-3 sm:px-4 w-[14%] min-w-[110px]">Action</th>
                      <th className="py-3.5 px-3 sm:px-4 w-[18%] min-w-[140px]">Actor / User</th>
                      <th className="py-3.5 px-3 sm:px-4 w-[31%] min-w-[200px]">Lifecycle Message</th>
                      <th className="py-3.5 px-3 sm:px-4 hidden md:table-cell w-[14%] min-w-[120px]">Target Org</th>
                      <th className="py-3.5 px-4 sm:px-5 text-right w-[8%] min-w-[60px]">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {logsData?.items.map((log) => (
                      <tr key={log.id} className="hover:bg-[#F8FAFC] transition-colors">
                        <td className="py-3.5 px-4 sm:px-5 font-mono text-xs text-[#64748B] whitespace-nowrap">
                          {log.created_at ? new Date(log.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'}
                        </td>

                        <td className="py-3.5 px-3 sm:px-4">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-[#F0EDFF] text-[#5B4BDB] border border-[#C7D2FE]">
                            {log.action}
                          </span>
                        </td>

                        <td className="py-3.5 px-3 sm:px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="size-7 rounded-full bg-[#F0EDFF] text-[#5B4BDB] border border-[#C7D2FE] font-bold text-xs flex items-center justify-center shrink-0 shadow-2xs">
                              {(log.user_name || log.user_email || 'U').charAt(0).toUpperCase()}
                            </div>
                            <div className="flex flex-col min-w-0">
                              <span className="text-xs font-bold text-[#172033] truncate">
                                {log.user_name || log.user_email || 'System'}
                              </span>
                              {log.user_email && log.user_name !== log.user_email && (
                                <span className="text-[11px] font-mono text-[#64748B] truncate">{log.user_email}</span>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-3 sm:px-4 text-xs text-[#334155] max-w-md">
                          <div className="font-semibold text-[#172033] truncate">{log.message}</div>
                          {log.ip_address && (
                            <div className="text-[10px] font-mono text-[#64748B] mt-0.5">IP: {log.ip_address}</div>
                          )}
                        </td>

                        <td className="py-3.5 px-3 sm:px-4 hidden md:table-cell">
                          <div className="flex flex-col">
                            <span className="text-xs font-semibold text-[#172033] truncate">
                              {formatOrgName(log.org_name) || 'Personal Workspace'}
                            </span>
                            {log.org_id && !log.org_id.startsWith('org_personal_') && (
                              <span className="text-[10px] font-mono text-[#64748B] truncate">{log.org_id}</span>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 sm:px-5 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedLog(log)}
                            className="p-1.5 rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] hover:bg-[#F1F5F9] text-[#475569] hover:text-[#172033] transition-colors cursor-pointer shadow-2xs"
                            title="Inspect raw audit payload"
                          >
                            <Eye size={15} />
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
              <div className="px-6 py-4 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 flex items-center justify-between text-xs">
                <span className="text-[var(--text-muted)] text-sm">
                  Showing page <strong className="text-[var(--text-primary)]">{page + 1}</strong> of <strong className="text-[var(--text-primary)]">{totalPages || 1}</strong> ({logsData?.total ?? 0} total)
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                    disabled={page === 0}
                    className="px-3 py-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] disabled:opacity-40 cursor-pointer shadow-2xs font-bold text-xs"
                  >
                    <CaretLeft size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                    disabled={page >= totalPages - 1}
                    className="px-3 py-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] disabled:opacity-40 cursor-pointer shadow-2xs font-bold text-xs"
                  >
                    <CaretRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* ── 6. Modal: Transaction Detail Inspector ─────────────────────────────── */}
      {selectedTransaction && (
        <div
          className="fixed inset-0 z-[1100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedTransaction(null);
          }}
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xl rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-2xl overflow-hidden text-left relative z-10 animate-in zoom-in-95 duration-150">
            <div className="px-6 py-5 border-b border-[var(--border-subtle)] flex items-center justify-between bg-[var(--bg-elevated)]">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center">
                  <CreditCard size={20} weight="bold" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[var(--text-primary)] m-0">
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
                className="size-8 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors flex items-center justify-center cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-6 space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-4 p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)]">
                <div>
                  <span className="text-xs uppercase font-bold text-[var(--text-muted)] block">Customer Email</span>
                  <strong className="text-[var(--text-primary)] text-sm block truncate mt-0.5">{selectedTransaction.user_email}</strong>
                </div>
                <div>
                  <span className="text-xs uppercase font-bold text-[var(--text-muted)] block">Workspace</span>
                  <strong className="text-[var(--text-primary)] text-sm block truncate mt-0.5">{formatOrgName(selectedTransaction.org_name)}</strong>
                </div>
                <div>
                  <span className="text-xs uppercase font-bold text-[var(--text-muted)] block">Plan Tier</span>
                  <strong className="text-indigo-400 text-sm font-mono block mt-0.5">{selectedTransaction.plan_id}</strong>
                </div>
                <div>
                  <span className="text-xs uppercase font-bold text-[var(--text-muted)] block">Amount (Paid)</span>
                  <strong className="text-emerald-400 text-sm font-mono font-black block mt-0.5">
                    {(() => {
                      const code = (selectedTransaction.currency || 'INR').toUpperCase();
                      const symbol =
                        code === 'USD' ? '$' :
                        code === 'EUR' ? '€' :
                        code === 'GBP' ? '£' :
                        code === 'AED' ? 'AED ' :
                        code === 'CAD' ? 'C$' :
                        code === 'AUD' ? 'A$' :
                        code === 'SGD' ? 'S$' : '₹';
                      const num = Number(selectedTransaction.amount || 0);
                      const formattedNum = code === 'INR'
                        ? num.toLocaleString('en-IN', { maximumFractionDigits: 0 })
                        : num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                      return `${symbol}${formattedNum} ${code}`;
                    })()}
                  </strong>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Raw Gateway Record
                  </span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(JSON.stringify(selectedTransaction, null, 2), 'Transaction JSON')}
                    className="inline-flex items-center gap-1.5 text-xs text-indigo-400 hover:underline cursor-pointer font-bold"
                  >
                    <Copy size={13} />
                    <span>Copy JSON</span>
                  </button>
                </div>
                <pre className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-mono text-xs text-[var(--text-secondary)] overflow-x-auto max-h-52 leading-relaxed">
                  {JSON.stringify(selectedTransaction, null, 2)}
                </pre>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-between">
              <button
                type="button"
                onClick={() => setSelectedTransaction(null)}
                className="py-2.5 px-4 rounded-xl text-sm font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer transition-colors"
              >
                Close
              </button>

              <button
                type="button"
                onClick={() => handleDownloadPdf(selectedTransaction.payment_id)}
                disabled={downloadingId === selectedTransaction.payment_id}
                className="py-2.5 px-5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 transition-all flex items-center gap-2 cursor-pointer shadow-md shadow-indigo-500/25 disabled:opacity-50"
              >
                <DownloadSimple size={16} weight="bold" />
                <span>Download Tax Invoice PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── 7. Modal: Audit Log Payload Inspector ───────────────────────────────── */}
      {selectedLog && (
        <div
          className="fixed inset-0 z-[1100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedLog(null);
          }}
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xl rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-2xl overflow-hidden text-left relative z-10 animate-in zoom-in-95 duration-150">
            <div className="px-6 py-5 border-b border-[var(--border-subtle)] flex items-center justify-between bg-[var(--bg-elevated)]">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center">
                  <Receipt size={20} weight="bold" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[var(--text-primary)] m-0 font-mono">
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
                className="size-8 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors flex items-center justify-center cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-6 space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)]">
                <div>
                  <span className="text-xs uppercase font-bold text-[var(--text-muted)] block">Actor / User</span>
                  <strong className="text-[var(--text-primary)] text-sm block truncate mt-0.5">
                    {selectedLog.user_name || selectedLog.user_email || 'System'}
                  </strong>
                </div>
                <div>
                  <span className="text-xs uppercase font-bold text-[var(--text-muted)] block">Email</span>
                  <strong className="text-[var(--text-primary)] text-sm block truncate mt-0.5">
                    {selectedLog.user_email || '—'}
                  </strong>
                </div>
                <div>
                  <span className="text-xs uppercase font-bold text-[var(--text-muted)] block">Target Workspace</span>
                  <strong className="text-indigo-400 text-sm block truncate mt-0.5">
                    {formatOrgName(selectedLog.org_name) || 'Personal Workspace'}
                  </strong>
                </div>
                <div>
                  <span className="text-xs uppercase font-bold text-[var(--text-muted)] block">Client IP / Severity</span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs font-mono text-[var(--text-secondary)]">{selectedLog.ip_address || '—'}</span>
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                      {selectedLog.level || 'INFO'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-1.5">
                <span className="text-xs uppercase font-bold text-[var(--text-muted)] block">Summary</span>
                <p className="text-sm text-[var(--text-primary)] m-0 leading-relaxed font-semibold">
                  {selectedLog.message}
                </p>
              </div>


              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Audit Log Payload
                  </span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(JSON.stringify(selectedLog, null, 2), 'Audit Log JSON')}
                    className="inline-flex items-center gap-1.5 text-xs text-indigo-400 hover:underline cursor-pointer font-bold"
                  >
                    <Copy size={13} />
                    <span>Copy JSON</span>
                  </button>
                </div>
                <pre className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-mono text-xs text-[var(--text-secondary)] overflow-x-auto max-h-60 leading-relaxed">
                  {JSON.stringify(selectedLog, null, 2)}
                </pre>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-end">
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="py-2.5 px-5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 transition-all cursor-pointer shadow-md shadow-indigo-500/25"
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
