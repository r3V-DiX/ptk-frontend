'use client';
// Path: src/features/pqc/components/PqcDiffPanel.tsx
// Scan-to-scan cryptographic regression diff viewer and exporter.

import React, { useState } from 'react';
import { GitCompare, Download, ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';
import { usePqcScanDiff } from '../hooks';
import { pqcApi } from '../api';
import type { PqcScan } from '../types';
import { SeverityBadge, ClassificationBadge } from './PqcStatusBadge';
import { extractApiError } from '@/lib/utils/api-error';

interface PqcDiffPanelProps {
  projectId: string;
  scans: PqcScan[];
}

export function PqcDiffPanel({ projectId, scans }: PqcDiffPanelProps) {
  const completedScans = scans.filter((s) => s.status === 'completed');
  const [currentScanId, setCurrentScanId] = useState<string>(completedScans[0]?.id ?? '');
  const [baselineScanId, setBaselineScanId] = useState<string>('');
  const [exportError, setExportError] = useState('');
  const [exporting, setExporting] = useState<'docx' | 'pdf' | null>(null);

  const effectiveCurrent = currentScanId || completedScans[0]?.id || '';
  const { data: diff, isLoading, error } = usePqcScanDiff(
    projectId,
    effectiveCurrent,
    baselineScanId || undefined,
    Boolean(effectiveCurrent),
  );

  const handleDiffExport = async (format: 'docx' | 'pdf') => {
    if (!effectiveCurrent) return;
    setExportError('');
    setExporting(format);
    try {
      await pqcApi.downloadDiffExport(projectId, effectiveCurrent, format, baselineScanId || undefined);
    } catch (err) {
      setExportError(extractApiError(err, `Failed to export diff ${format.toUpperCase()}.`));
    } finally {
      setExporting(null);
    }
  };

  if (completedScans.length === 0) {
    return (
      <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] p-6 text-center text-xs text-[var(--text-muted)]">
        Complete at least one scan to view scan-to-scan PQC regression diffs.
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] p-5 flex flex-col gap-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-[var(--border-subtle)]">
        <div className="flex items-center gap-2.5">
          <GitCompare size={16} className="text-indigo-600 dark:text-indigo-400" />
          <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">Scan-to-Scan Regression Diff</h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={effectiveCurrent}
            onChange={(e) => setCurrentScanId(e.target.value)}
            className="h-8 px-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs text-[var(--text-primary)]"
          >
            {completedScans.map((s) => (
              <option key={s.id} value={s.id}>
                Current: {s.source} ({s.id.slice(0, 8)}) — {new Date(s.created_at).toLocaleString()}
              </option>
            ))}
          </select>

          <select
            value={baselineScanId}
            onChange={(e) => setBaselineScanId(e.target.value)}
            className="h-8 px-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs text-[var(--text-primary)]"
          >
            <option value="">Baseline: Auto (Previous Completed)</option>
            {completedScans
              .filter((s) => s.id !== effectiveCurrent)
              .map((s) => (
                <option key={s.id} value={s.id}>
                  Baseline: {s.source} ({s.id.slice(0, 8)}) — {new Date(s.created_at).toLocaleString()}
                </option>
              ))}
          </select>

          <button
            type="button"
            disabled={exporting !== null}
            onClick={() => handleDiffExport('docx')}
            className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer disabled:opacity-50"
          >
            <Download size={12} />
            <span>{exporting === 'docx' ? 'Exporting...' : 'Diff DOCX'}</span>
          </button>
          <button
            type="button"
            disabled={exporting !== null}
            onClick={() => handleDiffExport('pdf')}
            className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer disabled:opacity-50"
          >
            <Download size={12} />
            <span>{exporting === 'pdf' ? 'Exporting...' : 'Diff PDF'}</span>
          </button>
        </div>
      </div>

      {exportError && (
        <div className="px-3 py-2 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-400">
          {exportError}
        </div>
      )}

      {isLoading && <div className="text-xs text-[var(--text-muted)] py-4">Computing scan diff...</div>}
      {error && (
        <div className="text-xs text-rose-700 dark:text-rose-400 py-2">
          {extractApiError(error, 'Unable to load scan diff.')}
        </div>
      )}

      {diff && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)]">
              <div className="text-[11px] font-semibold text-[var(--text-muted)] uppercase">New Findings</div>
              <div className="text-lg font-black text-rose-700 dark:text-rose-400 font-mono mt-0.5">{diff.summary.new_count}</div>
            </div>
            <div className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)]">
              <div className="text-[11px] font-semibold text-[var(--text-muted)] uppercase">Fixed Findings</div>
              <div className="text-lg font-black text-emerald-700 dark:text-emerald-400 font-mono mt-0.5">{diff.summary.fixed_count}</div>
            </div>
            <div className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)]">
              <div className="text-[11px] font-semibold text-[var(--text-muted)] uppercase">Unchanged</div>
              <div className="text-lg font-black text-[var(--text-primary)] font-mono mt-0.5">{diff.summary.unchanged_count}</div>
            </div>
            <div className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)]">
              <div className="text-[11px] font-semibold text-[var(--text-muted)] uppercase">Risk Delta</div>
              <div className="flex items-center gap-1 text-lg font-black font-mono mt-0.5">
                {diff.summary.risk_delta > 0 ? (
                  <span className="text-rose-700 dark:text-rose-400 inline-flex items-center gap-1">
                    <ArrowUpRight size={16} /> +{diff.summary.risk_delta}
                  </span>
                ) : diff.summary.risk_delta < 0 ? (
                  <span className="text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                    <ArrowDownRight size={16} /> {diff.summary.risk_delta}
                  </span>
                ) : (
                  <span className="text-[var(--text-secondary)] inline-flex items-center gap-1">
                    <Minus size={16} /> 0
                  </span>
                )}
              </div>
            </div>
          </div>

          {diff.new_findings.length > 0 && (
            <div className="flex flex-col gap-2">
              <h4 className="text-xs font-bold text-rose-700 dark:text-rose-400 uppercase tracking-wider m-0">
                New Regressions ({diff.new_findings.length})
              </h4>
              <div className="divide-y divide-[var(--border-subtle)] rounded-lg border border-[var(--border-default)] overflow-hidden">
                {diff.new_findings.map((item, idx) => (
                  <div key={`${item.rule_id}-${idx}`} className="p-3 bg-[var(--bg-elevated)] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <SeverityBadge severity={item.severity} />
                      <span className="text-xs font-mono font-semibold text-[var(--text-primary)] truncate">{item.rule_id}</span>
                      <ClassificationBadge classification={item.classification} />
                    </div>
                    <span className="text-[11px] font-mono text-[var(--text-muted)]">
                      {item.asset_stable_key || item.asset_type}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {diff.fixed_findings.length > 0 && (
            <div className="flex flex-col gap-2">
              <h4 className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider m-0">
                Resolved Findings ({diff.fixed_findings.length})
              </h4>
              <div className="divide-y divide-[var(--border-subtle)] rounded-lg border border-[var(--border-default)] overflow-hidden">
                {diff.fixed_findings.map((item, idx) => (
                  <div key={`${item.rule_id}-${idx}`} className="p-3 bg-[var(--bg-elevated)] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <SeverityBadge severity={item.severity} />
                      <span className="text-xs font-mono font-semibold text-[var(--text-primary)] truncate">{item.rule_id}</span>
                    </div>
                    <span className="text-[11px] font-mono text-[var(--text-muted)]">
                      {item.asset_stable_key || item.asset_type}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
