'use client';

import React, { useState, useEffect } from 'react';
import { FileText, Download, ExternalLink, Package } from 'lucide-react';
import { firmwareService } from '@/features/firmware/services/firmware.service';
import type { FirmwareAudit } from '@/features/firmware/types';

export default function FirmwareReportsPage() {
  const [audits, setAudits] = useState<FirmwareAudit[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    firmwareService.listAudits({ status: 'completed' }).then((res) => {
      setAudits(res);
      setLoading(false);
    });
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-4 border-b border-[var(--border-subtle)]">
        <div>
          <div className="flex items-center gap-2">
            <FileText size={20} className="text-purple-400" />
            <h1 className="text-xl font-semibold text-[var(--text-primary)]">Firmware Security Audit Reports & Exports</h1>
          </div>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Export executive summaries, technical findings dossiers, and CycloneDX/SPDX SBOM files
          </p>
        </div>
      </div>

      <div className="rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] bg-[var(--surface-base)]/50 text-[11px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider">
                <th className="py-3 px-4">Audit ID</th>
                <th className="py-3 px-4">Completed Date</th>
                <th className="py-3 px-4">Risk Score</th>
                <th className="py-3 px-4">Findings & Secrets</th>
                <th className="py-3 px-4 text-right">Available Deliverables</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-[var(--text-tertiary)]">
                    Loading reports catalog...
                  </td>
                </tr>
              ) : audits.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-[var(--text-tertiary)]">
                    No completed audits available for report generation.
                  </td>
                </tr>
              ) : (
                audits.map((a) => (
                  <tr key={a.id} className="hover:bg-[var(--surface-hover)] transition-colors">
                    <td className="py-3 px-4 font-mono font-medium text-[var(--text-primary)]">
                      {a.id}
                    </td>

                    <td className="py-3 px-4 text-[var(--text-secondary)]">
                      {a.completed_at ? new Date(a.completed_at).toLocaleDateString() : '-'}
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

                    <td className="py-3 px-4 text-[var(--text-secondary)]">
                      <span>{a.total_findings} findings</span> • <span className="text-rose-400">{a.secrets_count} secrets</span>
                    </td>

                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => window.open(`/api/v2/firmware/audits/${a.id}/report/html`, '_blank')}
                          className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-purple-400 hover:text-purple-300 bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/20 rounded-lg transition-colors"
                        >
                          <ExternalLink size={13} />
                          <span>Executive HTML</span>
                        </button>

                        <button
                          onClick={() => window.open(`/api/v2/firmware/audits/${a.id}/report/cyclonedx`, '_blank')}
                          className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-emerald-400 hover:text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 rounded-lg transition-colors"
                        >
                          <Download size={13} />
                          <span>CycloneDX</span>
                        </button>

                        <button
                          onClick={() => window.open(`/api/v2/firmware/audits/${a.id}/report/spdx`, '_blank')}
                          className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-400 hover:text-blue-300 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 rounded-lg transition-colors"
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
