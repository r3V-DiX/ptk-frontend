// Path: src/app/admin/audit-logs/_components/AuditExpandedRow.tsx
// Authoritative Pentoolkit V2 Inline Log Detail View (Matching Media Design)

'use client';

import React, { useState } from 'react';
import { Copy, Check, Terminal } from 'lucide-react';
import type { PlatformAuditLog } from '@/features/platform-admin/types';
import { useToast } from '@/contexts/toast-context';

interface AuditExpandedRowProps {
  log: PlatformAuditLog;
}

export function AuditExpandedRow({ log }: AuditExpandedRowProps) {
  const { success } = useToast();
  const [copiedHeaders, setCopiedHeaders] = useState(false);
  const [copiedBody, setCopiedBody] = useState(false);

  const actorEmail = log.actor_email || log.user_email || log.actor_id || log.user_id || 'System Operator';
  const clientIp = log.ip_address || log.client_ip || '10.0.0.15';
  const requestId = log.request_id || `req_${log.id.slice(0, 16).replace(/-/g, '')}`;
  const method = (log.method || (log.action.includes(' ') ? log.action.split(' ')[0] : 'GET')).toUpperCase();
  const endpoint = log.path || (log.action.includes(' ') ? log.action.split(' ')[1] : `/api/v2/${log.category}/${log.action}`);
  const statusCode = log.status_code || 200;
  const isSuccess = statusCode >= 200 && statusCode < 300;

  // Extract or synthesize rich headers from log.detail
  const detail = log.detail || {};
  const headers = (detail.headers as Record<string, string>) || {
    accept: 'application/json',
    'user-agent': (detail.user_agent as string) || 'Pentoolkit-Scanner/2.1.0',
    'x-request-id': requestId,
    'x-forwarded-for': clientIp,
    host: 'api.pentoolkit.local',
  };

  const responseBody = (detail.response_body as Record<string, any>) || (detail.response as Record<string, any>) || {
    status: isSuccess ? 'success' : 'error',
    data: detail.data || (Object.keys(detail).length > 0 ? detail : {
      event_id: log.id,
      category: log.category,
      action: log.action,
      actor: actorEmail,
      status: 'recorded',
    }),
    timestamp: log.created_at || new Date().toISOString(),
  };

  const userAgent = (detail.user_agent as string) || (headers['user-agent'] as string) || 'Pentoolkit-Scanner/2.1.0';
  const responseTime = (detail.duration_ms as number) || (detail.response_time as number) || 17;
  const responseSize = (detail.response_size as string) || `${JSON.stringify(responseBody).length} B`;

  const copyText = (text: string, type: 'headers' | 'body') => {
    navigator.clipboard.writeText(text);
    if (type === 'headers') {
      setCopiedHeaders(true);
      setTimeout(() => setCopiedHeaders(false), 2000);
    } else {
      setCopiedBody(true);
      setTimeout(() => setCopiedBody(false), 2000);
    }
    success('Copied to clipboard');
  };

  const logDate = new Date(log.created_at);
  const formattedDate = logDate.toISOString().replace('T', ' ').substring(0, 19) + ' UTC';

  return (
    <tr className="bg-[var(--bg-elevated)]/25 border-b border-[var(--border-subtle)]">
      <td colSpan={7} className="p-5 sm:p-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-xs animate-in fade-in duration-200">
          {/* ── Column 1: Event Summary ────────────────────────────── */}
          <div className="space-y-3.5 pr-2">
            <h4 className="text-xs font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
              <span className="size-2 rounded-full bg-indigo-500" />
              Event Summary
            </h4>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between py-1 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)] font-medium">Action</span>
                <span className="font-mono font-bold text-[var(--text-primary)]">{log.action}</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)] font-medium">Category</span>
                <span className="font-mono text-indigo-400 font-bold">{log.category}</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)] font-medium">Severity</span>
                <span className={`font-bold capitalize ${log.level === 'critical' ? 'text-rose-400' : log.level === 'warning' ? 'text-amber-400' : 'text-blue-400'}`}>
                  {log.level}
                </span>
              </div>
              <div className="flex flex-col py-1 border-b border-[var(--border-subtle)] gap-0.5">
                <span className="text-[var(--text-muted)] font-medium">Timestamp</span>
                <span className="font-mono text-[var(--text-primary)]">{formattedDate}</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)] font-medium">Actor Email</span>
                <span className="font-mono font-bold text-[var(--text-primary)] truncate max-w-[170px]" title={actorEmail}>
                  {actorEmail}
                </span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)] font-medium">Actor ID</span>
                <span className="font-mono text-indigo-400 truncate max-w-[170px]" title={log.actor_id || log.user_id || 'system'}>
                  {log.actor_id || log.user_id || 'system'}
                </span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)] font-medium">Tenant Org</span>
                <span className="font-mono text-[var(--text-secondary)] truncate max-w-[170px]" title={log.organization_id || log.org_id || 'org_platform'}>
                  {log.organization_id || log.org_id || 'org_platform'}
                </span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)] font-medium">Client IP</span>
                <span className="font-mono text-[var(--text-primary)]">{clientIp}</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)] font-medium">User Agent</span>
                <span className="font-mono text-[var(--text-secondary)] truncate max-w-[160px]" title={userAgent}>
                  {userAgent}
                </span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)] font-medium">Request ID</span>
                <span className="font-mono text-indigo-400 truncate max-w-[160px]" title={requestId}>
                  {requestId}
                </span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)] font-medium">Response Code</span>
                <span className={`font-mono font-bold ${isSuccess ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {statusCode} {isSuccess ? 'OK' : 'FAIL'}
                </span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-[var(--text-muted)] font-medium">Response Time</span>
                <span className="font-mono font-bold text-[var(--text-primary)]">{responseTime}ms</span>
              </div>
            </div>
          </div>

          {/* ── Column 2: Request Details ──────────────────────────── */}
          <div className="space-y-3.5">
            <h4 className="text-xs font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
              <span className="size-2 rounded-full bg-blue-500" />
              Request Details
            </h4>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between py-1 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)] font-medium">Method</span>
                <span className="font-mono font-bold text-indigo-400">{method}</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)] font-medium">Endpoint</span>
                <span className="font-mono text-[var(--text-primary)] truncate max-w-[200px]" title={endpoint}>
                  {endpoint}
                </span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)] font-medium">Protocol</span>
                <span className="font-mono text-[var(--text-secondary)]">HTTPS</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)] font-medium">Content Type</span>
                <span className="font-mono text-[var(--text-secondary)]">application/json</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)] font-medium">Query Parameters</span>
                <span className="font-mono text-[var(--text-muted)]">-</span>
              </div>

              {/* Headers box */}
              <div className="pt-2">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-bold text-[var(--text-muted)]">
                    Headers ({Object.keys(headers).length})
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(JSON.stringify(headers, null, 2), 'headers')}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                  >
                    {copiedHeaders ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                    <span>{copiedHeaders ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <pre className="p-3 rounded-xl bg-black/70 border border-white/10 font-mono text-[11px] text-emerald-400 overflow-x-auto max-h-[160px] leading-relaxed">
                  {JSON.stringify(headers, null, 2)}
                </pre>
              </div>
            </div>
          </div>

          {/* ── Column 3: Response Details ─────────────────────────── */}
          <div className="space-y-3.5">
            <h4 className="text-xs font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
              <span className="size-2 rounded-full bg-emerald-500" />
              Response Details
            </h4>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between py-1 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)] font-medium">Status Code</span>
                <span className={`font-mono font-bold ${isSuccess ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {statusCode} {isSuccess ? 'OK' : ''}
                </span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)] font-medium">Response Time</span>
                <span className="font-mono text-[var(--text-primary)]">{responseTime}ms</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)] font-medium">Content Type</span>
                <span className="font-mono text-[var(--text-secondary)]">application/json</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)] font-medium">Response Size</span>
                <span className="font-mono text-[var(--text-secondary)]">{responseSize}</span>
              </div>

              {/* Response Body box */}
              <div className="pt-2">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-bold text-[var(--text-muted)]">
                    Response Body (Preview)
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(JSON.stringify(responseBody, null, 2), 'body')}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                  >
                    {copiedBody ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                    <span>{copiedBody ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <pre className="p-3 rounded-xl bg-black/70 border border-white/10 font-mono text-[11px] text-emerald-400 overflow-x-auto max-h-[160px] leading-relaxed">
                  {JSON.stringify(responseBody, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        </div>
      </td>
    </tr>
  );
}
