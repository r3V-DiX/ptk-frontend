'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  ChevronDown,
  Search,
  Check,
  Cpu,
  ShieldAlert,
  ShieldCheck,
  Calendar,
  Layers,
  FileCode,
} from 'lucide-react';
import type { FirmwareAudit, FirmwareAsset } from '../types';

interface AuditSelectorProps {
  audits: FirmwareAudit[];
  selectedAuditId: string;
  onSelectAuditId: (auditId: string) => void;
  assets?: FirmwareAsset[] | Map<string, FirmwareAsset>;
  label?: string;
  disabled?: boolean;
  className?: string;
}

export function AuditSelector({
  audits,
  selectedAuditId,
  onSelectAuditId,
  assets,
  label = 'Selected Target:',
  disabled = false,
  className = '',
}: AuditSelectorProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Close dropdown on outside click or escape
  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  // Focus search input when popover opens
  useEffect(() => {
    if (open) {
      setTimeout(() => searchInputRef.current?.focus(), 50);
    } else {
      setSearch('');
    }
  }, [open]);

  const assetMap = useMemo(() => {
    if (assets instanceof Map) return assets;
    const map = new Map<string, FirmwareAsset>();
    if (Array.isArray(assets)) {
      assets.forEach((a) => map.set(a.id, a));
    }
    return map;
  }, [assets]);

  const selectedAudit = useMemo(() => {
    return audits.find((a) => a.id === selectedAuditId) || audits[0] || null;
  }, [audits, selectedAuditId]);

  const selectedAsset = useMemo(() => {
    if (!selectedAudit) return null;
    return selectedAudit.asset || assetMap.get(selectedAudit.asset_id) || null;
  }, [selectedAudit, assetMap]);

  const filteredAudits = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return audits;

    return audits.filter((audit) => {
      const a = audit.asset || assetMap.get(audit.asset_id);
      const auditId = audit.id.toLowerCase();
      const vendor = (a?.vendor || '').toLowerCase();
      const model = (a?.device_model || '').toLowerCase();
      const version = (a?.version || '').toLowerCase();
      const filename = (a?.filename || a?.original_filename || '').toLowerCase();
      const arch = (a?.architecture || '').toLowerCase();

      return (
        auditId.includes(q) ||
        vendor.includes(q) ||
        model.includes(q) ||
        version.includes(q) ||
        filename.includes(q) ||
        arch.includes(q)
      );
    });
  }, [audits, assetMap, search]);

  if (!audits || audits.length === 0) return null;

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '';
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getRiskBadge = (score: number = 0) => {
    if (score >= 70) {
      return (
        <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-500/15 dark:text-rose-400 dark:border-rose-500/30 shrink-0 shadow-2xs">
          {score} Risk
        </span>
      );
    }
    if (score >= 40) {
      return (
        <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30 shrink-0 shadow-2xs">
          {score} Risk
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20 shrink-0 shadow-2xs">
        {score} Risk
      </span>
    );
  };

  return (
    <div ref={containerRef} className={`relative flex items-center gap-2 ${className}`}>
      {label && (
        <span className="text-xs font-semibold text-[var(--text-secondary)] shrink-0 hidden sm:inline">
          {label}
        </span>
      )}

      {/* Combobox Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        className={`flex items-center justify-between gap-2.5 px-3.5 py-2 text-xs rounded-xl bg-[var(--bg-elevated)] border transition-all cursor-pointer disabled:opacity-50 min-w-[240px] sm:min-w-[320px] max-w-full text-left shadow-2xs ${
          open
            ? 'border-indigo-500 ring-2 ring-indigo-500/20 bg-[var(--bg-card)]'
            : 'border-[var(--border-default)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]'
        }`}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="size-6 rounded-lg bg-gradient-to-br from-indigo-500/20 to-violet-500/20 border border-indigo-500/30 text-indigo-400 flex items-center justify-center shrink-0">
            <Cpu size={13} strokeWidth={2.4} />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 truncate">
              <span className="font-bold text-[var(--text-primary)] text-xs truncate">
                {selectedAsset?.vendor && selectedAsset?.device_model && selectedAsset.vendor !== 'Generic'
                  ? `${selectedAsset.vendor} ${selectedAsset.device_model}`
                  : selectedAsset?.filename || selectedAsset?.original_filename || selectedAudit?.id || 'Target Binary'}
              </span>
              {selectedAsset?.version && (
                <span className="text-[10px] font-mono text-[var(--text-muted)] shrink-0">
                  v{selectedAsset.version.replace(/^v+/i, '')}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 text-[10px] font-mono text-[var(--text-muted)] truncate">
              {selectedAsset?.architecture && selectedAsset.architecture !== 'Unknown' && (
                <span>{selectedAsset.architecture} • </span>
              )}
              <span className="truncate">{selectedAsset?.original_filename || selectedAsset?.filename || selectedAudit?.id?.slice(0, 12)}</span>
            </div>
          </div>

          {getRiskBadge(selectedAudit?.risk_score)}
        </div>

        <ChevronDown
          size={15}
          className={`text-[var(--text-muted)] transition-transform shrink-0 ${open ? 'rotate-180 text-indigo-400' : ''}`}
        />
      </button>

      {/* Popover Dropdown Panel */}
      {open && (
        <div className="absolute right-0 top-full mt-2 w-[340px] sm:w-[420px] rounded-2xl bg-[var(--bg-card)] border border-[var(--border-strong)] shadow-2xl p-2 z-50 animate-in fade-in zoom-in-95 duration-150 space-y-2">
          {/* Quick Search Input */}
          <div className="relative px-1 pt-1">
            <Search size={13} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search vendor, model, filename, or ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-indigo-500 font-mono transition-colors"
            />
          </div>

          {/* Audits List */}
          <div className="max-h-[300px] overflow-y-auto space-y-1 pr-1" role="listbox">
            {filteredAudits.length === 0 ? (
              <div className="py-8 text-center text-xs text-[var(--text-muted)] font-mono">
                No matching firmware audits found
              </div>
            ) : (
              filteredAudits.map((a) => {
                const asset = a.asset || assetMap.get(a.asset_id);
                const isSelected = a.id === selectedAuditId;
                const hasVendorModel = asset && (asset.vendor !== 'Generic' || asset.device_model !== 'Embedded Device');
                const title = hasVendorModel
                  ? `${asset.vendor} ${asset.device_model}`
                  : asset?.filename || asset?.original_filename || a.id;

                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => {
                      onSelectAuditId(a.id);
                      setOpen(false);
                    }}
                    className={`w-full text-left p-2.5 rounded-xl transition-all cursor-pointer flex items-start justify-between gap-3 border ${
                      isSelected
                        ? 'bg-indigo-500/10 border-indigo-500/30 text-[var(--text-primary)]'
                        : 'bg-transparent border-transparent hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                    role="option"
                    aria-selected={isSelected}
                  >
                    <div className="min-w-0 space-y-1 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-xs text-[var(--text-primary)] truncate">
                          {title}
                        </span>
                        {asset?.version && (
                          <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-indigo-700 dark:text-indigo-400 border border-[var(--border-default)]">
                            v{asset.version.replace(/^v+/i, '')}
                          </span>
                        )}
                        {asset?.architecture && asset.architecture !== 'Unknown' && (
                          <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-transparent">
                            {asset.architecture}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 text-[11px] font-mono text-[var(--text-muted)] truncate flex-wrap">
                        <span className="truncate max-w-[180px]">
                          {asset?.original_filename || asset?.filename || 'firmware.bin'}
                        </span>
                        {asset?.file_size && (
                          <span>• {formatFileSize(asset.file_size)}</span>
                        )}
                        {a.total_findings > 0 && (
                          <span className="text-amber-700 dark:text-amber-400 font-bold">• {a.total_findings} CWEs</span>
                        )}
                        {a.secrets_count > 0 && (
                          <span className="text-rose-700 dark:text-rose-400 font-bold">• {a.secrets_count} secrets</span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1.5 shrink-0 pt-0.5">
                      {getRiskBadge(a.risk_score)}
                      {isSelected && (
                        <Check size={14} className="text-indigo-400 shrink-0 mt-1" />
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
