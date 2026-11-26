'use client';

import React, { useRef, useEffect, useMemo } from 'react';
import { Globe, Layers, Tag, FolderGit2, Loader2, Check, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/cn';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';
import type { ApiTarget } from '@/features/targets/services/targets.service';

export type TargetMode = 'single' | 'bulk' | 'group';

interface Props {
  targetMode: TargetMode;
  setTargetMode: (m: TargetMode) => void;
  label: string;
  setLabel: (v: string) => void;
  target: string;
  setTarget: (v: string) => void;
  bulkTargets: string;
  setBulkTargets: (v: string) => void;
  targetGroupId?: string | null;
  setTargetGroupId?: (v: string | null) => void;
  targetGroups?: ApiTarget[];
  loadingGroups?: boolean;
  error: string | null;
  setError: (v: string | null) => void;
}

export type TargetType = 'domain' | 'ip' | 'cidr' | 'url' | 'unknown';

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

  return { type: 'unknown', label: 'Custom Host', isValid: false };
}

export default function ScheduleTargetStep({
  targetMode,
  setTargetMode,
  label,
  setLabel,
  target,
  setTarget,
  bulkTargets,
  setBulkTargets,
  targetGroupId,
  setTargetGroupId,
  targetGroups = [],
  loadingGroups = false,
  error,
  setError,
}: Props) {
  const singleInputRef = useRef<HTMLInputElement>(null);
  const bulkTextareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (targetMode === 'single') {
      singleInputRef.current?.focus();
    } else if (targetMode === 'bulk') {
      bulkTextareaRef.current?.focus();
    }
  }, [targetMode]);

  // Compute parsed target count and duplicates in real-time
  const parsedBulkInfo = useMemo(() => {
    if (!bulkTargets.trim()) return { count: 0, items: [], duplicates: 0 };
    const raw = bulkTargets
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const unique = Array.from(
      new Set(
        raw
          .map((item) => {
            let t = item;
            if (t.includes('://')) t = t.split('://')[1];
            return t.split('/')[0].trim();
          })
          .filter(Boolean)
      )
    );
    return {
      count: unique.length,
      items: unique,
      duplicates: raw.length - unique.length,
    };
  }, [bulkTargets]);

  const targetClassification = useMemo(() => classifyTarget(target), [target]);

  const handleApplySample = () => {
    if (targetMode === 'single') {
      setTarget('api.example.com');
      setError(null);
    } else if (targetMode === 'bulk') {
      setBulkTargets('api.example.com\nauth.example.com\nportal.example.com\n192.168.1.0/24');
      setError(null);
    }
  };

  return (
    <div className="w-full">
      {/* ── Main Form Card ────────────────────────────────────────── */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-8 shadow-xs space-y-7">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="size-2 rounded-full bg-indigo-500 shadow-sm shadow-indigo-500/50" />
            <span className="text-xs font-semibold text-indigo-500 uppercase tracking-wider font-mono">
              Scope Definition
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)] m-0">
            Which target(s) to schedule?
          </h2>
          <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1.5 mb-0 leading-relaxed">
            Configure automated recurring scans for a single host, ad-hoc bulk targets, or predefined Target Groups.
          </p>
        </div>

        {/* ── Mode Selector Cards ────────────────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <button
            type="button"
            onClick={() => {
              setTargetMode('single');
              setError(null);
            }}
            className={cn(
              'group flex items-start gap-3.5 p-4 rounded-xl border text-left transition-all cursor-pointer',
              targetMode === 'single'
                ? 'border-indigo-500 bg-indigo-500/5 ring-1 ring-indigo-500/20 shadow-xs'
                : 'border-[var(--border-default)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]'
            )}
          >
            <div
              className={cn(
                'size-9 rounded-xl flex items-center justify-center shrink-0 transition-colors',
                targetMode === 'single'
                  ? 'bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/20'
                  : 'bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border-default)]'
              )}
            >
              <Globe size={16} strokeWidth={2.2} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between">
                <span className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">Single Target</span>
                {targetMode === 'single' && (
                  <span className="size-2 rounded-full bg-indigo-500" />
                )}
              </div>
              <p className="text-[11px] text-[var(--text-muted)] mt-0.5 m-0 leading-normal">
                Single domain, IP, or URL
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setTargetMode('bulk');
              setError(null);
            }}
            className={cn(
              'group flex items-start gap-3.5 p-4 rounded-xl border text-left transition-all cursor-pointer',
              targetMode === 'bulk'
                ? 'border-indigo-500 bg-indigo-500/5 ring-1 ring-indigo-500/20 shadow-xs'
                : 'border-[var(--border-default)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]'
            )}
          >
            <div
              className={cn(
                'size-9 rounded-xl flex items-center justify-center shrink-0 transition-colors',
                targetMode === 'bulk'
                  ? 'bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/20'
                  : 'bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border-default)]'
              )}
            >
              <Layers size={16} strokeWidth={2.2} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between">
                <span className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">Bulk Targets</span>
                {targetMode === 'bulk' && (
                  <span className="size-2 rounded-full bg-indigo-500" />
                )}
              </div>
              <p className="text-[11px] text-[var(--text-muted)] mt-0.5 m-0 leading-normal">
                Ad-hoc list of hosts &amp; CIDRs
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setTargetMode('group');
              setError(null);
            }}
            className={cn(
              'group flex items-start gap-3.5 p-4 rounded-xl border text-left transition-all cursor-pointer',
              targetMode === 'group'
                ? 'border-indigo-500 bg-indigo-500/5 ring-1 ring-indigo-500/20 shadow-xs'
                : 'border-[var(--border-default)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]'
            )}
          >
            <div
              className={cn(
                'size-9 rounded-xl flex items-center justify-center shrink-0 transition-colors',
                targetMode === 'group'
                  ? 'bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/20'
                  : 'bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border-default)]'
              )}
            >
              <FolderGit2 size={16} strokeWidth={2.2} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between">
                <span className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">Target Group</span>
                {targetMode === 'group' && (
                  <span className="size-2 rounded-full bg-indigo-500" />
                )}
              </div>
              <p className="text-[11px] text-[var(--text-muted)] mt-0.5 m-0 leading-normal">
                Predefined scope inventory
              </p>
            </div>
          </button>
        </div>

        {/* ── Single Target Input ───────────────────────────────────── */}
        {targetMode === 'single' ? (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="schedule-single-target"
                className="text-xs font-bold text-[var(--text-primary)]"
              >
                Target Domain or IP Address
              </label>
              {targetClassification && (
                <span
                  className={cn(
                    'px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold border',
                    targetClassification.isValid
                      ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                      : 'bg-amber-500/10 text-amber-500 border-amber-500/20'
                  )}
                >
                  {targetClassification.label}
                </span>
              )}
            </div>

            <div className="relative">
              <input
                id="schedule-single-target"
                ref={singleInputRef}
                type="text"
                value={target}
                onChange={(e) => {
                  setTarget(e.target.value);
                  setError(null);
                }}
                placeholder="e.g. api.example.com or 192.168.1.1"
                className={cn(
                  'w-full px-4 py-3 rounded-xl border bg-[var(--bg-elevated)] font-mono text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none transition-all shadow-2xs',
                  error
                    ? 'border-rose-500 ring-2 ring-rose-500/15'
                    : 'border-[var(--border-default)] focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15'
                )}
              />
            </div>

            <div className="flex items-center justify-between text-xs text-[var(--text-muted)] pt-0.5">
              <span>Supports domain names (FQDN), IPv4 addresses, or HTTP/HTTPS URLs</span>
              <button
                type="button"
                onClick={handleApplySample}
                className="text-indigo-500 hover:text-indigo-400 font-semibold cursor-pointer underline-offset-2 hover:underline"
              >
                Use sample host
              </button>
            </div>
          </div>
        ) : targetMode === 'bulk' ? (
          /* ── Bulk Targets Textarea ─────────────────────────────────── */
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="schedule-bulk-targets"
                className="text-xs font-bold text-[var(--text-primary)]"
              >
                Target Scope List
              </label>
              <div className="flex items-center gap-2">
                {parsedBulkInfo.count > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                    {parsedBulkInfo.count} {parsedBulkInfo.count === 1 ? 'target' : 'targets'}
                    {parsedBulkInfo.duplicates > 0 && ` (${parsedBulkInfo.duplicates} dups pruned)`}
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleApplySample}
                  className="text-xs text-indigo-500 hover:text-indigo-400 font-semibold cursor-pointer"
                >
                  Load sample scope
                </button>
              </div>
            </div>

            <textarea
              id="schedule-bulk-targets"
              ref={bulkTextareaRef}
              rows={8}
              value={bulkTargets}
              onChange={(e) => {
                setBulkTargets(e.target.value);
                setError(null);
              }}
              placeholder={'api.example.com\nauth.example.com\nportal.example.com\n192.168.1.0/24\n(Paste one target per line)'}
              className={cn(
                'w-full px-4 py-3 rounded-xl border bg-[var(--bg-elevated)] font-mono text-xs sm:text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none transition-all shadow-2xs leading-relaxed resize-y',
                error
                  ? 'border-rose-500 ring-2 ring-rose-500/15'
                  : 'border-[var(--border-default)] focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15'
              )}
            />
            <p className="text-xs text-[var(--text-muted)] m-0">
              One host, domain, or CIDR per line. Up to 500 targets allowed per automated schedule.
            </p>
          </div>
        ) : (
          /* ── Target Group Selector ───────────────────────────────── */
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                <FolderGit2 size={13} className="text-indigo-500" />
                <span>Select Target Scope Group</span>
              </label>
              {targetGroups && targetGroups.length > 0 && (
                <span className="text-xs font-mono text-[var(--text-muted)]">
                  {targetGroups.length} available {targetGroups.length === 1 ? 'group' : 'groups'}
                </span>
              )}
            </div>

            {loadingGroups ? (
              <div className="p-8 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] flex flex-col items-center justify-center gap-2 text-[var(--text-muted)]">
                <Loader2 size={18} className="animate-spin text-indigo-500" />
                <span className="text-xs font-medium">Loading target groups…</span>
              </div>
            ) : !targetGroups || targetGroups.length === 0 ? (
              <div className="p-6 rounded-xl border border-dashed border-[var(--border-default)] bg-[var(--bg-elevated)] text-center space-y-2">
                <p className="text-xs text-[var(--text-muted)] m-0">
                  No target groups found in this workspace. Create target groups in the Targets inventory to schedule sweeps against them.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-72 overflow-y-auto pr-1">
                {targetGroups.map((g) => {
                  const isSelected = targetGroupId === g.id;
                  const groupTitle = g.name || g.host;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => {
                        setTargetGroupId?.(g.id);
                        setError(null);
                      }}
                      className={cn(
                        'flex items-center justify-between p-3.5 rounded-xl border text-left transition-all cursor-pointer',
                        isSelected
                          ? 'border-indigo-500 bg-indigo-500/10 ring-1 ring-indigo-500/30'
                          : 'border-[var(--border-default)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]'
                      )}
                    >
                      <div className="min-w-0 flex-1 pr-2">
                        <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                          {groupTitle}
                        </div>
                        <div className="text-[11px] font-mono text-[var(--text-muted)] truncate mt-0.5">
                          {g.host}
                        </div>
                      </div>
                      <div className="shrink-0 flex items-center gap-1.5">
                        {isSelected && (
                          <span className="size-5 rounded-full bg-indigo-500 text-white flex items-center justify-center">
                            <Check size={12} strokeWidth={3} />
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
            <p className="text-xs text-[var(--text-muted)] m-0">
              Scans scheduled on a target group automatically evaluate all active member targets during execution.
            </p>
          </div>
        )}

        {/* ── Domain Verification Allowance Notice ────────────────── */}
        <div className="flex items-start gap-3 p-3.5 rounded-xl border border-blue-500/25 bg-blue-500/5 text-xs">
          <ShieldCheck size={16} className="text-blue-500 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <span>Domain Verification Allowance</span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-blue-500/15 text-blue-400 border border-blue-500/25">
                Up to 2 Unverified Targets
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)] m-0 leading-relaxed">
              Organizations can schedule scans for up to <strong>2 unverified domains or URLs</strong>. Any targets beyond this allowance require domain ownership verification (via DNS TXT or HTTP challenge) in Target settings. Public IPs and CIDR ranges do not require ownership verification.
            </p>
          </div>
        </div>

        {/* ── Error Banner ──────────────────────────────────────────── */}
        {error && <ErrorRetryBanner error={error} compact showRequestId={false} />}

        {/* ── Schedule Label / Title ─────────────────────────────────── */}
        <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2.5">
          <label
            htmlFor="schedule-label"
            className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5"
          >
            <Tag size={13} className="text-indigo-500" />
            <span>Schedule Name / Label</span>
            <span className="text-[var(--text-muted)] font-normal">(optional)</span>
          </label>
          <input
            id="schedule-label"
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder={
              targetMode === 'bulk'
                ? 'e.g. Weekly Production Subdomains Audit (Fleet A)'
                : targetMode === 'group'
                ? 'e.g. Target Group Recurring Audit'
                : 'e.g. Production API Gateway Nightly Sweep'
            }
            className="w-full px-4 py-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-xs sm:text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 transition-all shadow-2xs"
          />
          <p className="text-[11px] text-[var(--text-muted)] m-0">
            A friendly identifier to quickly recognize this schedule in reports, notifications, and alerts.
          </p>
        </div>
      </div>
    </div>
  );
}
