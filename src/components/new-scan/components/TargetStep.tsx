// src/components/new-scan/components/TargetStep.tsx
'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Globe,
  CheckCircle,
  MagnifyingGlass,
  WarningCircle,
  X,
} from '@phosphor-icons/react';
import { ScanMode } from './ModeSwitcher';
import BulkTargetsInput from './BulkTargetsInput';
import { targetsAPI } from '@/features/targets/services/targets.service';
import { relativeTime } from '@/lib/utils/time';
import { cn } from '@/lib/cn';

interface SavedTarget {
  id: string;
  host: string;
  name?: string;
  is_group?: boolean;
  last_scanned_at?: string | null;
  score?: number | null;
  tags?: string[];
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
  targetPlaceholder?: string;
  targetHint?: string;
  onSubmit?: () => void;
}

function cleanTargetInput(raw: string): string {
  let cleaned = raw.trim();
  if (cleaned.startsWith('https://')) cleaned = cleaned.replace('https://', '');
  else if (cleaned.startsWith('http://')) cleaned = cleaned.replace('http://', '');
  if (cleaned.includes('/') && !/^\d{1,3}(\.\d{1,3}){3}\/\d{1,2}$/.test(cleaned)) {
    cleaned = cleaned.split('/')[0];
  }
  return cleaned;
}

type FilterTag = 'all' | 'domains' | 'ips' | 'recent' | 'unscanned';

