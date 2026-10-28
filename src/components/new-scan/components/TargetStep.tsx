// Path: src/components/new-scan/components/TargetStep.tsx
// Authoritative Pentoolkit V2 Target Scope Step with Realtime Auto-Match & Pre-Flight Guidance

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
  Server,
  Link2,
  ShieldCheck,
  Clock,
} from 'lucide-react';
import { type ScanMode } from './ModeSwitcher';
import { TargetSidebarCards } from './TargetSidebarCards';
import { targetsAPI } from '@/features/targets/services/targets.service';
import { relativeTime } from '@/lib/utils/time';
import { cn } from '@/lib/cn';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';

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
  onScopeModeChange?: (scopeMode: 'single' | 'multiple') => void;
}

export function classifyTarget(raw: string): { type: TargetType; label: string; isValid: boolean } | null {
  const v = raw.trim();
  if (!v) return null;

  if (v.startsWith('http://') || v.startsWith('https://')) {
    return { type: 'url', label: 'Web URL', isValid: true };
  }

  const ipv4CidrRegex = /^(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}\/(?:[0-9]|[1-2][0-9]|3[0-2])$/;
  if (ipv4CidrRegex.test(v)) {
    return { type: 'cidr', label: 'CIDR Subnet', isValid: true };
  }

  const ipv4Regex = /^(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;
  if (ipv4Regex.test(v)) {
    return { type: 'ip', label: 'IP Address', isValid: true };
  }

  const domainRegex = /^(localhost|(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,})$/;
  if (domainRegex.test(v)) {
    return { type: 'domain', label: 'Domain', isValid: true };
  }

  return { type: 'unknown', label: 'Custom Target', isValid: false };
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
  onScopeModeChange,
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
    } else if (mode === 'single' && !targets.includes('\n')) {
      setScopeMode('single');
    }
  }, [mode, targets]);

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
      .slice(0, 5);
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
    clearError();
    setShowSuggestions(false);
    if (onTargetSelect) {
      onTargetSelect(asset.host, asset.id);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (!content) return;

      const lines = content
        .split(/[\r\n,]+/)
        .map((l) => l.trim())
        .filter((l) => l && !l.startsWith('#'));

      if (lines.length === 0) return;

      setTargets(lines.join('\n'));
      setTarget(lines[0]);
      setInputValue(lines[0]);
      setScopeMode('multiple');
      onScopeModeChange?.('multiple');
      clearError();
    };
    reader.readAsText(file);
  };

  const targetCount = useMemo(() => {
    if (scopeMode === 'multiple') {
      return targets.split('\n').map((l) => l.trim()).filter(Boolean).length;
    }
    return inputValue.trim() ? 1 : 0;
  }, [scopeMode, targets, inputValue]);

  const isValid = useMemo(() => {
    if (scopeMode === 'multiple') {
      return targetCount > 0;
    }
    return Boolean(classified?.isValid);
  }, [scopeMode, targetCount, classified]);

  const assetTypeLabel = useMemo(() => {
    if (scopeMode === 'multiple') {
      const list = targets.split('\n').map((l) => l.trim()).filter(Boolean);
      if (list.length === 0) return '—';
      const types = new Set(list.map((item) => classifyTarget(item)?.label || 'Target'));
      return types.size === 1 ? Array.from(types)[0] : 'Mixed Fleet';
    }
    return classified?.label || (target.trim() ? classifyTarget(target)?.label || 'Domain' : '—');
  }, [scopeMode, targets, classified, target]);

  const estimatedAssets = useMemo(() => {
    if (targetCount === 0) return '—';
    if (scopeMode === 'multiple') {
      return `${targetCount} target${targetCount > 1 ? 's' : ''}`;
    }
    if (inputValue.includes('/24')) return '256 hosts (CIDR /24)';
    if (inputValue.includes('/16')) return '65,536 hosts (CIDR /16)';
    return '1 primary host';
  }, [targetCount, scopeMode, inputValue]);

  const errorTitle = error
    ? error.includes('provide at least one target')
      ? 'Target Required'
      : error.includes('invalid')
      ? 'Invalid Target Format'
      : error.includes('Maximum')
      ? 'Target Limit Exceeded'
      : 'Target Error'
    : undefined;

  return (
    <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-5 items-start text-[var(--text-primary)]">
      {/* ── LEFT COLUMN: Target Definition Card ──── */}
      <div className="lg:col-span-8 p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xs flex flex-col gap-5">
        {/* Header & Mode Switcher Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--accent-primary-text)] flex items-center justify-center shrink-0 shadow-2xs">
              <Crosshair size={20} />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)] m-0 leading-tight">
                Target Scope
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5 m-0 font-normal">
                Define the domain, IP address, URL, or CIDR range for assessment.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 self-start sm:self-auto flex-wrap">
            {/* Scope Mode Pills */}
            <div className="flex items-center gap-1 p-1 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]">
              <button
                type="button"
                onClick={() => {
                  setScopeMode('single');
                  onScopeModeChange?.('single');
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  scopeMode === 'single'
                    ? 'bg-[var(--accent-primary)] text-white shadow-2xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Crosshair size={13} />
                <span>Single Target</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setScopeMode('multiple');
                  onScopeModeChange?.('multiple');
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  scopeMode === 'multiple'
                    ? 'bg-[var(--accent-primary)] text-white shadow-2xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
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
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] transition cursor-pointer shadow-2xs"
              title="Upload text or CSV manifest"
            >
              <UploadCloud size={13} className="text-[var(--accent-primary)]" />
              <span>Import List</span>
            </button>
          </div>
        </div>

        {/* ── Main Input Field Area ───────────── */}
        {scopeMode === 'single' ? (
          <div className="flex flex-col gap-4 relative">
            {/* Hero Input Box */}
            <div className="relative flex items-center">
              <div
                className={cn(
                  'flex items-center w-full h-14 sm:h-16 rounded-2xl border bg-[var(--bg-elevated)] px-4 sm:px-5 transition-all shadow-2xs',
                  error
                    ? 'border-[var(--danger)] ring-2 ring-[var(--danger)]/20'
                    : 'border-[var(--border-default)] focus-within:border-[var(--accent-primary)] focus-within:ring-2 focus-within:ring-[var(--accent-primary)]/15'
                )}
              >
                <Search size={20} className="text-[var(--accent-primary)] mr-3 shrink-0" />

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
                  className="flex-1 bg-transparent border-0 outline-none text-sm sm:text-base font-mono font-semibold text-[var(--text-primary)] placeholder:font-sans placeholder:text-xs sm:placeholder:text-sm placeholder:font-normal placeholder:text-[var(--text-muted)] min-w-0"
                />

                {/* Target Type Badge */}
                {classified?.isValid && (
                  <span className="hidden sm:inline-flex items-center text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)] mr-2 shrink-0">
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
                    title="Clear input"
                  >
                    <X size={16} />
                  </button>
                )}

                {/* Inline Continue Button */}
                <button
                  type="button"
                  onClick={() => handleProceed()}
                  disabled={!inputValue.trim()}
                  className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] active:bg-[var(--accent-secondary)] disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-semibold shadow-2xs transition-all cursor-pointer shrink-0"
                >
                  <span>Continue</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>

            {/* Instant Real-Time Asset Match Dropdown */}
            {showSuggestions && matchingAssets.length > 0 && (
              <div className="absolute left-0 right-0 top-18 z-30 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xl overflow-hidden divide-y divide-[var(--border-subtle)] animate-fadeUp">
                <div className="p-2.5 px-3.5 bg-[var(--bg-elevated)] flex items-center justify-between text-[11px] font-bold text-[var(--text-muted)]">
                  <span className="flex items-center gap-1.5 text-[var(--accent-primary-text)]">
                    <Sparkles size={13} />
                    Matching Workspace Assets ({matchingAssets.length})
                  </span>
                  <span className="text-[10px] text-[var(--text-muted)]">Click to auto-fill</span>
                </div>
                {matchingAssets.map((asset) => (
                  <div
                    key={asset.id}
                    onClick={() => handleSelectAsset(asset)}
                    className="p-3 px-3.5 hover:bg-[var(--bg-hover)] cursor-pointer flex items-center justify-between transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="size-7 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--accent-primary-text)] flex items-center justify-center shrink-0">
                        <Globe size={13} />
                      </div>
                      <div>
                        <span className="font-mono text-xs font-bold text-[var(--text-primary)] block">
                          {asset.host}
                        </span>
                        {asset.name && (
                          <span className="text-[10px] text-[var(--text-muted)] block">
                            {asset.name}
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
                      <span className="px-2 py-0.5 rounded-md bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)] text-[11px] font-bold">
                        Select
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* ── Supported Target Formats Shelf (Interactive 4-Card Guide) ── */}
            <div className="flex flex-col gap-2 pt-1">
              <span className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
                Supported Target Formats (Click to fill example)
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {/* 1. Domain */}
                <button
                  type="button"
                  onClick={() => {
                    setInputValue('example.com');
                    setTarget('example.com');
                    clearError();
                  }}
                  className="p-3 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] transition-all text-left flex flex-col justify-between gap-1 shadow-2xs group cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary-text)] transition-colors">
                      Domain
                    </span>
                    <Globe size={13} className="text-[var(--text-muted)] group-hover:text-[var(--accent-primary)] transition-colors" />
                  </div>
                  <span className="font-mono text-[11px] text-[var(--accent-primary-text)] font-semibold truncate">
                    example.com
                  </span>
                  <span className="text-[10px] text-[var(--text-secondary)] leading-tight">
                    Root &amp; subdomain map
                  </span>
                </button>

                {/* 2. IP Address */}
                <button
                  type="button"
                  onClick={() => {
                    setInputValue('192.168.1.1');
                    setTarget('192.168.1.1');
                    clearError();
                  }}
                  className="p-3 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] transition-all text-left flex flex-col justify-between gap-1 shadow-2xs group cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary-text)] transition-colors">
                      IP Address
                    </span>
                    <HardDrive size={13} className="text-[var(--text-muted)] group-hover:text-[var(--accent-primary)] transition-colors" />
                  </div>
                  <span className="font-mono text-[11px] text-[var(--accent-primary-text)] font-semibold truncate">
                    192.168.1.1
                  </span>
                  <span className="text-[10px] text-[var(--text-secondary)] leading-tight">
                    Dedicated server &amp; ports
                  </span>
                </button>

                {/* 3. CIDR Subnet */}
                <button
                  type="button"
                  onClick={() => {
                    setInputValue('10.0.0.0/24');
                    setTarget('10.0.0.0/24');
                    clearError();
                  }}
                  className="p-3 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] transition-all text-left flex flex-col justify-between gap-1 shadow-2xs group cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary-text)] transition-colors">
                      CIDR Range
                    </span>
                    <Layers size={13} className="text-[var(--text-muted)] group-hover:text-[var(--accent-primary)] transition-colors" />
                  </div>
                  <span className="font-mono text-[11px] text-[var(--accent-primary-text)] font-semibold truncate">
                    10.0.0.0/24
                  </span>
                  <span className="text-[10px] text-[var(--text-secondary)] leading-tight">
                    Subnet sweep (256 hosts)
                  </span>
                </button>

                {/* 4. Web URL */}
                <button
                  type="button"
                  onClick={() => {
                    setInputValue('https://app.example.com');
                    setTarget('https://app.example.com');
                    clearError();
                  }}
                  className="p-3 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] transition-all text-left flex flex-col justify-between gap-1 shadow-2xs group cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary-text)] transition-colors">
                      Web App URL
                    </span>
                    <Link2 size={13} className="text-[var(--text-muted)] group-hover:text-[var(--accent-primary)] transition-colors" />
                  </div>
                  <span className="font-mono text-[11px] text-[var(--accent-primary-text)] font-semibold truncate">
                    https://app.example.com
                  </span>
                  <span className="text-[10px] text-[var(--text-secondary)] leading-tight">
                    HTTP/HTTPS app scope
                  </span>
                </button>
              </div>
            </div>

            {/* ── Saved Workspace Inventory Shelf (Quick Pick) ── */}
            {savedTargets.length > 0 && (
              <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
                    Quick-Select from Workspace Inventory ({savedTargets.length})
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    Verified assets
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  {savedTargets.slice(0, 3).map((ast) => (
                    <div
                      key={ast.id}
                      onClick={() => handleSelectAsset(ast)}
                      className="p-2.5 px-3 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] transition-all flex items-center justify-between gap-2 cursor-pointer shadow-2xs group"
                    >
                      <div className="min-w-0 flex items-center gap-2">
                        <Server size={13} className="text-[var(--text-muted)] group-hover:text-[var(--accent-primary)] shrink-0 transition-colors" />
                        <span className="font-mono text-xs font-semibold text-[var(--text-primary)] truncate group-hover:text-[var(--accent-primary-text)] transition-colors">
                          {ast.host}
                        </span>
                      </div>
                      <span className="text-[10px] text-[var(--text-muted)] shrink-0">Select</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Multiple Targets (Bulk) Mode */
          <div className="flex flex-col gap-3">
            <textarea
              rows={6}
              placeholder="Paste targets (one per line):&#10;api.example.com&#10;192.168.1.0/24&#10;https://portal.myorg.io"
              value={targets}
              onChange={(e) => {
                setTargets(e.target.value);
                const first = e.target.value.split('\n').map((l) => l.trim()).filter(Boolean)[0] || '';
                setTarget(first);
                clearError();
              }}
              className="w-full p-4 text-xs font-mono rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] transition shadow-2xs"
            />
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span className="font-mono">
                {targets.split('\n').filter((l) => l.trim()).length} target(s) loaded
              </span>
              <button
                type="button"
                onClick={() => handleProceed()}
                disabled={!targets.trim()}
                className="px-5 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] active:bg-[var(--accent-secondary)] disabled:opacity-40 text-white font-semibold transition cursor-pointer shadow-2xs"
              >
                {mode === 'schedule' ? 'Continue to Recurrence \u2192' : 'Continue to Scan Profile \u2192'}
              </button>
            </div>
          </div>
        )}

        {/* Validation / Error Notice */}
        {error && <ErrorRetryBanner error={error} title={errorTitle} compact showRequestId={false} />}
      </div>

      {/* ── RIGHT COLUMN: Scope Intelligence & Readiness Sidebar ────────────────────── */}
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
