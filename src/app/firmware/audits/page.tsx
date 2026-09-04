'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Clock,
  Cpu,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import { firmwareService } from '@/features/firmware/services/firmware.service';
import { FirmwareEmptyState, FirmwareUploadModal } from '@/features/firmware/components';
import type { FirmwareAudit } from '@/features/firmware/types';

export default function FirmwareAuditsPage() {
  const [audits, setAudits] = useState<FirmwareAudit[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploadOpen, setUploadOpen] = useState(false);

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
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-2xs">
            <span className="size-2 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50" />
            Complete
          </span>
        );
      case 'extracting':
      case 'analyzing':
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-500/15 text-indigo-400 border border-indigo-500/30 shadow-2xs">
            <span className="size-2 rounded-full bg-indigo-400 shadow-sm shadow-indigo-400/50 animate-pulse" />
            <span className="capitalize">{status}</span>
          </span>
        );
      case 'failed':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/15 text-rose-400 border border-rose-500/30 shadow-2xs animate-pulse">
            <span className="size-2 rounded-full bg-rose-400 shadow-sm shadow-rose-400/50" />
            Failed
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col gap-8 w-full pb-20">
      {/* ── 1. Top Header Card ──────────────────────────────────────────── */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <div className="size-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center shrink-0">
              <Activity size={20} strokeWidth={2.4} />
            </div>
            <h1 className="text-2xl sm:text-[28px] font-black tracking-tight text-[var(--text-primary)] m-0">
              Audit Runs &amp; Pipeline Queue
            </h1>
            <span className="px-2.5 py-0.5 text-xs font-mono font-bold rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              {audits.length} runs
            </span>
          </div>
          <p className="text-xs sm:text-[13px] text-[var(--text-muted)] font-mono m-0">
            Active and historical firmware pipeline execution tasks, static analyzers, and SBOM records
          </p>
        </div>

        <button
          type="button"
          onClick={fetchAudits}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] transition-all text-[var(--text-primary)] shadow-2xs cursor-pointer disabled:opacity-50 self-start lg:self-auto"
          title="Refresh"
        >
          <RefreshCw
            size={14}
            strokeWidth={2.4}
            className={loading ? 'animate-spin text-indigo-500' : 'text-[var(--text-muted)]'}
          />
          <span>Refresh</span>
        </button>
      </div>

      {/* ── 2. Audits Table or Empty State ─────────────────────────────── */}
      {!loading && audits.length === 0 ? (
        <FirmwareEmptyState
          icon={Activity}
          title="No Audits Recorded"
          description="Upload a firmware binary or container image to launch automated static analysis, vulnerability correlation, and SBOM generation."
          actionLabel="Upload Firmware Image"
          onUploadClick={() => setUploadOpen(true)}
        />
      ) : (
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[var(--border-default)] bg-[var(--bg-elevated)]/50 text-[11px] font-mono font-bold text-[var(--text-muted)] uppercase tracking-wider">
                  <th className="py-3.5 px-5">Audit ID</th>
                  <th className="py-3.5 px-5">Status &amp; Stage</th>
                  <th className="py-3.5 px-5">Risk Score</th>
                  <th className="py-3.5 px-5">Findings</th>
                  <th className="py-3.5 px-5">Mitigations Pass</th>
                  <th className="py-3.5 px-5">SBOM Components</th>
                  <th className="py-3.5 px-5">Completed At</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] font-sans">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="py-14 text-center text-[var(--text-muted)]">
                      <div className="flex flex-col items-center gap-2.5">
                        <div className="size-6 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
                        <span className="font-mono text-xs">Loading audit runs...</span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  audits.map((a) => (
                    <tr key={a.id} className="hover:bg-[var(--bg-elevated)]/40 transition-colors">
                      <td className="py-3.5 px-5 font-mono">
                        <Link
                          href={`/firmware/audits/${a.id}`}
                          className="font-bold text-[var(--text-primary)] hover:text-indigo-400 transition-colors text-xs"
                        >
                          {a.id}
                        </Link>
                        <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                          Asset: {a.asset_id}
                        </div>
                      </td>

                      <td className="py-3.5 px-5">
                        {getStatusBadge(a.status)}
                      </td>

                      <td className="py-3.5 px-5">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border shadow-2xs ${
                            a.risk_score >= 70
                              ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                              : a.risk_score >= 40
                              ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                              : 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                          }`}
                        >
                          <span
                            className={`size-1.5 rounded-full ${
                              a.risk_score >= 70
                                ? 'bg-rose-400 shadow-sm shadow-rose-400/50'
                                : a.risk_score >= 40
                                ? 'bg-amber-400 shadow-sm shadow-amber-400/50'
                                : 'bg-emerald-500 shadow-sm shadow-emerald-500/50'
                            }`}
                          />
                          {a.risk_score} / 100
                        </span>
                      </td>

                      <td className="py-3.5 px-5 font-mono text-[11px] text-[var(--text-secondary)]">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-[var(--text-primary)]">{a.total_findings}</span>
                          {a.critical_findings > 0 && (
                            <span className="text-rose-400 font-bold">({a.critical_findings} crit)</span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-5 font-mono text-[11px]">
                        <span className="text-emerald-400 font-bold">
                          {a.binary_mitigations_pass_rate !== undefined ? `${a.binary_mitigations_pass_rate}%` : 'N/A'}
                        </span>
                      </td>

                      <td className="py-3.5 px-5 font-mono text-[11px] text-[var(--text-secondary)]">
                        {a.total_sbom_components} pkgs ({a.total_cves} CVEs)
                      </td>

                      <td className="py-3.5 px-5 text-[11px] font-mono text-[var(--text-muted)]">
                        {a.completed_at ? new Date(a.completed_at).toLocaleString() : 'In Progress'}
                      </td>

                      <td className="py-3.5 px-5 text-right">
                        <Link
                          href={`/firmware/audits/${a.id}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition-all shadow-2xs"
                        >
                          <span>Inspect</span>
                          <ArrowRight size={13} strokeWidth={2.2} />
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Upload Modal */}
      <FirmwareUploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onSuccess={fetchAudits}
      />
    </div>
  );
}
