// Path: src/components/new-scan/components/TargetStep.tsx
// Authoritative Pentoolkit V2 Compact Target Scope Step with Big Input & Realtime Asset Auto-Match

'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Crosshair,
  UploadCloud,
  Search,
  X,
  Layers,
  Globe,
  HardDrive,
  Check,
  ArrowRight,
  Sparkles,
  Database,
  Trash2,
} from 'lucide-react';
import { type ScanMode } from './ModeSwitcher';
import { TargetSidebarCards } from './TargetSidebarCards';
import { targetsAPI } from '@/features/targets/services/targets.service';
import { relativeTime } from '@/lib/utils/time';
import { cn } from '@/lib/cn';

export type TargetType = 'domain' | 'ip' | 'cidr' | 'url' | 'unknown';

interface SavedTarget {
  id: string;
  host: string;
  name?: string;
  is_group?: boolean;
  last_scanned_at?: string | null;
}

interface TargetStepProps {
  mode: ScanMode;
  target: string;
  setTarget: (v: string) => void;
  targets: string;
  setTargets: (v: string) => void;
  error: string | null;
  clearError: () => void;
  onTargetSelect?: (host: string, id: string) => void;
  onSubmit?: (overrideTarget?: string) => void;
}

export function classifyTarget(raw: string): { type: TargetType; label: string; isValid: boolean } | null {
  const v = raw.trim();
  if (!v) return null;

  if (v.startsWith('http://') || v.startsWith('https://')) {
    return { type: 'url', label: 'URL', isValid: true };
  }

  const ipv4CidrRegex = /^(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}\/(?:[0-9]|[1-2][0-9]|3[0-2])$/;
  if (ipv4CidrRegex.test(v)) {
    return { type: 'cidr', label: 'CIDR Range', isValid: true };
  }

  const ipv4Regex = /^(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;
  if (ipv4Regex.test(v)) {
    return { type: 'ip', label: 'IP Address', isValid: true };
  }

  const domainRegex = /^(localhost|(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,})$/;
  if (domainRegex.test(v)) {
    return { type: 'domain', label: 'Domain', isValid: true };
  }

  return { type: 'unknown', label: 'Target', isValid: false };
}

export default function TargetStep({
  mode,
  target,
  setTarget,
  targets,
  setTargets,
  error,
  clearError,
  onTargetSelect,
  onSubmit,
}: TargetStepProps) {
  const isMultiInitial = mode === 'bulk' || (targets.includes('\n') && targets.split('\n').filter(Boolean).length > 1);
  const [scopeMode, setScopeMode] = useState<'single' | 'multiple'>(isMultiInitial ? 'multiple' : 'single');
  const [inputValue, setInputValue] = useState(target || '');
  const [savedTargets, setSavedTargets] = useState<SavedTarget[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus input automatically on page load
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Sync scopeMode when mode changes
  useEffect(() => {
    if (mode === 'bulk') {
      setScopeMode('multiple');
    }
  }, [mode]);

  // Load existing assets for instant search matching
  useEffect(() => {
    targetsAPI
      .list({ limit: 200 })
      .then((res) => {
        const list = (res.items as unknown as SavedTarget[]) || [];
        setSavedTargets(list.filter((t) => !t.is_group));
      })
      .catch(() => setSavedTargets([]));
  }, []);

  // Filter matching assets as the user types
  const matchingAssets = useMemo(() => {
    const q = inputValue.trim().toLowerCase();
    if (!q || q.length < 2) return [];
    return savedTargets
      .filter((t) => t.host.toLowerCase().includes(q) || (t.name && t.name.toLowerCase().includes(q)))
      .slice(0, 4);
  }, [inputValue, savedTargets]);

  const classified = useMemo(() => classifyTarget(inputValue), [inputValue]);

  // Handle proceed on Single / Multiple Target
  const handleProceed = (overrideTarget?: string) => {
    if (scopeMode === 'multiple') {
      const list = targets.split('\n').map((l) => l.trim()).filter(Boolean);
      if (list.length === 0) return;
      setTarget(list[0]);
      setTargets(list.join('\n'));
      clearError();
      setShowSuggestions(false);
      if (onSubmit) {
        onSubmit();
      }
      return;
    }
    const val = (overrideTarget || inputValue).trim();
    if (!val) return;
    setInputValue(val);
    setTarget(val);
    setTargets(val);
    clearError();
    setShowSuggestions(false);
    if (onSubmit) {
      onSubmit(val);
    }
  };

  const handleSelectAsset = (asset: SavedTarget) => {
    setInputValue(asset.host);
    setTarget(asset.host);
    setTargets(asset.host);
    if (onTargetSelect) {
      onTargetSelect(asset.host, asset.id);
    }
    clearError();
    setShowSuggestions(false);
    if (onSubmit) {
      onSubmit(asset.host);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = (event.target?.result as string) || '';
      const lines = content
        .split(/[\r\n,]+/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length > 0) {
        setScopeMode('multiple');
        setTargets(lines.join('\n'));
        setTarget(lines[0]);
        clearError();
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const targetCount = scopeMode === 'multiple'
    ? targets.split('\n').filter((t) => t.trim()).length
    : (inputValue.trim() || target.trim() ? 1 : 0);

  const isValid = targetCount > 0 && (scopeMode === 'multiple' || Boolean(classified?.isValid || target.trim()));

  const assetTypeLabel = useMemo(() => {
    if (scopeMode === 'multiple') {
      const lines = targets.split('\n').filter((t) => t.trim());
      if (lines.length === 0) return '—';
      const types = new Set(lines.map((l) => classifyTarget(l)?.label || 'Target'));
      return types.size === 1 ? Array.from(types)[0] : 'Mixed Scope';
    }
    return classified?.label || (target.trim() ? classifyTarget(target)?.label || 'Domain' : '—');
  }, [scopeMode, targets, classified, target]);

  const estimatedAssets = useMemo(() => {
    if (targetCount === 0) return '—';
    if (scopeMode === 'multiple') {
      return `${targetCount} target${targetCount > 1 ? 's' : ''}`;
    }
    if (inputValue.includes('/24')) return '256 hosts (CIDR)';
    if (inputValue.includes('/16')) return '65,536 hosts';
    return '1 asset';
  }, [targetCount, scopeMode, inputValue]);

  return (
    <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* ── LEFT COLUMN: Target Scope Card (Compact & High Impact) ──── */}
      <div className="lg:col-span-8 p-5 sm:p-6 rounded-3xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs space-y-5">
        {/* Header & Mode Switcher Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-2xl bg-indigo-500/10 text-indigo-500 border border-indigo-500/20 flex items-center justify-center shrink-0 shadow-2xs">
              <Crosshair size={20} strokeWidth={2.4} />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)] m-0">
                Target Scope
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-0.5 m-0">
                Define the domain, IP address, URL, or CIDR range for assessment.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Scope Mode Pills */}
            <div className="flex items-center gap-1 p-1 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/50">
              <button
                type="button"
                onClick={() => setScopeMode('single')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  scopeMode === 'single'
                    ? 'bg-gradient-to-r from-indigo-500/15 to-violet-500/15 text-indigo-400 border border-indigo-500/30 shadow-2xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Crosshair size={13} />
                <span>Single</span>
              </button>
              <button
                type="button"
                onClick={() => setScopeMode('multiple')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  scopeMode === 'multiple'
                    ? 'bg-gradient-to-r from-indigo-500/15 to-violet-500/15 text-indigo-400 border border-indigo-500/30 shadow-2xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Layers size={13} />
                <span>Multiple (Bulk)</span>
              </button>
            </div>

            {/* Import Manifest Button */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept=".txt,.csv"
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] transition cursor-pointer shadow-2xs"
              title="Upload text or CSV manifest"
            >
              <UploadCloud size={13} className="text-indigo-400" />
              <span>Import</span>
            </button>
          </div>
        </div>

        {/* ── Big Input Field with Inline Continue Button ───────────── */}
        {scopeMode === 'single' ? (
          <div className="space-y-3 relative">
            <div className="relative flex items-center">
              <div
                className={cn(
                  'flex items-center w-full h-14 sm:h-16 rounded-2xl border bg-[var(--bg-elevated)] px-4 sm:px-5 transition-all shadow-xs',
                  error
                    ? 'border-rose-500 ring-2 ring-rose-500/20'
                    : 'border-[var(--border-default)] focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20'
                )}
              >
                <Search size={20} className="text-indigo-400 mr-3 shrink-0" strokeWidth={2.4} />

                <input
                  ref={inputRef}
                  autoFocus
                  type="text"
                  value={inputValue}
                  onChange={(e) => {
                    setInputValue(e.target.value);
                    setTarget(e.target.value);
                    clearError();
                    setShowSuggestions(true);
                  }}
                  onFocus={() => setShowSuggestions(true)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      e.stopPropagation();
                      handleProceed();
                    }
                  }}
                  placeholder="Enter domain, IP address, URL, or CIDR range..."
                  className="flex-1 bg-transparent border-0 outline-none text-base sm:text-lg font-mono font-bold text-[var(--text-primary)] placeholder:font-sans placeholder:text-xs sm:placeholder:text-sm placeholder:font-normal placeholder:text-[var(--text-muted)] min-w-0"
                />

                {/* Target Type Badge */}
                {classified?.isValid && (
                  <span className="hidden sm:inline-flex items-center text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 mr-2 shrink-0">
                    {classified.label}
                  </span>
                )}

                {inputValue && (
                  <button
                    type="button"
                    onClick={() => {
                      setInputValue('');
                      setTarget('');
                      clearError();
                    }}
                    className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] transition cursor-pointer mr-2"
                  >
                    <X size={16} />
                  </button>
                )}

                {/* Next / Continue Action Button (Big & Prominent) */}
                <button
                  type="button"
                  onClick={() => handleProceed()}
                  disabled={!inputValue.trim()}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 sm:py-3 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-400 hover:to-violet-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-black shadow-md shadow-indigo-500/25 transition-all cursor-pointer shrink-0"
                >
                  <span>Continue</span>
                  <ArrowRight size={15} strokeWidth={2.6} />
                </button>
              </div>
            </div>

            {/* Instant Real-Time Asset Match Suggestions */}
            {showSuggestions && matchingAssets.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1 z-30 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xl overflow-hidden divide-y divide-[var(--border-subtle)] animate-in fade-in zoom-in-95 duration-150">
                <div className="p-2.5 bg-[var(--bg-elevated)]/50 flex items-center justify-between text-[11px] font-bold text-[var(--text-muted)]">
                  <span className="flex items-center gap-1.5 text-indigo-400">
                    <Sparkles size={13} />
                    Matching Workspace Inventory Assets ({matchingAssets.length})
                  </span>
                  <span className="text-[10px] text-[var(--text-muted)]">Click to auto-select</span>
                </div>
                {matchingAssets.map((asset) => (
                  <div
                    key={asset.id}
                    onClick={() => handleSelectAsset(asset)}
                    className="p-3 hover:bg-[var(--bg-elevated)]/80 cursor-pointer flex items-center justify-between transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="size-7 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center shrink-0">
                        <Globe size={14} />
                      </div>
                      <div>
                        <span className="font-mono text-xs font-bold text-[var(--text-primary)] block">
                          {asset.host}
                        </span>
                        {asset.name && (
                          <span className="text-[10px] text-[var(--text-muted)] block">
                            Asset: {asset.name}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {asset.last_scanned_at && (
                        <span className="text-[10px] font-mono text-[var(--text-muted)] hidden sm:inline">
                          Scanned {relativeTime(asset.last_scanned_at)}
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded-md bg-indigo-500/15 text-indigo-400 text-[11px] font-bold">
                        Select &amp; Next
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Clickable Example Chips */}
            <div className="flex items-center gap-2 flex-wrap text-xs text-[var(--text-muted)] pt-0.5">
              <span className="font-medium text-[11px]">Examples:</span>
              {['example.com', '192.168.1.1', '10.0.0.0/24', 'https://app.example.com'].map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => {
                    setInputValue(ex);
                    setTarget(ex);
                    clearError();
                  }}
                  className="px-2.5 py-0.5 rounded-lg font-mono text-[11px] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] border border-[var(--border-subtle)] transition cursor-pointer"
                >
                  {ex}
                </button>
              ))}
            </div>
          </div>
        ) : (
          /* Multiple Targets (Bulk) Mode */
          <div className="space-y-3">
            <textarea
              rows={5}
              placeholder="Paste targets (one per line):&#10;api.example.com&#10;192.168.1.0/24&#10;https://portal.myorg.io"
              value={targets}
              onChange={(e) => {
                setTargets(e.target.value);
                const first = e.target.value.split('\n').map((l) => l.trim()).filter(Boolean)[0] || '';
                setTarget(first);
                clearError();
              }}
              className="w-full p-4 text-xs font-mono rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-indigo-500 transition shadow-2xs"
            />
            <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span>{targets.split('\n').filter((l) => l.trim()).length} targets loaded</span>
              <button
                type="button"
                onClick={() => handleProceed()}
                disabled={!targets.trim()}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-400 hover:to-violet-500 disabled:opacity-40 text-white font-bold transition cursor-pointer shadow-md shadow-indigo-500/25"
              >
                {mode === 'schedule' ? 'Continue to Recurrence \u2192' : 'Continue to Scan Profile \u2192'}
              </button>
            </div>
          </div>
        )}

        {/* Validation / Error Notice */}
        {error && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-400 text-xs font-medium">
            {error}
          </div>
        )}
      </div>

      {/* ── RIGHT COLUMN: Sidebar Cards (Compact) ────────────────────── */}
      <div className="lg:col-span-4">
        <TargetSidebarCards
          targetCount={targetCount}
          assetTypeLabel={assetTypeLabel}
          estimatedAssets={estimatedAssets}
          isValid={isValid}
        />
      </div>
    </div>
  );
}
