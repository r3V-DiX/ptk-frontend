'use client';
// src/app/dashboard/bulk-scans/bulk-scans-table.tsx
// Authoritative Pentoolkit V2 Bulk Scans Table & Zero States

import React from 'react';
import Link from 'next/link';
import { Layers3, FileSpreadsheet, Zap, ShieldCheck, ArrowRight } from 'lucide-react';
import { BulkScanRow, BulkScanRowComponent } from './bulk-scan-row';
import { Skeleton, SkeletonContainer } from '@/lib/ui/Skeleton';

interface BulkScansTableProps {
  loading: boolean;
  fetchError: string;
  bulkScans: BulkScanRow[];
  filtered: BulkScanRow[];
  onRetry: () => void;
  onRowClick: (id: string) => void;
}

export function BulkScansTable({
  loading,
  fetchError,
  bulkScans,
  filtered,
  onRetry,
  onRowClick,
}: BulkScansTableProps) {
  return (
    <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-hidden">
      {/* Fetch Error Banner */}
      {!loading && fetchError && (
        <div className="p-4 bg-rose-500/10 border-b border-rose-500/20 flex items-center justify-between gap-4">
          <span className="text-xs sm:text-sm font-semibold text-rose-400">⚠️ {fetchError}</span>
          <button
            onClick={onRetry}
            className="text-xs sm:text-sm font-bold text-rose-400 hover:underline cursor-pointer bg-transparent border-none"
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading Skeletons */}
      {loading && (
        <SkeletonContainer label="Loading bulk scans" className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[var(--border-default)] bg-[var(--bg-elevated)]">
                {['TARGETS / SCOPE', 'STATUS', 'FINDINGS', 'ACTIVE MODULES', 'CREATED', ''].map((h, i) => (
                  <th
                    key={i}
                    className="px-6 py-3.5 text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider whitespace-nowrap"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {[0, 1, 2, 3].map((i) => (
                <tr key={i} aria-hidden="true">
                  <td className="px-6 py-4.5">
                    <div className="flex items-center gap-2.5">
                      <Skeleton width={28} height={28} radius={8} />
                      <div className="space-y-1.5">
                        <Skeleton width={160} height={14} />
                        <Skeleton width={120} height={10} />
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4.5"><Skeleton width={76} height={22} radius={999} /></td>
                  <td className="px-6 py-4.5"><Skeleton width={32} height={16} /></td>
                  <td className="px-6 py-4.5"><div className="flex gap-1.5"><Skeleton width={56} height={24} radius={8} /><Skeleton width={56} height={24} radius={8} /></div></td>
                  <td className="px-6 py-4.5"><Skeleton width={78} height={12} /></td>
                  <td className="px-6 py-4.5"><div className="flex justify-end"><Skeleton width={20} height={20} radius={6} /></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </SkeletonContainer>
      )}

      {/* Zero State — Full Width Security Launchpad */}
      {!loading && !fetchError && bulkScans.length === 0 && (
        <div className="p-8 sm:p-12 flex flex-col items-center justify-center text-center">
          <div className="w-16 h-16 rounded-2xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary)] flex items-center justify-center mb-5 shadow-xs">
            <Layers3 size={32} strokeWidth={2.2} />
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-[var(--text-primary)] m-0">
            No Bulk Scan Batches Executed Yet
          </h2>
          <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-2 max-w-lg mx-auto leading-relaxed">
            Launch orchestrated multi-target security sweeps across hundreds of endpoints, domains, or subnets simultaneously.
          </p>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4 w-full max-w-4xl text-left">
            <Link
              href="/dashboard/scans/new?mode=bulk"
              className="p-5 sm:p-6 rounded-2xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-card)] border border-[var(--border-default)] hover:border-indigo-500 transition-all cursor-pointer group shadow-2xs no-underline block"
            >
              <div className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] text-indigo-400 w-fit mb-4 shadow-2xs group-hover:scale-105 transition-transform">
                <FileSpreadsheet size={20} />
              </div>
              <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0 group-hover:text-indigo-400 transition-colors">
                Upload Target List / CSV
              </h3>
              <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1.5 m-0 leading-relaxed">
                Paste up to 500 domain targets or upload structured CSV lists for parallel vulnerability auditing.
              </p>
              <span className="text-xs sm:text-sm font-bold text-indigo-400 inline-flex items-center gap-1.5 mt-4">
                <span>Import Targets</span>
                <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
              </span>
            </Link>

            <Link
              href="/dashboard/scans/new?mode=bulk&preset=recon"
              className="p-5 sm:p-6 rounded-2xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-card)] border border-[var(--border-default)] hover:border-indigo-500 transition-all cursor-pointer group shadow-2xs no-underline block"
            >
              <div className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] text-amber-400 w-fit mb-4 shadow-2xs group-hover:scale-105 transition-transform">
                <Zap size={20} />
              </div>
              <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0 group-hover:text-indigo-400 transition-colors">
                Fast Perimeter Recon
              </h3>
              <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1.5 m-0 leading-relaxed">
                Run distributed port discovery, tech stack fingerprinting, and TLS ciphers across multiple apex domains.
              </p>
              <span className="text-xs sm:text-sm font-bold text-indigo-400 inline-flex items-center gap-1.5 mt-4">
                <span>Start Recon Batch</span>
                <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
              </span>
            </Link>

            <Link
              href="/dashboard/scans/new?mode=bulk&preset=full"
              className="p-5 sm:p-6 rounded-2xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-card)] border border-[var(--border-default)] hover:border-indigo-500 transition-all cursor-pointer group shadow-2xs no-underline block"
            >
              <div className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] text-emerald-400 w-fit mb-4 shadow-2xs group-hover:scale-105 transition-transform">
                <ShieldCheck size={20} />
              </div>
              <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0 group-hover:text-indigo-400 transition-colors">
                Enterprise Vulnerability Sweep
              </h3>
              <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1.5 m-0 leading-relaxed">
                Execute comprehensive CVE scanning and web application security auditing across all external assets.
              </p>
              <span className="text-xs sm:text-sm font-bold text-indigo-400 inline-flex items-center gap-1.5 mt-4">
                <span>Launch Deep Audit</span>
                <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
              </span>
            </Link>
          </div>
        </div>
      )}

      {/* Filtered Empty State */}
      {!loading && bulkScans.length > 0 && filtered.length === 0 && (
        <div className="p-12 flex flex-col items-center justify-center text-center">
          <p className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0">No Batches Match Your Filter</p>
          <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1 m-0">Try clearing search filters or selecting All Batches.</p>
        </div>
      )}

      {/* Table Render */}
      {!loading && filtered.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[var(--border-default)] bg-[var(--bg-elevated)]">
                {['TARGETS / SCOPE', 'STATUS', 'FINDINGS', 'ACTIVE MODULES', 'CREATED', ''].map((h, i) => (
                  <th
                    key={i}
                    className="px-6 py-3.5 text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider whitespace-nowrap"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filtered.map((b, idx) => (
                <BulkScanRowComponent
                  key={b.id}
                  scan={b}
                  isLast={idx === filtered.length - 1}
                  onRowClick={onRowClick}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
