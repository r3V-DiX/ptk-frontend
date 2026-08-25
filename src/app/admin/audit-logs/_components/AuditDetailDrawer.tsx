// Path: src/app/admin/audit-logs/_components/AuditDetailDrawer.tsx
// Authoritative Pentoolkit V2 Audit Event Inspection Drawer

'use client';

import React, { useState } from 'react';
import {
  X,
  User,
  Globe,
  Copy,
  Check,
  FileCode,
  Activity,
  Layers,
  Network,
  Clock,
  ShieldCheck,
  Building,
} from 'lucide-react';
import type { PlatformAuditLog } from '@/features/platform-admin/types';

export function AuditSeverityBadge({ level }: { level: string }) {
  const l = (level || 'info').toLowerCase();
  if (l === 'critical') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/15 text-rose-400 border border-rose-500/30 shadow-2xs animate-pulse">
        <span className="size-2 rounded-full bg-rose-400 shadow-sm shadow-rose-400/50" />
        Critical
      </span>
    );
  }
  if (l === 'error') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/15 text-rose-400 border border-rose-500/30 shadow-2xs">
        <span className="size-2 rounded-full bg-rose-400" />
        Error
      </span>
    );
  }
  if (l === 'warning') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30 shadow-2xs">
        <span className="size-2 rounded-full bg-amber-400" />
        Warning
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
      <span className="size-2 rounded-full bg-indigo-400" />
      Info
    </span>
  );
}

export function AuditDetailDrawer({
  log,
  onClose,
}: {
  log: PlatformAuditLog;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopyJSON = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(log, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  const actorEmail = log.actor_email || log.user_email || log.actor_id || log.user_id || 'System Operator';
  const actorId = log.actor_id || log.user_id || 'system';
  const clientIp = log.ip_address || log.client_ip || 'Internal Network';
  const orgId = log.organization_id || log.org_id;

  return (
    <div
      role="presentation"
      onClick={onClose}
      className="fixed inset-0 z-[1100] flex justify-end bg-black/70 backdrop-blur-sm transition-all duration-200"
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl h-full flex flex-col bg-[var(--bg-card)] border-l border-[var(--border-default)] shadow-2xl overflow-y-auto animate-in slide-in-from-right duration-200"
      >
        {/* Drawer Header */}
        <div className="p-6 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 flex items-center justify-between gap-4 shrink-0">
          <div>
            <div className="flex items-center gap-2.5 mb-1">
              <h3 className="text-base sm:text-lg font-bold tracking-tight text-[var(--text-primary)] m-0">
                Audit Event Inspection
              </h3>
              <AuditSeverityBadge level={log.level} />
            </div>
            <p className="text-xs text-[var(--text-muted)] font-mono m-0">
              Event ID: <strong className="text-[var(--text-secondary)]">{log.id}</strong>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="size-8 flex items-center justify-center rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Drawer Content */}
        <div className="p-6 space-y-5 flex-1 text-xs sm:text-sm">
          {/* Summary Box */}
          <div className="p-4 rounded-2xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] space-y-2">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block">
              Event Summary &amp; Category
            </span>
            <p className="text-sm font-bold text-[var(--text-primary)] m-0 leading-relaxed font-sans">
              {log.message || log.action}
            </p>
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[var(--text-secondary)] pt-1">
              <span className="px-2 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border-default)] font-bold text-indigo-400">
                ACTION: {log.action}
              </span>
              <span className="px-2 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border-default)] font-bold">
                CATEGORY: {log.category.toUpperCase()}
              </span>
            </div>
          </div>

          {/* Actor & Network IP */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-4 rounded-2xl bg-[var(--bg-elevated)]/40 border border-[var(--border-subtle)] space-y-1.5">
              <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--text-muted)]">
                <User size={13} className="text-indigo-400" />
                <span>Actor Identity</span>
              </div>
              <p className="text-xs font-mono font-bold text-[var(--text-primary)] m-0 truncate" title={actorEmail}>
                {actorEmail}
              </p>
              <span className="text-[10px] font-mono text-[var(--text-muted)] block truncate" title={actorId}>
                ID: {actorId}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-[var(--bg-elevated)]/40 border border-[var(--border-subtle)] space-y-1.5">
              <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--text-muted)]">
                <Globe size={13} className="text-indigo-400" />
                <span>Client Origin IP</span>
              </div>
              <p className="text-xs font-mono font-bold text-[var(--text-primary)] m-0 truncate">
                {clientIp}
              </p>
              <span className="text-[10px] font-mono text-[var(--text-muted)] block">
                Network Transport: TCP/HTTPS
              </span>
            </div>
          </div>

          {/* HTTP Request Details (If Available) */}
          {(log.method || log.path || log.status_code) && (
            <div className="p-4 rounded-2xl bg-[var(--bg-elevated)]/40 border border-[var(--border-subtle)] space-y-2.5 font-mono text-xs">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                <Network size={13} className="text-indigo-400" />
                <span>HTTP Request Trace</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-muted)]">Route Method &amp; Status</span>
                <span className="text-[var(--text-primary)] font-bold">
                  {log.method || 'N/A'} {log.path || ''} {log.status_code ? `(${log.status_code})` : ''}
                </span>
              </div>
            </div>
          )}

          {/* Metadata Grid */}
          <div className="p-4 rounded-2xl bg-[var(--bg-elevated)]/40 border border-[var(--border-subtle)] space-y-2 text-xs font-mono">
            <div className="flex items-center justify-between">
              <span className="text-[var(--text-muted)]">Timestamp</span>
              <span className="text-[var(--text-primary)] font-semibold">
                {new Date(log.created_at).toUTCString()}
              </span>
            </div>
            {orgId && (
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-muted)]">Organization ID</span>
                <span className="text-indigo-400 font-semibold truncate max-w-[220px]">
                  {orgId}
                </span>
              </div>
            )}
            {log.request_id && (
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-muted)]">Trace Request ID</span>
                <span className="text-indigo-400 font-semibold truncate max-w-[220px]">
                  {log.request_id}
                </span>
              </div>
            )}
          </div>

          {/* JSON Payload Viewer */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
                <FileCode size={15} className="text-indigo-400" />
                <span>Structured Event Payload</span>
              </div>
              <button
                type="button"
                onClick={handleCopyJSON}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition-all shadow-2xs cursor-pointer"
              >
                {copied ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                <span>{copied ? 'Copied' : 'Copy JSON'}</span>
              </button>
            </div>

            <pre className="p-4 rounded-2xl bg-black/80 border border-white/10 font-mono text-xs text-emerald-400 leading-relaxed overflow-x-auto max-h-[280px] whitespace-pre-wrap">
              {JSON.stringify(log.detail || {}, null, 2)}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
