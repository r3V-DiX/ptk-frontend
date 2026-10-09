'use client';

import React, { useRef, useEffect, useMemo } from 'react';
import { AlertCircle, Globe, Layers, Tag } from 'lucide-react';
import { cn } from '@/lib/cn';

interface Props {
  targetMode: 'single' | 'bulk';
  setTargetMode: (m: 'single' | 'bulk') => void;
  label: string;
  setLabel: (v: string) => void;
  target: string;
  setTarget: (v: string) => void;
  bulkTargets: string;
  setBulkTargets: (v: string) => void;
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
  error,
  setError,
}: Props) {
  const singleInputRef = useRef<HTMLInputElement>(null);
  const bulkTextareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (targetMode === 'single') {
      singleInputRef.current?.focus();
    } else {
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
    } else {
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
            Configure automated recurring scans for a single host or bulk targets (100+ subdomains &amp; domains).
          </p>
        </div>

        {/* ── Mode Selector Cards ────────────────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <button
            type="button"
            onClick={() => {
              setTargetMode('single');
              setError(null);
            }}
            className={cn(
              'group flex items-start gap-4 p-4 sm:p-4.5 rounded-xl border text-left transition-all cursor-pointer',
              targetMode === 'single'
                ? 'border-indigo-500 bg-indigo-500/5 ring-1 ring-indigo-500/20 shadow-xs'
                : 'border-[var(--border-default)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]'
            )}
          >
            <div
              className={cn(
                'size-10 rounded-xl flex items-center justify-center shrink-0 transition-colors',
                targetMode === 'single'
                  ? 'bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/20'
                  : 'bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border-default)]'
              )}
            >
              <Globe size={18} strokeWidth={2.2} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-[var(--text-primary)]">Single Target</span>
                {targetMode === 'single' && (
                  <span className="size-2 rounded-full bg-indigo-500" />
                )}
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-0.5 m-0 leading-normal">
                Single domain, IP address, or API URL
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
              'group flex items-start gap-4 p-4 sm:p-4.5 rounded-xl border text-left transition-all cursor-pointer',
              targetMode === 'bulk'
                ? 'border-indigo-500 bg-indigo-500/5 ring-1 ring-indigo-500/20 shadow-xs'
                : 'border-[var(--border-default)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]'
            )}
          >
            <div
              className={cn(
                'size-10 rounded-xl flex items-center justify-center shrink-0 transition-colors',
                targetMode === 'bulk'
                  ? 'bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/20'
                  : 'bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border-default)]'
              )}
            >
              <Layers size={18} strokeWidth={2.2} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-[var(--text-primary)]">Bulk Targets (100+)</span>
                {targetMode === 'bulk' && (
                  <span className="size-2 rounded-full bg-indigo-500" />
                )}
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-0.5 m-0 leading-normal">
                Scan multiple subdomains &amp; CIDRs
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
        ) : (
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
        )}

        {/* ── Error Banner ──────────────────────────────────────────── */}
        {error && (
          <div className="p-3.5 rounded-xl border border-rose-500/20 bg-rose-500/10 text-rose-500 flex items-center gap-2.5 text-xs font-semibold">
            <AlertCircle size={15} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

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
