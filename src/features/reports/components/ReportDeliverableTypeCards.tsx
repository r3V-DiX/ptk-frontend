'use client';
// src/features/reports/components/ReportDeliverableTypeCards.tsx
// Purpose-built Deliverable Type Cards (Executive, Technical, Compliance)

import React from 'react';
import { Shield, FileCode2, CheckCircle2, Check } from 'lucide-react';
import type { ReportTemplate } from '../types';

export interface DeliverableCardOption {
  key: ReportTemplate;
  title: string;
  audience: string;
  badge: string;
  description: string;
  icon: React.ElementType;
  colorClass: string;
  borderClass: string;
  bgClass: string;
  highlights: string[];
}

export const DELIVERABLE_CARDS: DeliverableCardOption[] = [
  {
    key: 'executive_summary',
    title: 'Executive Summary',
    audience: 'Board & C-Level Leadership',
    badge: 'High-Level Risk',
    description: 'Concise, non-technical posture overview focusing on risk impact and business continuity.',
    icon: Shield,
    colorClass: 'text-indigo-400',
    borderClass: 'border-indigo-500/25',
    bgClass: 'bg-indigo-500/10',
    highlights: ['Strategic risk score', 'Critical vulnerability counts', 'Resource allocation priority'],
  },
  {
    key: 'technical_v2',
    title: 'Technical Assessment',
    audience: 'DevOps & Security Engineers',
    badge: 'Recommended',
    description: 'In-depth pentest findings with CVSS metrics, exploit evidence, and remediation code fixes.',
    icon: FileCode2,
    colorClass: 'text-sky-400',
    borderClass: 'border-sky-500/25',
    bgClass: 'bg-sky-500/10',
    highlights: ['Full exploit payloads', 'CVSS 3.1 telemetry', 'Remediation code guides'],
  },
  {
    key: 'compliance',
    title: 'Compliance & Audit',
    audience: 'GRC & Security Auditors',
    badge: 'Audit Ready',
    description: 'Structured deliverable mapped against OWASP Top 10, CWE IDs, and security benchmarks.',
    icon: CheckCircle2,
    colorClass: 'text-emerald-400',
    borderClass: 'border-emerald-500/25',
    bgClass: 'bg-emerald-500/10',
    highlights: ['OWASP Top 10 mapping', 'CWE taxonomy alignment', 'Pass/Fail posture breakdown'],
  },
];

interface ReportDeliverableTypeCardsProps {
  selectedTemplate: ReportTemplate;
  onSelectTemplate: (template: ReportTemplate) => void;
}

export function ReportDeliverableTypeCards({
  selectedTemplate,
  onSelectTemplate,
}: ReportDeliverableTypeCardsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
      {DELIVERABLE_CARDS.map((card) => {
        const isSelected = selectedTemplate === card.key;
        const Icon = card.icon;

        return (
          <button
            key={card.key}
            type="button"
            onClick={() => onSelectTemplate(card.key)}
            className={`relative p-4 rounded-2xl border text-left flex flex-col justify-between transition-all duration-150 cursor-pointer min-h-[160px] group active:scale-[0.99] ${
              isSelected
                ? 'bg-indigo-500/[0.08] border-indigo-500 shadow-md shadow-indigo-500/15 ring-1 ring-indigo-500/40'
                : 'bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] border-[var(--border-default)] hover:border-[var(--border-strong)]'
            }`}
          >
            {/* Top Row: Icon + Badges */}
            <div className="flex items-start justify-between gap-2 mb-3">
              <div className={`size-9 rounded-xl border flex items-center justify-center shrink-0 shadow-2xs ${card.bgClass} ${card.borderClass} ${card.colorClass}`}>
                <Icon size={18} strokeWidth={2.2} />
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                  {card.badge}
                </span>

                {isSelected && (
                  <div className="size-5 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow-xs">
                    <Check size={12} strokeWidth={3} />
                  </div>
                )}
              </div>
            </div>

            {/* Title & Description */}
            <div className="space-y-1 mb-3">
              <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] m-0 leading-tight">
                {card.title}
              </h3>
              <p className="text-[11px] text-[var(--text-muted)] m-0 leading-normal">
                {card.description}
              </p>
            </div>

            {/* Highlights List */}
            <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1">
              <span className="text-[9.5px] font-bold uppercase tracking-wider text-[var(--text-muted)] block">
                Audience: <strong className="text-[var(--text-secondary)] font-normal">{card.audience}</strong>
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
