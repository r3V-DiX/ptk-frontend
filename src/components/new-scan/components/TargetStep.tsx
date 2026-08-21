// src/components/new-scan/components/TargetStep.tsx
'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Globe,
  HardDrives,
  Stack,
  Check,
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

export type TargetType = 'domain' | 'ip' | 'cidr' | 'ipv6' | 'unknown';

export function classifyTarget(raw: string): { type: TargetType; label: string; isValid: boolean } | null {
  const v = raw.trim();
  if (!v) return null;

  // IPv4 CIDR regex: e.g. 192.168.1.0/24, 10.0.0.0/8
  const ipv4CidrRegex = /^(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}\/(?:[0-9]|[1-2][0-9]|3[0-2])$/;
  if (ipv4CidrRegex.test(v)) {
    return { type: 'cidr', label: 'CIDR Range', isValid: true };
  }

  // IPv4 Regex: e.g. 192.168.1.1, 10.0.0.1
  const ipv4Regex = /^(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;
  if (ipv4Regex.test(v)) {
    return { type: 'ip', label: 'IP Address', isValid: true };
  }

  // IPv6 Regex
  const ipv6Regex = /^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))$/;
  if (v.includes(':') && ipv6Regex.test(v)) {
    return { type: 'ipv6', label: 'IPv6 Address', isValid: true };
  }

  // Domain / Hostname regex
  const domainRegex = /^(localhost|(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,})$/;
  if (domainRegex.test(v)) {
    return { type: 'domain', label: 'Domain', isValid: true };
  }

  return { type: 'unknown', label: 'Target', isValid: false };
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
  const [isEditing, setIsEditing] = useState<boolean>(() => !target.trim());
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!target.trim()) {
      setIsEditing(true);
    }
  }, [target]);

  useEffect(() => {
    if (isEditing) {
      inputRef.current?.focus();
    }
  }, [isEditing, mode]);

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

  const classifiedTarget = useMemo(() => classifyTarget(target), [target]);

  const selectedAsset = useMemo(() => {
    return savedTargets.find(
      (t) => t.id === selectedTargetId || t.host.toLowerCase() === target.trim().toLowerCase()
    );
  }, [savedTargets, selectedTargetId, target]);

  const showSelectedCard = !isEditing && target.trim().length > 0 && classifiedTarget?.isValid;

  const handleSelect = (t: SavedTarget) => {
    setTarget(t.host);
    setSelectedTargetId(t.id);
    setIsEditing(false);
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
    <div className="flex-1 flex flex-col items-center pt-6 pb-8 px-4 sm:px-6 md:px-8 overflow-y-auto bg-surface-1">
      <div key={mode} className="w-full max-w-[1050px] space-y-7 ptk-mode-switch">
        {/* Section Header */}
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-text-primary tracking-tight">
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
        ) : showSelectedCard ? (
          /* Selected Target Summary Card */
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                Target selected
              </span>
            </div>

            <div className="rounded-xl border border-border bg-card p-5 sm:p-6 shadow-xs transition-all">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                {/* Left: Icon + Hostname + Type & Metadata */}
                <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                  <div className={cn(
                    'size-11 rounded-xl flex items-center justify-center shrink-0 border mt-0.5 sm:mt-0',
                    classifiedTarget?.type === 'ip' || classifiedTarget?.type === 'ipv6'
                      ? 'bg-indigo-500/10 text-indigo-500 border-indigo-500/25'
                      : classifiedTarget?.type === 'cidr'
                        ? 'bg-purple-500/10 text-purple-500 border-purple-500/25'
                        : 'bg-sky-500/10 text-sky-500 border-sky-500/25'
                  )}>
                    {classifiedTarget?.type === 'ip' || classifiedTarget?.type === 'ipv6' ? (
                      <HardDrives size={22} weight="fill" />
                    ) : classifiedTarget?.type === 'cidr' ? (
                      <Stack size={22} weight="fill" />
                    ) : (
                      <Globe size={22} weight="fill" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="text-base sm:text-lg font-mono font-bold text-text-primary truncate">
                        {target}
                      </span>
                      {selectedAsset?.name && (
                        <span className="text-xs text-text-muted truncate">
                          ({selectedAsset.name})
                        </span>
                      )}
                      <span className={cn(
                        'inline-flex items-center text-xs font-medium font-mono px-2.5 py-0.5 rounded-full border shrink-0',
                        classifiedTarget?.type === 'ip' || classifiedTarget?.type === 'ipv6'
                          ? 'bg-indigo-500/10 text-indigo-500 border-indigo-500/25'
                          : classifiedTarget?.type === 'cidr'
                            ? 'bg-purple-500/10 text-purple-500 border-purple-500/25'
                            : 'bg-sky-500/10 text-sky-500 border-sky-500/25'
                      )}>
                        {classifiedTarget?.label ?? 'Target'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-text-muted mt-1.5 flex-wrap">
                      <span className="inline-flex items-center gap-1 text-emerald-500 font-semibold">
                        <Check size={14} weight="bold" />
                        <span>Ready for scan</span>
                      </span>
                      <span className="text-border">·</span>
                      <span>
                        {selectedAsset?.last_scanned_at
                          ? `Last scanned ${relativeTime(selectedAsset.last_scanned_at)}`
                          : selectedAsset
                            ? 'Never scanned'
                            : 'Manual target'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right: Change target action */}
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(true);
                    clearError();
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-4 py-2 text-xs font-semibold text-text-secondary hover:border-border-strong hover:bg-surface-2 hover:text-text-primary transition-colors cursor-pointer shrink-0 self-start sm:self-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary shadow-2xs"
                >
                  <span>Change target</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6 sm:space-y-7">
            {/* Primary Target Entry Section */}
            <div className="space-y-2.5">
              <label htmlFor="target-input" className="block text-xs sm:text-sm font-semibold text-text-primary">
                What do you want to scan?
              </label>

              {/* Single Clean Input Control — neutral default, focused purple, error state */}
              <div
                className={cn(
                  'flex items-center h-12 sm:h-[52px] rounded-xl border bg-card px-4 transition-all duration-150 shadow-2xs',
                  error
                    ? 'border-red-500/80 focus-within:border-red-500 focus-within:ring-2 focus-within:ring-red-500/20'
                    : 'border-border hover:border-border-strong focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20'
                )}
              >
                <MagnifyingGlass
                  size={19}
                  weight="bold"
                  className="mr-3 shrink-0 text-text-muted transition-colors"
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
                      if (target.trim() && classifiedTarget?.isValid) {
                        setIsEditing(false);
                        clearError();
                      } else if (target.trim()) {
                        onSubmit?.();
                      }
                    }
                  }}
                  placeholder={targetPlaceholder ?? 'Enter a domain, IP address, or CIDR range'}
                  aria-invalid={!!error}
                  aria-describedby="target-examples target-feedback target-error"
                  className="flex-1 bg-transparent border-0 outline-none shadow-none ring-0 text-[16px] sm:text-[17px] font-medium font-mono text-text-primary placeholder:text-[14px] sm:placeholder:text-[15px] placeholder:font-normal placeholder:font-sans placeholder:text-text-muted p-0 !outline-none !shadow-none !border-none min-w-0"
                  style={{ outline: 'none', border: 'none', boxShadow: 'none' }}
                />

                {/* Target Type Badge if valid */}
                {classifiedTarget?.isValid && (
                  <span className={cn(
                    'hidden sm:inline-flex items-center text-xs font-semibold font-mono px-2.5 py-0.5 rounded-md border shrink-0 select-none mr-1.5',
                    classifiedTarget.type === 'ip' || classifiedTarget.type === 'ipv6'
                      ? 'bg-indigo-500/10 text-indigo-500 border-indigo-500/25'
                      : classifiedTarget.type === 'cidr'
                        ? 'bg-purple-500/10 text-purple-500 border-purple-500/25'
                        : 'bg-sky-500/10 text-sky-500 border-sky-500/25'
                  )}>
                    {classifiedTarget.label}
                  </span>
                )}

                {target.trim() && (
                  <button
                    type="button"
                    onClick={() => handleInputChange('')}
                    className="rounded p-1 text-text-muted hover:bg-surface-2 hover:text-text-primary transition-colors ml-1 cursor-pointer"
                    aria-label="Clear target"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>

              {/* Status / Validation Feedback */}
              {error ? (
                <div id="target-error" className="flex items-center gap-1.5 text-xs font-semibold text-red-500 pt-0.5" role="alert">
                  <WarningCircle size={14} weight="fill" className="shrink-0" />
                  <span>{error}</span>
                </div>
              ) : target.trim() && classifiedTarget?.isValid ? (
                <div id="target-feedback" className="flex items-center gap-1.5 text-xs text-text-secondary pt-0.5">
                  <Check size={13} weight="bold" className="text-primary shrink-0" />
                  <span>Valid {classifiedTarget.label.toLowerCase()}</span>
                </div>
              ) : target.trim() && !classifiedTarget?.isValid ? (
                <div id="target-feedback" className="flex items-center gap-1.5 text-xs text-text-muted pt-0.5">
                  <span>Enter a valid domain, IP address, or CIDR range.</span>
                </div>
              ) : null}

              {/* Inline Examples */}
              <div id="target-examples" className="flex flex-wrap items-center gap-2 text-xs text-text-muted pt-1">
                <span className="text-text-muted font-medium text-xs">Examples:</span>
                {['domain.com', '192.168.1.1', '10.0.0.0/24'].map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => handleInputChange(fmt)}
                    className="inline-flex items-center px-2.5 py-1 rounded-md font-mono text-xs font-medium text-text-secondary hover:text-text-primary bg-surface-2 hover:bg-surface-2/80 border border-border transition-colors cursor-pointer"
                  >
                    {fmt}
                  </button>
                ))}
              </div>
            </div>

            {/* Subtle Divider */}
            <div className="relative flex items-center justify-center my-6 sm:my-7">
              <div className="w-full border-t border-border" />
              <span className="absolute bg-surface-1 px-3 text-xs font-medium text-text-muted">
                or choose an existing asset
              </span>
            </div>

            {/* Saved Workspace Assets Card (Secondary Path) */}
            <div className="rounded-xl border border-border bg-card shadow-xs overflow-hidden">
              {/* Panel Header */}
              <div className="border-b border-border bg-card p-4 sm:p-5 space-y-3.5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm sm:text-[15px] font-bold text-text-primary">
                      Workspace Assets
                    </h3>
                    <p className="text-xs text-text-secondary mt-0.5">
                      Choose an existing asset from your workspace.
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-text-muted px-2.5 py-0.5 rounded-full bg-surface-2 border border-border shrink-0">
                    {filteredTargets.length} available
                  </span>
                </div>

                {/* Filter Toolbar & Search */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  {/* Category Filter Segments */}
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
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
                            'h-8 px-3 rounded-lg text-xs font-medium transition-all duration-150 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                            isActive
                              ? 'bg-primary/10 text-primary font-bold border border-primary/25 shadow-2xs'
                              : 'text-text-muted hover:text-text-primary hover:bg-surface-2'
                          )}
                        >
                          {f.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Asset Search Input */}
                  <div className="flex items-center h-8 w-full sm:w-60 rounded-lg border border-border bg-card px-2.5 text-xs text-text-primary focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all">
                    <MagnifyingGlass size={14} className="mr-2 text-text-muted shrink-0" />
                    <input
                      type="text"
                      value={assetSearchQuery}
                      onChange={(e) => setAssetSearchQuery(e.target.value)}
                      placeholder="Search assets"
                      aria-label="Search workspace assets"
                      className="bg-transparent border-0 outline-none shadow-none ring-0 text-xs text-text-primary placeholder:text-text-muted w-full p-0 !outline-none !shadow-none !border-none"
                    />
                    {assetSearchQuery && (
                      <button
                        type="button"
                        onClick={() => setAssetSearchQuery('')}
                        className="text-text-muted hover:text-text-primary ml-1 cursor-pointer"
                        aria-label="Clear asset search"
                      >
                        <X size={13} />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Target List */}
              <div
                role="radiogroup"
                aria-label="Workspace assets"
                className="max-h-80 overflow-y-auto divide-y divide-border"
              >
                {loadingTargets ? (
                  <div className="p-4 space-y-3">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="flex items-center justify-between py-2 animate-pulse">
                        <div className="flex items-center gap-3">
                          <div className="size-4 rounded-full bg-surface-2" />
                          <div className="size-8 rounded-lg bg-surface-2" />
                          <div className="space-y-1.5">
                            <div className="h-3.5 w-36 rounded bg-surface-2" />
                            <div className="h-2.5 w-24 rounded bg-surface-2" />
                          </div>
                        </div>
                        <div className="h-5 w-16 rounded bg-surface-2" />
                      </div>
                    ))}
                  </div>
                ) : filteredTargets.length === 0 ? (
                  <div className="py-8 px-4 text-center space-y-1.5">
                    <p className="text-xs sm:text-sm font-semibold text-text-primary">
                      {assetSearchQuery || activeFilter !== 'all'
                        ? 'No assets found'
                        : 'No workspace assets yet'}
                    </p>
                    <p className="text-xs text-text-muted">
                      {assetSearchQuery || activeFilter !== 'all'
                        ? 'Try changing your filters or search.'
                        : 'Add a target manually above or create an asset from Targets.'}
                    </p>
                  </div>
                ) : (
                  filteredTargets.map((t) => {
                    const isSelected = target.trim() === t.host || selectedTargetId === t.id;
                    const isIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(t.host);
                    const isCidr = /^\d{1,3}(\.\d{1,3}){3}\/\d{1,2}$/.test(t.host);
                    const typeStr = isCidr ? 'CIDR range' : isIp ? 'IP address' : 'Domain';
                    const scanStr = t.last_scanned_at
                      ? `Last scanned ${relativeTime(t.last_scanned_at)}`
                      : 'Never scanned';

                    return (
                      <button
                        key={t.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        aria-label={`${t.host}, ${typeStr}, ${scanStr}`}
                        onClick={() => handleSelect(t)}
                        className={cn(
                          'group w-full flex items-center justify-between px-4 sm:px-5 py-3 text-left transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset select-none',
                          isSelected
                            ? 'bg-primary/[0.05] border-l-2 border-l-primary'
                            : 'hover:bg-surface-1 border-l-2 border-l-transparent'
                        )}
                      >
                        {/* Left: Radio + Colorful Icon + Host / Metadata */}
                        <div className="flex items-center gap-3.5 min-w-0">
                          {/* Radio indicator */}
                          <span
                            className={cn(
                              'size-4 rounded-full flex items-center justify-center shrink-0 transition-all duration-150',
                              isSelected
                                ? 'border-2 border-primary bg-primary text-white'
                                : 'border border-border bg-card group-hover:border-border-strong'
                            )}
                          >
                            {isSelected && <span className="size-1.5 rounded-full bg-white" />}
                          </span>

                          {/* Asset type colorful icon badge */}
                          <span className={cn(
                            'flex size-8 shrink-0 items-center justify-center rounded-lg border transition-all duration-150',
                            isSelected
                              ? isIp
                                ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                                : isCidr
                                  ? 'bg-purple-600 text-white border-purple-600 shadow-2xs'
                                  : 'bg-sky-500 text-white border-sky-500 shadow-2xs'
                              : isIp
                                ? 'bg-indigo-500/10 text-indigo-500 border-indigo-500/25 group-hover:scale-105'
                                : isCidr
                                  ? 'bg-purple-500/10 text-purple-500 border-purple-500/25 group-hover:scale-105'
                                  : 'bg-sky-500/10 text-sky-500 border-sky-500/25 group-hover:scale-105'
                          )}>
                            {isIp ? (
                              <HardDrives size={16} weight="fill" />
                            ) : isCidr ? (
                              <Stack size={16} weight="fill" />
                            ) : (
                              <Globe size={16} weight="fill" />
                            )}
                          </span>

                          {/* Asset labels */}
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className={cn('text-xs sm:text-sm font-mono truncate', isSelected ? 'font-bold text-text-primary' : 'font-semibold text-text-primary')}>
                                {t.host}
                              </span>
                              {t.name && (
                                <span className="text-xs text-text-muted truncate">
                                  ({t.name})
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-text-muted mt-0.5 m-0 leading-tight">
                              {typeStr} · {scanStr}
                            </p>
                          </div>
                        </div>

                        {/* Right: Status badge */}
                        <div className="shrink-0 ml-3">
                          {isSelected ? (
                            <span className="inline-flex items-center text-xs font-semibold text-primary px-2.5 py-1 rounded-md bg-primary/10 border border-primary/20">
                              Selected
                            </span>
                          ) : t.last_scanned_at ? (
                            <span className="inline-flex items-center text-xs font-medium text-text-secondary px-2.5 py-0.5 rounded-md bg-surface-2 border border-border/80">
                              Scanned
                            </span>
                          ) : (
                            <span className="inline-flex items-center text-xs font-medium text-text-muted px-2.5 py-0.5 rounded-md bg-surface-2/60 border border-border/50">
                              Unscanned
                            </span>
                          )}
                        </div>
                      </button>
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
