// Path: src/app/admin/firmware/_components/FirmwareAssetsTab.tsx
'use client';

import React from 'react';
import {
  Search,
  RefreshCw,
  Copy,
  Check,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import type { PaginatedResult, PlatformFirmwareAssetItem } from '@/features/platform-admin/types';

interface FirmwareAssetsTabProps {
  assetsData?: PaginatedResult<PlatformFirmwareAssetItem>;
  loading: boolean;
  search: string;
  setSearch: (val: string) => void;
  page: number;
  setPage: (val: number) => void;
  copiedSha: string | null;
  onCopySha: (sha: string) => void;
  onDeleteAsset: (id: string, name: string) => void;
  formatBytes: (bytes: number) => string;
}

export function FirmwareAssetsTab({
  assetsData,
  loading,
  search,
  setSearch,
  page,
  setPage,
  copiedSha,
  onCopySha,
  onDeleteAsset,
  formatBytes,
}: FirmwareAssetsTabProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            placeholder="Search filename, SHA-256, vendor, org ID..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            className="w-full pl-9 pr-3 py-1.5 rounded-lg text-xs bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-hidden focus:border-indigo-500"
          />
        </div>

        <div className="text-xs text-[var(--text-muted)]">
          Showing {assetsData?.items.length ?? 0} of {assetsData?.total ?? 0} binaries
        </div>
      </div>

      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--bg-elevated)] text-[var(--text-muted)] border-b border-[var(--border-subtle)] font-mono uppercase text-[10px]">
              <tr>
                <th className="py-3 px-4">Binary Name</th>
                <th className="py-3 px-4">Org / Uploader</th>
                <th className="py-3 px-4">Hardware Profile</th>
                <th className="py-3 px-4">SHA-256 / Size</th>
                <th className="py-3 px-4">Latest Score</th>
                <th className="py-3 px-4">Storage Integrity</th>
                <th className="py-3 px-4 text-right">Delete</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] text-[var(--text-secondary)]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-[var(--text-muted)]">
                    <RefreshCw size={20} className="animate-spin mx-auto mb-2 text-indigo-400" />
                    Loading assets catalog...
                  </td>
                </tr>
              ) : assetsData?.items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-[var(--text-muted)]">
                    No firmware assets registered.
                  </td>
                </tr>
              ) : (
                assetsData?.items.map((asset) => (
                  <tr key={asset.id} className="hover:bg-[var(--bg-elevated)]/50 transition-colors">
                    <td className="py-3 px-4 font-mono font-semibold text-[var(--text-primary)]">
                      {asset.filename}
                      <div className="text-[10px] text-[var(--text-muted)] font-normal">
                        Format: {asset.magic_type ? asset.magic_type.slice(0, 30) : 'Raw Binary'}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-mono bg-zinc-500/10 text-zinc-400 border border-zinc-500/20">
                        {asset.org_id}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-[11px]">
                      <div>
                        Vendor: <span className="font-semibold text-[var(--text-primary)]">{asset.vendor || 'Generic'}</span>
                      </div>
                      <div className="text-[10px] text-[var(--text-muted)]">
                        Model: {asset.device_model || 'IoT'} | Arch: {asset.architecture || 'Unknown'}
                      </div>
                    </td>

                    <td className="py-3 px-4 font-mono text-[11px]">
                      <div className="flex items-center gap-1.5">
                        <span>{asset.sha256 ? `${asset.sha256.slice(0, 10)}...${asset.sha256.slice(-6)}` : '—'}</span>
                        {asset.sha256 && (
                          <button
                            onClick={() => onCopySha(asset.sha256)}
                            className="text-[var(--text-muted)] hover:text-indigo-400"
                            title="Copy SHA-256"
                          >
                            {copiedSha === asset.sha256 ? (
                              <Check size={12} className="text-emerald-400" />
                            ) : (
                              <Copy size={12} />
                            )}
                          </button>
                        )}
                      </div>
                      <div className="text-[10px] text-[var(--text-muted)]">
                        Size: {formatBytes(asset.file_size)}
                      </div>
                    </td>

                    <td className="py-3 px-4 font-mono">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                        Grade {asset.last_security_grade || 'A'} ({Math.round(asset.last_security_score || 100)})
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      {asset.blob_exists ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-400">
                          <CheckCircle2 size={13} /> Stored on Disk
                        </span>
                      ) : (
                        <span
                          className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-400"
                          title="Binary pruned or unlinked"
                        >
                          <AlertTriangle size={13} /> Blob Purged
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => onDeleteAsset(asset.id, asset.filename)}
                        className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 transition-colors"
                        title="Admin Override Delete"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="p-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-muted)]">
          <div>Page {page + 1}</div>
          <div className="flex items-center gap-2">
            <button
              disabled={page === 0}
              onClick={() => setPage(page - 1)}
              className="p-1.5 rounded-lg border border-[var(--border-subtle)] disabled:opacity-30"
            >
              <ChevronLeft size={14} />
            </button>
            <button
              disabled={(page + 1) * 25 >= (assetsData?.total ?? 0)}
              onClick={() => setPage(page + 1)}
              className="p-1.5 rounded-lg border border-[var(--border-subtle)] disabled:opacity-30"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
