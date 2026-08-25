'use client';
// src/components/billing/billing-faq.tsx
// Authoritative Pentoolkit V2 Subscription FAQs

import React, { useState } from 'react';
import { Question, CaretDown, CaretRight } from '@phosphor-icons/react';

interface FaqItem {
  q: string;
  a: string;
}

interface BillingFaqProps {
  faqs: FaqItem[];
}

export function BillingFaq({ faqs }: BillingFaqProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggleIndex = (idx: number) => {
    setOpenIndex((prev) => (prev === idx ? null : idx));
  };

  return (
    <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-6 sm:p-7 shadow-xs space-y-5">
      <div className="border-b border-[var(--border-subtle)] pb-4">
        <h2 className="text-base font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
          <Question size={18} className="text-indigo-400" />
          <span>Frequently Asked Questions</span>
        </h2>
        <p className="text-xs text-[var(--text-muted)] mt-1 m-0">
          Billing, quotas, invoicing, and subscription management details
        </p>
      </div>

      <div className="space-y-3">
        {faqs.map((faq, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div
              key={idx}
              className="rounded-xl border border-[var(--border-default)] overflow-hidden bg-[var(--bg-card)] transition-colors"
            >
              <button
                type="button"
                onClick={() => toggleIndex(idx)}
                className="w-full p-4 text-left flex items-center justify-between gap-4 cursor-pointer border-none bg-transparent hover:bg-[var(--bg-elevated)] transition-colors"
              >
                <span className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                  {faq.q}
                </span>
                {isOpen ? (
                  <CaretDown size={16} className="text-indigo-400 shrink-0" />
                ) : (
                  <CaretRight size={16} className="text-[var(--text-muted)] shrink-0" />
                )}
              </button>

              {isOpen && (
                <div className="p-4 pt-0 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/30">
                  <p className="m-0 pt-3">{faq.a}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
