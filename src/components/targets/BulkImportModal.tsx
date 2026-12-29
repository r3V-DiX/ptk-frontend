'use client';
// src/components/targets/BulkImportModal.tsx

import React, { useState, useMemo, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useAuth } from '@/contexts/auth-context';
import { ptkClient } from '@/lib/api/client';
import type { ApiTarget } from '@/app/dashboard/targets/shared';

import { extractApiError } from '@/lib/utils/api-error';
import TypeBadge from './TypeBadge';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import {
  UploadSimple as Upload,
  FileCsv as FileSpreadsheet,
  X,
  CheckCircle as CheckCircle2,
  Check,
  Warning as AlertTriangle,
  CaretDown as ChevronDown,
  FileText,
  Trash as Trash2,
  Question as HelpCircle,
  Copy,
  Stack as Layers,
  Sparkle as Sparkles,
  FolderSimple as FolderTree,
} from '@phosphor-icons/react';

function detectType(raw: string): string | null {
  const h = raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/$/, '');
  if (!h) return null;
  if (/^[\d.:]+\/\d+$/.test(h)) return 'cidr';
  if (/\//.test(h)) return 'url';
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(h)) return 'ip';
  if (h.includes(':')) return 'ipv6';
  const dots = (h.match(/\./g) ?? []).length;
  if (dots >= 2) return 'subdomain';
  if (dots === 1) return 'domain';
  return null;
}

interface PreviewRow {
  raw: string;
  host: string;
  type: string | null;
  valid: boolean;
}

interface Props {
  groups: ApiTarget[];
  onClose: () => void;
  onCreated: (targets: ApiTarget[]) => void;
  initialText?: string;
}

