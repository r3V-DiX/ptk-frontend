'use client';

import React from 'react';
import Link from 'next/link';
import { UploadCloud, ArrowRight, LucideIcon } from 'lucide-react';

interface FirmwareEmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  onUploadClick: () => void;
  actionLabel?: string;
  secondaryActionLabel?: string;
  secondaryActionHref?: string;
  badge?: string;
}

export function FirmwareEmptyState({
  icon: Icon,
  title,
  description,
  onUploadClick,
  actionLabel = 'Upload Firmware Image',
  secondaryActionLabel = 'Go to Dashboard',
  secondaryActionHref = '/firmware/dashboard',
  badge = 'Zero Audits Available',
}: FirmwareEmptyStateProps) {
  return (
    <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-8 sm:p-12 text-center shadow-xs flex flex-col items-center justify-center space-y-5 animate-in fade-in duration-200">
      {/* Glowing Icon Container */}
      <div className="relative">
        <div className="size-16 sm:size-20 rounded-3xl bg-gradient-to-br from-indigo-500/20 via-violet-500/15 to-blue-500/10 border border-indigo-500/30 text-indigo-400 flex items-center justify-center shadow-lg shadow-indigo-500/10">
          <Icon size={32} strokeWidth={2} />
        </div>
      </div>

      {/* Title & Description */}
      <div className="space-y-2 max-w-md mx-auto">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 mb-1">
          {badge}
        </div>
        <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)] m-0">
          {title}
        </h3>
        <p className="text-xs sm:text-[13px] text-[var(--text-muted)] leading-relaxed m-0">
          {description}
        </p>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <button
          type="button"
          onClick={onUploadClick}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-600 hover:to-violet-700 text-white shadow-md shadow-indigo-500/25 transition-all cursor-pointer hover:scale-[1.02] active:scale-[0.98]"
        >
          <UploadCloud size={16} strokeWidth={2.2} />
          <span>{actionLabel}</span>
        </button>

        {secondaryActionHref && (
          <Link
            href={secondaryActionHref}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer"
          >
            <span>{secondaryActionLabel}</span>
            <ArrowRight size={13} />
          </Link>
        )}
      </div>
    </div>
  );
}
