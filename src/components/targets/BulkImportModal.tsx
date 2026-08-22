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

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[1000] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-fadeUp"
    >
      <div
        ref={trapRef as React.Ref<HTMLDivElement>}
        role="dialog"
        aria-modal="true"
        aria-labelledby="bulk-import-title"
        className="w-full max-w-4xl max-h-[92vh] rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-2xl overflow-hidden flex flex-col transition-all"
      >
        {/* Header */}
        <div className="px-6 sm:px-8 py-5 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3.5">
            <div className="p-2.5 rounded-xl bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)] shadow-2xs">
              <FileSpreadsheet size={22} strokeWidth={2.2} />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 id="bulk-import-title" className="text-base sm:text-lg font-black text-[var(--text-primary)] m-0 leading-tight">
                  Bulk Target Import
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-[var(--bg-card)] border border-[var(--border-default)] text-[11px] font-mono font-bold text-[var(--text-secondary)]">
                  CSV / TEXT BATCH
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)] m-0 mt-1 leading-normal">
                Batch import apex domains, subdomains, subnets, IP addresses, and URL scopes in one pass.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-2 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer border border-transparent hover:border-[var(--border-default)]"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="px-6 sm:px-8 py-6 space-y-6 overflow-y-auto flex-1">
          {result ? (
            <div className="flex flex-col items-center justify-center py-10 space-y-6 text-center animate-fadeIn">
              <div
                className={`w-16 h-16 rounded-2xl flex items-center justify-center shadow-md ${
                  importFailed
                    ? 'bg-[var(--sev-critical-bg)] text-[var(--sev-critical-text)] border border-[var(--sev-critical-border)]'
                    : 'bg-[var(--status-success)]/10 text-[var(--status-success)] border border-[var(--status-success)]/30'
                }`}
              >
                {importFailed ? <AlertTriangle size={32} /> : <CheckCircle2 size={32} />}
              </div>

              <div>
                <h3 className="text-xl font-bold text-[var(--text-primary)] m-0">
                  {importFailed ? 'Bulk Import Failed' : 'Batch Import Completed Successfully'}
                </h3>
                <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1.5 max-w-md mx-auto">
                  {importFailed
                    ? (errorMessage || 'Unable to communicate with the target registry API. Verify your connection or try again.')
                    : 'All valid perimeter assets have been cataloged into your active organization inventory.'}
                </p>
                {!isPlatformAdmin && importFailed && errorMessage && (errorMessage.toLowerCase().includes('limit') || errorMessage.toLowerCase().includes('quota') || errorMessage.toLowerCase().includes('upgrade')) && (
                  <div className="pt-2">
                    <Link
                      href="/dashboard/billing"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary)]/90 text-white text-xs font-bold transition-all no-underline shadow-xs"
                    >
                      <span>Upgrade Plan</span>
                    </Link>
                  </div>
                )}

              </div>

              {/* Summary Stats Grid */}
              <div className="grid grid-cols-3 gap-4 w-full max-w-lg">
                <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-center shadow-2xs">
                  <span className="text-2xl font-black text-[var(--accent-primary-text)] block">
                    {result.created}
                  </span>
                  <span className="text-[11px] uppercase font-bold text-[var(--text-muted)] tracking-wider mt-0.5 block">
                    Added
                  </span>
                </div>
                <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-center shadow-2xs">
                  <span className="text-2xl font-black text-[var(--text-secondary)] block">
                    {result.duplicates}
                  </span>
                  <span className="text-[11px] uppercase font-bold text-[var(--text-muted)] tracking-wider mt-0.5 block">
                    Duplicates
                  </span>
                </div>
                <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-center shadow-2xs">
                  <span className="text-2xl font-black text-[var(--sev-critical-text)] block">
                    {result.errors}
                  </span>
                  <span className="text-[11px] uppercase font-bold text-[var(--text-muted)] tracking-wider mt-0.5 block">
                    Failed
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="px-8 py-2.5 rounded-xl text-xs font-bold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--text-inverse)] transition-all cursor-pointer shadow-xs"
              >
                Return to Target Inventory
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Textarea, File Upload & Scope Select */}
              <div className="lg:col-span-7 space-y-4 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label htmlFor="bulk-import-text" className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-1.5">
                      <Sparkles size={13} className="text-[var(--accent-primary-text)]" />
                      <span>Target Lines (One Asset Per Line)</span>
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleInsertSample}
                        className="px-2.5 py-1 rounded-md text-xs font-bold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--accent-primary-text)] border border-[var(--border-default)] hover:border-[var(--accent-border)] inline-flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs"
                      >
                        <Copy size={12} />
                        <span>Insert Sample</span>
                      </button>
                      {text && (
                        <button
                          type="button"
                          onClick={() => setText('')}
                          className="px-2 py-1 rounded-md text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--sev-critical-text)] hover:bg-[var(--sev-critical-bg)] border border-transparent hover:border-[var(--sev-critical-border)] inline-flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Trash2 size={12} />
                          <span>Clear</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Enhanced Textarea with prominent readable placeholder */}
                  <div className="relative">
                    <textarea
                      id="bulk-import-text"
                      autoFocus
                      placeholder={`example.com\napi.example.com\n192.168.1.0/24\n10.0.0.1\nhttps://app.test.com/login`}
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      rows={8}
                      className="w-full p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] text-sm font-mono text-[var(--text-primary)] outline-none transition-all shadow-2xs resize-none placeholder:text-[var(--text-secondary)]/50 placeholder:font-mono placeholder:text-sm placeholder:leading-relaxed leading-relaxed"
                    />
                    <div className="absolute right-3 bottom-3 pointer-events-none text-[11px] font-mono font-medium text-[var(--text-muted)] bg-[var(--bg-card)] px-2 py-0.5 rounded border border-[var(--border-subtle)]">
                      {preview.length} {preview.length === 1 ? 'line' : 'lines'}
                    </div>
                  </div>
                </div>

                {/* Drag & Drop File Upload Bar */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  className={`flex items-center justify-between p-3.5 rounded-xl border transition-all shadow-2xs ${
                    isDragging
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-subtle)]/50'
                      : 'bg-[var(--bg-elevated)] border-[var(--border-default)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 text-xs text-[var(--text-secondary)]">
                    <div className="p-1.5 rounded-lg bg-[var(--bg-card)] text-[var(--accent-primary-text)] border border-[var(--border-subtle)]">
                      <FileText size={16} />
                    </div>
                    <div>
                      <span className="font-semibold text-[var(--text-primary)] block">Upload Target File</span>
                      <span className="text-[11px] text-[var(--text-muted)] block">Supports .txt, .csv, and raw scan outputs</span>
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
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-default)] transition-colors cursor-pointer shadow-2xs"
                  >
                    <Upload size={13} />
                    <span>Browse File</span>
                  </button>
                </div>

                {/* Enhanced Target Scope Assignment Dropdown */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between">
                    <label htmlFor="bulk-import-group" className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-1.5">
                      <Layers size={13} className="text-[var(--accent-primary-text)]" />
                      <span>Assign to Project Scope (Optional)</span>
                    </label>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {groups.length} {groups.length === 1 ? 'group available' : 'groups available'}
                    </span>
                  </div>

                  <div className="relative">
                    <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none">
                      <FolderTree size={16} />
                    </div>
                    <select
                      id="bulk-import-group"
                      value={parentId}
                      onChange={(e) => setParentId(e.target.value)}
                      className="w-full pl-10 pr-10 py-3 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] text-xs sm:text-sm text-[var(--text-primary)] font-semibold outline-none cursor-pointer appearance-none transition-all shadow-2xs"
                    >
                      <option value="" className="bg-[var(--bg-card)] text-[var(--text-primary)] py-1">
                        — Standalone Inventory Targets (No Group) —
                      </option>
                      {groups.map((g) => (
                        <option key={g.id} value={g.id} className="bg-[var(--bg-card)] text-[var(--text-primary)] py-1 font-medium">
                          📁 {g.host} {g.name ? `(${g.name})` : ''}
                        </option>
                      ))}
                    </select>
                    <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none">
                      <ChevronDown size={16} />
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Live Detection Telemetry Preview Table */}
              <div className="lg:col-span-5 flex flex-col space-y-2 border-t lg:border-t-0 lg:border-l border-[var(--border-subtle)] pt-4 lg:pt-0 lg:pl-6">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] block">
                    Telemetry Stream Preview
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-md bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)]">
                      {validCount} Valid
                    </span>
                    {invalidCount > 0 && (
                      <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-md bg-[var(--sev-critical-bg)] text-[var(--sev-critical-text)] border border-[var(--sev-critical-border)]">
                        {invalidCount} Invalid
                      </span>
                    )}
                  </div>
                </div>

                {preview.length === 0 ? (
                  <div className="flex-1 min-h-[260px] rounded-xl border border-dashed border-[var(--border-default)] bg-[var(--bg-elevated)]/50 flex flex-col items-center justify-center p-6 text-center space-y-3">
                    <div className="p-3 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-muted)] shadow-2xs">
                      <Upload size={22} className="text-[var(--accent-primary-text)]" />
                    </div>
                    <div>
                      <p className="text-xs sm:text-sm font-bold text-[var(--text-primary)] m-0">
                        No Assets Detected Yet
                      </p>
                      <p className="text-xs text-[var(--text-muted)] max-w-xs mt-1 leading-relaxed">
                        Paste target domains or upload a discovery list on the left to verify automatic formatting.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 min-h-[260px] max-h-[360px] overflow-y-auto rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] divide-y divide-[var(--border-subtle)] shadow-2xs">
                    {preview.map((row, i) => (
                      <div
                        key={i}
                        className={`flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs transition-colors ${
                          row.valid ? 'hover:bg-[var(--bg-card)]' : 'bg-[var(--sev-critical-bg)]/40 text-[var(--sev-critical-text)]'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <span
                            className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0 ${
                              row.valid
                                ? 'text-[var(--accent-primary-text)] bg-[var(--accent-subtle)]'
                                : 'text-[var(--sev-critical-text)] bg-[var(--sev-critical-bg)]'
                            }`}
                          >
                            {row.valid ? '✓' : '✕'}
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

        {/* Footer Actions */}
        {!result && (
          <div className="px-6 sm:px-8 py-4 sm:py-5 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-between flex-shrink-0">
            <div className="hidden sm:flex items-center gap-2 text-xs text-[var(--text-muted)]">
              <HelpCircle size={14} />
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
                className="px-5 py-2.5 rounded-xl text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] transition-colors cursor-pointer shadow-2xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleImport}
                disabled={!validCount || saving}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--text-inverse)] disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer shadow-xs"
              >
                {saving ? (
                  <>
                    <span className="w-3.5 h-3.5 rounded-full border-2 border-transparent border-t-white animate-spin" />
                    <span>Processing Batch...</span>
                  </>
                ) : (
                  <>
                    <Upload size={14} />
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