export default function TargetStep({
  mode,
  target,
  setTarget,
  targets,
  setTargets,
  error,
  clearError,
  onTargetSelect,
  targetPlaceholder,
  targetHint,
  onSubmit,
}: TargetStepProps) {
  const isBulk = mode === 'bulk';
  const [savedTargets, setSavedTargets] = useState<SavedTarget[]>([]);
  const [loadingTargets, setLoadingTargets] = useState(false);
  const [selectedTargetId, setSelectedTargetId] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<FilterTag>('all');
  const [assetSearchQuery, setAssetSearchQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, [mode]);

  useEffect(() => {
    if (isBulk) return;
    setLoadingTargets(true);
    targetsAPI
      .list({ limit: 100 })
      .then((res) => {
        const list = res.items as unknown as SavedTarget[];
        setSavedTargets(list.filter((t) => !t.is_group));
      })
      .catch(() => setSavedTargets([]))
      .finally(() => setLoadingTargets(false));
  }, [isBulk]);

  const filteredTargets = useMemo(() => {
    let list = savedTargets;

    // Apply tag filter
    if (activeFilter === 'recent') {
      list = list.filter((t) => !!t.last_scanned_at);
    } else if (activeFilter === 'unscanned') {
      list = list.filter((t) => !t.last_scanned_at);
    } else if (activeFilter === 'domains') {
      list = list.filter((t) => !/^\d{1,3}(\.\d{1,3}){3}$/.test(t.host));
    } else if (activeFilter === 'ips') {
      list = list.filter((t) => /^\d{1,3}(\.\d{1,3}){3}$/.test(t.host));
    }

    // Apply asset specific search or target search if typed
    const q = (assetSearchQuery || target).toLowerCase().trim();
    if (q) {
      list = list.filter(
        (t) =>
          t.host.toLowerCase().includes(q) ||
          (t.name && t.name.toLowerCase().includes(q))
      );
    }

    return list;
  }, [savedTargets, activeFilter, assetSearchQuery, target]);

  const handleSelect = (t: SavedTarget) => {
    setTarget(t.host);
    setSelectedTargetId(t.id);
    clearError();
    if (onTargetSelect) onTargetSelect(t.host, t.id);
  };

  const handleInputChange = (val: string) => {
    const cleaned = cleanTargetInput(val);
    setTarget(cleaned);
    setSelectedTargetId(null);
    clearError();
  };

  return (
    <div className="flex-1 flex flex-col items-center py-6 px-4 md:py-8 md:px-6 overflow-y-auto bg-surface-1">
      <div key={mode} className="w-full max-w-3xl space-y-6 ptk-mode-switch">
        {/* Section Header */}
        <div>
          <h2 className="text-xl font-semibold text-text-primary tracking-tight">
            {isBulk ? 'Target Manifest' : 'Target Scope'}
          </h2>
          <p className="text-xs sm:text-sm text-text-secondary mt-1">
            {isBulk
              ? 'Paste hostnames or upload a manifest file (.txt, .csv) with automated deduplication.'
              : 'Choose the target for this security assessment.'}
          </p>
        </div>

        {/* Target Input Container */}
        {isBulk ? (
          <BulkTargetsInput
            value={targets}
            onChange={setTargets}
            error={error}
            onClear={clearError}
          />
        ) : (
          <div className="space-y-6">
            {/* Primary Target Entry Section */}
            <div className="space-y-2">
              <label htmlFor="target-input" className="block text-xs sm:text-[13px] font-medium text-text-primary">
                What do you want to scan?
              </label>

              {/* Single Clean Input Control — exactly 1 border, no nested outlines */}
              <div
                className={cn(
                  'flex items-center h-11 sm:h-12 rounded-lg border bg-card px-3.5 transition-colors duration-150',
                  error
                    ? 'border-red-500'
                    : 'border-border hover:border-border-strong focus-within:border-primary'
                )}
              >
                <MagnifyingGlass
                  size={15}
                  className="mr-3 shrink-0 text-text-muted"
                />
                <input
                  id="target-input"
                  ref={inputRef}
                  type="text"
                  value={target}
                  onChange={(e) => handleInputChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      e.stopPropagation();
                      if (target.trim()) {
                        onSubmit?.();
                      }
                    }
                  }}
                  placeholder={targetPlaceholder ?? 'Enter a domain, IP address, or CIDR range...'}
                  className="flex-1 bg-transparent border-0 outline-none shadow-none ring-0 text-sm text-text-primary placeholder:text-text-muted p-0 !outline-none !shadow-none !border-none"
                  style={{ outline: 'none', border: 'none', boxShadow: 'none' }}
                />
                {target.trim() && (
                  <button
                    type="button"
                    onClick={() => handleInputChange('')}
                    className="rounded p-1 text-text-muted hover:bg-surface-2 hover:text-text-primary transition-colors ml-1"
                    aria-label="Clear target"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              {/* Quiet Helper Examples */}
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-text-muted pt-0.5">
                <span className="text-text-secondary">Examples:</span>
                {['domain.com', '192.168.1.1', '10.0.0.0/24'].map((fmt, idx, arr) => (
                  <React.Fragment key={fmt}>
                    <button
                      type="button"
                      onClick={() => handleInputChange(fmt)}
                      className="font-mono text-xs text-text-muted hover:text-text-primary transition-colors cursor-pointer"
                    >
                      {fmt}
                    </button>
                    {idx < arr.length - 1 && <span className="text-text-muted/50">·</span>}
                  </React.Fragment>
                ))}
              </div>

              {error && (
                <div className="flex items-center gap-1.5 text-xs font-medium text-red-500 pt-1">
                  <WarningCircle size={14} weight="fill" className="shrink-0" />
                  <span>{error}</span>
                </div>
              )}
            </div>

            {/* Quiet OR Divider */}
            <div className="relative flex items-center justify-center my-7">
              <div className="w-full border-t border-border/70" />
              <span className="absolute bg-surface-1 px-3 text-[11px] font-medium tracking-wider text-text-muted uppercase">
                OR
              </span>
            </div>

            {/* Saved Workspace Assets Card (Secondary Path) */}
            <div className="rounded-xl border border-border bg-card shadow-xs overflow-hidden">
              {/* Panel Header */}
              <div className="border-b border-border bg-card p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-text-primary">
                      Workspace Assets
                    </h3>
                    <p className="text-xs text-text-muted mt-0.5">
                      Select an existing asset from your workspace.
                    </p>
                  </div>
                  <span className="text-xs font-medium text-text-muted px-2 py-0.5 rounded-md bg-surface-2 border border-border shrink-0">
                    {filteredTargets.length} {filteredTargets.length === 1 ? 'Asset' : 'Assets'}
                  </span>
                </div>

                {/* Filter Toolbar & Search */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
                  {/* Category Filter Segments */}
                  <div className="flex items-center gap-1 overflow-x-auto pb-0.5 sm:pb-0">
                    {(
                      [
                        { id: 'all', label: 'All' },
                        { id: 'domains', label: 'Domains' },
                        { id: 'ips', label: 'IPs' },
                        { id: 'recent', label: 'Scanned' },
                        { id: 'unscanned', label: 'Unscanned' },
                      ] as { id: FilterTag; label: string }[]
                    ).map((f) => {
                      const isActive = activeFilter === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setActiveFilter(f.id)}
                          className={cn(
                            'rounded-md px-2.5 py-1 text-xs font-medium transition-all duration-150 shrink-0',
                            isActive
                              ? 'bg-surface-2 text-text-primary font-semibold border border-border shadow-2xs'
                              : 'text-text-muted hover:text-text-primary hover:bg-surface-1'
                          )}
                        >
                          {f.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Asset Search Input */}
                  <div className="flex items-center rounded-md border border-border bg-card px-2.5 py-1 text-xs text-text-primary focus-within:border-primary transition-colors">
                    <MagnifyingGlass size={13} className="mr-1.5 text-text-muted shrink-0" />
                    <input
                      type="text"
                      value={assetSearchQuery}
                      onChange={(e) => setAssetSearchQuery(e.target.value)}
                      placeholder="Search assets..."
                      className="bg-transparent border-0 outline-none shadow-none ring-0 text-xs text-text-primary placeholder:text-text-muted w-32 sm:w-36 p-0"
                    />
                    {assetSearchQuery && (
                      <button
                        type="button"
                        onClick={() => setAssetSearchQuery('')}
                        className="text-text-muted hover:text-text-primary ml-1"
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Target List */}
              <div className="max-h-72 overflow-y-auto divide-y divide-border">
                {loadingTargets ? (
                  <div className="flex items-center justify-center gap-2 py-6 text-xs text-text-muted">
                    <span className="size-4 animate-spin rounded-full border-2 border-border border-t-primary" />
                    Loading workspace assets…
                  </div>
                ) : filteredTargets.length === 0 ? (
                  <div className="py-6 px-4 text-center space-y-1">
                    <p className="text-xs font-medium text-text-secondary">
                      {assetSearchQuery ? 'No matching assets found.' : 'No workspace assets available.'}
                    </p>
                    <p className="text-[11px] text-text-muted">
                      You can continue with the target entered above.
                    </p>
                  </div>
                ) : (
                  filteredTargets.map((t) => {
                    const isSelected = target.trim() === t.host || selectedTargetId === t.id;
                    return (
                      <div
                        key={t.id}
                        onClick={() => handleSelect(t)}
                        className={cn(
                          'group flex items-center justify-between px-4 py-3 cursor-pointer transition-colors duration-150',
                          isSelected
                            ? 'bg-primary/[0.04] border-l-2 border-l-primary'
                            : 'hover:bg-surface-1 border-l-2 border-l-transparent'
                        )}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={cn(
                              'size-5 rounded-full flex items-center justify-center shrink-0 transition-colors',
                              isSelected
                                ? 'text-primary'
                                : 'text-text-muted group-hover:text-text-primary'
                            )}
                          >
                            {isSelected ? (
                              <CheckCircle size={17} weight="fill" />
                            ) : (
                              <Globe size={15} weight="regular" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-xs sm:text-sm font-mono font-semibold text-text-primary truncate">
                                {t.host}
                              </span>
                              {t.name && (
                                <span className="text-[11px] text-text-muted truncate">
                                  ({t.name})
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-text-muted mt-0.5">
                              {t.last_scanned_at
                                ? `Last scanned ${relativeTime(t.last_scanned_at)}`
                                : 'Never scanned'}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-xs text-text-muted hidden sm:inline">
                            {t.last_scanned_at ? 'Scanned' : 'Unscanned'}
                          </span>
                          <button
                            type="button"
                            tabIndex={-1}
                            className={cn(
                              'text-xs font-medium px-2.5 py-1 rounded-md border transition-all duration-150',
                              isSelected
                                ? 'border-primary bg-primary !text-white font-medium shadow-2xs'
                                : 'border-border bg-card text-text-secondary group-hover:border-border-strong group-hover:text-text-primary'
                            )}
                          >
                            {isSelected ? '✓ Selected' : 'Select'}
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
