'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  FileCode,
  Play,
  Trash,
  Copy,
  Check,
  Cpu,
  ArrowRight,
  MagnifyingGlass,
  CheckCircle,
} from '@phosphor-icons/react';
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
    <div className="rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] overflow-hidden">
      {/* Table Header Controls */}
      <div className="p-4 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">Firmware Binary Inventory</h2>
          <span className="px-2 py-0.5 text-xs rounded-full bg-[var(--surface-hover)] text-[var(--text-secondary)] font-medium">
            {assets.length} assets
          </span>
        </div>

        <div className="relative w-full sm:w-64">
          <MagnifyingGlass size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]" />
          <input
            type="text"
            placeholder="Search vendor, model, arch..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg bg-[var(--surface-base)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder-[var(--text-tertiary)] focus:outline-none focus:border-purple-500"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] bg-[var(--surface-base)]/50 text-[11px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider">
              <th className="py-3 px-4">Firmware Image</th>
              <th className="py-3 px-4">Vendor & Model</th>
              <th className="py-3 px-4">Architecture</th>
              <th className="py-3 px-4">SHA-256 Checksum</th>
              <th className="py-3 px-4">Risk Score</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
            {loading ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-[var(--text-tertiary)]">
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-5 h-5 border-2 border-purple-500/30 border-t-purple-500 rounded-full animate-spin" />
                    <span>Loading firmware assets...</span>
                  </div>
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-[var(--text-tertiary)]">
                  <div className="flex flex-col items-center gap-2">
                    <Cpu size={32} weight="duotone" className="text-purple-400/50" />
                    <span className="font-medium text-[var(--text-secondary)]">No firmware binaries found</span>
                    <span className="text-[11px] text-[var(--text-tertiary)] max-w-sm">
                      Upload an IoT firmware binary image (.bin, .img, .hex) to inspect block entropy, extract partitions, and audit exploit mitigations.
                    </span>
                  </div>
                </td>
              </tr>
            ) : (
              filtered.map((asset) => (
                <tr key={asset.id} className="hover:bg-[var(--surface-hover)] transition-colors group">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-purple-500/10 text-purple-400 shrink-0">
                        <FileCode size={18} weight="duotone" />
                      </div>
                      <div>
                        <Link
                          href={asset.last_audit_id ? `/dashboard/firmware/${asset.last_audit_id}` : '#'}
                          className="font-medium text-[var(--text-primary)] hover:text-purple-400 transition-colors"
                        >
                          {asset.filename}
                        </Link>
                        <div className="flex items-center gap-2 text-[11px] text-[var(--text-tertiary)] mt-0.5">
                          <span>{formatFileSize(asset.file_size)}</span>
                          <span>•</span>
                          <span>{asset.magic_type || 'Firmware Binary'}</span>
                        </div>
                      </div>
                    </div>
                  </td>

                  <td className="py-3 px-4">
                    <div className="text-[var(--text-primary)] font-medium">{asset.vendor || 'Generic'}</div>
                    <div className="text-[11px] text-[var(--text-tertiary)]">{asset.device_model || 'Embedded Device'}</div>
                  </td>

                  <td className="py-3 px-4">
                    <div className="flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-md bg-[var(--surface-base)] border border-[var(--border-subtle)] text-[11px] font-mono text-purple-300">
                        {asset.architecture || 'Unknown'}
                      </span>
                    </div>
                  </td>

                  <td className="py-3 px-4">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[11px] text-[var(--text-secondary)] truncate max-w-[140px]">
                        {asset.sha256}
                      </span>
                      <button
                        onClick={() => handleCopySha(asset.sha256, asset.id)}
                        className="p-1 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] rounded transition-colors"
                        title="Copy SHA-256"
                      >
                        {copiedId === asset.id ? (
                          <Check size={14} className="text-emerald-400" />
                        ) : (
                          <Copy size={14} />
                        )}
                      </button>
                    </div>
                  </td>

                  <td className="py-3 px-4">
                    {asset.last_risk_score !== undefined && asset.last_risk_score !== null ? (
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          asset.last_risk_score >= 70
                            ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                            : asset.last_risk_score >= 40
                            ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                            : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        }`}
                      >
                        {asset.last_risk_score} / 100
                      </span>
                    ) : (
                      <span className="text-[var(--text-tertiary)] text-[11px]">Unscanned</span>
                    )}
                  </td>

                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => onRunAudit(asset.id)}
                        className="p-1.5 text-xs font-medium text-purple-400 hover:text-purple-300 bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/20 rounded-lg transition-colors flex items-center gap-1"
                        title="Run Full Audit"
                      >
                        <Play size={14} weight="fill" />
                        <span>Audit</span>
                      </button>

                      {asset.last_audit_id && (
                        <Link
                          href={`/dashboard/firmware/${asset.last_audit_id}`}
                          className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--surface-base)] hover:bg-[var(--surface-hover)] border border-[var(--border-subtle)] rounded-lg transition-colors"
                          title="View Analysis Details"
                        >
                          <ArrowRight size={14} />
                        </Link>
                      )}

                      <button
                        onClick={() => onDelete(asset.id)}
                        className="p-1.5 text-[var(--text-tertiary)] hover:text-rose-400 bg-[var(--surface-base)] hover:bg-rose-500/10 border border-[var(--border-subtle)] hover:border-rose-500/20 rounded-lg transition-colors"
                        title="Delete Asset"
                      >
                        <Trash size={14} />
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
  );
}
