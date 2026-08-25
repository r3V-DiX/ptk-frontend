'use client';
// src/components/billing/billing-modals.tsx
// Authoritative Pentoolkit V2 Subscription Modals

import React from 'react';
import { CheckCircle, X, WarningCircle, ArrowRight, SpinnerGap } from '@phosphor-icons/react';
import type { PlanItem } from './billing-pricing-cards';

interface OrderReviewModalProps {
  plan: PlanItem | null;
  currency: 'USD' | 'INR';
  annualBilling: boolean;
  loading: boolean;
  onConfirm: () => Promise<void>;
  onCancel: () => void;
}

export function OrderReviewModal({
  plan,
  currency,
  annualBilling,
  loading,
  onConfirm,
  onCancel,
}: OrderReviewModalProps) {
  if (!plan) return null;

  const baseMonthly = currency === 'USD' ? plan.monthlyPriceUsd : plan.monthlyPriceInr;
  const effectivePrice = annualBilling ? Math.round(baseMonthly * 0.8) : baseMonthly;
  const currencySymbol = currency === 'USD' ? '$' : '₹';

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <div className="bg-[var(--bg-card)] border border-[var(--border-default)] rounded-2xl p-6 sm:p-7 max-w-md w-full shadow-2xl space-y-5 animate-fadeUp">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
          <div>
            <h3 className="text-base font-bold text-[var(--text-primary)] m-0">Confirm Subscription</h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5 m-0">Review tier details before checkout</p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer border-none bg-transparent p-1"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-3 text-xs">
          <div className="flex justify-between items-center">
            <span className="text-[var(--text-muted)]">Selected Plan</span>
            <strong className="text-[var(--text-primary)] text-sm">{plan.name}</strong>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-[var(--text-muted)]">Billing Cycle</span>
            <span className="font-semibold text-[var(--text-secondary)]">
              {annualBilling ? 'Annual (20% Savings)' : 'Monthly'}
            </span>
          </div>
          <div className="flex justify-between items-center pt-2 border-t border-[var(--border-subtle)]">
            <span className="text-sm font-bold text-[var(--text-primary)]">Total Due</span>
            <strong className="text-lg font-black font-mono text-indigo-400">
              {currencySymbol}{effectivePrice} {currency} / mo
            </strong>
          </div>
        </div>

        <div className="flex gap-2.5 justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] border border-[var(--border-default)] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white cursor-pointer flex items-center gap-2 shadow-sm disabled:opacity-50"
          >
            {loading ? (
              <>
                <SpinnerGap size={14} className="animate-spin" />
                <span>Launching Gateway…</span>
              </>
            ) : (
              <>
                <span>Proceed to Payment</span>
                <ArrowRight size={14} weight="bold" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

interface SuccessModalProps {
  data: {
    planName: string;
    planTier: string;
    scansDaily: string;
    targets: string;
  } | null;
  onClose: () => void;
}

export function SuccessModal({ data, onClose }: SuccessModalProps) {
  if (!data) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <div className="bg-[var(--bg-card)] border border-emerald-500/30 rounded-2xl p-6 sm:p-8 max-w-md w-full shadow-2xl text-center space-y-4 animate-fadeUp">
        <div className="size-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto shadow-xs">
          <CheckCircle size={32} weight="bold" />
        </div>

        <div className="space-y-1">
          <h3 className="text-lg font-black text-[var(--text-primary)] m-0">Subscription Activated!</h3>
          <p className="text-xs text-[var(--text-muted)] m-0">
            Your workspace has been successfully upgraded to <strong className="text-emerald-400">{data.planName}</strong>.
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs text-left space-y-1.5 font-mono">
          <div className="flex justify-between">
            <span className="text-[var(--text-muted)] font-sans">Daily Limit:</span>
            <strong className="text-[var(--text-primary)]">{data.scansDaily}</strong>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--text-muted)] font-sans">Target Inventory:</span>
            <strong className="text-[var(--text-primary)]">{data.targets}</strong>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer shadow-sm"
        >
          Got It, Return to Workspace
        </button>
      </div>
    </div>
  );
}
