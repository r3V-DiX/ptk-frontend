'use client';
// src/app/dashboard/reports/ReportsExportButtons.tsx
// Modernized Pentoolkit V2 Report Export Buttons & Dropdown Controls

import React, { useState, useRef, useEffect } from 'react';
import {
  Download,
  FileText,
  FileCode,
  Table as TableIcon,
  ChevronDown,
  Loader2,
  Copy,
  Check,
} from 'lucide-react';

const FORMATS = [
  {
    key: 'pdf' as const,
    label: 'PDF Document',
    shortLabel: 'PDF',
    color: '#B45309',
    icon: FileText,
  },
  {
    key: 'html' as const,
    label: 'Interactive HTML',
    shortLabel: 'HTML',
    color: '#6366F1',
    icon: FileCode,
  },
  {
    key: 'docx' as const,
    label: 'Word Document (DOCX)',
    shortLabel: 'DOCX',
    color: '#2563EB',
    icon: FileText,
  },
  {
    key: 'csv' as const,
    label: 'CSV Telemetry Data',
    shortLabel: 'CSV',
    color: '#047857',
    icon: TableIcon,
  },
  {
    key: 'json' as const,
    label: 'JSON Payload',
    shortLabel: 'JSON',
    color: '#8B5CF6',
    icon: FileCode,
  },
] as const;

type FormatKey = typeof FORMATS[number]['key'];

interface Props {
  scanId: string;
  downloading: Record<string, boolean>;
  onDownload: (e: React.MouseEvent, scanId: string, format: FormatKey) => void;
  vertical?: boolean;
}

export default function ReportsExportButtons({
  scanId,
  downloading,
  onDownload,
  vertical,
}: Props) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const isPdfBusy = Boolean(downloading[`${scanId}-pdf`]);
  const isHtmlBusy = Boolean(downloading[`${scanId}-html`]);
  const isAnyBusy = Object.keys(downloading).some((k) => k.startsWith(`${scanId}-`) && downloading[k]);

  const handleCopyLink = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(`${window.location.origin}/dashboard/reports/${scanId}`);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  if (vertical) {
    return (
      <div className="flex flex-col gap-1.5 w-full" onClick={(e) => e.stopPropagation()}>
        {FORMATS.map(({ key, label, shortLabel, icon: Icon, color }) => {
          const busy = Boolean(downloading[`${scanId}-${key}`]);
          return (
            <button
              key={key}
              type="button"
              onClick={(e) => onDownload(e, scanId, key)}
              disabled={busy}
              className="inline-flex items-center justify-between w-full h-8 px-3 rounded-lg text-xs font-semibold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-default)] transition-all cursor-pointer disabled:opacity-50"
            >
              <div className="flex items-center gap-2">
                {busy ? (
                  <Loader2 size={13} className="animate-spin" style={{ color }} />
                ) : (
                  <Icon size={13} style={{ color }} />
                )}
                <span>{label}</span>
              </div>
              <span className="font-mono text-[10px] text-[var(--text-muted)] uppercase">
                {shortLabel}
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative inline-flex items-center gap-1.5"
      onClick={(e) => e.stopPropagation()}
    >
      {/* 1. Quick PDF Download Button */}
      <button
        type="button"
        disabled={isPdfBusy}
        onClick={(e) => onDownload(e, scanId, 'pdf')}
        title="Download PDF deliverable"
        className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl text-xs font-bold bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-default)] hover:border-[var(--border-strong)] transition-all cursor-pointer shadow-2xs disabled:opacity-50"
      >
        {isPdfBusy ? (
          <Loader2 size={13} className="animate-spin text-amber-500" />
        ) : (
          <FileText size={14} className="text-amber-500" />
        )}
        <span>PDF</span>
      </button>

      {/* 2. Quick HTML Download Button */}
      <button
        type="button"
        disabled={isHtmlBusy}
        onClick={(e) => onDownload(e, scanId, 'html')}
        title="Download Interactive HTML"
        className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl text-xs font-bold bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-default)] hover:border-[var(--border-strong)] transition-all cursor-pointer shadow-2xs disabled:opacity-50"
      >
        {isHtmlBusy ? (
          <Loader2 size={13} className="animate-spin text-indigo-400" />
        ) : (
          <FileCode size={14} className="text-indigo-400" />
        )}
        <span>HTML</span>
      </button>

      {/* 3. Export Dropdown Trigger */}
      <button
        type="button"
        onClick={() => setDropdownOpen((v) => !v)}
        title="Export options & formats"
        aria-haspopup="menu"
        aria-expanded={dropdownOpen}
        className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-bold bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)] hover:border-[var(--border-strong)] transition-all cursor-pointer shadow-2xs"
      >
        {isAnyBusy ? (
          <Loader2 size={13} className="animate-spin text-indigo-400" />
        ) : (
          <Download size={13} className="text-[var(--text-muted)]" />
        )}
        <span>Export</span>
        <ChevronDown size={12} className="text-[var(--text-muted)]" />
      </button>

      {/* 4. Formats Dropdown Menu */}
      {dropdownOpen && (
        <div className="absolute right-0 top-full mt-2 w-56 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-2xl z-50 p-1.5 space-y-1 animate-fadeUp">
          <div className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Export Format
          </div>

          {FORMATS.map(({ key, label, shortLabel, icon: Icon, color }) => {
            const busy = Boolean(downloading[`${scanId}-${key}`]);
            return (
              <button
                key={key}
                type="button"
                onClick={(e) => {
                  onDownload(e, scanId, key);
                  setDropdownOpen(false);
                }}
                disabled={busy}
                className="w-full px-2.5 py-2 rounded-xl text-left text-xs font-medium flex items-center justify-between hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer border-none bg-transparent disabled:opacity-50"
              >
                <div className="flex items-center gap-2">
                  {busy ? (
                    <Loader2 size={14} className="animate-spin" style={{ color }} />
                  ) : (
                    <Icon size={14} style={{ color }} />
                  )}
                  <span className="text-[var(--text-primary)] font-semibold">{label}</span>
                </div>
                <span className="font-mono text-[10px] text-[var(--text-muted)]">
                  {shortLabel}
                </span>
              </button>
            );
          })}

          <div className="border-t border-[var(--border-subtle)] my-1 pt-1">
            <button
              type="button"
              onClick={handleCopyLink}
              className="w-full px-2.5 py-2 rounded-xl text-left text-xs font-medium flex items-center justify-between hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer border-none bg-transparent"
            >
              <div className="flex items-center gap-2">
                {copiedLink ? (
                  <Check size={14} className="text-emerald-400" />
                ) : (
                  <Copy size={14} className="text-[var(--text-muted)]" />
                )}
                <span>{copiedLink ? 'Link Copied!' : 'Copy Report Link'}</span>
              </div>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
