'use client';
// src/features/settings/components/plan-invoices-table.tsx
// Authoritative Pentoolkit V2 Payment Invoices & Receipts Table

import React from 'react';
import { Receipt, CreditCard, ArrowClockwise } from '@phosphor-icons/react';
import { Card } from './SettingsUiPrimitives';

interface PlanInvoicesTableProps {
  invoices: any[];
  loadingInvoices: boolean;
  invoicesError?: string | null;
  onRefreshInvoices: () => Promise<void>;
}

export function PlanInvoicesTable({
  invoices,
  loadingInvoices,
  invoicesError,
  onRefreshInvoices,
}: PlanInvoicesTableProps) {
  return (
    <Card
      icon={<Receipt size={16} />}
      title="Payment History & Receipts"
      subtitle="Authoritative audit trail of Razorpay subscription payments and transactions"
      action={
        <button
          type="button"
          onClick={onRefreshInvoices}
          disabled={loadingInvoices}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-xs font-semibold transition-all hover:bg-[var(--bg-hover)] cursor-pointer shadow-2xs"
        >
          <ArrowClockwise size={13} className={loadingInvoices ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>
      }
    >
      {invoicesError ? (
        <div className="p-8 text-center rounded-xl bg-rose-500/10 border border-rose-500/20 space-y-3">
          <CreditCard size={32} className="mx-auto text-rose-400" />
          <div className="text-sm font-bold text-rose-300">Failed to Load Payment Records</div>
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
        <div className="p-8 text-center rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
          <CreditCard size={32} className="mx-auto text-[var(--text-muted)] mb-2" />
          <div className="text-sm font-bold text-[var(--text-primary)]">No Payment Transactions Yet</div>
          <p className="text-xs text-[var(--text-muted)] mt-1 mb-0 max-w-sm mx-auto">
            When you upgrade your subscription using Cards, UPI, or NetBanking, your receipts and transaction audit records will appear here.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[var(--border-default)]">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Payment ID</th>
                <th className="px-4 py-3">Plan</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] bg-[var(--bg-card)]">
              {invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-[var(--bg-elevated)] transition-colors">
                  <td className="px-4 py-3 font-mono text-[var(--text-secondary)]">
                    {inv.created_at ? new Date(inv.created_at).toLocaleDateString() : '—'}
                  </td>
                  <td className="px-4 py-3 font-mono font-semibold text-[var(--text-primary)]">
                    {inv.payment_id}
                  </td>
                  <td className="px-4 py-3 font-medium text-[var(--text-primary)]">
                    {inv.plan_id || 'Subscription'}
                  </td>
                  <td className="px-4 py-3 font-bold font-mono text-[var(--text-primary)]">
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
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-500 border border-emerald-500/30">
                      {inv.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
