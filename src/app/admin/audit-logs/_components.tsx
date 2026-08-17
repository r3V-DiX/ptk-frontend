// Path: src/app/admin/audit-logs/_components.tsx
// Authoritative Pentoolkit V2 Audit Logs Sub-components (FE-V2-PLATFORM-ADMIN-3)

'use client';

import React from 'react';
import { X, ShieldAlert, ShieldCheck, Info, AlertTriangle, User, Globe, Hash } from 'lucide-react';
import type { PlatformAuditLog } from '@/features/platform-admin/types';

export function AuditSeverityBadge({ level }: { level: string }) {
  const l = (level || 'info').toLowerCase();
  if (l === 'critical' || l === 'error') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-rose-500/15 text-rose-400 border border-rose-500/30">
        <ShieldAlert size={11} /> {l}
      </span>
    );
  }
  if (l === 'warning') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-amber-500/15 text-amber-400 border border-amber-500/30">
        <AlertTriangle size={11} /> {l}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
      <Info size={11} /> {l}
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
  return (
    <div className="fixed inset-0 z-[1100] flex justify-end bg-black/60 backdrop-blur-xs">
      <div className="w-full max-w-xl bg-card border-l border-border h-full flex flex-col shadow-2xl overflow-y-auto">
        {/* Drawer Header */}
        <div className="p-5 border-b border-border flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-text-primary">Audit Event Inspection</span>
              <AuditSeverityBadge level={log.level} />
            </div>
            <p className="text-xs text-text-muted font-mono">{log.id}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded hover:bg-surface-2 text-text-muted hover:text-text-primary transition"
          >
            <X size={16} />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="p-6 space-y-6 flex-1 text-xs">
          {/* Summary Box */}
          <div className="p-4 rounded-lg bg-surface-1 border border-border/60 space-y-2">
            <div className="text-[11px] uppercase tracking-wider font-semibold text-text-muted">Event Summary</div>
            <div className="text-sm font-semibold text-text-primary">{log.message}</div>
            <div className="flex items-center gap-2 text-text-muted font-mono text-[11px]">
              <span>Action: {log.action}</span>
              <span>·</span>
              <span>Category: {log.category}</span>
            </div>
          </div>

          {/* Actor & Source Info */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded bg-surface-1 border border-border/50 space-y-1">
              <div className="text-text-muted flex items-center gap-1 font-medium">
                <User size={12} /> Actor Identity
              </div>
              <div className="font-semibold text-text-primary truncate">{log.user_email || log.user_id || 'System'}</div>
            </div>

            <div className="p-3 rounded bg-surface-1 border border-border/50 space-y-1">
              <div className="text-text-muted flex items-center gap-1 font-medium">
                <Globe size={12} /> Client IP
              </div>
              <div className="font-mono text-text-primary truncate">{log.client_ip || 'N/A'}</div>
            </div>
          </div>

          {/* Request ID & Timestamp */}
          <div className="space-y-2">
            <div className="flex justify-between text-text-muted">
              <span>Timestamp:</span>
              <span className="font-mono text-text-primary">{new Date(log.created_at).toISOString()}</span>
            </div>
            {log.request_id && (
              <div className="flex justify-between text-text-muted">
                <span>Request ID:</span>
                <span className="font-mono text-text-primary">{log.request_id}</span>
              </div>
            )}
            {log.org_id && (
              <div className="flex justify-between text-text-muted">
                <span>Organization ID:</span>
                <span className="font-mono text-text-primary">{log.org_id}</span>
              </div>
            )}
          </div>

          {/* Structured Event Payload / Detail */}
          <div className="space-y-2 pt-2">
            <div className="text-[11px] uppercase tracking-wider font-semibold text-text-muted">
              Structured Event Payload (Read-Only)
            </div>
            <pre className="p-4 rounded-lg bg-surface-2 border border-border font-mono text-[11px] text-text-primary overflow-x-auto">
              {JSON.stringify(log.detail || {}, null, 2)}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
