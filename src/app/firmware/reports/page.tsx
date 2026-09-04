'use client';

import React, { useState, useEffect } from 'react';
import { FileText, Download, ExternalLink } from 'lucide-react';
import { firmwareService } from '@/features/firmware/services/firmware.service';
import type { FirmwareAudit } from '@/features/firmware/types';

export default function ReportsPage() {
  const [audits, setAudits] = useState<FirmwareAudit[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    firmwareService.listAudits({ status: 'completed' }).then((res) => {
      setAudits(res);
      setLoading(false);
    });
  }, []);

  return (
    <div className="flex flex-col gap-6 w-full pb-20">
      {/* Top Header Card */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center">
              <FileText size={20} strokeWidth={2.4} />
            </div>
            <div>
              <h1 className="text-2xl sm:text-[28px] font-black tracking-tight text-[var(--text-primary)] m-0">
                Reports & Exports
              </h1>
              <p className="text-xs sm:text-[13px] text-[var(--text-muted)] m-0">
                Download summary reports and SBOM files in standard formats
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Reports Table Card */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs min-w-[640px]">
            <thead>
              <tr className="border-b border-[var(--border-default)] bg-[var(--bg-elevated)]/40 text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                <th className="py-3.5 px-5">Audit ID</th>
                <th className="py-3.5 px-5">Completed Date</th>
                <th className="py-3.5 px-5">Risk Score</th>
                <th className="py-3.5 px-5">Findings & Secrets</th>
                <th className="py-3.5 px-5 text-right">Available Exports</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-[var(--text-muted)]">
                    Loading reports...
                  </td>
                </tr>
              ) : audits.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-[var(--text-muted)]">
                    No completed audits found.
                  </td>
                </tr>
              ) : (
                audits.map((a) => (
                  <tr key={a.id} className="hover:bg-[var(--bg-hover)] transition-colors">
                    <td className="py-3.5 px-5 font-mono font-medium text-[var(--text-primary)]">
                      {a.id}
                    </td>

                    <td className="py-3.5 px-5 text-[var(--text-secondary)]">
                      {a.completed_at ? new Date(a.completed_at).toLocaleDateString() : '-'}
                    </td>

                    <td className="py-3.5 px-5">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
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

                    <td className="py-3.5 px-5 text-[var(--text-secondary)]">
                      <span>{a.total_findings} findings</span> • <span className="text-rose-400 font-medium">{a.secrets_count} secrets</span>
                    </td>

                    <td className="py-3.5 px-5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => window.open(`/api/v2/firmware/audits/${a.id}/report/html`, '_blank')}
                          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-400 hover:text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/20 rounded-xl transition-all shadow-2xs"
                        >
                          <ExternalLink size={13} />
                          <span>Summary HTML</span>
                        </button>

                        <button
                          onClick={() => window.open(`/api/v2/firmware/audits/${a.id}/report/cyclonedx`, '_blank')}
                          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 rounded-xl transition-all shadow-2xs"
                        >
                          <Download size={13} />
                          <span>CycloneDX</span>
                        </button>

                        <button
                          onClick={() => window.open(`/api/v2/firmware/audits/${a.id}/report/spdx`, '_blank')}
                          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-400 hover:text-blue-300 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 rounded-xl transition-all shadow-2xs"
                        >
                          <Download size={13} />
                          <span>SPDX</span>
                        </button>
                      </div>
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
