// src/components/new-scan/components/TargetStep.tsx
'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Globe,
  CheckCircle,
  Clock,
  MagnifyingGlass,
  WarningCircle,
  ShieldWarning,
  Info,
  X,
  Target as TargetIcon,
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

interface TargetPreflight {
  type: 'CIDR' | 'IPv4' | 'IPv6' | 'DOMAIN' | 'WILDCARD' | 'LOCALHOST' | 'INTERNAL';
  isInternal: boolean;
  isCloudMeta: boolean;
  isValid: boolean;
  message?: string;
}

function analyzeTarget(value: string): TargetPreflight | null {
  const v = value.trim();
  if (!v) return null;

  if (v === '169.254.169.254' || v.includes('metadata.google.internal')) {
    return {
      type: 'INTERNAL',
      isInternal: true,
      isCloudMeta: true,
      isValid: false,
      message: 'Cloud Metadata endpoint detected. Scanning this internal address is blocked for security.',
    };
  }

  if (v === 'localhost' || v === '127.0.0.1' || v === '::1') {
    return {
      type: 'LOCALHOST',
      isInternal: true,
      isCloudMeta: false,
      isValid: true,
      message: 'Local loopback interface target. Ensure services are exposed and reachable.',
    };
  }

  if (v.includes('/')) {
    return {
      type: 'CIDR',
      isInternal: /^10\.|^192\.168\.|^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(v),
      isCloudMeta: false,
      isValid: true,
      message: 'CIDR subnet range. Host discovery and live port probes will execute sequentially.',
    };
  }

  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(v)) {
    const isPrivate = /^10\.|^192\.168\.|^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(v);
    return {
      type: isPrivate ? 'INTERNAL' : 'IPv4',
      isInternal: isPrivate,
      isCloudMeta: false,
      isValid: true,
      message: isPrivate ? 'RFC1918 Private IPv4 address.' : 'Public IPv4 address detected.',
    };
  }

  if (v.startsWith('*.')) {
    return {
      type: 'WILDCARD',
      isInternal: false,
      isCloudMeta: false,
      isValid: true,
      message: 'Wildcard scope. Subdomain mapping and DNS permutation discovery will execute.',
    };
  }

  return {
    type: 'DOMAIN',
    isInternal: false,
    isCloudMeta: false,
    isValid: true,
    message: 'Fully Qualified Domain Name (FQDN) target.',
  };
}

