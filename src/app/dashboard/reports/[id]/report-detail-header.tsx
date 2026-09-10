'use client';
// src/app/dashboard/reports/[id]/report-detail-header.tsx
// Authoritative Pentoolkit V2 Report Detail Header

import React from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, FileText, Clock, Shield, Share2 } from 'lucide-react';
import ReportsExportButtons from '../ReportsExportButtons';
import { fmtDate } from './report-components';
import { getToolDisplayName } from '@/lib/config/tools';

interface ReportDetailHeaderProps {
  scanId: string;
  target: string;
  tools: string[];
  status: string;
  completedAt: string | null | undefined;
  totalFindings: number;
  downloading: Record<string, boolean>;
  onDownload: (e: React.MouseEvent, sid: string, format: 'html' | 'pdf' | 'docx' | 'csv' | 'json') => Promise<void>;
  onShare?: () => void;
}

export function ReportDetailHeader({
  scanId,
  target,
  tools,
  status,
  completedAt,
  totalFindings,
  downloading,
  onDownload,
  onShare,
}: ReportDetailHeaderProps) {
  const router = useRouter();
  const isCompleted = status?.toLowerCase() === 'completed' || status?.toLowerCase() === 'ready';

  return (
    <div className="space-y-4">
      {/* Back Button */}
      <button
        type="button"
        onClick={() => router.push('/dashboard/reports')}
        className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer bg-transparent border-none p-0"
      >
        <ArrowLeft size={16} />
        <span>Back to Reports</span>
      </button>

      {/* Hero Header Card */}
      <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-6 sm:p-7 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center gap-3.5 flex-wrap">
              <div className="size-12 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center shrink-0">
                <FileText size={24} strokeWidth={2.4} />
              </div>
              <div>
                <h1 className="text-2xl sm:text-[28px] font-black tracking-tight font-mono text-[var(--text-primary)] m-0 flex items-center gap-3 flex-wrap">
                  <span>{target || 'Target Assessment'}</span>
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold font-sans border shadow-2xs ${
                      isCompleted
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                        : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                    }`}
                  >
                    <span
                      className={`size-2 rounded-full ${
                        isCompleted ? 'bg-emerald-400 shadow-sm shadow-emerald-400/50' : 'bg-rose-400'
                      }`}
                    />
                    <span className="capitalize">{status || 'Ready'}</span>
                  </span>
                </h1>
                <p className="text-xs font-mono text-[var(--text-muted)] mt-1 m-0">
                  Scan Reference: {scanId}
                </p>
              </div>
            </div>

            {/* Assessment Scope & Timing Chips */}
            <div className="flex items-center gap-2.5 flex-wrap pt-1">
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
                <Clock size={13} className="text-indigo-400" />
                <span>Finished {fmtDate(completedAt)}</span>
              </div>
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
                <Shield size={13} className="text-emerald-400" />
                <span className="font-bold font-mono">{totalFindings}</span>
                <span>Discovered Finding{totalFindings !== 1 ? 's' : ''}</span>
              </div>
              {(tools ?? []).slice(0, 4).map((t) => (
                <span
                  key={t}
                  className="px-2.5 py-1 rounded-lg text-xs font-mono font-semibold text-[var(--text-muted)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
                >
                  {getToolDisplayName(t)}
                </span>
              ))}
            </div>
          </div>

          {/* Export & Share Action Controls */}
          <div className="flex items-center gap-2.5 self-start lg:self-auto shrink-0 flex-wrap">
            {onShare && (
              <button
                type="button"
                onClick={onShare}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl text-xs font-bold bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/25 transition-all cursor-pointer shadow-2xs"
              >
                <Share2 size={14} />
                <span>Share Deliverable</span>
              </button>
            )}
            <ReportsExportButtons scanId={scanId} downloading={downloading} onDownload={onDownload} />
          </div>
        </div>
      </div>
    </div>
  );
}
