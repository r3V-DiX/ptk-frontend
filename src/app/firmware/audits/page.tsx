'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  RefreshCw,
  CheckCircle,
  XCircle,
  Clock,
  Cpu,
} from 'lucide-react';
import { firmwareService } from '@/features/firmware/services/firmware.service';
import type { FirmwareAudit } from '@/features/firmware/types';

export default function FirmwareAuditsPage() {
  const [audits, setAudits] = useState<FirmwareAudit[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAudits = async () => {
    try {
      setLoading(true);
      const data = await firmwareService.listAudits();
      setAudits(data);
    } catch {
      // Ignored
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAudits();
  }, []);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <CheckCircle size={13} />
            <span>Complete</span>
          </span>
        );
      case 'extracting':
      case 'analyzing':
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-purple-500/10 text-purple-400 border border-purple-500/20">
            <div className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse" />
            <span className="capitalize">{status}</span>
          </span>
        );
      case 'failed':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">
            <XCircle size={13} />
            <span>Failed</span>
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-[var(--border-subtle)]">
        <div>
          <div className="flex items-center gap-2">
            <Activity size={20} className="text-purple-400" />
            <h1 className="text-xl font-semibold text-[var(--text-primary)]">Audit Runs & Execution Queue</h1>
          </div>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Active and historical firmware pipeline execution tasks
          </p>
        </div>

        <button
          onClick={fetchAudits}
          className="p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] border border-[var(--border-subtle)] rounded-lg transition-colors"
          title="Refresh"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Audits List */}
      <div className="rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] bg-[var(--surface-base)]/50 text-[11px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider">
                <th className="py-3 px-4">Audit ID</th>
                <th className="py-3 px-4">Status & Stage</th>
                <th className="py-3 px-4">Risk Score</th>
                <th className="py-3 px-4">Findings</th>
                <th className="py-3 px-4">Mitigations Pass</th>
                <th className="py-3 px-4">Duration</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-[var(--text-tertiary)]">
                    Loading audit records...
                  </td>
                </tr>
              ) : audits.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-[var(--text-tertiary)]">
                    No firmware audits found. Upload a firmware binary to trigger an audit.
                  </td>
                </tr>
              ) : (
                audits.map((a) => (
                  <tr key={a.id} className="hover:bg-[var(--surface-hover)] transition-colors">
                    <td className="py-3 px-4 font-mono font-medium text-[var(--text-primary)]">
                      <Link href={`/firmware/audits/${a.id}`} className="hover:text-purple-400 transition-colors">
                        {a.id}
                      </Link>
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        {getStatusBadge(a.status)}
                        {a.current_stage && (
                          <span className="text-[11px] text-[var(--text-tertiary)] truncate max-w-[160px]">
                            {a.current_stage}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          a.risk_score >= 70
                            ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                            : a.risk_score >= 40
                            ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                            : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        }`}
                      >
                        {a.risk_score} / 100
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      <div className="text-[var(--text-primary)] font-semibold">{a.total_findings}</div>
                      <div className="text-[10px] text-[var(--text-tertiary)]">{a.secrets_count} secrets</div>
                    </td>

                    <td className="py-3 px-4 text-emerald-400 font-mono font-medium">
                      {a.binary_mitigations_pass_rate ?? 0}%
                    </td>

                    <td className="py-3 px-4 text-[var(--text-secondary)] font-mono">
                      {a.duration_seconds ? `${a.duration_seconds}s` : '-'}
                    </td>

                    <td className="py-3 px-4 text-right">
                      <Link
                        href={`/firmware/audits/${a.id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-purple-400 bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/20 rounded-lg transition-colors"
                      >
                        <span>View</span>
                        <ArrowRight size={13} />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