export default function BulkImportModal({ groups, onClose, onCreated, initialText }: Props) {
  const { isPlatformAdmin } = useAuth();
  const [text, setText] = useState(initialText ?? '');
  const [parentId, setParentId] = useState('');

  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<{ created: number; duplicates: number; errors: number } | null>(null);
  const [importFailed, setImportFailed] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const trapRef = useFocusTrap(true);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (initialText) setText(initialText);
  }, [initialText]);

  const preview: PreviewRow[] = useMemo(() => {
    return text
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 200)
      .map((raw) => {
        const host = raw
          .toLowerCase()
          .replace(/^https?:\/\//, '')
          .replace(/\/$/, '');
        const type = detectType(raw);
        return { raw, host, type, valid: !!type };
      });
  }, [text]);

  const validCount = preview.filter((r) => r.valid).length;
  const invalidCount = preview.filter((r) => !r.valid).length;

  const handleFileProcess = (file: File) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        setText(content);
      }
    };
    reader.readAsText(file);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFileProcess(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileProcess(file);
  };

  const handleInsertSample = () => {
    const sample = [
      'pentoolkit.com',
      'api.pentoolkit.com',
      'app.pentoolkit.com/auth',
      '192.168.1.0/24',
      '203.0.113.10',
    ].join('\n');
    setText(sample);
  };

  const handleImport = async () => {
    if (!validCount || saving) return;
    setSaving(true);
    try {
      const hosts = preview.filter((r) => r.valid).map((r) => r.raw);
      const res = await ptkClient.post('/api/v2/targets/bulk', {
        hosts,
        parent_id: parentId || null,
      });
      const data = res.data as {
        created: ApiTarget[];
        duplicates: string[];
        errors: string[];
        summary: { created: number; duplicates: number; errors: number };
      };
      setResult({
        created: data.summary.created,
        duplicates: data.summary.duplicates,
        errors: data.summary.errors,
      });
      if (data.created.length > 0) onCreated(data.created);
    } catch (err: unknown) {
      setImportFailed(true);
      setErrorMessage(extractApiError(err, 'Failed to import targets'));
      setResult({ created: 0, duplicates: 0, errors: validCount });
    } finally {
      setSaving(false);
    }
  };

  const hasText = text.length > 0;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="bim-backdrop fixed inset-0 z-[1000] bg-black/60 backdrop-blur-md flex items-center justify-center p-4 sm:p-6"
    >
      <style>{`
        @keyframes bim-backdrop-in { from { opacity: 0 } to { opacity: 1 } }
        @keyframes bim-modal-in { from { opacity: 0; transform: translateY(18px) scale(.97) } to { opacity: 1; transform: none } }
        @keyframes bim-row-in { from { opacity: 0; transform: translateY(6px) } to { opacity: 1; transform: none } }
        @keyframes bim-pop { 0% { transform: scale(.6); opacity: 0 } 60% { transform: scale(1.08); opacity: 1 } 100% { transform: scale(1) } }
        @keyframes bim-float { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-5px) } }
        @keyframes bim-sheen { from { background-position: 200% 0 } to { background-position: -200% 0 } }
        @keyframes bim-ring { 0% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--accent-primary) 40%, transparent) } 100% { box-shadow: 0 0 0 14px transparent } }
        .bim-backdrop { animation: bim-backdrop-in 220ms ease-out both }
        .bim-modal { animation: bim-modal-in 380ms cubic-bezier(.16,1,.3,1) both }
        .bim-row { animation: bim-row-in 280ms cubic-bezier(.16,1,.3,1) both }
        .bim-pop { animation: bim-pop 520ms cubic-bezier(.34,1.56,.64,1) both }
        .bim-float { animation: bim-float 3.4s ease-in-out infinite }
        .bim-ring { animation: bim-ring 1.8s ease-out infinite }
        .bim-fade { animation: bim-row-in 360ms cubic-bezier(.16,1,.3,1) both }
        .bim-btn-primary { position: relative; overflow: hidden; transition: transform 180ms ease, box-shadow 250ms ease, background-color 200ms ease, opacity 200ms ease }
        .bim-btn-primary:not(:disabled):hover { transform: translateY(-1px); box-shadow: 0 12px 26px -10px color-mix(in srgb, var(--accent-primary) 70%, transparent) }
        .bim-btn-primary:not(:disabled):active { transform: translateY(0) scale(.98) }
        .bim-btn-primary:not(:disabled)::after { content: ''; position: absolute; inset: 0; background: linear-gradient(105deg, transparent 35%, rgba(255,255,255,.28) 50%, transparent 65%); background-size: 200% 100%; opacity: 0; transition: opacity 200ms }
        .bim-btn-primary:not(:disabled):hover::after { opacity: 1; animation: bim-sheen 1.4s linear infinite }
        .bim-lift { transition: transform 200ms ease, border-color 200ms ease, box-shadow 250ms ease, background-color 200ms ease }
        .bim-lift:hover { transform: translateY(-1px); border-color: var(--accent-border); box-shadow: 0 8px 20px -14px color-mix(in srgb, var(--accent-primary) 60%, transparent) }
        .bim-lift:active { transform: scale(.98) }
        @media (prefers-reduced-motion: reduce) { .bim-backdrop,.bim-modal,.bim-row,.bim-pop,.bim-float,.bim-ring,.bim-fade,.bim-btn-primary::after { animation: none !important } .bim-lift,.bim-btn-primary { transition: none !important } }
      `}</style>

      <div
        ref={trapRef as React.Ref<HTMLDivElement>}
        role="dialog"
        aria-modal="true"
        aria-labelledby="bulk-import-title"
        className="bim-modal relative w-full max-w-4xl max-h-[92vh] rounded-3xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-[0_40px_90px_-30px_rgba(0,0,0,0.55)] overflow-hidden flex flex-col"
      >
        {/* Accent hairline */}
        <span aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--accent-primary)] to-transparent opacity-70" />

        {/* Header */}
        <div className="relative px-6 sm:px-8 py-5 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-between gap-4 flex-shrink-0">
          <div className="flex items-center gap-4 min-w-0">
            <div className="relative shrink-0 w-12 h-12 rounded-2xl bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)] flex items-center justify-center shadow-[0_8px_22px_-12px_var(--accent-primary)]">
              <FileSpreadsheet size={24} weight="duotone" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 id="bulk-import-title" className="text-lg sm:text-xl font-black tracking-tight text-[var(--text-primary)] m-0 leading-tight">
                  Bulk Target Import
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-[var(--bg-card)] border border-[var(--border-default)] text-[10px] font-mono font-bold tracking-[0.12em] text-[var(--text-secondary)]">
                  CSV / TEXT BATCH
                </span>
              </div>
              <p className="text-xs sm:text-[13px] text-[var(--text-muted)] m-0 mt-1 leading-normal">
                Batch import apex domains, subdomains, subnets, IP addresses, and URL scopes in one pass.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="bim-lift shrink-0 w-10 h-10 inline-flex items-center justify-center rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] bg-[var(--bg-card)] border border-[var(--border-default)] cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/50"
          >
            <X size={18} weight="bold" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="px-6 sm:px-8 py-6 overflow-y-auto flex-1">
          {result ? (
            <div className="flex flex-col items-center justify-center py-8 space-y-6 text-center">
              <div className="relative">
                <div
                  className={`bim-pop w-20 h-20 rounded-3xl flex items-center justify-center ${
                    importFailed
                      ? 'bg-[var(--sev-critical-bg)] text-[var(--sev-critical-text)] border border-[var(--sev-critical-border)]'
                      : 'bg-[var(--status-success)]/10 text-[var(--status-success)] border border-[var(--status-success)]/30'
                  }`}
                >
                  {importFailed ? <AlertTriangle size={38} weight="duotone" /> : <CheckCircle2 size={38} weight="duotone" />}
                </div>
                {!importFailed && <span aria-hidden="true" className="bim-ring absolute inset-0 rounded-3xl" />}
              </div>

              <div className="bim-fade" style={{ animationDelay: '120ms' }}>
                <h3 className="text-xl sm:text-2xl font-black tracking-tight text-[var(--text-primary)] m-0">
                  {importFailed ? 'Bulk Import Failed' : 'Batch Import Completed'}
                </h3>
                <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-2 max-w-md mx-auto leading-relaxed">
                  {importFailed
                    ? (errorMessage || 'Unable to communicate with the target registry API. Verify your connection or try again.')
                    : 'All valid perimeter assets have been cataloged into your active organization inventory.'}
                </p>
                {!isPlatformAdmin && importFailed && errorMessage && (errorMessage.toLowerCase().includes('limit') || errorMessage.toLowerCase().includes('quota') || errorMessage.toLowerCase().includes('upgrade')) && (
                  <div className="pt-3">
                    <Link
                      href="/dashboard/billing"
                      className="bim-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--text-inverse)] text-xs font-bold no-underline"
                    >
                      <span>Upgrade Plan</span>
                    </Link>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-3 sm:gap-4 w-full max-w-lg">
                {[
                  { label: 'Added', value: result.created, tone: 'text-[var(--accent-primary-text)]' },
                  { label: 'Duplicates', value: result.duplicates, tone: 'text-[var(--text-secondary)]' },
                  { label: 'Failed', value: result.errors, tone: 'text-[var(--sev-critical-text)]' },
                ].map((s, i) => (
                  <div
                    key={s.label}
                    className="bim-fade bim-lift p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-center"
                    style={{ animationDelay: `${200 + i * 90}ms` }}
                  >
                    <span className={`text-3xl font-black font-mono block ${s.tone}`}>{s.value}</span>
                    <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] tracking-[0.14em] mt-1 block">
                      {s.label}
                    </span>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={onClose}
                className="bim-btn-primary bim-fade px-8 py-3 rounded-xl text-xs font-bold bg-[var(--accent-primary)] text-[var(--text-inverse)] cursor-pointer"
                style={{ animationDelay: '480ms' }}
              >
                Return to Target Inventory
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* Left: Textarea, upload, scope */}
              <div className="lg:col-span-7 space-y-5 flex flex-col">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="bulk-import-text" className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--text-secondary)] flex items-center gap-1.5">
                      <Sparkles size={14} weight="duotone" className="text-[var(--accent-primary-text)]" />
                      <span>Target Lines (One Asset Per Line)</span>
                    </label>
                    <div className="flex items-center gap-2">
                      {hasText && (
                        <button
                          type="button"
                          onClick={() => setText('')}
                          className="bim-fade px-2 py-1 rounded-lg text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--sev-critical-text)] hover:bg-[var(--sev-critical-bg)] border border-transparent hover:border-[var(--sev-critical-border)] inline-flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Trash2 size={12} />
                          <span>Clear</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleInsertSample}
                        className="bim-lift px-3 py-1.5 rounded-lg text-xs font-bold bg-[var(--bg-card)] text-[var(--accent-primary-text)] border border-[var(--border-default)] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Copy size={12} weight="bold" />
                        <span>Insert Sample</span>
                      </button>
                    </div>
                  </div>

                  <div className="ptk-qin relative rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)]">
                    <textarea
                      id="bulk-import-text"
                      autoFocus
                      placeholder={`example.com\napi.example.com\n192.168.1.0/24\n10.0.0.1\nhttps://app.test.com/login`}
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      rows={8}
                      spellCheck={false}
                      className="relative z-[1] block w-full p-4 pb-12 rounded-2xl bg-transparent text-sm font-mono text-[var(--text-primary)] outline-none resize-none placeholder:text-[var(--text-muted)]/70 placeholder:font-mono leading-relaxed"
                    />
                    <div className="absolute right-3 bottom-3 z-[2] pointer-events-none text-[11px] font-mono font-medium text-[var(--text-muted)] bg-[var(--bg-elevated)] px-2 py-0.5 rounded-md border border-[var(--border-subtle)] tabular-nums">
                      {preview.length} {preview.length === 1 ? 'line' : 'lines'}
                    </div>
                  </div>
                </div>

                {/* Drag & drop upload */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border transition-all duration-300 ${
                    isDragging
                      ? 'border-[var(--accent-primary)] border-dashed bg-[var(--accent-subtle)] scale-[1.01] shadow-[0_14px_30px_-18px_var(--accent-primary)]'
                      : 'bg-[var(--bg-elevated)] border-[var(--border-default)] hover:border-[var(--accent-border)]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-10 h-10 shrink-0 rounded-xl bg-[var(--bg-card)] text-[var(--accent-primary-text)] border border-[var(--border-subtle)] flex items-center justify-center transition-transform duration-300 ${isDragging ? 'scale-110' : ''}`}>
                      <FileText size={18} weight="duotone" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[13px] font-semibold text-[var(--text-primary)] block">
                        {isDragging ? 'Drop file to load targets' : 'Upload Target File'}
                      </span>
                      <span className="text-[11px] text-[var(--text-muted)] block truncate">Supports .txt, .csv, and raw scan outputs</span>
                    </div>
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".txt,.csv,.log"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="bim-lift shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-default)] cursor-pointer"
                  >
                    <Upload size={14} weight="bold" />
                    <span>Browse File</span>
                  </button>
                </div>

                {/* Scope select */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="bulk-import-group" className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--text-secondary)] flex items-center gap-1.5">
                      <Layers size={14} weight="duotone" className="text-[var(--accent-primary-text)]" />
                      <span>Assign to Project Scope (Optional)</span>
                    </label>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {groups.length} {groups.length === 1 ? 'group available' : 'groups available'}
                    </span>
                  </div>

                  <div className="ptk-qin relative rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)]">
                    <div className="absolute left-3.5 top-1/2 -translate-y-1/2 z-[2] text-[var(--text-muted)] pointer-events-none">
                      <FolderTree size={17} weight="duotone" />
                    </div>
                    <select
                      id="bulk-import-group"
                      value={parentId}
                      onChange={(e) => setParentId(e.target.value)}
                      className="relative z-[1] w-full pl-11 pr-11 py-3.5 rounded-2xl bg-transparent text-sm text-[var(--text-primary)] font-semibold outline-none cursor-pointer appearance-none"
                    >
                      <option value="">— Standalone Inventory Targets (No Group) —</option>
                      {groups.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.host}{g.name ? ` (${g.name})` : ''}
                        </option>
                      ))}
                    </select>
                    <div className="absolute right-3.5 top-1/2 -translate-y-1/2 z-[2] text-[var(--text-muted)] pointer-events-none">
                      <ChevronDown size={16} weight="bold" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: live preview */}
              <div className="lg:col-span-5 flex flex-col gap-2.5 border-t lg:border-t-0 lg:border-l border-[var(--border-subtle)] pt-5 lg:pt-0 lg:pl-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                    Telemetry Stream Preview
                  </span>
                  <div className="flex items-center gap-2">
                    <span
                      key={validCount}
                      className="bim-pop text-[11px] font-mono font-bold px-2.5 py-1 rounded-full bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)] tabular-nums"
                    >
                      {validCount} Valid
                    </span>
                    {invalidCount > 0 && (
                      <span
                        key={`i${invalidCount}`}
                        className="bim-pop text-[11px] font-mono font-bold px-2.5 py-1 rounded-full bg-[var(--sev-critical-bg)] text-[var(--sev-critical-text)] border border-[var(--sev-critical-border)] tabular-nums"
                      >
                        {invalidCount} Invalid
                      </span>
                    )}
                  </div>
                </div>

                {preview.length === 0 ? (
                  <div className="flex-1 min-h-[280px] rounded-2xl border border-dashed border-[var(--border-default)] bg-[var(--bg-elevated)]/60 flex flex-col items-center justify-center p-6 text-center gap-4">
                    <div className="bim-float w-14 h-14 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--accent-primary-text)] flex items-center justify-center shadow-[0_14px_30px_-18px_var(--accent-primary)]">
                      <Upload size={24} weight="duotone" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[var(--text-primary)] m-0">No Assets Detected Yet</p>
                      <p className="text-xs text-[var(--text-muted)] max-w-xs mt-1.5 leading-relaxed">
                        Paste target domains or upload a discovery list on the left to verify automatic formatting.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 min-h-[280px] max-h-[380px] overflow-y-auto rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] divide-y divide-[var(--border-subtle)]">
                    {preview.map((row, i) => (
                      <div
                        key={`${i}-${row.raw}`}
                        className={`bim-row flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs transition-colors ${
                          row.valid ? 'hover:bg-[var(--bg-card)]' : 'bg-[var(--sev-critical-bg)]/40 text-[var(--sev-critical-text)]'
                        }`}
                        style={{ animationDelay: `${Math.min(i, 12) * 28}ms` }}
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <span
                            className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 ${
                              row.valid
                                ? 'text-[var(--accent-primary-text)] bg-[var(--accent-subtle)]'
                                : 'text-[var(--sev-critical-text)] bg-[var(--sev-critical-bg)]'
                            }`}
                          >
                            {row.valid ? <Check size={11} weight="bold" /> : <X size={11} weight="bold" />}
                          </span>
                          <span className="font-mono text-xs text-[var(--text-primary)] truncate font-medium">
                            {row.host}
                          </span>
                        </div>
                        {row.type && <TypeBadge type={row.type} size="sm" />}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {!result && (
          <div className="px-6 sm:px-8 py-4 sm:py-5 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-between gap-4 flex-shrink-0">
            <div className="hidden sm:flex items-center gap-2 text-xs text-[var(--text-muted)]">
              <HelpCircle size={15} weight="duotone" />
              <span>
                {preview.length > 0
                  ? `${preview.length} total entries detected (${validCount} ready)`
                  : 'Batch limits: Up to 200 targets per import session'}
              </span>
            </div>

            <div className="flex items-center gap-3 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="bim-lift px-5 py-2.5 rounded-xl text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-card)] border border-[var(--border-default)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleImport}
                disabled={!validCount || saving}
                className="bim-btn-primary inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold bg-[var(--accent-primary)] text-[var(--text-inverse)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                {saving ? (
                  <>
                    <span className="w-3.5 h-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                    <span>Processing Batch...</span>
                  </>
                ) : (
                  <>
                    <Upload size={14} weight="bold" />
                    <span>Import {validCount} Target{validCount !== 1 ? 's' : ''}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
