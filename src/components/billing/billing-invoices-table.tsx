'use client';
// src/components/billing/billing-invoices-table.tsx
// Authoritative Pentoolkit V2 Invoices & Receipts Table

import React from 'react';
import { Receipt, CreditCard, ArrowClockwise, DownloadSimple, SpinnerGap } from '@phosphor-icons/react';

interface BillingInvoicesTableProps {
  invoices: any[];
  loadingInvoices: boolean;
  invoicesError?: string | null;
  downloadingId: string | null;
  onRefreshInvoices: () => Promise<void>;
  onDownloadInvoice: (paymentId: string) => Promise<void>;
}

export function BillingInvoicesTable({
  invoices,
  loadingInvoices,
  invoicesError,
  downloadingId,
  onRefreshInvoices,
  onDownloadInvoice,
}: BillingInvoicesTableProps) {
  return (
    <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-6 sm:p-7 shadow-xs space-y-5">
      <div className="flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <h2 className="text-base font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
            <Receipt size={18} className="text-indigo-400" />
            <span>Payment History &amp; GST Invoices</span>
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-1 m-0">
            Official tax invoices and transaction records for accounting and compliance
          </p>
        </div>

        <button
          type="button"
          onClick={onRefreshInvoices}
          disabled={loadingInvoices}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-[var(--text-secondary)] transition-colors cursor-pointer"
        >
          <ArrowClockwise size={14} className={loadingInvoices ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      {invoicesError ? (
        <div className="p-8 text-center rounded-xl bg-rose-500/10 border border-rose-500/20 space-y-3">
          <CreditCard size={32} className="mx-auto text-rose-400" />
          <h4 className="text-sm font-bold text-rose-300 m-0">Failed to Load Payment Records</h4>
          <p className="text-xs text-[var(--text-muted)] m-0 max-w-sm mx-auto">
            {invoicesError}
          </p>
          <button
            type="button"
            onClick={onRefreshInvoices}
            disabled={loadingInvoices}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-500/30 bg-rose-500/20 hover:bg-rose-500/30 text-xs font-semibold text-rose-200 transition-colors cursor-pointer"
          >
            <ArrowClockwise size={13} className={loadingInvoices ? 'animate-spin' : ''} />
            <span>Try Again</span>
          </button>
        </div>
      ) : invoices.length === 0 ? (
        <div className="p-12 text-center rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-2">
          <CreditCard size={32} className="mx-auto text-[var(--text-muted)] opacity-60" />
          <h4 className="text-sm font-bold text-[var(--text-primary)] m-0">No Payment Records Yet</h4>
          <p className="text-xs text-[var(--text-muted)] m-0 max-w-sm mx-auto">
            When you subscribe or upgrade plans, your Razorpay receipts and GST invoices will be available here.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[var(--border-default)]">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Payment Reference</th>
                <th className="px-4 py-3">Plan</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] bg-[var(--bg-card)]">
              {invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-[var(--bg-elevated)]/50 transition-colors">
                  <td className="px-4 py-3 font-mono text-[var(--text-secondary)]">
                    {inv.created_at ? new Date(inv.created_at).toLocaleDateString() : '—'}
                  </td>
                  <td className="px-4 py-3 font-mono font-bold text-[var(--text-primary)]">
                    {inv.payment_id}
                  </td>
                  <td className="px-4 py-3 font-medium text-[var(--text-primary)]">
                    {inv.plan_id || 'Subscription'}
                  </td>
                  <td className="px-4 py-3 font-mono font-bold text-[var(--text-primary)]">
                    {(() => {
                      const code = (inv.currency || 'INR').toUpperCase();
                      const symbol =
                        code === 'USD' ? '$' :
                        code === 'EUR' ? '€' :
                        code === 'GBP' ? '£' :
                        code === 'AED' ? 'AED ' :
                        code === 'CAD' ? 'C$' :
                        code === 'AUD' ? 'A$' :
                        code === 'SGD' ? 'S$' : '₹';
                      const num = Number(inv.amount || 0);
                      const formattedNum = code === 'INR'
                        ? num.toLocaleString('en-IN', { maximumFractionDigits: 0 })
                        : num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                      return `${symbol}${formattedNum} ${code}`;
                    })()}
                  </td>
                  <td className="px-4 py-3 uppercase text-[11px] font-mono text-[var(--text-muted)]">
                    {inv.method || 'Card/UPI'}
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      {inv.status || 'captured'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => onDownloadInvoice(inv.payment_id)}
                      disabled={downloadingId === inv.payment_id}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-indigo-400 border border-[var(--border-default)] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {downloadingId === inv.payment_id ? (
                        <SpinnerGap size={13} className="animate-spin" />
                      ) : (
                        <DownloadSimple size={13} />
                      )}
                      <span>PDF</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
