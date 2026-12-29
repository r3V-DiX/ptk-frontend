'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Skeleton } from '@/lib/ui/Skeleton';
import {
  FileCode,
  Play,
  Trash2,
  Copy,
  Check,
  Cpu,
  ArrowRight,
  Search,
  CheckCircle2,
  ShieldAlert,
} from 'lucide-react';
import type { FirmwareAsset } from '../types';

interface FirmwareAssetTableProps {
  assets: FirmwareAsset[];
  loading?: boolean;
  onRunAudit: (assetId: string) => void;
  onDelete: (assetId: string) => void;
}

export function FirmwareAssetTable({ assets, loading, onRunAudit, onDelete }: FirmwareAssetTableProps) {
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopySha = (sha: string, id: string) => {
    navigator.clipboard.writeText(sha);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const filtered = assets.filter((a) => {
    const q = search.toLowerCase();
    return (
      a.filename.toLowerCase().includes(q) ||
      (a.vendor && a.vendor.toLowerCase().includes(q)) ||
      (a.device_model && a.device_model.toLowerCase().includes(q)) ||
      (a.architecture && a.architecture.toLowerCase().includes(q))
    );
  });

  return (
    <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
      {/* Table Header Controls */}
      <div className="p-5 border-b border-[var(--border-default)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h2 className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0">
            Firmware Binary Fleet
          </h2>
          <span className="px-2.5 py-0.5 text-xs font-mono font-bold rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            {assets.length} images
          </span>
        </div>

        <div className="relative w-full sm:w-72">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            placeholder="Search vendor, model, arch..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-indigo-500 transition-colors"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[680px]">
          <thead>
            <tr className="border-b border-[var(--border-default)] bg-[var(--bg-elevated)]/50 text-[11px] font-mono font-bold text-[var(--text-muted)] uppercase tracking-wider">
              <th className="py-3.5 px-5">Firmware Image</th>
              <th className="py-3.5 px-5">Vendor &amp; Model</th>
              <th className="py-3.5 px-5">Architecture</th>
              <th className="py-3.5 px-5">SHA-256 Checksum</th>
              <th className="py-3.5 px-5">Security Posture</th>
              <th className="py-3.5 px-5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)] text-xs font-sans">
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} aria-hidden="true">
                  <td className="py-4 px-5"><div className="space-y-1.5"><Skeleton width={160} height={14} /><Skeleton width={96} height={10} /></div></td>
                  <td className="py-4 px-5"><Skeleton width={64} height={20} radius={6} /></td>
                  <td className="py-4 px-5"><Skeleton width={56} height={14} /></td>
                  <td className="py-4 px-5"><Skeleton width={76} height={22} radius={999} /></td>
                  <td className="py-4 px-5"><Skeleton width={68} height={14} /></td>
                  <td className="py-4 px-5"><div className="flex justify-end gap-2"><Skeleton width={76} height={28} radius={8} /><Skeleton width={28} height={28} radius={8} /></div></td>
                </tr>
              ))
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-14 text-center text-[var(--text-muted)]">
                  <div className="flex flex-col items-center gap-2.5 max-w-sm mx-auto">
                    <div className="size-12 rounded-2xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center">
                      <Cpu size={24} strokeWidth={2} />
                    </div>
                    <span className="font-bold text-sm text-[var(--text-primary)]">No firmware binaries found</span>
                    <span className="text-xs text-[var(--text-muted)] leading-relaxed">
                      Upload an IoT firmware binary image (.bin, .img, .hex) to inspect block entropy, extract rootfs partitions, and audit exploit mitigations.
                    </span>
                  </div>
                </td>
              </tr>
            ) : (
              filtered.map((asset) => {
                const secScore = asset.last_security_score ?? (asset.last_risk_score !== undefined && asset.last_risk_score !== null ? 100.0 - asset.last_risk_score : undefined);
                const grade = asset.last_security_grade || (secScore !== undefined ? (secScore >= 95 ? 'A+' : secScore >= 85 ? 'A' : secScore >= 70 ? 'B' : secScore >= 55 ? 'C' : secScore >= 40 ? 'D' : 'F') : undefined);

                return (
                <tr key={asset.id} className="hover:bg-[var(--bg-elevated)]/40 transition-colors group">
                  <td className="py-3.5 px-5">
                    <div className="flex items-center gap-3">
                      <div className="size-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/20 flex items-center justify-center shrink-0">
                        <FileCode size={18} strokeWidth={2.2} />
                      </div>
                      <div>
                        <Link
                          href={asset.last_audit_id ? `/firmware/audits/${asset.last_audit_id}` : '/firmware/audits'}
                          className="font-bold text-[var(--text-primary)] hover:text-indigo-400 transition-colors text-sm"
                        >
                          {asset.filename}
                        </Link>
                        <div className="flex items-center gap-2 text-[11px] font-mono text-[var(--text-muted)] mt-0.5">
                          <span>{formatFileSize(asset.file_size)}</span>
                          <span>·</span>
                          <span>{asset.magic_type || 'Firmware Binary'}</span>
                        </div>
                      </div>
                    </div>
                  </td>

                  <td className="py-3.5 px-5">
                    <div className="text-[var(--text-primary)] font-bold text-xs">{asset.vendor || 'Generic'}</div>
                    <div className="text-[11px] text-[var(--text-muted)] font-mono">{asset.device_model || 'Embedded Device'}</div>
                  </td>

                  <td className="py-3.5 px-5">
                    <span className="px-2.5 py-1 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[11px] font-mono font-bold text-indigo-400">
                      {asset.architecture || 'Unknown'}
                    </span>
                  </td>

                  <td className="py-3.5 px-5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] text-[var(--text-muted)] truncate max-w-[130px]">
                        {asset.sha256}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopySha(asset.sha256, asset.id)}
                        className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded-md hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
                        title="Copy SHA-256"
                      >
                        {copiedId === asset.id ? (
                          <Check size={13} className="text-emerald-400" />
                        ) : (
                          <Copy size={13} />
                        )}
                      </button>
                    </div>
                  </td>

                  <td className="py-3.5 px-5">
                    {secScore !== undefined && grade ? (
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`size-7 rounded-lg flex items-center justify-center text-xs font-black shrink-0 border ${
                            grade === 'A+' || grade === 'A'
                              ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                              : grade === 'B'
                              ? 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30'
                              : grade === 'C'
                              ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                              : 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                          }`}
                        >
                          {grade}
                        </span>
                        <div className="w-20 space-y-1">
                          <div className="flex items-baseline justify-between text-[11px] font-mono">
                            <span className="font-bold text-[var(--text-primary)]">{secScore.toFixed(1)}</span>
                            <span className="text-[10px] text-[var(--text-muted)]">/100</span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                            <div
                              className={`h-full ${
                                secScore >= 85
                                  ? 'bg-emerald-500'
                                  : secScore >= 70
                                  ? 'bg-indigo-500'
                                  : secScore >= 55
                                  ? 'bg-amber-500'
                                  : 'bg-rose-500'
                              }`}
                              style={{ width: `${Math.max(4, secScore)}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <span className="text-[var(--text-muted)] text-[11px] font-mono">Unscanned</span>
                    )}
                  </td>

                  <td className="py-3.5 px-5 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => onRunAudit(asset.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl border border-indigo-500/30 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 transition-colors shadow-2xs cursor-pointer"
                        title="Run Deep Analysis"
                      >
                        <Play size={12} strokeWidth={2.5} />
                        <span>Audit</span>
                      </button>

                      {asset.last_audit_id && (
                        <Link
                          href={`/firmware/audits/${asset.last_audit_id}`}
                          className="p-2 text-[var(--text-muted)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] rounded-xl transition-colors shadow-2xs"
                          title="View Analysis Details"
                        >
                          <ArrowRight size={14} strokeWidth={2.2} />
                        </Link>
                      )}

                      <button
                        type="button"
                        onClick={() => onDelete(asset.id)}
                        className="p-2 text-[var(--text-muted)] hover:text-rose-400 bg-[var(--bg-elevated)] hover:bg-rose-500/10 border border-[var(--border-default)] hover:border-rose-500/30 rounded-xl transition-colors shadow-2xs cursor-pointer"
                        title="Delete Asset"
                      >
                        <Trash2 size={14} strokeWidth={2.2} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            }))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