type FilterTag = 'all' | 'critical' | 'recent' | 'unscanned' | 'domains' | 'ips';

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

  const preflight = useMemo(() => analyzeTarget(target), [target]);

  const filteredTargets = useMemo(() => {
    let list = savedTargets;

    // Apply tag filter
    if (activeFilter === 'critical') {
      list = list.filter((t) => t.score != null && t.score < 60);
    } else if (activeFilter === 'recent') {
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
    <div className="flex-1 flex flex-col items-center p-6 md:p-8 overflow-y-auto bg-surface-1">
      <div className="w-full max-w-4xl space-y-6">
        {/* Section Header */}
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
              <TargetIcon size={13} weight="bold" />
              Step 1 · Target Scope
            </span>
            <span className="text-xs text-text-muted">
              {isBulk ? 'Bulk Target Manifest' : 'Single Target Intel'}
            </span>
          </div>
          <h2 className="text-xl font-semibold text-text-primary tracking-tight">
            {isBulk ? 'Define Targets Scope Manifest' : 'Specify Target Host & Scope'}
          </h2>
          <p className="text-xs text-text-secondary mt-1 leading-relaxed">
            {isBulk
              ? 'Paste hostnames or upload a manifest file (.txt, .csv) with automated deduplication.'
              : targetHint ?? 'Enter any domain, FQDN, public IPv4 address, or CIDR range, or pick a registered workspace asset below.'}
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
          <div className="space-y-5">
            {/* Main Target Definition Card */}
            <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-3.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-text-primary">
                  Target Host, Domain or IP Address
                </label>
                <div className="flex items-center gap-1.5 text-xs text-text-muted">
                  <span className="text-[11px]">Quick format:</span>
                  {['https://', 'http://', '*.domain', '/24'].map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => {
                        if (fmt === '*.domain') {
                          handleInputChange(target.startsWith('*.') ? target : `*.${target || 'example.com'}`);
                        } else if (fmt === '/24') {
                          handleInputChange(target.includes('/') ? target : `${target || '192.168.1.0'}/24`);
                        } else {
                          handleInputChange(target.startsWith(fmt) ? target : `${fmt}${target}`);
                        }
                      }}
                      className="rounded-md border border-border bg-surface-1 px-2 py-0.5 font-mono text-[11px] text-text-secondary hover:border-primary/50 hover:bg-surface-2 hover:text-text-primary transition-colors"
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Input Bar */}
              <div
                className={cn(
                  'flex items-center rounded-xl border bg-surface-1 px-3.5 py-2.5 transition-all duration-150',
                  error
                    ? 'border-red-500/50 ring-2 ring-red-500/20'
                    : 'border-border hover:border-border-strong focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20'
                )}
              >
                <MagnifyingGlass
                  size={18}
                  weight="bold"
                  className="mr-3 shrink-0 text-text-muted"
                />
                <input
                  ref={inputRef}
                  type="text"
                  value={target}
                  onChange={(e) => handleInputChange(e.target.value)}
                  placeholder={targetPlaceholder ?? 'e.g. app.example.com, 192.168.1.1, or 10.0.0.0/24'}
                  className="flex-1 bg-transparent text-sm font-sans text-text-primary outline-none placeholder:text-text-muted"
                />
                {target.trim() && (
                  <button
                    type="button"
                    onClick={() => handleInputChange('')}
                    className="mr-2 rounded-md p-1 text-text-muted hover:bg-surface-2 hover:text-text-primary transition-colors"
                  >
                    <X size={14} />
                  </button>
                )}
                {preflight && (
                  <span
                    className={cn(
                      'shrink-0 rounded-md px-2.5 py-0.5 font-mono text-[11px] font-bold tracking-wider uppercase border',
                      preflight.isCloudMeta
                        ? 'border-red-500/30 bg-red-500/10 text-red-400'
                        : preflight.isInternal
                          ? 'border-amber-500/30 bg-amber-500/10 text-amber-400'
                          : 'border-primary/30 bg-primary/10 text-primary'
                    )}
                  >
                    {preflight.type}
                  </span>
                )}
              </div>

              {/* Target Preflight Intelligence Banner */}
              {preflight && preflight.message && (
                <div
                  className={cn(
                    'flex items-center gap-2.5 rounded-lg border px-3.5 py-2 text-xs',
                    preflight.isCloudMeta
                      ? 'border-red-500/30 bg-red-500/10 text-red-400'
                      : preflight.isInternal
                        ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                        : 'border-border bg-surface-1 text-text-secondary'
                  )}
                >
                  {preflight.isCloudMeta ? (
                    <ShieldWarning size={16} weight="fill" className="shrink-0 text-red-400" />
                  ) : (
                    <Info size={16} weight="bold" className="shrink-0 text-primary" />
                  )}
                  <span className="leading-normal">{preflight.message}</span>
                </div>
              )}

              {error && (
                <div className="flex items-center gap-2 text-xs font-medium text-red-400">
                  <WarningCircle size={15} weight="fill" className="shrink-0" />
                  <span>{error}</span>
                </div>
              )}
            </div>

            {/* Saved Workspace Assets Card */}
            <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
              {/* Panel Header */}
              <div className="border-b border-border bg-surface-1 p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Globe size={18} weight="bold" className="text-primary" />
                    <div>
                      <h3 className="text-xs font-bold text-text-primary">
                        Registered Workspace Assets
                      </h3>
                      <p className="text-[11px] text-text-muted">
                        Select a saved asset from your workspace to run target intelligence and recommended profiles.
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-semibold font-mono text-text-secondary shrink-0">
                    {filteredTargets.length} Assets
                  </span>
                </div>

                {/* Filter Toolbar & Search */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                  {/* Category Pills */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'all', label: 'All Assets' },
                        { id: 'critical', label: 'Score <60' },
                        { id: 'recent', label: 'Scanned' },
                        { id: 'unscanned', label: 'Unscanned' },
                        { id: 'domains', label: 'Domains' },
                        { id: 'ips', label: 'IPs' },
                      ] as { id: FilterTag; label: string }[]
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setActiveFilter(f.id)}
                        className={cn(
                          'rounded-lg px-2.5 py-1 text-xs font-medium transition-colors',
                          activeFilter === f.id
                            ? 'border border-primary/40 bg-primary/10 text-primary font-semibold'
                            : 'border border-border bg-card text-text-muted hover:bg-surface-2 hover:text-text-primary'
                        )}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  {/* Asset Search Input */}
                  <div className="flex items-center rounded-lg border border-border bg-card px-2.5 py-1 text-xs text-text-primary focus-within:border-primary">
                    <MagnifyingGlass size={13} className="mr-1.5 text-text-muted shrink-0" />
                    <input
                      type="text"
                      value={assetSearchQuery}
                      onChange={(e) => setAssetSearchQuery(e.target.value)}
                      placeholder="Filter assets…"
                      className="bg-transparent text-xs text-text-primary outline-none placeholder:text-text-muted w-32 sm:w-40"
                    />
                    {assetSearchQuery && (
                      <button
                        type="button"
                        onClick={() => setAssetSearchQuery('')}
                        className="text-text-muted hover:text-text-primary"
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
                  <div className="flex items-center justify-center gap-2.5 py-10 text-xs text-text-muted">
                    <span className="size-4 animate-spin rounded-full border-2 border-border border-t-primary" />
                    Loading workspace assets…
                  </div>
                ) : filteredTargets.length === 0 ? (
                  <div className="py-8 px-4 text-center">
                    {target.trim() ? (
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-text-primary">
                          Scan as standalone target
                        </p>
                        <p className="text-xs text-text-muted">
                          &ldquo;<strong className="font-mono text-text-primary">{target}</strong>&rdquo; will be scanned on-demand as a new scope.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-text-primary">
                          No assets matching filter
                        </p>
                        <p className="text-xs text-text-muted">
                          Try adjusting filter criteria or enter a new target above.
                        </p>
                      </div>
                    )}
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
                            ? 'bg-primary/5 hover:bg-primary/10'
                            : 'hover:bg-surface-2'
                        )}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={cn(
                              'size-7 rounded-lg border flex items-center justify-center shrink-0 transition-colors',
                              isSelected
                                ? 'border-primary bg-primary text-text-inverse'
                                : 'border-border bg-surface-2 text-text-muted group-hover:border-border-strong group-hover:text-text-primary'
                            )}
                          >
                            {isSelected ? (
                              <CheckCircle size={15} weight="fill" />
                            ) : (
                              <Globe size={14} weight="regular" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-mono font-semibold text-text-primary truncate">
                                {t.host}
                              </span>
                              {t.name && (
                                <span className="text-[11px] text-text-muted truncate">
                                  ({t.name})
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 text-[11px] text-text-muted">
                              <Clock size={12} className="shrink-0" />
                              <span>Last scan: {relativeTime(t.last_scanned_at)}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          {t.score != null ? (
                            <span
                              className={cn(
                                'rounded px-2 py-0.5 text-[11px] font-bold border',
                                t.score >= 80
                                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                                  : t.score >= 60
                                    ? 'border-amber-500/30 bg-amber-500/10 text-amber-400'
                                    : 'border-red-500/30 bg-red-500/10 text-red-400'
                              )}
                            >
                              Score {t.score}
                            </span>
                          ) : (
                            <span className="text-[11px] text-text-muted">Unscanned</span>
                          )}
                          <span
                            className={cn(
                              'text-xs font-semibold px-2.5 py-1 rounded-lg border transition-colors',
                              isSelected
                                ? 'border-primary/40 bg-primary/10 text-primary'
                                : 'border-border bg-card text-text-secondary group-hover:border-border-strong group-hover:text-text-primary'
                            )}
                          >
                            {isSelected ? 'Selected' : 'Select'}
                          </span>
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
