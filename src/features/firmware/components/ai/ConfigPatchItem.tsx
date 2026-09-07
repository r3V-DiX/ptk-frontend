'use client';

import React, { useState } from 'react';
import {
  FileCode2,
  Check,
  Copy,
  AlertTriangle,
  ShieldCheck,
  Columns2,
  Maximize2,
  FileCheck2,
} from 'lucide-react';
import type { RemediationConfigPatch } from '../../types';

interface ConfigPatchItemProps {
  patch: RemediationConfigPatch;
  index: number;
}

export function ConfigPatchItem({ patch, index }: ConfigPatchItemProps) {
  const [copiedType, setCopiedType] = useState<'fix' | 'path' | null>(null);
  const [viewMode, setViewMode] = useState<'split' | 'stacked' | 'fix-only'>('split');

  const handleCopy = (text: string, type: 'fix' | 'path', e?: React.MouseEvent) => {
    e?.stopPropagation();
    navigator.clipboard.writeText(text);
    setCopiedType(type);
    setTimeout(() => setCopiedType(null), 2000);
  };

  const hasCurrent = Boolean(patch.current_content?.trim());
  const hasRecommended = Boolean(patch.recommended_content?.trim());

  return (
    <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden shadow-xs hover:border-indigo-500/30 transition-all">
      {/* ── Card Header ────────────────────────────────────────── */}
      <div className="px-4 py-3 bg-[var(--bg-elevated)] border-b border-[var(--border-default)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="size-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
            <FileCode2 size={16} />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-xs font-bold text-[var(--text-primary)] truncate">
                {patch.file_path}
              </span>
              <button
                type="button"
                onClick={(e) => handleCopy(patch.file_path, 'path', e)}
                className="text-[var(--text-muted)] hover:text-indigo-400 transition-colors cursor-pointer"
                title="Copy File Path"
              >
                {copiedType === 'path' ? (
                  <Check size={12} className="text-emerald-400" />
                ) : (
                  <Copy size={12} />
                )}
              </button>
            </div>
            {patch.description && (
              <p className="text-[11px] text-[var(--text-secondary)] font-sans m-0 line-clamp-1">
                {patch.description}
              </p>
            )}
          </div>
        </div>

        {/* View Mode Controls & Copy Actions */}
        <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
          {hasCurrent && hasRecommended && (
            <div className="flex items-center bg-[var(--bg-card)] rounded-lg border border-[var(--border-default)] p-0.5 text-[10px] font-mono">
              <button
                type="button"
                onClick={() => setViewMode('split')}
                className={`px-2 py-1 rounded-md transition-colors flex items-center gap-1 cursor-pointer ${
                  viewMode === 'split'
                    ? 'bg-indigo-500/20 text-indigo-300 font-bold'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
                title="Side-by-side comparison"
              >
                <Columns2 size={11} />
                <span className="hidden md:inline">Split</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('stacked')}
                className={`px-2 py-1 rounded-md transition-colors flex items-center gap-1 cursor-pointer ${
                  viewMode === 'stacked'
                    ? 'bg-indigo-500/20 text-indigo-300 font-bold'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
                title="Stacked full-width view"
              >
                <Maximize2 size={11} />
                <span className="hidden md:inline">Stacked</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('fix-only')}
                className={`px-2 py-1 rounded-md transition-colors flex items-center gap-1 cursor-pointer ${
                  viewMode === 'fix-only'
                    ? 'bg-emerald-500/20 text-emerald-300 font-bold'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
                title="View only hardened fix"
              >
                <FileCheck2 size={11} />
                <span className="hidden md:inline">Fix Only</span>
              </button>
            </div>
          )}

          {patch.recommended_content && (
            <button
              type="button"
              onClick={(e) => handleCopy(patch.recommended_content || '', 'fix', e)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-bold bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-600 dark:text-emerald-300 transition-all cursor-pointer shadow-2xs"
              title="Copy hardened patch to clipboard"
            >
              {copiedType === 'fix' ? (
                <>
                  <Check size={13} className="text-emerald-500" />
                  <span>Copied Patch</span>
                </>
              ) : (
                <>
                  <Copy size={13} />
                  <span>Copy Fix</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* ── Card Body (Code Panes) ─────────────────────────────────── */}
      <div className="p-4 bg-[var(--bg-card)]">
        {viewMode === 'split' && hasCurrent && hasRecommended && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Current / Insecure Pane */}
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400 font-mono text-[11px] font-bold">
                <AlertTriangle size={13} />
                <span>CURRENT (INSECURE)</span>
              </div>
              <div className="rounded-xl border border-rose-500/25 bg-[var(--bg-primary)] p-3 overflow-x-auto shadow-2xs">
                <pre className="font-mono text-xs text-rose-600 dark:text-rose-300 leading-relaxed m-0 whitespace-pre">
                  <code>{patch.current_content}</code>
                </pre>
              </div>
            </div>

            {/* Hardened / Recommended Fix Pane */}
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400 font-mono text-[11px] font-bold">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck size={14} />
                  <span>HARDENED FIX (RECOMMENDED)</span>
                </div>
              </div>
              <div className="rounded-xl border border-emerald-500/30 bg-[var(--bg-primary)] p-3 overflow-x-auto shadow-2xs">
                <pre className="font-mono text-xs text-emerald-600 dark:text-emerald-300 leading-relaxed m-0 whitespace-pre">
                  <code>{patch.recommended_content}</code>
                </pre>
              </div>
            </div>
          </div>
        )}

        {viewMode === 'stacked' && (
          <div className="space-y-4">
            {hasCurrent && (
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400 font-mono text-[11px] font-bold">
                  <AlertTriangle size={13} />
                  <span>CURRENT (INSECURE CONFIGURATION)</span>
                </div>
                <div className="rounded-xl border border-rose-500/25 bg-[var(--bg-primary)] p-3.5 overflow-x-auto shadow-2xs">
                  <pre className="font-mono text-xs text-rose-600 dark:text-rose-300 leading-relaxed m-0 whitespace-pre">
                    <code>{patch.current_content}</code>
                  </pre>
                </div>
              </div>
            )}

            {hasRecommended && (
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-mono text-[11px] font-bold">
                  <ShieldCheck size={14} />
                  <span>HARDENED FIX (RECOMMENDED)</span>
                </div>
                <div className="rounded-xl border border-emerald-500/30 bg-[var(--bg-primary)] p-3.5 overflow-x-auto shadow-2xs">
                  <pre className="font-mono text-xs text-emerald-600 dark:text-emerald-300 leading-relaxed m-0 whitespace-pre">
                    <code>{patch.recommended_content}</code>
                  </pre>
                </div>
              </div>
            )}
          </div>
        )}

        {viewMode === 'fix-only' && hasRecommended && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400 font-mono text-[11px] font-bold">
              <div className="flex items-center gap-1.5">
                <ShieldCheck size={14} />
                <span>HARDENED FIX (READY TO DEPLOY)</span>
              </div>
              <span className="text-[10px] text-[var(--text-muted)] font-mono">
                {patch.file_path}
              </span>
            </div>
            <div className="rounded-xl border border-emerald-500/30 bg-[var(--bg-primary)] p-4 overflow-x-auto shadow-2xs">
              <pre className="font-mono text-xs text-emerald-600 dark:text-emerald-300 leading-relaxed m-0 whitespace-pre">
                <code>{patch.recommended_content}</code>
              </pre>
            </div>
          </div>
        )}

        {(!hasCurrent || !hasRecommended) && (
          <div className="rounded-xl border border-emerald-500/30 bg-[var(--bg-primary)] p-3.5 overflow-x-auto shadow-2xs">
            <pre className="font-mono text-xs text-emerald-600 dark:text-emerald-300 leading-relaxed m-0 whitespace-pre">
              <code>{patch.recommended_content || patch.current_content}</code>
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
